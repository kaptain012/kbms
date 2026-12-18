import { Check } from "lucide-react";

import { cn } from "@/lib/utils";
import type { ArticleStatus } from "@/types";

const STEPS: { status: ArticleStatus; label: string; note: string }[] = [
  { status: "Draft", label: "Draft", note: "Author" },
  { status: "Technical Review", label: "Technical review", note: "SME accuracy" },
  { status: "Security Review", label: "Security review", note: "Where required" },
  { status: "Owner Approval", label: "Owner approval", note: "Service owner" },
  { status: "Published", label: "Published", note: "In the library" },
  { status: "Archived", label: "Review / archive", note: "Periodic review" },
];

export function LifecycleStepper({ current, skipSecurity }: { current?: ArticleStatus; skipSecurity?: boolean }) {
  const normalized: ArticleStatus | undefined =
    current === "Approved" ? "Owner Approval" : current === "Changes Requested" || current === "Rejected" ? "Draft" : current;
  const idx = normalized ? STEPS.findIndex((s) => s.status === normalized) : -1;
  return (
    <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
      {STEPS.map((step, i) => {
        const done = idx > i || current === "Approved" && i === idx;
        const active = idx === i && !done;
        const skipped = skipSecurity && step.status === "Security Review";
        return (
          <li
            key={step.status}
            className={cn(
              "relative rounded-xl border px-3 py-2.5",
              active && "border-brand-blue bg-info/10",
              done && "border-ok/40 bg-ok/10",
              skipped && "border-dashed opacity-60",
            )}
          >
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "flex size-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold",
                  done && "border-ok bg-ok text-sidebar-primary-foreground",
                  active && "border-brand-blue bg-brand-blue text-primary-foreground",
                )}
              >
                {done ? <Check className="size-3" /> : i + 1}
              </span>
              <span className="truncate text-sm font-medium">{step.label}</span>
            </div>
            <div className="mt-0.5 pl-7 text-[11px] text-muted-foreground">{skipped ? "Not required (Internal)" : step.note}</div>
          </li>
        );
      })}
    </ol>
  );
}
