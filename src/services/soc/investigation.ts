/** Simulated alert-to-playbook matching and investigation summary (no production actions). */
import { isApprovedKnowledgeFor } from "@/auth/permissions";
import type { Article, Role, SecurityAlert } from "@/types";

export interface Investigation {
  playbook: Article | null;
  related: Article[];
  summary: string;
  checks: string[];
}

export function buildInvestigation(alert: SecurityAlert, articles: Article[], role: Role): Investigation {
  const visible = (id: string) => {
    const a = articles.find((x) => x.id === id);
    return a && isApprovedKnowledgeFor(role, a) ? a : null;
  };
  const playbook = alert.playbookId ? visible(alert.playbookId) : null;
  const related = alert.relatedArticleIds.map(visible).filter((a): a is Article => !!a);

  if (!playbook) {
    return {
      playbook: null,
      related,
      checks: [],
      summary:
        "No approved playbook found for this detection rule. No investigation steps are proposed. Request analyst review and consider submitting a new playbook draft.",
    };
  }
  return {
    playbook,
    related,
    checks: playbook.procedure,
    summary: `${alert.source} raised a ${alert.severity.toLowerCase()} severity ${alert.kind} alert on ${alert.asset} ("${alert.rule}"). The rule maps to approved playbook ${playbook.id}. The checks below are taken from that playbook for the analyst to verify; nothing has been executed.`,
  };
}

export function draftTicketFromAlert(alert: SecurityAlert, inv: Investigation) {
  return {
    title: `[${alert.source}] ${alert.rule} on ${alert.asset}`,
    priority: alert.severity === "Critical" ? "P1" : alert.severity === "High" ? "P2" : alert.severity === "Medium" ? "P3" : "P4",
    description: [
      `Source alert: ${alert.id} (${alert.source}), severity ${alert.severity}.`,
      `Affected asset: ${alert.asset}.`,
      inv.playbook ? `Approved playbook: ${inv.playbook.id} ${inv.playbook.title}.` : "No approved playbook matched.",
      "Draft prepared by the simulated assistant and reviewed by an analyst before creation.",
    ].join("\n"),
  };
}
