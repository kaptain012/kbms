import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  AlertOctagon,
  BookCheck,
  Bot,
  CalendarClock,
  ClipboardList,
  LifeBuoy,
  SearchCheck,
  Timer,
} from "lucide-react";
import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";

import { KpiCard } from "@/components/shared/KpiCard";
import { PageHeader } from "@/components/shared/PageHeader";
import { Panel } from "@/components/shared/Panel";
import { SimBadge } from "@/components/shared/Pill";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useDemoLoading } from "@/hooks/use-demo-loading";
import { daysUntil } from "@/lib/format";
import { REVIEW_STAGES } from "@/lib/workflow";
import { DEPARTMENTS, getDailyRows, SERVICES, TOP_SEARCHES, type DailyRow } from "@/mocks/analytics";
import { useAppStore, useCurrentUser } from "@/store/app-store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Executive Dashboard | NSE AI-KBMS" },
      { name: "description", content: "Knowledge, incident, security and AI adoption KPIs for NSE IT management. Prototype with synthetic data." },
      { property: "og:title", content: "Executive Dashboard | NSE AI-KBMS" },
      { property: "og:description", content: "Knowledge, incident, security and AI adoption KPIs for NSE IT management. Prototype with synthetic data." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

interface Bucket {
  label: string;
  opened: number;
  resolved: number;
  created: number;
  updated: number;
  approved: number;
  reviewDays: number;
  n: number;
}

function bucketRows(rows: DailyRow[], size: number): Bucket[] {
  const map = new Map<number, Bucket>();
  for (const r of rows) {
    const key = Math.floor(r.day / size);
    let b = map.get(key);
    if (!b) {
      b = { label: r.date, opened: 0, resolved: 0, created: 0, updated: 0, approved: 0, reviewDays: 0, n: 0 };
      map.set(key, b);
    }
    b.opened += r.opened;
    b.resolved += r.resolved;
    b.created += r.created;
    b.updated += r.updated;
    b.approved += r.approved;
    b.reviewDays += r.reviewDays;
    b.n += 1;
  }
  return [...map.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([, b]) => ({ ...b, reviewDays: Number((b.reviewDays / Math.max(1, b.n)).toFixed(1)) }));
}

const trendConfig = {
  opened: { label: "Opened", color: "var(--chart-1)" },
  resolved: { label: "Resolved", color: "var(--chart-2)" },
} satisfies ChartConfig;
const usageConfig = { views: { label: "Article views", color: "var(--chart-1)" } } satisfies ChartConfig;
const searchConfig = { count: { label: "Searches", color: "var(--chart-3)" } } satisfies ChartConfig;
const contribConfig = {
  created: { label: "New articles", color: "var(--chart-2)" },
  updated: { label: "Updates", color: "var(--chart-1)" },
} satisfies ChartConfig;
const approvalConfig = {
  approved: { label: "Articles approved", color: "var(--chart-2)" },
  reviewDays: { label: "Avg days in review", color: "var(--chart-4)" },
} satisfies ChartConfig;
const SEVERITIES = [
  { name: "Critical", color: "var(--chart-5)" },
  { name: "High", color: "var(--chart-4)" },
  { name: "Medium", color: "var(--chart-1)" },
  { name: "Low", color: "var(--chart-3)" },
] as const;
const severityConfig = Object.fromEntries(
  SEVERITIES.map((s) => [s.name, { label: s.name, color: s.color }]),
) satisfies ChartConfig;

const chartCls = "aspect-auto h-64 w-full";

function Filter({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: readonly string[] }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="h-9 w-full bg-card sm:w-[190px]" aria-label={label}>
        <span className="text-muted-foreground">{label}:</span>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o} value={o}>
            {o}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

const RANGES = ["Last 7 days", "Last 30 days", "Last 90 days"] as const;
const RANGE_DAYS: Record<string, number> = { "Last 7 days": 7, "Last 30 days": 30, "Last 90 days": 90 };

function Dashboard() {
  const user = useCurrentUser();
  const navigate = useNavigate();
  const articles = useAppStore((s) => s.articles);
  const incidents = useAppStore((s) => s.incidents);
  const alerts = useAppStore((s) => s.alerts);

  const [range, setRange] = useState<string>("Last 30 days");
  const [department, setDepartment] = useState("All");
  const [service, setService] = useState("All");
  const [status, setStatus] = useState("All");
  const loading = useDemoLoading(`${range}|${department}|${service}|${status}`);

  const days = RANGE_DAYS[range] ?? 30;
  const rows = useMemo(
    () =>
      getDailyRows().filter(
        (r) =>
          r.day < days &&
          (department === "All" || r.department === department) &&
          (service === "All" || r.service === service),
      ),
    [days, department, service],
  );

  const totals = useMemo(() => {
    const t = { opened: 0, hours: 0, searches: 0, hits: 0, ai: 0 };
    for (const r of rows) {
      t.opened += r.opened;
      t.hours += r.resolutionHours;
      t.searches += r.searches;
      t.hits += r.searchHits;
      t.ai += r.aiQueries;
    }
    return t;
  }, [rows]);

  const trend = useMemo(() => bucketRows(rows, days === 90 ? 7 : 1), [rows, days]);
  const weekly = useMemo(() => bucketRows(rows, days === 7 ? 1 : 7), [rows, days]);
  const usage = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of rows) m.set(r.service, (m.get(r.service) ?? 0) + r.views);
    return [...m.entries()].map(([name, views]) => ({ name, views }));
  }, [rows]);
  const searches = useMemo(
    () =>
      TOP_SEARCHES.filter((s) => service === "All" || s.service === service).map((s) => ({
        term: s.term,
        count: Math.round(s.base * (days / 30) * (department === "All" ? 1 : 0.24)),
      })),
    [service, days, department],
  );
  const severity = useMemo(() => {
    const pool = alerts.filter((a) =>
      status === "All" ? true : status === "Open" ? a.status !== "Closed" : a.status === "Closed",
    );
    return SEVERITIES.map((s) => ({ name: s.name, value: pool.filter((a) => a.severity === s.name).length, fill: s.color }));
  }, [alerts, status]);

  const openIncidents = incidents.filter(
    (i) => i.status !== "Resolved" && (department === "All" || i.department === department) && (service === "All" || i.service === service),
  ).length;
  const published = articles.filter((a) => a.status === "Published");
  const pending = articles.filter((a) => REVIEW_STAGES.includes(a.status)).length;
  const due = published.filter((a) => daysUntil(a.reviewDue) <= 30).length;
  const critical = alerts.filter((a) => a.severity === "Critical" && a.status !== "Closed").length;

  const chart = (node: React.ReactNode) => (loading ? <Skeleton className="h-64 w-full rounded-xl" /> : node);

  return (
    <div>
      <PageHeader
        eyebrow={<SimBadge label="Synthetic data" />}
        title={`Welcome back, ${user.name.split(" ")[0] ?? ""}`}
        description="Executive view of knowledge quality, incident performance, security posture and AI adoption across NSE IT."
      />

      <div className="mb-6 grid grid-cols-2 gap-2 rounded-2xl border bg-card/60 p-3 sm:flex sm:flex-wrap">
        <Filter label="Period" value={range} onChange={setRange} options={RANGES} />
        <Filter label="Department" value={department} onChange={setDepartment} options={["All", ...DEPARTMENTS]} />
        <Filter label="Service" value={service} onChange={setService} options={["All", ...SERVICES]} />
        <Filter label="Status" value={status} onChange={setStatus} options={["All", "Open", "Resolved"]} />
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard to="/knowledge" icon={BookCheck} tone="ok" label="Approved knowledge articles" value={String(published.length)} hint="Published and searchable" />
        <KpiCard to="/approvals" icon={ClipboardList} tone="info" label="Pending approvals" value={String(pending)} hint="In technical, security or owner review" />
        <KpiCard to="/approvals" icon={CalendarClock} tone="warn" label="Articles due for review" value={String(due)} hint="Due within 30 days or overdue" />
        <KpiCard to="/incidents" icon={LifeBuoy} tone="info" label="Open IT incidents" value={String(openIncidents)} hint="Not yet resolved" />
        <KpiCard to="/soc" icon={AlertOctagon} tone="crit" label="Critical security alerts" value={String(critical)} hint="Open Wazuh and Splunk alerts" />
        <KpiCard to="/incidents" icon={Timer} tone="info" loading={loading} label="Avg incident resolution time" value={`${(totals.hours / Math.max(1, totals.opened)).toFixed(1)} h`} hint={range} />
        <KpiCard to="/knowledge" icon={SearchCheck} tone="ok" loading={loading} label="Knowledge search success" value={`${Math.round((totals.hits / Math.max(1, totals.searches)) * 100)}%`} hint="Searches that opened an article" />
        <KpiCard to="/assistant" icon={Bot} tone="info" loading={loading} label="AI assistant usage" value={totals.ai.toLocaleString("en-US")} hint={`Questions asked, ${range.toLowerCase()}`} />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <Panel className="xl:col-span-2" title="Incident trends" description={`Incidents opened and resolved, ${range.toLowerCase()}`}>
          {chart(
            <ChartContainer config={trendConfig} className={chartCls}>
              <AreaChart data={trend} margin={{ left: -16, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="gOpened" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-opened)" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="var(--color-opened)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gResolved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-resolved)" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="var(--color-resolved)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} minTickGap={24} />
                <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                {status !== "Resolved" && <Area type="monotone" dataKey="opened" stroke="var(--color-opened)" strokeWidth={2} fill="url(#gOpened)" />}
                {status !== "Open" && <Area type="monotone" dataKey="resolved" stroke="var(--color-resolved)" strokeWidth={2} fill="url(#gResolved)" />}
              </AreaChart>
            </ChartContainer>,
          )}
        </Panel>

        <Panel title="Security alert severity" description="Click a segment to open the SOC dashboard">
          {chart(
            <ChartContainer config={severityConfig} className={chartCls}>
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel />} />
                <Pie data={severity} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3} strokeWidth={0} className="cursor-pointer" onClick={() => void navigate({ to: "/soc" })}>
                  {severity.map((s) => (
                    <Cell key={s.name} fill={s.fill} />
                  ))}
                </Pie>
                <ChartLegend content={<ChartLegendContent nameKey="name" />} />
              </PieChart>
            </ChartContainer>,
          )}
        </Panel>

        <Panel title="Top searched IT issues" description="Click a bar to search the library">
          {chart(
            <ChartContainer config={searchConfig} className={chartCls}>
              <BarChart data={searches} layout="vertical" margin={{ left: 8, right: 16 }}>
                <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                <XAxis type="number" tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="term" width={132} tickLine={false} axisLine={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="count" fill="var(--color-count)" radius={[0, 6, 6, 0]} className="cursor-pointer" onClick={(d: { term?: string }) => void navigate({ to: "/knowledge", search: d.term ? { q: d.term.split(" ")[0] ?? "" } : {} })} />
              </BarChart>
            </ChartContainer>,
          )}
        </Panel>

        <Panel title="Knowledge article usage" description="Article views by service">
          {chart(
            <ChartContainer config={usageConfig} className={chartCls}>
              <BarChart data={usage} margin={{ left: -12, right: 8 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} interval={0} tickFormatter={(v: string) => v.split(" ")[0] ?? v} />
                <YAxis tickLine={false} axisLine={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="views" fill="var(--color-views)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ChartContainer>,
          )}
        </Panel>

        <Panel title="Knowledge contribution activity" description="New articles and updates">
          {chart(
            <ChartContainer config={contribConfig} className={chartCls}>
              <BarChart data={weekly} margin={{ left: -16, right: 8 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} />
                <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar dataKey="created" stackId="a" fill="var(--color-created)" />
                <Bar dataKey="updated" stackId="a" fill="var(--color-updated)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ChartContainer>,
          )}
        </Panel>

        <Panel className="xl:col-span-3" title="Knowledge approval performance" description="Articles approved and average days spent in review">
          {chart(
            <ChartContainer config={approvalConfig} className={chartCls}>
              <ComposedChart data={weekly} margin={{ left: -16, right: -8 }}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="label" tickLine={false} axisLine={false} />
                <YAxis yAxisId="l" tickLine={false} axisLine={false} allowDecimals={false} />
                <YAxis yAxisId="r" orientation="right" tickLine={false} axisLine={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar yAxisId="l" dataKey="approved" fill="var(--color-approved)" radius={[6, 6, 0, 0]} barSize={28} />
                <Line yAxisId="r" type="monotone" dataKey="reviewDays" stroke="var(--color-reviewDays)" strokeWidth={2.5} dot={{ r: 3 }} />
              </ComposedChart>
            </ChartContainer>,
          )}
        </Panel>
      </div>
    </div>
  );
}
