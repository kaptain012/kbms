import { can, type Permission } from "@/auth/permissions";
import type { Article, ArticleStatus, Role } from "@/types";

export const LIFECYCLE: ArticleStatus[] = [
  "Draft",
  "Technical Review",
  "Security Review",
  "Owner Approval",
  "Approved",
  "Published",
  "Archived",
];

export const REVIEW_STAGES: ArticleStatus[] = [
  "Technical Review",
  "Security Review",
  "Owner Approval",
];

const STAGE_PERMISSION: Partial<Record<ArticleStatus, Permission>> = {
  "Technical Review": "review.technical",
  "Security Review": "review.security",
  "Owner Approval": "review.owner",
};

/** Security review is required for anything above Internal classification. */
export function requiresSecurityReview(article: Pick<Article, "classification">): boolean {
  return article.classification !== "Internal";
}

export function nextStatusOnApprove(
  article: Pick<Article, "status" | "classification">,
): ArticleStatus | null {
  switch (article.status) {
    case "Technical Review":
      return requiresSecurityReview(article) ? "Security Review" : "Owner Approval";
    case "Security Review":
      return "Owner Approval";
    case "Owner Approval":
      return "Approved";
    default:
      return null;
  }
}

export interface ReviewCheck {
  allowed: boolean;
  reason: string;
}

/**
 * Can this user act as reviewer on the article's current stage?
 * Segregation of duties: a contributor cannot approve their own restricted article.
 */
export function reviewCheck(
  user: { id: string; role: Role },
  article: Pick<Article, "status" | "classification" | "authorId">,
): ReviewCheck {
  const permission = STAGE_PERMISSION[article.status];
  if (!permission) return { allowed: false, reason: "This article is not awaiting review." };
  if (!can(user.role, permission)) {
    return {
      allowed: false,
      reason: `The ${user.role} role cannot perform ${article.status.toLowerCase()}.`,
    };
  }
  if (article.authorId === user.id && article.classification !== "Internal") {
    return {
      allowed: false,
      reason:
        "Segregation of duties: you authored this restricted article, so another reviewer must approve it.",
    };
  }
  return { allowed: true, reason: "" };
}

export function canEditArticle(
  user: { id: string; role: Role },
  article: Pick<Article, "status" | "authorId">,
): boolean {
  const editable =
    article.status === "Draft" ||
    article.status === "Changes Requested" ||
    article.status === "Rejected";
  if (!editable) return false;
  return (
    (article.authorId === user.id && can(user.role, "article.create")) ||
    can(user.role, "article.publish")
  );
}
