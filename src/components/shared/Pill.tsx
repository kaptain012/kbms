import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export type Tone = "ok" | "warn" | "info" | "crit" | "muted";

const TONES: Record<Tone, string> = {
  ok: "bg-ok/15 text-ok-fg border-ok/30",
  warn: "bg-warn/15 text-warn-fg border-warn/40",
  info: "bg-info/12 text-info-fg border-info/25",
  crit: "bg-crit/12 text-crit-fg border-crit/30",
  muted: "bg-muted text-muted-foreground border-border",
};

const STATUS_TONE: Record<string, Tone> = {
  Published: "ok", Approved: "ok", Resolved: "ok", Closed: "muted", Active: "ok", Success: "ok", Enabled: "ok",
  Draft: "muted", Archived: "muted", Low: "muted", P4: "muted", Internal: "muted", Unassigned: "muted",
  "Technical Review": "info", "Security Review": "info", "Owner Approval": "info", "In Progress": "info",
  Investigating: "info", Medium: "info", New: "info", P3: "info",
  "Changes Requested": "warn", Pending: "warn", High: "warn", Escalated: "warn", P2: "warn", Restricted: "warn",
  "To be confirmed": "warn", Simulated: "info",
  Rejected: "crit", Critical: "crit", Denied: "crit", Disabled: "crit", P1: "crit", "SOC Restricted": "crit",
};

export function toneFor(status: string): Tone {
  return STATUS_TONE[status] ?? "muted";
}

export function Pill({ tone, children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium",
        TONES[tone ?? "muted"],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function StatusPill({ status, className }: { status: string; className?: string }) {
  return (
    <Pill tone={toneFor(status)} {...(className ? { className } : {})}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {status}
    </Pill>
  );
}

/** Marks anything that is synthetic or simulated in the prototype. */
export function SimBadge({ label = "Simulated" }: { label?: string }) {
  return (
    <span className="inline-flex items-center rounded-md border border-dashed border-brand-blue/50 bg-brand-blue/5 px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide text-info-fg">
      {label}
    </span>
  );
}
