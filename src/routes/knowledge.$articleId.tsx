import { createFileRoute, Link } from "@tanstack/react-router";
import { Archive, CalendarClock, Download, FileText, Pencil, Send, ThumbsDown, ThumbsUp, UploadCloud } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { can, canViewArticle } from "@/auth/permissions";
import { LifecycleStepper } from "@/components/knowledge/LifecycleStepper";
import { ReviewDialog } from "@/components/knowledge/ReviewDialog";
import { AccessDenied } from "@/components/shared/AccessDenied";
import { PageHeader } from "@/components/shared/PageHeader";
import { Panel } from "@/components/shared/Panel";
import { StatusPill } from "@/components/shared/Pill";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { daysUntil, fmtDate, fmtDateTime } from "@/lib/format";
import { canEditArticle, requiresSecurityReview, REVIEW_STAGES } from "@/lib/workflow";
import { useAppStore, useCurrentUser } from "@/store/app-store";

export const Route = createFileRoute("/knowledge/$articleId")({
  head: ({ params }) => ({
    meta: [
      { title: `${params.articleId} | Knowledge Library | NSE AI-KBMS` },
      { name: "description", content: `Knowledge article ${params.articleId}: approved procedure, governance and version history.` },
      { property: "og:title", content: `${params.articleId} | Knowledge Library | NSE AI-KBMS` },
      { property: "og:description", content: `Knowledge article ${params.articleId}: approved procedure, governance and version history.` },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ArticlePage,
});

function Meta({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

function ArticlePage() {
  const { articleId } = Route.useParams();
  const user = useCurrentUser();
  const articles = useAppStore((s) => s.articles);
  const store = useAppStore();
  const article = articles.find((a) => a.id === articleId);
  const allowed = article ? canViewArticle(user.role, user.id, article) : false;
  const [reviewing, setReviewing] = useState(false);
  const [scheduling, setScheduling] = useState(false);
  const [date, setDate] = useState("2027-06-18");
  const [voted, setVoted] = useState<null | boolean>(null);

  const exists = !!article;
  const { audit, recordView } = store;
  useEffect(() => {
    if (!exists) return;
    if (allowed) recordView(articleId);
    else audit("Attempted to open restricted article", articleId, "Denied");
  }, [articleId, allowed, exists, audit, recordView]);

  if (!article)
    return (
      <div className="mt-16 text-center">
        <h1 className="text-xl font-semibold">Article not found</h1>
        <p className="mt-1 text-sm text-muted-foreground">No article with ID {articleId} exists.</p>
        <Link to="/knowledge" className="mt-3 inline-block text-sm text-info-fg hover:underline">Back to the library</Link>
      </div>
    );
  if (!allowed) return <AccessDenied what={`open ${article.classification.toLowerCase()} article ${article.id}`} />;

  const run = (res: { ok: boolean; message: string }) => (res.ok ? toast.success(res.message) : toast.error(res.message));
  const canPublish = can(user.role, "article.publish");
  const editable = canEditArticle(user, article);
  const inReview = REVIEW_STAGES.includes(article.status);
  const due = daysUntil(article.reviewDue);
  const related = article.relatedIds
    .map((id) => articles.find((a) => a.id === id))
    .filter((a) => a && canViewArticle(user.role, user.id, a) && a.status === "Published");

  return (
    <div>
      <PageHeader
        eyebrow={
          <>
            <span className="font-mono text-sm text-muted-foreground">{article.id}</span>
            <StatusPill status={article.status === "Published" ? "Approved" : article.status} />
            <StatusPill status={article.classification} />
          </>
        }
        title={article.title}
        description={article.description}
        actions={
          <>
            {editable && (
              <>
                <Button variant="outline" asChild>
                  <Link to="/knowledge/$articleId/edit" params={{ articleId: article.id }}>
                    <Pencil className="size-4" /> Edit draft
                  </Link>
                </Button>
                <Button onClick={() => run(store.submitForReview(article.id))}>
                  <Send className="size-4" /> Submit for review
                </Button>
              </>
            )}
            {inReview && <Button onClick={() => setReviewing(true)}>Review</Button>}
            {article.status === "Approved" && canPublish && (
              <Button onClick={() => run(store.publishArticle(article.id))}>
                <UploadCloud className="size-4" /> Publish
              </Button>
            )}
            {article.status === "Published" && canPublish && (
              <>
                <Button variant="outline" onClick={() => setScheduling(true)}>
                  <CalendarClock className="size-4" /> Schedule review
                </Button>
                <Button variant="outline" onClick={() => run(store.reviseArticle(article.id))}>
                  <Pencil className="size-4" /> Start revision
                </Button>
                <Button variant="outline" onClick={() => run(store.archiveArticle(article.id))}>
                  <Archive className="size-4" /> Archive
                </Button>
              </>
            )}
          </>
        }
      />

      {article.status !== "Published" && (
        <div className="mb-4 rounded-2xl border bg-card p-4 shadow-card">
          <div className="mb-3 text-sm text-muted-foreground">
            {article.status === "Archived"
              ? "Archived. Kept for traceability and excluded from search and the AI assistant."
              : "Not yet an approved procedure. Excluded from the library and the AI assistant until published."}
          </div>
          <LifecycleStepper current={article.status} skipSecurity={!requiresSecurityReview(article)} />
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <Panel title="Symptoms">
            <p className="text-sm leading-relaxed">{article.symptoms}</p>
          </Panel>
          <Panel title="Approved diagnostic sequence" description="Follow in order and record evidence in the ticket">
            <ol className="space-y-3">
              {article.procedure.map((step, i) => (
                <li key={step} className="flex gap-3 text-sm leading-relaxed">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">{i + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            {article.escalation && (
              <div className="mt-5 rounded-xl border border-warn/40 bg-warn/10 p-4 text-sm">
                <div className="font-semibold text-warn-fg">Escalation</div>
                <p className="mt-1">{article.escalation}</p>
              </div>
            )}
          </Panel>

          <Panel>
            <Tabs defaultValue="versions">
              <TabsList>
                <TabsTrigger value="versions">Version history</TabsTrigger>
                <TabsTrigger value="approvals">Approval history</TabsTrigger>
                <TabsTrigger value="attachments">Attachments ({article.attachments.length})</TabsTrigger>
              </TabsList>
              <TabsContent value="versions" className="mt-4 space-y-2">
                {article.versions.map((v) => (
                  <div key={v.version + v.date} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm">
                    <span><span className="font-mono font-medium">v{v.version}</span> · {v.summary}</span>
                    <span className="text-xs text-muted-foreground">{v.author} · {fmtDate(v.date)}</span>
                  </div>
                ))}
              </TabsContent>
              <TabsContent value="approvals" className="mt-4 space-y-2">
                {article.history.length === 0 && <p className="text-sm text-muted-foreground">No review activity yet.</p>}
                {article.history.map((h) => (
                  <div key={h.id} className="rounded-lg border px-3 py-2 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium">{h.action}</span>
                      <span className="text-xs text-muted-foreground">{fmtDateTime(h.at)}</span>
                    </div>
                    <div className="text-xs text-muted-foreground">{h.actor} · {h.actorRole}</div>
                    {h.comment ? <p className="mt-1">“{h.comment}”</p> : null}
                  </div>
                ))}
              </TabsContent>
              <TabsContent value="attachments" className="mt-4 space-y-2">
                {article.attachments.length === 0 && <p className="text-sm text-muted-foreground">No attachments.</p>}
                {article.attachments.map((f) => (
                  <button key={f.name} type="button" onClick={() => toast.info("Attachments are placeholders in this prototype.")} className="flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left text-sm hover:bg-accent">
                    <FileText className="size-4 text-muted-foreground" />
                    <span className="min-w-0 flex-1 truncate">{f.name}</span>
                    <span className="text-xs text-muted-foreground">{f.size}</span>
                    <Download className="size-4 text-muted-foreground" />
                  </button>
                ))}
              </TabsContent>
            </Tabs>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Governance">
            <dl className="divide-y">
              <Meta label="Category">{article.category}</Meta>
              <Meta label="Affected system">{article.affectedSystem}</Meta>
              <Meta label="Classification">{article.classification}</Meta>
              <Meta label="Author">{article.author}</Meta>
              <Meta label="Owner">{article.owner}</Meta>
              <Meta label="Version">v{article.version}</Meta>
              <Meta label="Last updated">{fmtDate(article.lastUpdated)}</Meta>
              <Meta label="Review due">
                <span className={due <= 30 ? "text-warn-fg" : ""}>{fmtDate(article.reviewDue)}{due < 0 ? " (overdue)" : ""}</span>
              </Meta>
            </dl>
          </Panel>

          {article.status === "Published" && (
            <Panel title="Was this helpful?" description={`${article.helpful} helpful · ${article.notHelpful} not helpful`}>
              <div className="flex gap-2">
                <Button variant={voted === true ? "default" : "outline"} disabled={voted !== null} onClick={() => { store.rateArticle(article.id, true); setVoted(true); toast.success("Thanks for the feedback."); }}>
                  <ThumbsUp className="size-4" /> Yes
                </Button>
                <Button variant={voted === false ? "default" : "outline"} disabled={voted !== null} onClick={() => { store.rateArticle(article.id, false); setVoted(false); toast.info("Feedback sent to the article owner."); }}>
                  <ThumbsDown className="size-4" /> No
                </Button>
              </div>
            </Panel>
          )}

          <Panel title="Related articles">
            {related.length === 0 ? (
              <p className="text-sm text-muted-foreground">No related articles available for your role.</p>
            ) : (
              <ul className="space-y-2">
                {related.map((r) =>
                  r ? (
                    <li key={r.id}>
                      <Link to="/knowledge/$articleId" params={{ articleId: r.id }} className="block rounded-lg border px-3 py-2 text-sm hover:border-brand-blue/50 hover:bg-accent">
                        <span className="font-mono text-xs text-muted-foreground">{r.id}</span>
                        <div className="font-medium">{r.title}</div>
                      </Link>
                    </li>
                  ) : null,
                )}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      <ReviewDialog article={reviewing ? article : null} onClose={() => setReviewing(false)} />

      <Dialog open={scheduling} onOpenChange={setScheduling}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule periodic review</DialogTitle>
            <DialogDescription>Set the next review date for {article.id}.</DialogDescription>
          </DialogHeader>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Next review date" />
          <DialogFooter>
            <Button variant="outline" onClick={() => setScheduling(false)}>Cancel</Button>
            <Button onClick={() => { if (date) { run(store.scheduleReview(article.id, date)); setScheduling(false); } }}>Save review date</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
