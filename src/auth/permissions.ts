/**
 * Simulated role-based access control for the prototype.
 *
 * IMPORTANT: this only drives what the demo interface shows. In a real deployment
 * authorization must be enforced by the backend (FastAPI) and the underlying data
 * services (SharePoint groups, Azure AI Search security filters) using Microsoft
 * Entra ID tokens — never by hiding interface elements.
 */
import type { Article, Classification, Role } from "@/types";

export const PERMISSIONS = {
  "knowledge.read": "Read approved knowledge",
  "article.create": "Create and edit own drafts",
  "review.technical": "Perform technical review",
  "review.security": "Perform security review",
  "review.owner": "Give owner approval",
  "article.publish": "Publish, schedule review and archive",
  "assistant.use": "Use the AI knowledge assistant",
  "soc.view": "View SOC dashboard and alerts",
  "soc.investigate": "Investigate alerts",
  "ticket.draft": "Draft ITSM tickets from alerts",
  "incident.view": "View incidents",
  "incident.manage": "Update, assign and escalate incidents",
  "admin.view": "View administration",
  "admin.manage": "Manage users, roles and settings",
  "audit.view": "View audit logs",
} as const;
export type Permission = keyof typeof PERMISSIONS;

const ALL = Object.keys(PERMISSIONS) as Permission[];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  "IT Support Associate": [
    "knowledge.read",
    "article.create",
    "assistant.use",
    "incident.view",
    "incident.manage",
  ],
  "Systems Administrator": [
    "knowledge.read",
    "article.create",
    "review.technical",
    "assistant.use",
    "incident.view",
    "incident.manage",
  ],
  "SOC Analyst": [
    "knowledge.read",
    "article.create",
    "review.security",
    "assistant.use",
    "soc.view",
    "soc.investigate",
    "ticket.draft",
    "incident.view",
    "incident.manage",
  ],
  "Knowledge Contributor": ["knowledge.read", "article.create", "assistant.use"],
  "Knowledge Reviewer": [
    "knowledge.read",
    "article.create",
    "review.technical",
    "assistant.use",
    "incident.view",
  ],
  "Knowledge Manager": [
    "knowledge.read",
    "article.create",
    "review.technical",
    "review.owner",
    "article.publish",
    "assistant.use",
    "incident.view",
    "admin.view",
  ],
  "System Administrator": ALL,
  "Read-only Auditor": ["knowledge.read", "incident.view", "soc.view", "admin.view", "audit.view"],
};

export const ROLE_CLEARANCE: Record<Role, Classification[]> = {
  "IT Support Associate": ["Internal", "Restricted"],
  "Systems Administrator": ["Internal", "Restricted"],
  "SOC Analyst": ["Internal", "Restricted", "SOC Restricted"],
  "Knowledge Contributor": ["Internal"],
  "Knowledge Reviewer": ["Internal", "Restricted"],
  "Knowledge Manager": ["Internal", "Restricted", "SOC Restricted"],
  "System Administrator": ["Internal", "Restricted", "SOC Restricted"],
  "Read-only Auditor": ["Internal", "Restricted"],
};

export function can(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function hasClearance(role: Role, classification: Classification): boolean {
  return ROLE_CLEARANCE[role].includes(classification);
}

/** May this user open the article at all (any lifecycle state)? */
export function canViewArticle(role: Role, userId: string, article: Article): boolean {
  if (!hasClearance(role, article.classification)) return false;
  if (article.status === "Published") return can(role, "knowledge.read");
  if (article.authorId === userId) return true;
  return (
    can(role, "review.technical") ||
    can(role, "review.security") ||
    can(role, "review.owner") ||
    can(role, "article.publish") ||
    can(role, "audit.view")
  );
}

/** Only published articles the user is cleared for count as approved knowledge. */
export function isApprovedKnowledgeFor(role: Role, article: Article): boolean {
  return (
    article.status === "Published" &&
    can(role, "knowledge.read") &&
    hasClearance(role, article.classification)
  );
}
