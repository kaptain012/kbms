import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, ChevronsUp, LifeBuoy, Plus, TimerOff } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { isApprovedKnowledgeFor } from "@/auth/permissions";
import { AccessDenied } from "@/components/shared/AccessDenied";
import { ArticleRefs } from "@/components/shared/ArticleRefs";
import { KpiCard } from "@/components/shared/KpiCard";
import { PageHeader } from "@/components/shared/PageHeader";
import { Panel } from "@/components/shared/Panel";
import { SimBadge, StatusPill } from "@/components/shared/Pill";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { usePermission } from "@/hooks/use-permission";
import { DEMO_NOW, fmtDateTime, relTime } from "@/lib/format";
import { SERVICES } from "@/mocks/analytics";
import { scoreArticle, tokenize } from "@/services/ai/rag";
import { useAppStore, type Result } from "@/store/app-store";
import type { Incident, IncidentStatus, Priority } from "@/types";

type IncSearch = { status?: string; priority?: string; incident?: string };

export const Route = createFileRoute("/incidents")({
  validateSearch: (search: Record<string, unknown>): IncSearch => {
    const out: IncSearch = {};
    for (const key of ["status", "priority", "incident"] as const) {
      const v = search[key];
      if (typeof v === "string" && v) out[key] = v.slice(0, 40);
    }
    return out;
  },
  head: () => ({
    meta: [
      { title: "Incidents | NSE KBMS" },
      { name: "description", content: "Incident queue with SLA tracking, linked knowledge articles, escalation and documented resolution." },
      { property: "og:title", content: "Incidents | NSE KBMS" },
      { property: "og:description", content: "Incident queue with SLA tracking, linked knowledge articles, escalation and documented resolution." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Incidents,
});

const STATUSES: IncidentStatus[] = ["New", "In Progress", "Pending", "Escalated", "Resolved"];
const WORK_STATUSES: IncidentStatus[] = ["New", "In Progress", "Pending"];
const PRIORITIES: Priority[] = ["P1", "P2", "P3", "P4"];
const TEAMS = ["Trading Systems Support", "Network Operations", "Security Operations (SOC)", "Infrastructure", "IT Management"];
const NOW = Date.parse(DEMO_NOW);

const isOpen = (i: Incident) => i.status !== "Resolved";
const breached = (i: Incident) => isOpen(i) && Date.parse(i.slaDueAt) < NOW;

function Sla({ incident }: { incident: Incident }) {
  if (!isOpen(incident)) return <span className="text-muted-foreground">Met</span>;
  return breached(incident) ? (
    <span className="font-medium text-crit-fg">Breached {relTime(incident.slaDueAt)}</span>
  ) : (
    <span>Due {relTime(incident.slaDueAt)}</span>
  );
}

function Detail({ incident }: { incident: Incident }) {
  const store = useAppStore();
  const canManage = usePermission("incident.manage");
  const [team, setTeam] = useState(TEAMS[0] ?? "");
  const [reason, setReason] = useState("");
  const [resolution, setResolution] = useState("");
  const run = (res: Result) => (res.ok ? toast.success(res.message) : toast.error(res.message));
  const assignees = ["Unassigned", ...store.users.filter((u) => u.status === "Active").map((u) => u.name)];

  return (
    <div className="space-y-6 px-4 pb-8 pt-1">
      <div className="flex flex-wrap gap-2">
        <StatusPill status={incident.priority} />
        <StatusPill status={incident.status} />
        {incident.sourceAlertId && <SimBadge label={`From alert ${incident.sourceAlertId}`} />}
      </div>
      <p className="whitespace-pre-line text-sm leading-relaxed">{incident.description}</p>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border bg-background p-4 text-sm">
        {[
          ["Service", incident.service],
          ["Type", incident.type],
          ["Assignee", incident.assignee],
          ["Reporter", incident.reporter],
          ["Department", incident.department],
          ["Opened", fmtDateTime(incident.openedAt)],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-muted-foreground">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
        <div>
          <dt className="text-xs text-muted-foreground">SLA</dt>
          <dd><Sla incident={incident} /></dd>
        </div>
        {incident.escalatedTo && (
          <div>
            <dt className="text-xs text-muted-foreground">Escalated to</dt>
            <dd>{incident.escalatedTo}</dd>
          </div>
        )}
      </dl>

      {incident.resolution && (
        <section className="rounded-xl border border-ok/30 bg-ok/10 p-4 text-sm">
          <h3 className="font-semibold text-ok-fg">Resolution</h3>
          <p className="mt-1">{incident.resolution}</p>
        </section>
      )}

      <section>
        <h3 className="mb-2 text-sm font-semibold">Suggested approved knowledge</h3>
        <ArticleRefs ids={incident.relatedArticleIds} />
      </section>

      <section>
        <h3 className="text-sm font-semibold">Activity</h3>
        <ol className="mt-2 space-y-3 border-l pl-4">
          {incident.history.map((h, i) => (
            <li key={`${h.at}-${i}`} className="text-sm">
              <div className="text-xs text-muted-foreground">
                {fmtDateTime(h.at)} · {h.actor}
              </div>
              {h.text}
            </li>
          ))}
        </ol>
      </section>

      {!canManage ? (
        <p className="rounded-xl border p-4 text-sm text-muted-foreground">Your role has read-only access to incidents.</p>
      ) : isOpen(incident) ? (
        <section className="space-y-5 rounded-xl border p-4">
          <h3 className="text-sm font-semibold">Manage incident</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <Label htmlFor="i-status">Status</Label>
              <Select
                value={WORK_STATUSES.includes(incident.status) ? incident.status : ""}
                onValueChange={(v) => run(store.updateIncident(incident.id, { status: v as IncidentStatus }))}
              >
                <SelectTrigger id="i-status" className="mt-1"><SelectValue placeholder={incident.status} /></SelectTrigger>
                <SelectContent>
                  {WORK_STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="i-assignee">Assignee</Label>
              <Select value={incident.assignee} onValueChange={(v) => run(store.updateIncident(incident.id, { assignee: v }))}>
                <SelectTrigger id="i-assignee" className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {assignees.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="i-priority">Priority</Label>
              <Select value={incident.priority} onValueChange={(v) => run(store.updateIncident(incident.id, { priority: v as Priority }))}>
                <SelectTrigger id="i-priority" className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="border-t pt-4">
            <Label htmlFor="i-team">Escalate to</Label>
            <div className="mt-1 grid gap-2 sm:grid-cols-[200px_minmax(0,1fr)_auto]">
              <Select value={team} onValueChange={setTeam}>
                <SelectTrigger id="i-team"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TEAMS.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
              <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for escalation" aria-label="Reason for escalation" maxLength={200} />
              <Button
                variant="outline"
                disabled={reason.trim().length < 5}
                onClick={() => {
                  run(store.escalateIncident(incident.id, team, reason.trim()));
                  setReason("");
                }}
              >
                <ChevronsUp className="size-4" /> Escalate
              </Button>
            </div>
          </div>

          <div className="border-t pt-4">
            <Label htmlFor="i-resolution">Resolution notes</Label>
            <Textarea id="i-resolution" rows={3} value={resolution} onChange={(e) => setResolution(e.target.value)} placeholder="What fixed it, and which article was followed" maxLength={800} className="mt-1" />
            <Button className="mt-2" onClick={() => run(store.resolveIncident(incident.id, resolution))}>
              <CheckCircle2 className="size-4" /> Resolve incident
            </Button>
          </div>
        </section>
      ) : null}
    </div>
  );
}

function LogIncident({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const role = useAppStore((s) => s.role);
  const articles = useAppStore((s) => s.articles);
  const createIncident = useAppStore((s) => s.createIncident);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [service, setService] = useState<string>(SERVICES[0]);
  const [priority, setPriority] = useState<Priority>("P3");

  const suggestions = useMemo(() => {
    const tokens = tokenize(`${title} ${description}`);
    if (tokens.length === 0) return [];
    return articles
      .filter((a) => isApprovedKnowledgeFor(role, a))
      .map((a) => ({ a, s: scoreArticle(tokens, a) }))
      .filter((x) => x.s >= 3)
      .sort((x, y) => y.s - x.s)
      .slice(0, 3)
      .map((x) => x.a);
  }, [articles, role, title, description]);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Log an incident</DialogTitle>
          <DialogDescription>Recorded in this prototype only. Approved articles are suggested as you type.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label htmlFor="n-title">Title</Label>
            <Input id="n-title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className="mt-1" />
          </div>
          <div>
            <Label htmlFor="n-desc">What is happening?</Label>
            <Textarea id="n-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={800} className="mt-1" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="n-service">Service</Label>
              <Select value={service} onValueChange={setService}>
                <SelectTrigger id="n-service" className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SERVICES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="n-priority">Priority</Label>
              <Select value={priority} onValueChange={(v) => setPriority(v as Priority)}>
                <SelectTrigger id="n-priority" className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          {suggestions.length > 0 && (
            <div className="rounded-lg border bg-background p-3 text-sm">
              <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Will be linked</div>
              <ul className="mt-1.5 space-y-1">
                {suggestions.map((a) => (
                  <li key={a.id}>
                    <span className="font-mono text-xs text-info-fg">{a.id}</span> {a.title}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button
            disabled={title.trim().length < 5}
            onClick={() => {
              const res = createIncident({ title, description, service, priority, relatedArticleIds: suggestions.map((a) => a.id) });
              if (!res.ok) return void toast.error(res.message);
              toast.success(res.message);
              setTitle("");
              setDescription("");
              onCreated(res.id);
            }}
          >
            Log incident
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Incidents() {
  const { status = "All", priority = "All", incident: incidentId } = Route.useSearch();
  const navigate = Route.useNavigate();
  const allowed = usePermission("incident.view");
  const canManage = usePermission("incident.manage");
  const incidents = useAppStore((s) => s.incidents);
  const [logging, setLogging] = useState(false);

  const setSearch = (patch: IncSearch) =>
    void navigate({
      to: ".",
      replace: true,
      search: (prev) => {
        const next: IncSearch = { ...prev, ...patch };
        for (const key of ["status", "priority", "incident"] as const) {
          if (!next[key] || next[key] === "All") delete next[key];
        }
        return next;
      },
    });

  const rows = useMemo(
    () =>
      incidents
        .filter((i) => (status === "All" || i.status === status) && (priority === "All" || i.priority === priority))
        .sort((a, b) => Number(isOpen(b)) - Number(isOpen(a)) || Date.parse(b.openedAt) - Date.parse(a.openedAt)),
    [incidents, status, priority],
  );

  if (!allowed) return <AccessDenied permission="incident.view" />;

  const open = incidents.filter(isOpen);
  const selected = incidents.find((i) => i.id === incidentId) ?? null;

  return (
    <div>
      <PageHeader
        title="Incidents"
        description="Every incident links to the approved article that resolves it, tracks its SLA and keeps a documented resolution."
        eyebrow={<SimBadge label="Simulated ITSM" />}
        actions={
          canManage ? (
            <Button onClick={() => setLogging(true)}>
              <Plus className="size-4" /> Log incident
            </Button>
          ) : null
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Open incidents" value={String(open.length)} hint="Not yet resolved" icon={LifeBuoy} tone="info" />
        <KpiCard label="SLA breached" value={String(open.filter(breached).length)} hint="Open past their target time" icon={TimerOff} tone="crit" />
        <KpiCard label="Escalated" value={String(open.filter((i) => i.status === "Escalated").length)} hint="With a specialist team" icon={ChevronsUp} tone="warn" />
        <KpiCard label="Resolved" value={String(incidents.length - open.length)} hint="With documented resolution" icon={CheckCircle2} tone="ok" />
      </div>

      <Panel
        className="mt-4"
        title="Incident queue"
        description={`${rows.length} of ${incidents.length} incidents`}
        action={
          <div className="flex gap-2">
            <Select value={status} onValueChange={(v) => setSearch({ status: v })}>
              <SelectTrigger className="h-9 w-[130px]" aria-label="Filter by status"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All statuses</SelectItem>
                {STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={priority} onValueChange={(v) => setSearch({ priority: v })}>
              <SelectTrigger className="h-9 w-[130px]" aria-label="Filter by priority"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="All">All priorities</SelectItem>
                {PRIORITIES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        }
      >
        {rows.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">No incidents match these filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Incident</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Assignee</TableHead>
                  <TableHead>SLA</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((i) => (
                  <TableRow key={i.id}>
                    <TableCell className="min-w-[240px]">
                      <div className="font-medium">{i.title}</div>
                      <div className="font-mono text-xs text-muted-foreground">{i.id} · opened {relTime(i.openedAt)}</div>
                    </TableCell>
                    <TableCell><StatusPill status={i.priority} /></TableCell>
                    <TableCell><StatusPill status={i.status} /></TableCell>
                    <TableCell className="whitespace-nowrap">{i.service}</TableCell>
                    <TableCell className="whitespace-nowrap">{i.assignee}</TableCell>
                    <TableCell className="whitespace-nowrap"><Sla incident={i} /></TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" onClick={() => setSearch({ incident: i.id })} aria-label={`Open ${i.id}`}>
                        Open
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </Panel>

      <Sheet open={!!selected} onOpenChange={(o) => !o && setSearch({ incident: "" })}>
        <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-2xl">
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle className="pr-8">{selected.title}</SheetTitle>
                <SheetDescription className="font-mono">{selected.id}</SheetDescription>
              </SheetHeader>
              <Detail key={selected.id} incident={selected} />
            </>
          )}
        </SheetContent>
      </Sheet>

      <LogIncident
        open={logging}
        onClose={() => setLogging(false)}
        onCreated={(id) => {
          setLogging(false);
          setSearch({ incident: id });
        }}
      />
    </div>
  );
}
