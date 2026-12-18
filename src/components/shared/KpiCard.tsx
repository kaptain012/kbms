import { Link } from "@tanstack/react-router";
import { ArrowUpRight, type LucideIcon } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

import type { Tone } from "./Pill";

export type AppPath = "/" | "/knowledge" | "/assistant" | "/soc" | "/incidents" | "/approvals" | "/admin" | "/roadmap";

const ICON_TONE: Record<Tone, string> = {
  ok: "bg-ok/15 text-ok-fg",
  warn: "bg-warn/20 text-warn-fg",
  info: "bg-info/12 text-info-fg",
  crit: "bg-crit/12 text-crit-fg",
  muted: "bg-muted text-muted-foreground",
};

export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "info",
  to,
  loading,
}: {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  tone?: Tone;
  to?: AppPath;
  loading?: boolean;
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className={cn("flex size-10 items-center justify-center rounded-xl", ICON_TONE[tone])}>
          <Icon className="size-5" />
        </div>
        {to ? (
          <ArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
        ) : null}
      </div>
      <div className="mt-4">
        {loading ? (
          <Skeleton className="h-8 w-20" />
        ) : (
          <div className="text-3xl font-semibold tracking-tight tabular-nums">{value}</div>
        )}
        <div className="mt-1 text-sm font-medium text-foreground">{label}</div>
        <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div>
      </div>
    </>
  );
  const cls =
    "group block rounded-2xl border bg-card p-5 shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-blue/40 focus-visible:outline-hidden focus-visible:ring-3 focus-visible:ring-ring/40";
  return to ? (
    <Link to={to} className={cls} aria-label={`${label}: ${value}`}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
