/** Fixed "now" so the synthetic data and server/client rendering stay consistent. */
export const DEMO_NOW = "2026-12-18T09:00:00Z";
const NOW_MS = Date.parse(DEMO_NOW);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function offset(days: number, hours = 0): string {
  return new Date(NOW_MS + days * 86_400_000 + hours * 3_600_000).toISOString();
}

let tick = 0;
/** Timestamp for events created during the demo (monotonic, just after DEMO_NOW). */
export function nowIso(): string {
  tick += 1;
  return new Date(NOW_MS + tick * 1000).toISOString();
}

const pad = (n: number) => String(n).padStart(2, "0");

export function fmtDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()] ?? ""} ${d.getUTCFullYear()}`;
}

export function fmtDateTime(iso: string): string {
  const d = new Date(iso);
  return `${fmtDate(iso)}, ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

export function daysUntil(iso: string): number {
  return Math.round((Date.parse(iso) - NOW_MS) / 86_400_000);
}

export function relTime(iso: string): string {
  const diff = Date.parse(iso) - NOW_MS;
  const abs = Math.abs(diff);
  const unit =
    abs < 3_600_000
      ? `${Math.max(1, Math.round(abs / 60_000))}m`
      : abs < 86_400_000
        ? `${Math.round(abs / 3_600_000)}h`
        : `${Math.round(abs / 86_400_000)}d`;
  if (abs < 60_000) return "just now";
  return diff < 0 ? `${unit} ago` : `in ${unit}`;
}

export function initials(name: string): string {
  return name
    .split(" ")
    .map((p) => p.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
