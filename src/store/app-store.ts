/**
 * In-app mock backend. Holds the synthetic data and every state change made during a
 * demonstration (resets on reload). Each action writes an audit entry, mirroring what
 * the FastAPI backend would record.
 */
import { create } from "zustand";

import { can } from "@/auth/permissions";
import { DEMO_USER } from "@/config/app";
import { nowIso, offset } from "@/lib/format";
import { canEditArticle, nextStatusOnApprove, reviewCheck } from "@/lib/workflow";
import { seedAlerts } from "@/mocks/alerts";
import { seedArticles } from "@/mocks/articles";
import { seedAuditLogs, seedIntegrations, seedNotifications } from "@/mocks/admin";
import { seedIncidents } from "@/mocks/incidents";
import { seedUsers } from "@/mocks/users";
import {
  CATEGORIES,
  type AlertStatus,
  type AppNotification,
  type Article,
  type ArticleInput,
  type ArticleStatus,
  type AuditLog,
  type DemoUser,
  type Incident,
  type IncidentStatus,
  type Integration,
  type Priority,
  type Role,
  type SecurityAlert,
} from "@/types";

export interface Result {
  ok: boolean;
  message: string;
}

export interface Settings {
  requireMfa: boolean;
  sessionTimeoutMinutes: number;
  defaultReviewMonths: number;
  aiCitationsRequired: boolean;
  notifyApprovals: boolean;
  notifyReviewDue: boolean;
  notifyCriticalAlerts: boolean;
  notifySlaBreach: boolean;
}

export type Decision = "approve" | "changes" | "reject";

interface AppState {
  role: Role;
  articles: Article[];
  incidents: Incident[];
  alerts: SecurityAlert[];
  notifications: AppNotification[];
  auditLogs: AuditLog[];
  users: DemoUser[];
  categories: string[];
  integrations: Integration[];
  settings: Settings;

  setRole: (role: Role) => void;
  saveArticle: (input: ArticleInput, id?: string) => Result & { id: string };
  submitForReview: (id: string) => Result;
  decide: (id: string, decision: Decision, comment: string) => Result;
  publishArticle: (id: string) => Result;
  archiveArticle: (id: string) => Result;
  scheduleReview: (id: string, date: string) => Result;
  reviseArticle: (id: string) => Result;
  rateArticle: (id: string, helpful: boolean) => void;
  recordView: (id: string) => void;

  setAlertStatus: (id: string, status: AlertStatus) => void;
  createTicketFromAlert: (alertId: string, draft: { title: string; description: string; priority: Priority }) => Result & { id: string };

  createIncident: (input: { title: string; description: string; service: string; priority: Priority; relatedArticleIds: string[] }) => Result & { id: string };
  updateIncident: (id: string, patch: { status?: IncidentStatus; assignee?: string; priority?: Priority }) => Result;
  escalateIncident: (id: string, to: string, reason: string) => Result;
  resolveIncident: (id: string, resolution: string) => Result;

  setUserRole: (id: string, role: Role) => Result;
  toggleUser: (id: string) => Result;
  addCategory: (name: string) => Result;
  toggleIntegration: (id: string) => Result;
  updateSettings: (patch: Partial<Settings>) => Result;

  markAllRead: () => void;
  audit: (action: string, target: string, outcome?: "Success" | "Denied") => void;
}

const PREFIX: Record<string, string> = {
  "IT Support": "IT",
  Infrastructure: "INF",
  "Network Operations": "NET",
  "Trading Systems": "ATS",
  "Market Surveillance": "MSV",
  "Clearing and Depository Systems": "CDS",
  Cybersecurity: "SOC",
  "Business Continuity": "BCP",
  "Disaster Recovery": "DR",
};

const denied = (message: string): Result => ({ ok: false, message });
const ok = (message: string): Result => ({ ok: true, message });

export const useAppStore = create<AppState>((set, get) => {
  const me = () => ({ id: DEMO_USER.id, name: DEMO_USER.name, role: get().role });

  const audit = (action: string, target: string, outcome: "Success" | "Denied" = "Success") =>
    set((s) => ({
      auditLogs: [
        {
          id: `AUD-${String(s.auditLogs.length + 1).padStart(4, "0")}`,
          at: nowIso(),
          actor: DEMO_USER.name,
          role: s.role,
          action,
          target,
          outcome,
        },
        ...s.auditLogs,
      ],
    }));

  const notify = (title: string, body: string, tone: AppNotification["tone"] = "info") =>
    set((s) => ({
      notifications: [
        { id: `n${s.notifications.length + 1}-${title.length}`, at: nowIso(), title, body, read: false, tone },
        ...s.notifications,
      ],
    }));

  const patchArticle = (id: string, fn: (a: Article) => Article) =>
    set((s) => ({ articles: s.articles.map((a) => (a.id === id ? fn(a) : a)) }));

  const transition = (id: string, toStatus: ArticleStatus, action: string, comment = "") =>
    patchArticle(id, (a) => ({
      ...a,
      status: toStatus,
      lastUpdated: nowIso(),
      history: [
        ...a.history,
        { id: `${a.id}-h${a.history.length + 1}`, at: nowIso(), actor: DEMO_USER.name, actorRole: get().role, action, toStatus, comment },
      ],
    }));

  const find = (id: string) => get().articles.find((a) => a.id === id);

  const refuse = (action: string, target: string, message: string): Result => {
    audit(`${action} blocked`, target, "Denied");
    return denied(message);
  };

  return {
    role: "System Administrator",
    articles: seedArticles,
    incidents: seedIncidents,
    alerts: seedAlerts,
    notifications: seedNotifications,
    auditLogs: seedAuditLogs,
    users: seedUsers,
    categories: [...CATEGORIES],
    integrations: seedIntegrations,
    settings: {
      requireMfa: true,
      sessionTimeoutMinutes: 30,
      defaultReviewMonths: 6,
      aiCitationsRequired: true,
      notifyApprovals: true,
      notifyReviewDue: true,
      notifyCriticalAlerts: true,
      notifySlaBreach: true,
    },
    audit,

    setRole: (role) => {
      set((s) => ({ role, users: s.users.map((u) => (u.id === DEMO_USER.id ? { ...u, role } : u)) }));
      audit("Switched demo role (simulated)", role);
    },

    saveArticle: (input, id) => {
      const user = me();
      if (id) {
        const existing = find(id);
        if (!existing) return { ...denied("Article not found."), id };
        if (!canEditArticle(user, existing))
          return { ...refuse("Edit article", id, "You cannot edit this article in its current state."), id };
        patchArticle(id, (a) => ({ ...a, ...input, affectedSystem: input.affectedSystem, lastUpdated: nowIso() }));
        audit("Edited draft", id);
        return { ...ok("Draft saved."), id };
      }
      if (!can(user.role, "article.create"))
        return { ...refuse("Create article", "New article", `The ${user.role} role cannot create articles.`), id: "" };
      const prefix = PREFIX[input.category] ?? "KB";
      const seq = get().articles.filter((a) => a.id.startsWith(`KB-${prefix}-`)).length + 31;
      const newId = `KB-${prefix}-${String(seq).padStart(3, "0")}`;
      const article: Article = {
        ...input,
        id: newId,
        authorId: user.id,
        author: user.name,
        version: "0.1",
        lastUpdated: nowIso(),
        reviewDue: offset(get().settings.defaultReviewMonths * 30),
        status: "Draft",
        attachments: [],
        versions: [{ version: "0.1", date: nowIso(), author: user.name, summary: "Draft created" }],
        history: [],
        relatedIds: [],
        helpful: 0,
        notHelpful: 0,
        views: 0,
      };
      set((s) => ({ articles: [article, ...s.articles] }));
      audit("Created draft", newId);
      return { ...ok(`Draft ${newId} created.`), id: newId };
    },

    submitForReview: (id) => {
      const a = find(id);
      if (!a) return denied("Article not found.");
      if (!canEditArticle(me(), a)) return refuse("Submit for review", id, "Only the author can submit this draft.");
      transition(id, "Technical Review", "Submitted for review");
      audit("Submitted article for review", id);
      notify("Submitted for technical review", `${id} ${a.title}`, "info");
      return ok(`${id} submitted for technical review.`);
    },

    decide: (id, decision, comment) => {
      const a = find(id);
      if (!a) return denied("Article not found.");
      const check = reviewCheck(me(), a);
      if (!check.allowed) return refuse(`Review (${decision})`, id, check.reason);
      if (decision !== "approve" && comment.trim().length < 5)
        return denied("Add a comment explaining what needs to change.");
      if (decision === "approve") {
        const next = nextStatusOnApprove(a);
        if (!next) return denied("This article is not awaiting review.");
        transition(id, next, `${a.status} approved`, comment.trim());
        audit(`${a.status} approved`, id);
        notify(next === "Approved" ? "Ready to publish" : `Moved to ${next.toLowerCase()}`, `${id} ${a.title}`, "ok");
        return ok(next === "Approved" ? `${id} approved and ready to publish.` : `${id} moved to ${next}.`);
      }
      const to: ArticleStatus = decision === "changes" ? "Changes Requested" : "Rejected";
      transition(id, to, decision === "changes" ? "Changes requested" : "Rejected", comment.trim());
      audit(decision === "changes" ? "Requested changes" : "Rejected article", id);
      notify(to, `${id} returned to ${a.author} with reviewer comments.`, "warn");
      return ok(`${id} returned to the author.`);
    },

    publishArticle: (id) => {
      const a = find(id);
      if (!a) return denied("Article not found.");
      if (!can(get().role, "article.publish")) return refuse("Publish", id, `The ${get().role} role cannot publish articles.`);
      if (a.status !== "Approved") return denied("Only fully approved articles can be published.");
      const [major] = a.version.split(".");
      const version = `${Number(major ?? 0) + 1}.0`;
      transition(id, "Published", "Published");
      patchArticle(id, (x) => ({
        ...x,
        version,
        versions: [{ version, date: nowIso(), author: DEMO_USER.name, summary: "Approved and published" }, ...x.versions],
      }));
      audit("Published article", id);
      notify("Article published", `${id} ${a.title} is now in the library (v${version}).`, "ok");
      return ok(`${id} published as v${version}.`);
    },

    archiveArticle: (id) => {
      const a = find(id);
      if (!a) return denied("Article not found.");
      if (!can(get().role, "article.publish")) return refuse("Archive", id, `The ${get().role} role cannot archive articles.`);
      transition(id, "Archived", "Archived");
      audit("Archived article", id);
      notify("Article archived", `${id} removed from the library; history retained.`, "info");
      return ok(`${id} archived.`);
    },

    scheduleReview: (id, date) => {
      if (!can(get().role, "article.publish")) return refuse("Schedule review", id, `The ${get().role} role cannot schedule reviews.`);
      patchArticle(id, (a) => ({ ...a, reviewDue: new Date(`${date}T00:00:00Z`).toISOString() }));
      audit("Scheduled periodic review", id);
      return ok("Review date updated.");
    },

    reviseArticle: (id) => {
      const a = find(id);
      if (!a) return denied("Article not found.");
      if (!can(get().role, "article.publish") && a.authorId !== DEMO_USER.id)
        return refuse("Start revision", id, "Only the author or a Knowledge Manager can start a revision.");
      transition(id, "Draft", "Revision started");
      audit("Started revision", id);
      return ok(`${id} moved back to draft for revision.`);
    },

    rateArticle: (id, helpful) => {
      patchArticle(id, (a) => (helpful ? { ...a, helpful: a.helpful + 1 } : { ...a, notHelpful: a.notHelpful + 1 }));
      audit(`Article feedback: ${helpful ? "helpful" : "not helpful"}`, id);
    },

    recordView: (id) => patchArticle(id, (a) => ({ ...a, views: a.views + 1 })),

    setAlertStatus: (id, status) => {
      if (!can(get().role, "soc.investigate")) {
        audit("Update alert blocked", id, "Denied");
        return;
      }
      set((s) => ({
        alerts: s.alerts.map((a) =>
          a.id === id ? { ...a, status, analyst: a.analyst === "Unassigned" ? DEMO_USER.name : a.analyst } : a,
        ),
      }));
      audit(`Alert status set to ${status}`, id);
    },

    createTicketFromAlert: (alertId, draft) => {
      if (!can(get().role, "ticket.draft"))
        return { ...refuse("Create ITSM ticket", alertId, `The ${get().role} role cannot draft tickets.`), id: "" };
      const alert = get().alerts.find((a) => a.id === alertId);
      if (!alert) return { ...denied("Alert not found."), id: "" };
      if (alert.ticketId) return { ...denied(`Ticket ${alert.ticketId} already exists for this alert.`), id: alert.ticketId };
      const max = Math.max(...get().incidents.map((i) => Number(i.id.replace("INC-", ""))));
      const id = `INC-${max + 1}`;
      const sla: Record<Priority, number> = { P1: 1, P2: 4, P3: 8, P4: 24 };
      const at = nowIso();
      const incident: Incident = {
        id,
        title: draft.title,
        description: draft.description,
        service: "Endpoint",
        type: "Endpoint security alerts",
        priority: draft.priority,
        status: "New",
        assignee: DEMO_USER.name,
        reporter: "SOC",
        department: "Risk & Compliance",
        openedAt: at,
        slaDueAt: new Date(Date.parse(at) + sla[draft.priority] * 3_600_000).toISOString(),
        resolvedAt: null,
        relatedArticleIds: [alert.playbookId, ...alert.relatedArticleIds].filter((x): x is string => !!x),
        history: [{ at, actor: DEMO_USER.name, text: `Ticket drafted from ${alertId} and approved by analyst (human approval).` }],
        resolution: "",
        sourceAlertId: alertId,
        escalatedTo: null,
      };
      set((s) => ({
        incidents: [incident, ...s.incidents],
        alerts: s.alerts.map((a) => (a.id === alertId ? { ...a, ticketId: id, status: "Escalated", analyst: DEMO_USER.name } : a)),
      }));
      audit("Approved ITSM ticket draft (simulated create)", id);
      notify("ITSM ticket created", `${id} created from ${alertId} after analyst approval.`, "ok");
      return { ...ok(`${id} created from ${alertId}.`), id };
    },

    createIncident: (input) => {
      if (!can(get().role, "incident.manage"))
        return { ...refuse("Log incident", "New incident", `The ${get().role} role has read-only access to incidents.`), id: "" };
      if (input.title.trim().length < 5) return { ...denied("Enter a short title for the incident."), id: "" };
      const max = Math.max(...get().incidents.map((i) => Number(i.id.replace("INC-", ""))));
      const id = `INC-${max + 1}`;
      const sla: Record<Priority, number> = { P1: 1, P2: 4, P3: 8, P4: 24 };
      const at = nowIso();
      const incident: Incident = {
        id,
        title: input.title.trim(),
        description: input.description.trim(),
        service: input.service,
        type: "Service desk request",
        priority: input.priority,
        status: "New",
        assignee: "Unassigned",
        reporter: DEMO_USER.name,
        department: "IT Operations",
        openedAt: at,
        slaDueAt: new Date(Date.parse(at) + sla[input.priority] * 3_600_000).toISOString(),
        resolvedAt: null,
        relatedArticleIds: input.relatedArticleIds,
        history: [{ at, actor: DEMO_USER.name, text: `Incident logged and classified as ${input.priority}.` }],
        resolution: "",
        sourceAlertId: null,
        escalatedTo: null,
      };
      set((s) => ({ incidents: [incident, ...s.incidents] }));
      audit("Logged incident (simulated ITSM)", id);
      notify("Incident logged", `${id} ${incident.title}`, "info");
      return { ...ok(`${id} logged.`), id };
    },

    updateIncident: (id, patch) => {
      if (!can(get().role, "incident.manage")) return refuse("Update incident", id, `The ${get().role} role has read-only access to incidents.`);
      const text = Object.entries(patch)
        .map(([k, v]) => `${k} set to ${String(v)}`)
        .join("; ");
      set((s) => ({
        incidents: s.incidents.map((i) =>
          i.id === id ? { ...i, ...patch, history: [...i.history, { at: nowIso(), actor: DEMO_USER.name, text }] } : i,
        ),
      }));
      audit(`Incident updated: ${text}`, id);
      return ok("Incident updated.");
    },

    escalateIncident: (id, to, reason) => {
      if (!can(get().role, "incident.manage")) return refuse("Escalate incident", id, `The ${get().role} role cannot escalate incidents.`);
      set((s) => ({
        incidents: s.incidents.map((i) =>
          i.id === id
            ? { ...i, status: "Escalated", escalatedTo: to, history: [...i.history, { at: nowIso(), actor: DEMO_USER.name, text: `Escalated to ${to}. ${reason}` }] }
            : i,
        ),
      }));
      audit(`Incident escalated to ${to}`, id);
      notify("Incident escalated", `${id} escalated to ${to}.`, "warn");
      return ok(`${id} escalated to ${to}.`);
    },

    resolveIncident: (id, resolution) => {
      if (!can(get().role, "incident.manage")) return refuse("Resolve incident", id, `The ${get().role} role cannot resolve incidents.`);
      if (resolution.trim().length < 10) return denied("Document the resolution (at least 10 characters) before resolving.");
      const at = nowIso();
      set((s) => ({
        incidents: s.incidents.map((i) =>
          i.id === id
            ? { ...i, status: "Resolved", resolvedAt: at, resolution: resolution.trim(), history: [...i.history, { at, actor: DEMO_USER.name, text: "Resolved with documented resolution." }] }
            : i,
        ),
      }));
      audit("Incident resolved", id);
      notify("Incident resolved", `${id} resolved and documented.`, "ok");
      return ok(`${id} resolved.`);
    },

    setUserRole: (id, role) => {
      if (!can(get().role, "admin.manage")) return refuse("Change user role", id, "Only a System Administrator can change roles.");
      set((s) => ({ users: s.users.map((u) => (u.id === id ? { ...u, role } : u)) }));
      if (id === DEMO_USER.id) set({ role });
      audit(`Role changed to ${role}`, id);
      return ok("Role updated.");
    },

    toggleUser: (id) => {
      if (!can(get().role, "admin.manage")) return refuse("Change user status", id, "Only a System Administrator can enable or disable users.");
      if (id === DEMO_USER.id) return denied("You cannot disable your own account.");
      set((s) => ({ users: s.users.map((u) => (u.id === id ? { ...u, status: u.status === "Active" ? "Disabled" : "Active" } : u)) }));
      audit("User status changed", id);
      return ok("User status updated.");
    },

    addCategory: (name) => {
      const n = name.trim();
      if (!can(get().role, "admin.manage")) return refuse("Add category", n, "Only a System Administrator can manage categories.");
      if (n.length < 3) return denied("Enter a category name.");
      if (get().categories.some((c) => c.toLowerCase() === n.toLowerCase())) return denied("That category already exists.");
      set((s) => ({ categories: [...s.categories, n] }));
      audit("Added knowledge category", n);
      return ok(`Category "${n}" added.`);
    },

    toggleIntegration: (id) => {
      if (!can(get().role, "admin.manage")) return refuse("Change integration", id, "Only a System Administrator can change integrations.");
      set((s) => ({ integrations: s.integrations.map((i) => (i.id === id ? { ...i, enabled: !i.enabled } : i)) }));
      audit("Integration setting changed (simulated)", id);
      return ok("Integration setting updated (simulated).");
    },

    updateSettings: (patch) => {
      if (!can(get().role, "admin.manage")) return refuse("Change settings", "System settings", "Only a System Administrator can change settings.");
      set((s) => ({ settings: { ...s.settings, ...patch } }));
      audit("System settings changed", Object.keys(patch).join(", "));
      return ok("Settings saved.");
    },

    markAllRead: () => set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })),
  };
});

export function useCurrentUser() {
  const role = useAppStore((s) => s.role);
  return { id: DEMO_USER.id, name: DEMO_USER.name, email: DEMO_USER.email, role };
}
