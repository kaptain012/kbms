import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Bot, Lock, Send, ShieldCheck, Sparkles, ThumbsDown, ThumbsUp, User } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { ROLE_CLEARANCE } from "@/auth/permissions";
import { AccessDenied } from "@/components/shared/AccessDenied";
import { PageHeader } from "@/components/shared/PageHeader";
import { Panel } from "@/components/shared/Panel";
import { Pill, SimBadge, StatusPill } from "@/components/shared/Pill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePermission } from "@/hooks/use-permission";
import { draftAssistantAnswer } from "@/lib/assistant.functions";
import { cn } from "@/lib/utils";
import { answerQuestion, applyDraft, groundingFor, type AssistantAnswer } from "@/services/ai/rag";
import { useAppStore } from "@/store/app-store";

export const Route = createFileRoute("/assistant")({
  head: () => ({
    meta: [
      { title: "AI Assistant | NSE KBMS" },
      { name: "description", content: "Grounded, permission-aware answers from approved knowledge articles, with source citations." },
      { property: "og:title", content: "AI Assistant | NSE KBMS" },
      { property: "og:description", content: "Grounded, permission-aware answers from approved knowledge articles, with source citations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Assistant,
});

interface Message {
  id: number;
  from: "user" | "assistant";
  text: string;
  answer?: AssistantAnswer;
  byGemini?: boolean;
}

const STARTERS = [
  "How do I troubleshoot ATS login failures?",
  "VPN keeps disconnecting, what should I check?",
  "What is the approved incident escalation procedure?",
  "How do I respond to repeated authentication failure alerts?",
  "Restart the ATS gateway",
  "How do I configure the canteen coffee machine?",
];

const KIND_LABEL: Record<AssistantAnswer["kind"], { label: string; tone: "ok" | "warn" | "crit" }> = {
  answer: { label: "Grounded in approved knowledge", tone: "ok" },
  no_match: { label: "No approved knowledge found", tone: "warn" },
  refused: { label: "Action refused: read-only assistant", tone: "crit" },
};

function AnswerCard({ answer, byGemini, onFeedback }: { answer: AssistantAnswer; byGemini: boolean; onFeedback: (helpful: boolean) => void }) {
  const [rated, setRated] = useState<boolean | null>(null);
  const kind = KIND_LABEL[answer.kind];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Pill tone={kind.tone}>{kind.label}</Pill>
        {byGemini && (
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Sparkles className="size-3.5" /> Written by Gemini from the cited articles
          </span>
        )}
      </div>
      <p className="text-sm leading-relaxed">{answer.intro}</p>
      {answer.steps.length > 0 && (
        <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed marker:font-semibold marker:text-info-fg">
          {answer.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      )}
      {answer.escalation && (
        <div className="rounded-lg border border-warn/40 bg-warn/10 px-3 py-2 text-sm">
          <span className="font-semibold text-warn-fg">Escalation: </span>
          {answer.escalation}
        </div>
      )}
      {answer.restrictedHidden && (
        <p className="flex items-start gap-2 text-xs text-muted-foreground">
          <Lock className="mt-0.5 size-3.5 shrink-0" />
          Some related guidance sits in a restricted library and was left out of this answer for your role.
        </p>
      )}
      {answer.sources.length > 0 && (
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Sources</div>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {answer.sources.map((s) => (
              <Link
                key={s.id}
                to="/knowledge/$articleId"
                params={{ articleId: s.id }}
                className="rounded-lg border bg-background px-2.5 py-1.5 text-xs hover:border-brand-blue/50"
              >
                <span className="font-mono text-info-fg">{s.id}</span> · {s.title} · v{s.version}
              </Link>
            ))}
          </div>
        </div>
      )}
      {answer.recommendations.length > 0 && (
        <div>
          <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Related articles</div>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {answer.recommendations.map((r) => (
              <Link key={r.id} to="/knowledge/$articleId" params={{ articleId: r.id }} className="text-xs text-info-fg hover:underline">
                {r.id} {r.title}
              </Link>
            ))}
          </div>
        </div>
      )}
      <div className="flex items-center gap-2 border-t pt-2 text-xs text-muted-foreground">
        <span>Was this helpful?</span>
        <Button
          variant={rated === true ? "secondary" : "ghost"}
          size="icon"
          className="size-7"
          aria-label="Helpful"
          disabled={rated !== null}
          onClick={() => {
            setRated(true);
            onFeedback(true);
          }}
        >
          <ThumbsUp className="size-3.5" />
        </Button>
        <Button
          variant={rated === false ? "secondary" : "ghost"}
          size="icon"
          className="size-7"
          aria-label="Not helpful"
          disabled={rated !== null}
          onClick={() => {
            setRated(false);
            onFeedback(false);
          }}
        >
          <ThumbsDown className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}

function Assistant() {
  const allowed = usePermission("assistant.use");
  const role = useAppStore((s) => s.role);
  const articles = useAppStore((s) => s.articles);
  const audit = useAppStore((s) => s.audit);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const counter = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);
  const conversation = useRef(0);
  const draftAnswer = useServerFn(draftAssistantAnswer);

  // Answers are tied to the role they were retrieved for, so a role switch starts a new conversation.
  useEffect(() => {
    setMessages([]);
    setThinking(false);
    conversation.current += 1;
  }, [role]);

  useEffect(() => {
    if (messages.length > 0) endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, thinking]);

  if (!allowed) return <AccessDenied permission="assistant.use" />;

  const ask = (question: string) => {
    const q = question.trim().slice(0, 300);
    if (!q || thinking) return;
    counter.current += 1;
    const userId = counter.current;
    setMessages((m) => [...m, { id: userId, from: "user", text: q }]);
    setInput("");
    setThinking(true);
    const started = conversation.current;
    // Retrieval, permissions, refusals and citations are decided here; Gemini only words a grounded answer.
    const found = answerQuestion(q, articles, role);
    const grounding = groundingFor(found, articles, role);
    const finish = (answer: AssistantAnswer, byGemini: boolean) => {
      if (started !== conversation.current) return;
      counter.current += 1;
      setMessages((m) => [...m, { id: counter.current, from: "assistant", text: answer.intro, answer, byGemini }]);
      setThinking(false);
      audit(
        answer.kind === "answer"
          ? `AI assistant query answered with citations${byGemini ? " (Gemini)" : ""}`
          : answer.kind === "refused"
            ? "AI assistant refused an action request"
            : "AI assistant query: no approved knowledge found",
        answer.sources.map((s) => s.id).join(", ") || "No source",
      );
    };
    if (grounding.length === 0) {
      finish(found, false);
      return;
    }
    draftAnswer({ data: { question: q, articles: grounding } })
      .then(({ draft }) => finish(applyDraft(found, draft), draft !== null))
      .catch(() => finish(found, false));
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    ask(input);
  };

  return (
    <div>
      <PageHeader
        title="AI Assistant"
        description="Ask a question in plain language. Answers come only from approved, published articles your role is cleared for, and always show their sources."
        eyebrow={<SimBadge label="Synthetic articles · answers written by Gemini" />}
      />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="flex min-h-[560px] flex-col rounded-2xl border bg-card shadow-card">
          <div className="flex-1 space-y-4 p-4 sm:p-5" aria-live="polite">
            {messages.length === 0 && (
              <div className="mx-auto max-w-xl py-8 text-center">
                <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-info/12 text-info-fg">
                  <Bot className="size-6" />
                </div>
                <h2 className="mt-3 text-lg font-semibold">What do you need help with?</h2>
                <p className="mt-1 text-sm text-muted-foreground">Try one of these to see grounded answers, a refusal and a “not found” reply.</p>
                <div className="mt-5 grid gap-2 sm:grid-cols-2">
                  {STARTERS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => ask(s)}
                      className="rounded-xl border bg-background px-3 py-2.5 text-left text-sm transition-colors hover:border-brand-blue/50"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m) => (
              <div key={m.id} className={cn("flex gap-3", m.from === "user" && "flex-row-reverse")}>
                <div
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-full",
                    m.from === "user" ? "bg-primary text-primary-foreground" : "bg-info/12 text-info-fg",
                  )}
                >
                  {m.from === "user" ? <User className="size-4" /> : <Bot className="size-4" />}
                </div>
                <div
                  className={cn(
                    "min-w-0 max-w-[85%] rounded-2xl px-4 py-3",
                    m.from === "user" ? "bg-primary text-sm text-primary-foreground" : "border bg-background",
                  )}
                >
                  {m.answer ? (
                    <>
                      <AnswerCard
                        answer={m.answer}
                        byGemini={m.byGemini === true}
                        onFeedback={(helpful) => {
                          audit(`AI answer feedback: ${helpful ? "helpful" : "not helpful"}`, m.answer?.sources[0]?.id ?? "No source");
                          toast.success("Thanks, your feedback was recorded.");
                        }}
                      />
                      {m.answer.followUps.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {m.answer.followUps.map((f) => (
                            <button
                              key={f}
                              type="button"
                              onClick={() => ask(f)}
                              className="rounded-full border px-3 py-1 text-xs text-muted-foreground hover:border-brand-blue/50 hover:text-foreground"
                            >
                              {f}
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    m.text
                  )}
                </div>
              </div>
            ))}
            {thinking && (
              <div className="flex items-center gap-3 text-sm text-muted-foreground" role="status">
                <div className="flex size-8 items-center justify-center rounded-full bg-info/12 text-info-fg">
                  <Bot className="size-4" />
                </div>
                Searching approved knowledge…
              </div>
            )}
            <div ref={endRef} />
          </div>
          <form onSubmit={onSubmit} className="flex gap-2 border-t p-3 sm:p-4">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about an IT procedure…"
              aria-label="Your question"
              maxLength={300}
              className="h-11"
            />
            <Button type="submit" className="h-11" disabled={!input.trim() || thinking}>
              <Send className="size-4" /> Ask
            </Button>
          </form>
        </section>

        <div className="space-y-4">
          <Panel title="Your access" description="Applied before anything is retrieved">
            <div className="text-sm font-medium">{role}</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {ROLE_CLEARANCE[role].map((c) => (
                <StatusPill key={c} status={c} />
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">Switch role in the top bar to see how answers change. The conversation restarts when you do.</p>
          </Panel>
          <Panel title="Guardrails">
            <ul className="space-y-2.5 text-sm">
              {[
                "Answers only from approved, published articles",
                "Gemini only words the answer; it sees just the cited articles",
                "Every answer cites the article and version",
                "Says so when nothing approved is found",
                "Read-only: never carries out actions",
                "Every question is written to the audit log",
              ].map((g) => (
                <li key={g} className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-ok-fg" />
                  {g}
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}
