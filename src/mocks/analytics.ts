/** Deterministic synthetic analytics so charts respond to filters without a backend. */
import { DEMO_NOW } from "@/lib/format";

export const DEPARTMENTS = ["IT Operations", "Trading", "Market Operations", "Finance", "Risk & Compliance"] as const;
export const SERVICES = ["ATS", "Network", "VPN", "Endpoint", "Printing", "Email & Collaboration"] as const;

export interface DailyRow {
  day: number; // days ago (0 = today)
  date: string;
  department: string;
  service: string;
  opened: number;
  resolved: number;
  resolutionHours: number;
  searches: number;
  searchHits: number;
  aiQueries: number;
  views: number;
  created: number;
  updated: number;
  reviewDays: number;
  approved: number;
}

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let cache: DailyRow[] | null = null;

export function getDailyRows(): DailyRow[] {
  if (cache) return cache;
  const rand = mulberry32(20261218);
  const now = Date.parse(DEMO_NOW);
  const rows: DailyRow[] = [];
  for (let day = 89; day >= 0; day--) {
    const d = new Date(now - day * 86_400_000);
    const weekend = d.getUTCDay() === 0 || d.getUTCDay() === 6;
    const date = `${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
    DEPARTMENTS.forEach((department, di) => {
      SERVICES.forEach((service, si) => {
        const load = (weekend ? 0.25 : 1) * (1 + (di === 0 ? 0.6 : 0) + (si < 3 ? 0.5 : 0));
        const opened = Math.round(rand() * 1.6 * load);
        const searches = Math.round((4 + rand() * 9) * load);
        // adoption improves over time
        const hitRate = 0.68 + ((89 - day) / 89) * 0.18 + (rand() - 0.5) * 0.08;
        rows.push({
          day, date, department, service, opened,
          resolved: Math.max(0, opened - (rand() > 0.82 ? 1 : 0)),
          resolutionHours: opened * (2.2 + rand() * 4.5 - ((89 - day) / 89) * 1.2),
          searches,
          searchHits: Math.min(searches, Math.round(searches * hitRate)),
          aiQueries: Math.round((1 + rand() * 4) * load * (0.5 + (89 - day) / 89)),
          views: Math.round((6 + rand() * 14) * load),
          created: rand() > 0.93 ? 1 : 0,
          updated: rand() > 0.88 ? 1 : 0,
          reviewDays: 2 + rand() * 4 - ((89 - day) / 89) * 1.5,
          approved: rand() > 0.9 ? 1 : 0,
        });
      });
    });
  }
  cache = rows;
  return rows;
}

export const TOP_SEARCHES: { term: string; service: string; base: number }[] = [
  { term: "ATS login failure", service: "ATS", base: 142 },
  { term: "VPN not connecting", service: "VPN", base: 121 },
  { term: "Password reset", service: "ATS", base: 98 },
  { term: "Printer queue stuck", service: "Printing", base: 77 },
  { term: "Switch unavailable", service: "Network", base: 64 },
  { term: "Shared mailbox access", service: "Email & Collaboration", base: 51 },
  { term: "Endpoint agent outdated", service: "Endpoint", base: 43 },
];
