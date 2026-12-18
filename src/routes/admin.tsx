import { createFileRoute } from "@tanstack/react-router";
import { Check, Lock, Minus, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { PERMISSIONS, ROLE_CLEARANCE, ROLE_PERMISSIONS, type Permission } from "@/auth/permissions";
import { AccessDenied } from "@/components/shared/AccessDenied";
import { PageHeader } from "@/components/shared/PageHeader";
import { Panel } from "@/components/shared/Panel";
import { SimBadge, StatusPill } from "@/components/shared/Pill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePermission } from "@/hooks/use-permission";
import { fmtDateTime, relTime } from "@/lib/format";
import { useAppStore, type Result, type Settings } from "@/store/app-store";
import { ROLES, type Role } from "@/types";

const TABS = ["users", "permissions", "categories", "integrations", "settings", "audit"] as const;
type Tab = (typeof TABS)[number];

export const Route = createFileRoute("/admin")({
  validateSearch: (search: Record<string, unknown>): { tab?: string; outcome?: string } => {
    const out: { tab?: string; outcome?: string } = {};
    const tab = search["tab"];
    const outcome = search["outcome"];
    if (typeof tab === "string" && tab) out.tab = tab.slice(0, 20);
    if (typeof outcome === "string" && outcome) out.outcome = outcome.slice(0, 20);
    return out;
  },
  head: () => ({
    meta: [
      { title: "Administration | NSE KBMS" },
      { name: "description", content: "Users, roles, permissions, categories, integrations, settings and the audit log." },
      { property: "og:title", content: "Administration | NSE KBMS" },
      { property: "og:description", content: "Users, roles, permissions, categories, integrations, settings and the audit log." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Admin,
});

const run = (res: Result) => (res.ok ? toast.success(res.message) : toast.error(res.message));

const TOGGLES: { key: keyof Settings; label: string; hint: string }[] = [
  { key: "requireMfa", label: "Require multi-factor sign-in", hint: "Applies to every account" },
  { key: "aiCitationsRequired", label: "Assistant must cite sources", hint: "Answers without an approved source are withheld" },
  { key: "notifyApprovals", label: "Notify on approval decisions", hint: "Authors and reviewers" },
  { key: "notifyReviewDue", label: "Notify when a review is due", hint: "30 days before the review date" },
  { key: "notifyCriticalAlerts", label: "Notify on critical alerts", hint: "SOC analysts" },
  { key: "notifySlaBreach", label: "Notify on SLA breach", hint: "Assignee and service desk lead" },
];

function Admin() {
  const { tab: rawTab, outcome = "All" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const canView = usePermission("admin.view");
  const canManage = usePermission("admin.manage");
  const canAudit = usePermission("audit.view");
  const store = useAppStore();
  const [category, setCategory] = useState("");
  const tab: Tab = TABS.find((t) => t === rawTab) ?? "users";

  if (!canView) return <AccessDenied permission="admin.view" />;

  const logs = store.auditLogs.filter((l) => outcome === "All" || l.outcome === outcome);
  const permissionKeys = Object.keys(PERMISSIONS) as Permission[];

  return (
    <div>
      <PageHeader
        title="Administration"
        description="Who can do what, how the system is configured, and a record of every action."
        eyebrow={canManage ? <SimBadge label="Simulated controls" /> : <SimBadge label="Read-only for your role" />}
      />
      <Tabs
        value={tab}
        onValueChange={(v) => void navigate({ to: ".", replace: true, search: v === "users" ? {} : { tab: v } })}
      >
        <TabsList className="h-auto flex-wrap justify-start">
          <TabsTrigger value="users">Users and roles</TabsTrigger>
          <TabsTrigger value="permissions">Permissions</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="integrations">Integrations</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
          <TabsTrigger value="audit">Audit log</TabsTrigger>
        </TabsList>

        <TabsContent value="users" className="mt-4">
          <Panel title="Users and roles" description="Fictional demo accounts. Production accounts come from Microsoft Entra ID groups.">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>User</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>MFA</TableHead>
                    <TableHead>Last sign-in</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {store.users.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell>
                        <div className="font-medium">{u.name}</div>
                        <div className="text-xs text-muted-foreground">{u.email}</div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{u.department}</TableCell>
                      <TableCell>
                        <Select value={u.role} disabled={!canManage} onValueChange={(v) => run(store.setUserRole(u.id, v as Role))}>
                          <SelectTrigger className="h-9 w-[200px]" aria-label={`Role for ${u.name}`}><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {ROLES.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>{u.mfa ? <Check className="size-4 text-ok-fg" aria-label="Enabled" /> : <Minus className="size-4 text-muted-foreground" aria-label="Not enabled" />}</TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">{relTime(u.lastSignIn)}</TableCell>
                      <TableCell><StatusPill status={u.status} /></TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="outline" disabled={!canManage} onClick={() => run(store.toggleUser(u.id))} aria-label={`${u.status === "Active" ? "Disable" : "Enable"} ${u.name}`}>
                          {u.status === "Active" ? "Disable" : "Enable"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="permissions" className="mt-4">
          <Panel title="Role permissions" description="What each role may do. The last row shows which libraries each role is cleared to read.">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[180px]">Permission</TableHead>
                    {ROLES.map((r) => (
                      <TableHead key={r} className="min-w-[84px] px-1 text-center text-xs leading-tight whitespace-normal">{r}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {permissionKeys.map((p) => (
                    <TableRow key={p}>
                      <TableCell>{PERMISSIONS[p]}</TableCell>
                      {ROLES.map((r) => (
                        <TableCell key={r} className="text-center">
                          {ROLE_PERMISSIONS[r].includes(p) ? (
                            <Check className="mx-auto size-4 text-ok-fg" aria-label="Allowed" />
                          ) : (
                            <Minus className="mx-auto size-4 text-muted-foreground/50" aria-label="Not allowed" />
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                  <TableRow>
                    <TableCell className="font-medium">Library clearance</TableCell>
                    {ROLES.map((r) => (
                      <TableCell key={r} className="text-center text-xs text-muted-foreground">{ROLE_CLEARANCE[r].join(", ")}</TableCell>
                    ))}
                  </TableRow>
                </TableBody>
              </Table>
            </div>
          </Panel>
        </TabsContent>

        <TabsContent value="categories" className="mt-4">
          <Panel title="Knowledge categories" description="Used to organise the library and number new articles.">
            <ul className="flex flex-wrap gap-2">
              {store.categories.map((c) => (
                <li key={c} className="rounded-full border bg-background px-3 py-1.5 text-sm">
                  {c} <span className="text-muted-foreground">{store.articles.filter((a) => a.category === c).length}</span>
                </li>
              ))}
            </ul>
            <form
              className="mt-5 flex max-w-md gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const res = store.addCategory(category);
                run(res);
                if (res.ok) setCategory("");
              }}
            >
              <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="New category name" aria-label="New category name" maxLength={50} disabled={!canManage} />
              <Button type="submit" disabled={!canManage || category.trim().length < 3}>
                <Plus className="size-4" /> Add
              </Button>
            </form>
          </Panel>
        </TabsContent>

        <TabsContent value="integrations" className="mt-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {store.integrations.map((i) => (
              <Panel key={i.id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs text-muted-foreground">Stage {i.stage}</div>
                    <h2 className="text-base font-semibold">{i.name}</h2>
                  </div>
                  <Switch checked={i.enabled} disabled={!canManage} onCheckedChange={() => run(store.toggleIntegration(i.id))} aria-label={`Enable ${i.name}`} />
                </div>
                <p className="mt-2 text-sm text-muted-foreground">{i.purpose}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <StatusPill status={i.mode} />
                  <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">{i.envVar}</code>
                </div>
              </Panel>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="settings" className="mt-4">
          <Panel title="System settings" description="Changes are written to the audit log.">
            <ul className="divide-y">
              {TOGGLES.map((t) => (
                <li key={t.key} className="flex items-center justify-between gap-4 py-3">
                  <div>
                    <Label htmlFor={`set-${t.key}`} className="text-sm font-medium">{t.label}</Label>
                    <div className="text-xs text-muted-foreground">{t.hint}</div>
                  </div>
                  <Switch id={`set-${t.key}`} checked={store.settings[t.key] === true} disabled={!canManage} onCheckedChange={(v) => run(store.updateSettings({ [t.key]: v }))} />
                </li>
              ))}
              <li className="flex items-center justify-between gap-4 py-3">
                <div>
                  <Label htmlFor="set-timeout" className="text-sm font-medium">Session timeout</Label>
                  <div className="text-xs text-muted-foreground">Sign out after inactivity</div>
                </div>
                <Select value={String(store.settings.sessionTimeoutMinutes)} disabled={!canManage} onValueChange={(v) => run(store.updateSettings({ sessionTimeoutMinutes: Number(v) }))}>
                  <SelectTrigger id="set-timeout" className="h-9 w-[140px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[15, 30, 60].map((m) => <SelectItem key={m} value={String(m)}>{m} minutes</SelectItem>)}
                  </SelectContent>
                </Select>
              </li>
              <li className="flex items-center justify-between gap-4 py-3">
                <div>
                  <Label htmlFor="set-review" className="text-sm font-medium">Default review cycle</Label>
                  <div className="text-xs text-muted-foreground">Applied to new articles</div>
                </div>
                <Select value={String(store.settings.defaultReviewMonths)} disabled={!canManage} onValueChange={(v) => run(store.updateSettings({ defaultReviewMonths: Number(v) }))}>
                  <SelectTrigger id="set-review" className="h-9 w-[140px]"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[3, 6, 12].map((m) => <SelectItem key={m} value={String(m)}>{m} months</SelectItem>)}
                  </SelectContent>
                </Select>
              </li>
            </ul>
          </Panel>
        </TabsContent>

        <TabsContent value="audit" className="mt-4">
          {!canAudit ? (
            <Panel>
              <div className="flex flex-col items-center gap-2 py-10 text-center">
                <Lock className="size-6 text-muted-foreground" />
                <p className="font-medium">Audit log restricted</p>
                <p className="text-sm text-muted-foreground">Only System Administrators and Auditors can read the audit log.</p>
              </div>
            </Panel>
          ) : (
            <Panel
              title="Audit log"
              description={`${logs.length} entries, newest first. Entries cannot be edited or deleted.`}
              action={
                <Select value={outcome} onValueChange={(v) => void navigate({ to: ".", replace: true, search: v === "All" ? { tab: "audit" } : { tab: "audit", outcome: v } })}>
                  <SelectTrigger className="h-9 w-[140px]" aria-label="Filter by outcome"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="All">All outcomes</SelectItem>
                    <SelectItem value="Success">Success</SelectItem>
                    <SelectItem value="Denied">Denied</SelectItem>
                  </SelectContent>
                </Select>
              }
            >
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>When</TableHead>
                      <TableHead>Who</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Target</TableHead>
                      <TableHead>Outcome</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {logs.map((l) => (
                      <TableRow key={l.id}>
                        <TableCell className="whitespace-nowrap text-muted-foreground">{fmtDateTime(l.at)}</TableCell>
                        <TableCell>
                          <div className="whitespace-nowrap font-medium">{l.actor}</div>
                          <div className="text-xs text-muted-foreground">{l.role}</div>
                        </TableCell>
                        <TableCell className="min-w-[220px]">{l.action}</TableCell>
                        <TableCell className="font-mono text-xs">{l.target}</TableCell>
                        <TableCell><StatusPill status={l.outcome} /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Panel>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
