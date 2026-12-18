import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, BookX, FileCheck2, Radar, ShieldAlert } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { AccessDenied } from "@/components/shared/AccessDenied";
import { ArticleRefs } from "@/components/shared/ArticleRefs";
import { KpiCard } from "@/components/shared/KpiCard";
import { PageHeader } from "@/components/shared/PageHeader";
import { Panel } from "@/components/shared/Panel";
import { SimBadge, StatusPill } from "@/components/shared/Pill";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { usePermission } from "@/hooks/use-permission";
import { fmtDateTime, relTime } from "@/lib/format";
import { buildInvestigation, draftTicketFromAlert } from "@/services/soc/investigation";
import { useAppStore } from "@/store/app-store";
import type { Priority, SecurityAlert, Severity } from "@/types";

type SocSearch = { severity?: string; status?: string; alert?: string };

export const Route = createFileRoute("/soc")({
  validateSearch: (search: Record<string, unknown>): SocSearch => {
    const out: SocSearch = {};
    for (const key of ["severity", "status", "alert"] as const) {
      const v = search[key];
      if (typeof v === "string" && v) out[key] = v.slice(0, 40);
    }
    return out;
  },
  head: () => ({
    meta: [
      { title: "SOC Dashboard | NSE KBMS" },
      { name: "description", content: "Wazuh and Splunk alerts matched to approved playbooks, with analyst-approved ticket drafting." },
      { property: "og:title", content: "SOC Dashboard | NSE KBMS" },
      { property: "og:description", content: "Wazuh and Splunk alerts matched to approved playbooks, with analyst-approved ticket drafting." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Soc,
});

const SEVERITIES: Severity[] = ["Critical", "High", "Medium", "Low"];
const STATUSES = ["New", "Investigating", "Escalated", "Closed"] as const;
const BAR: Record<Severity, string> = { Critical: "bg-crit", High: "bg-warn", Medium: "bg-info", Low: "bg-muted-foreground/40" };
const PRIORITIES: Priority[] = ["P1", "P2", "P3", "P4"];

function Investigation({ alert }: { alert: SecurityAlert }) {
  const role = useAppStore((s) => s.role);
  const articles = useAppStore((s) => s.articles);
  const setAlertStatus = useAppStore((s) => s.setAlertStatus);
  const createTicket = useAppStore((s) => s.createTicketFromAlert);
  const canInvestigate = usePermission("soc.investigate");
  const canDraft = usePermission("ticket.draft");
  const inv = useMemo(() => buildInvestigation(alert, articles, role), [alert, articles, role]);
  const [done, setDone] = useState<Record<number, boolean>>({});
  const [draft, setDraft] = useState<{ title: string; priority: Priority; description: string } | null>(null);

  const setStatus = (status: SecurityAlert["status"]) => {
    setAlertStatus(alert.id, status);
    toast.success(`${alert.id} marked ${status.toLowerCase()}.`);
  };

  return (
    <div className="space-y-6 px-4 pb-8 pt-1">
      <div className="flex flex-wrap gap-2">
        <StatusPill status={alert.severity} />
        <StatusPill status={alert.status} />
        <SimBadge label={`${alert.source} · simulated`} />
      </div>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-xl border bg-background p-4 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">Asset</dt>
          <dd className="font-mono">{alert.asset}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Raised</dt>
          <dd>{fmtDateTime(alert.timestamp)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Analyst</dt>
          <dd>{alert.analyst}</dd>
        </div>
        {alert.details.map((d) => (
          <div key={d.label}>
            <dt className="text-xs text-muted-foreground">{d.label}</dt>
            <dd>{d.value}</dd>
          </div>
        ))}
      </dl>

      <section>
        <h3 className="text-sm font-semibold">Investigation summary</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{inv.summary}</p>
      </section>

      {inv.checks.length > 0 && inv.playbook && (
        <section>
          <h3 className="text-sm font-semibold">
            Checks from playbook <span className="font-mono text-info-fg">{inv.playbook.id}</span>
          </h3>
          <ul className="mt-2 space-y-2">
            {inv.checks.map((c, i) => (
              <li key={c} className="flex items-start gap-2.5 text-sm">
                <Checkbox
                  id={`chk-${alert.id}-${i}`}
                  checked={done[i] ?? false}
                  disabled={!canInvestigate}
                  onCheckedChange={(v) => setDone((d) => ({ ...d, [i]: v === true }))}
                  className="mt-0.5"
                />
                <label htmlFor={`chk-${alert.id}-${i}`} className={done[i] ? "text-muted-foreground line-through" : ""}>
                  {c}
                </label>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h3 className="mb-2 text-sm font-semibold">Approved knowledge</h3>
        <ArticleRefs
          ids={[alert.playbookId, ...alert.relatedArticleIds].filter((x): x is string => !!x)}
          empty="No approved playbook is mapped to this detection rule."
        />
      </section>

      <section className="rounded-xl border p-4">
        <h3 className="text-sm font-semibold">Analyst actions</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Nothing is executed on any system. Status changes and tickets are recorded in this prototype only.
        </p>
        {canInvestigate ? (
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" disabled={alert.status === "Investigating"} onClick={() => setStatus("Investigating")}>
              Start investigating
            </Button>
            <Button size="sm" variant="outline" disabled={alert.status === "Closed"} onClick={() => setStatus("Closed")}>
              Close alert
            </Button>
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">Your role can view alerts but not investigate them.</p>
        )}

        <div className="mt-4 border-t pt-4">
          {alert.ticketId ? (
            <p className="text-sm">
              Ticket{" "}
              <Link to="/incidents" search={{ incident: alert.ticketId }} className="font-mono font-medium text-info-fg hover:underline">
                {alert.ticketId}
              </Link>{" "}
              was created from this alert.
            </p>
          ) : !canDraft ? (
            <p className="text-sm text-muted-foreground">Your role cannot draft tickets from alerts.</p>
          ) : !draft ? (
            <Button size="sm" onClick={() => setDraft({ ...draftTicketFromAlert(alert, inv), priority: draftTicketFromAlert(alert, inv).priority as Priority })}>
              <FileCheck2 className="size-4" /> Draft ITSM ticket
            </Button>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                Ticket draft <SimBadge label="Needs your approval" />
              </div>
              <div>
                <Label htmlFor="t-title">Title</Label>
                <Input id="t-title" value={draft.title} maxLength={160} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className="mt-1" />
              </div>
              <div>
                <Label htmlFor="t-priority">Priority</Label>
                <Select value={draft.priority} onValueChange={(v) => setDraft({ ...draft, priority: v as Priority })}>
                  <SelectTrigger id="t-priority" className="mt-1 w-28">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PRIORITIES.map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="t-desc">Description</Label>
                <Textarea id="t-desc" rows={5} value={draft.description} maxLength={1200} onChange={(e) => setDraft({ ...draft, description: e.target.value })} className="mt-1" />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  disabled={draft.title.trim().length < 5}
                  onClick={() => {
                    const res = createTicket(alert.id, draft);
                    if (res.ok) toast.success(res.message);
                    else toast.error(res.message);
                  }}
                >
                  Approve and create ticket
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setDraft(null)}>
                  Discard draft
                </Button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function Soc() {
  const { severity = "All", status = "All", alert: alertId } = Route.useSearch();
  const navigate = Route.useNavigate();
  const allowed = usePermission("soc.view");
  const canInvestigate = usePermission("soc.investigate");
  const alerts = useAppStore((s) => s.alerts);

  const setSearch = (patch: SocSearch) =>
    void navigate({
      to: ".",
      replace: true,
      search: (prev) => {
        const next: SocSearch = { ...prev, ...patch };
        for (const key of ["severity", "status", "alert"] as const) {
          if (!next[key] || next[key] === "All") delete next[key];
        }
        return next;
      },
    });

  const rows = useMemo(
    () =>
      alerts
        .filter((a) => (severity === "All" || a.severity === severity) && (status === "All" || a.status === status))
        .sort((a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity) || Date.parse(b.timestamp) - Date.parse(a.timestamp)),
    [alerts, severity, status],
  );

  if (!allowed) return <AccessDenied permission="soc.view" />;

  const open = alerts.filter((a) => a.status !== "Closed");
  const urgent = open.filter((a) => a.severity === "Critical" || a.severity === "High");
  const selected = alerts.find((a) => a.id === alertId) ?? null;

  return (
    <div>
      <PageHeader
        title="SOC Dashboard"
        description="Security alerts matched to approved playbooks. The assistant proposes checks and drafts tickets; an analyst decides."
        eyebrow={<SimBadge label="Synthetic alerts" />}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Open alerts" value={String(open.length)} hint="New, investigating or escalated" icon={Radar} tone="info" />
        <KpiCard label="Critical and high" value={String(urgent.length)} hint="Open alerts needing priority attention" icon={ShieldAlert} tone="crit" />
        <KpiCard label="Tickets raised" value={String(alerts.filter((a) => a.ticketId).length)} hint="Created after analyst approval" icon={FileCheck2} tone="ok" />
        <KpiCard label="No playbook" value={String(open.filter((a) => !a.playbookId).length)} hint="Open alerts with a knowledge gap" icon={BookX} tone="warn" />
      </div>

      <div className="mt-4 grid gap-4 2xl:grid-cols-[minmax(0,1fr)_300px]">
        <Panel
          title="Alert queue"
          description={`${rows.length} of ${alerts.length} alerts`}
          action={
            <div className="flex gap-2">
              <Select value={severity} onValueChange={(v) => setSearch({ severity: v })}>
                <SelectTrigger className="h-9 w-[130px]" aria-label="Filter by severity">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All severities</SelectItem>
                  {SEVERITIES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={status} onValueChange={(v) => setSearch({ status: v })}>
                <SelectTrigger className="h-9 w-[130px]" aria-label="Filter by status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All statuses</SelectItem>
                  {STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          }
        >
          {rows.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No alerts match these filters.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Alert</TableHead>
                    <TableHead>Severity</TableHead>
                    <TableHead>Asset</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Playbook</TableHead>
                    <TableHead>Raised</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell className="min-w-[220px]">
                        <div className="font-medium">{a.rule}</div>
                        <div className="font-mono text-xs text-muted-foreground">
                          {a.id} · {a.source}
                        </div>
                      </TableCell>
                      <TableCell><StatusPill status={a.severity} /></TableCell>
                      <TableCell className="whitespace-nowrap font-mono text-xs">{a.asset}</TableCell>
                      <TableCell><StatusPill status={a.status} /></TableCell>
                      <TableCell className="whitespace-nowrap font-mono text-xs">
                        {a.playbookId ?? <span className="inline-flex items-center gap-1 font-sans text-warn-fg"><AlertTriangle className="size-3.5" /> None</span>}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">{relTime(a.timestamp)}</TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant={canInvestigate ? "default" : "outline"} onClick={() => setSearch({ alert: a.id })} aria-label={`${canInvestigate ? "Investigate" : "View"} ${a.id}`}>
                          {canInvestigate ? "Investigate" : "View"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </Panel>

        <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-1 2xl:content-start">
          <Panel title="Open alerts by severity">
            <ul className="space-y-3">
              {SEVERITIES.map((s) => {
                const n = open.filter((a) => a.severity === s).length;
                return (
                  <li key={s}>
                    <div className="flex justify-between text-sm">
                      <span>{s}</span>
                      <span className="tabular-nums text-muted-foreground">{n}</span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-muted">
                      <div className={`h-2 rounded-full ${BAR[s]}`} style={{ width: `${open.length ? (n / open.length) * 100 : 0}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </Panel>
          <Panel title="Sources" description="Read-only feeds">
            <ul className="space-y-2 text-sm">
              {(["Wazuh", "Splunk"] as const).map((src) => (
                <li key={src} className="flex items-center justify-between">
                  <span>{src}</span>
                  <span className="tabular-nums text-muted-foreground">{alerts.filter((a) => a.source === src).length} alerts</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>

      <Sheet open={!!selected} onOpenChange={(o) => !o && setSearch({ alert: "" })}>
        <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-2xl">
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle className="pr-8">{selected.rule}</SheetTitle>
                <SheetDescription className="font-mono">{selected.id}</SheetDescription>
              </SheetHeader>
              <Investigation key={selected.id} alert={selected} />
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
