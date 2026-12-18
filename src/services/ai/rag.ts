/**
 * Simulated Retrieval-Augmented Generation.
 *
 * Mirrors the intended production flow (Python API → Azure AI Search with security
 * filters → Azure OpenAI) using keyword retrieval over the synthetic articles:
 *   1. permission filter BEFORE retrieval (only published + cleared articles),
 *   2. retrieve and rank,
 *   3. compose an answer strictly from the retrieved article text, with citations,
 *   4. say so when no approved knowledge is found — never invent a procedure,
 *   5. refuse requests to execute actions.
 */
import { isApprovedKnowledgeFor } from "@/auth/permissions";
import type { Article, Role } from "@/types";

const STOP = new Set(
  "a an the i me my we do does how what when which who is are be to for of on in with and or should follow step steps show relevant documentation issue issues becomes become approved procedure please can you about tell there it this that need help if why troubleshoot fix problem".split(
    " ",
  ),
);

function norm(word: string): string {
  const w = word.toLowerCase().replace(/[^a-z0-9]/g, "");
  return w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w;
}

export function tokenize(text: string): string[] {
  return text
    .split(/\s+/)
    .map(norm)
    .filter((w) => w.length > 1 && !STOP.has(w));
}

function matches(a: string, b: string): boolean {
  if (a === b) return true;
  return Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a));
}

export function scoreArticle(tokens: string[], article: Article): number {
  const title = tokenize(article.title);
  const tags = article.tags.map(norm);
  const system = tokenize(article.affectedSystem);
  const body = tokenize(`${article.description} ${article.symptoms}`);
  let score = 0;
  for (const t of tokens) {
    if (tags.some((x) => matches(t, x))) score += 3;
    if (title.some((x) => matches(t, x))) score += 3;
    if (system.some((x) => matches(t, x))) score += 2;
    if (body.some((x) => matches(t, x))) score += 1;
  }
  return score;
}

const ACTION_REQUEST =
  /^(please\s+)?(restart|reboot|lock|unlock|disable|enable|block|unblock|shut ?down|execute|run|delete|modify|change|reset|kill|stop|start)\b/i;

export interface AssistantAnswer {
  kind: "answer" | "no_match" | "refused";
  intro: string;
  steps: string[];
  escalation: string;
  sources: { id: string; title: string; version: string }[];
  recommendations: { id: string; title: string }[];
  followUps: string[];
  restrictedHidden: boolean;
}

const MIN_SCORE = 5;

export function answerQuestion(question: string, articles: Article[], role: Role): AssistantAnswer {
  const empty = { steps: [], escalation: "", sources: [], recommendations: [], restrictedHidden: false };

  if (ACTION_REQUEST.test(question.trim())) {
    return {
      ...empty,
      kind: "refused",
      intro:
        "I can't carry out actions. This assistant is read-only: it cannot restart the ATS, change firewalls, lock or unlock accounts, or run privileged commands. I can show you the approved procedure so an authorised engineer can act under the normal change and approval process.",
      followUps: ["What is the approved incident escalation procedure?", "How do I troubleshoot ATS login failures?"],
    };
  }

  const tokens = tokenize(question);
  const rank = (pool: Article[]) =>
    pool
      .map((a) => ({ a, s: scoreArticle(tokens, a) }))
      .filter((x) => x.s >= MIN_SCORE)
      .sort((x, y) => y.s - x.s);

  // Permission filter happens before retrieval.
  const permitted = articles.filter((a) => isApprovedKnowledgeFor(role, a));
  const hits = rank(permitted);
  const hiddenHits = rank(
    articles.filter((a) => a.status === "Published" && !isApprovedKnowledgeFor(role, a)),
  );
  const restrictedHidden = hiddenHits.length > 0;

  const top = hits[0];
  if (!top) {
    return {
      ...empty,
      kind: "no_match",
      restrictedHidden,
      intro: restrictedHidden
        ? "I couldn't find approved knowledge that your role is authorised to view for this question. Related guidance may exist in a restricted library; request access from the Knowledge Manager or contact the owning team."
        : "I couldn't find an approved knowledge article that answers this. I won't guess at an internal procedure. Please raise it with the service desk, or submit a knowledge request so an owner can document it.",
      followUps: ["What is the approved incident escalation procedure?"],
    };
  }

  const best = top.a;
  const cited = hits.slice(0, 3).map((h) => h.a);
  const citedIds = new Set(cited.map((a) => a.id));
  const recommendations = best.relatedIds
    .map((id) => permitted.find((a) => a.id === id))
    .filter((a): a is Article => !!a && !citedIds.has(a.id))
    .map((a) => ({ id: a.id, title: a.title }));

  return {
    kind: "answer",
    intro: `Based on the approved article ${best.id} "${best.title}" (v${best.version}, owner: ${best.owner}), follow this sequence:`,
    steps: best.procedure,
    escalation: best.escalation,
    sources: cited.map((a) => ({ id: a.id, title: a.title, version: a.version })),
    recommendations,
    restrictedHidden,
    followUps: [
      `When should I escalate a ${best.affectedSystem} issue?`,
      "What is the approved incident escalation procedure?",
      `Show me other articles about ${best.category.toLowerCase()}.`,
    ],
  };
}

export function answerToText(a: AssistantAnswer): string {
  const lines = [a.intro];
  a.steps.forEach((s, i) => lines.push(`${i + 1}. ${s}`));
  if (a.escalation) lines.push(`Escalation: ${a.escalation}`);
  if (a.sources.length) lines.push(`Sources: ${a.sources.map((s) => s.id).join(", ")}`);
  return lines.join("\n");
}

/** The approved articles an answer cites, re-checked against the role, as the only text a language model may draw on. */
export function groundingFor(answer: AssistantAnswer, articles: Article[], role: Role) {
  if (answer.kind !== "answer") return [];
  return answer.sources
    .map((s) => articles.find((a) => a.id === s.id))
    .filter((a): a is Article => !!a && isApprovedKnowledgeFor(role, a))
    .map((a) => ({
      id: a.id,
      title: a.title,
      version: a.version,
      description: a.description,
      procedure: a.procedure,
      escalation: a.escalation,
    }));
}

/** A model may reword an answer; what was retrieved, cited and hidden stays as the permission-checked retrieval decided. */
export function applyDraft(
  answer: AssistantAnswer,
  draft: { intro: string; steps: string[]; escalation: string } | null,
): AssistantAnswer {
  if (!draft || answer.kind !== "answer" || !draft.intro.trim()) return answer;
  return {
    ...answer,
    intro: draft.intro,
    steps: draft.steps.length > 0 ? draft.steps : answer.steps,
    escalation: draft.escalation || answer.escalation,
  };
}
