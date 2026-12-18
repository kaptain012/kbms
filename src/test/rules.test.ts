import { describe, expect, it } from "vitest";

import { can, hasClearance, isApprovedKnowledgeFor } from "@/auth/permissions";
import { nextStatusOnApprove, reviewCheck } from "@/lib/workflow";
import { seedArticles } from "@/mocks/articles";
import { answerQuestion, applyDraft, groundingFor } from "@/services/ai/rag";
import { buildInvestigation } from "@/services/soc/investigation";
import { seedAlerts } from "@/mocks/alerts";
import { useAppStore } from "@/store/app-store";

describe("approval workflow", () => {
  it("sends restricted articles through security review, internal ones straight to owner approval", () => {
    expect(nextStatusOnApprove({ status: "Technical Review", classification: "Restricted" })).toBe("Security Review");
    expect(nextStatusOnApprove({ status: "Technical Review", classification: "Internal" })).toBe("Owner Approval");
    expect(nextStatusOnApprove({ status: "Owner Approval", classification: "Restricted" })).toBe("Approved");
  });

  it("stops an author approving their own restricted article", () => {
    const user = { id: "u-km", role: "System Administrator" as const };
    const own = reviewCheck(user, { status: "Technical Review", classification: "Restricted", authorId: "u-km" });
    const other = reviewCheck(user, { status: "Technical Review", classification: "Restricted", authorId: "u-bo" });
    expect(own.allowed).toBe(false);
    expect(own.reason).toMatch(/segregation of duties/i);
    expect(other.allowed).toBe(true);
  });

  it("only lets roles with the stage permission review", () => {
    const check = reviewCheck({ id: "u-x", role: "Knowledge Contributor" }, { status: "Security Review", classification: "Restricted", authorId: "u-bo" });
    expect(check.allowed).toBe(false);
  });
});

describe("access to knowledge", () => {
  it("keeps SOC restricted articles from contributors and unpublished articles from everyone", () => {
    expect(hasClearance("Knowledge Contributor", "SOC Restricted")).toBe(false);
    expect(hasClearance("SOC Analyst", "SOC Restricted")).toBe(true);
    const draft = seedArticles.find((a) => a.status !== "Published");
    expect(draft).toBeDefined();
    if (draft) expect(isApprovedKnowledgeFor("System Administrator", draft)).toBe(false);
    expect(can("Read-only Auditor", "incident.manage")).toBe(false);
  });
});

describe("assistant", () => {
  it("answers from an approved article and cites it", () => {
    const a = answerQuestion("How do I troubleshoot ATS login failures?", seedArticles, "Systems Administrator");
    expect(a.kind).toBe("answer");
    expect(a.sources[0]?.id).toBe("KB-ATS-001");
    expect(a.steps.length).toBeGreaterThan(0);
  });

  it("refuses to carry out actions", () => {
    const a = answerQuestion("Restart the ATS gateway", seedArticles, "System Administrator");
    expect(a.kind).toBe("refused");
    expect(a.steps).toEqual([]);
  });

  it("does not invent a procedure when nothing approved matches", () => {
    const a = answerQuestion("How do I configure the canteen coffee machine?", seedArticles, "System Administrator");
    expect(a.kind).toBe("no_match");
    expect(a.sources).toEqual([]);
  });

  it("never cites an article the role is not cleared for", () => {
    const q = "How do I respond to repeated authentication failure alerts?";
    const contributor = answerQuestion(q, seedArticles, "Knowledge Contributor");
    expect(contributor.sources.map((s) => s.id)).not.toContain("KB-SOC-003");
    expect(contributor.restrictedHidden).toBe(true);
    const analyst = answerQuestion(q, seedArticles, "SOC Analyst");
    expect(analyst.sources.map((s) => s.id)).toContain("KB-SOC-003");
  });
});

describe("assistant with a language model", () => {
  const draft = { intro: "Reworded.", steps: ["Reworded step"], escalation: "" };

  it("keeps the retrieved citations when a model rewords the answer", () => {
    const a = answerQuestion("How do I troubleshoot ATS login failures?", seedArticles, "Systems Administrator");
    const b = applyDraft(a, draft);
    expect(b.intro).toBe("Reworded.");
    expect(b.sources).toEqual(a.sources);
    expect(b.escalation).toBe(a.escalation);
  });

  it("never lets a model turn a refusal or a not-found reply into an answer", () => {
    const refused = answerQuestion("Restart the ATS gateway", seedArticles, "System Administrator");
    expect(applyDraft(refused, draft)).toEqual(refused);
    expect(groundingFor(refused, seedArticles, "System Administrator")).toEqual([]);
    const none = answerQuestion("How do I configure the canteen coffee machine?", seedArticles, "System Administrator");
    expect(applyDraft(none, draft).kind).toBe("no_match");
  });

  it("sends a model only articles the role is cleared for", () => {
    const q = "How do I respond to repeated authentication failure alerts?";
    const a = answerQuestion(q, seedArticles, "Knowledge Contributor");
    expect(groundingFor(a, seedArticles, "Knowledge Contributor").map((x) => x.id)).not.toContain("KB-SOC-003");
  });
});

describe("SOC and incidents", () => {
  it("proposes no checks when an alert has no approved playbook", () => {
    const alert = seedAlerts.find((a) => a.playbookId === null);
    expect(alert).toBeDefined();
    if (alert) expect(buildInvestigation(alert, seedArticles, "SOC Analyst").checks).toEqual([]);
  });

  it("creates a ticket from an alert only for roles that may draft tickets, and only once", () => {
    const store = useAppStore.getState();
    store.setRole("Read-only Auditor");
    const draft = { title: "Test ticket from alert", description: "Synthetic", priority: "P2" as const };
    expect(useAppStore.getState().createTicketFromAlert("WAZ-1042", draft).ok).toBe(false);
    store.setRole("SOC Analyst");
    const created = useAppStore.getState().createTicketFromAlert("WAZ-1042", draft);
    expect(created.ok).toBe(true);
    expect(useAppStore.getState().alerts.find((a) => a.id === "WAZ-1042")?.ticketId).toBe(created.id);
    expect(useAppStore.getState().createTicketFromAlert("WAZ-1042", draft).ok).toBe(false);
  });

  it("requires a documented resolution before an incident is resolved", () => {
    useAppStore.getState().setRole("IT Support Associate");
    expect(useAppStore.getState().resolveIncident("INC-10420", "done").ok).toBe(false);
    expect(useAppStore.getState().resolveIncident("INC-10420", "Router firmware updated following KB-NET-004.").ok).toBe(true);
    expect(useAppStore.getState().incidents.find((i) => i.id === "INC-10420")?.status).toBe("Resolved");
  });
});
