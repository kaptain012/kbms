import { createFileRoute, Link } from "@tanstack/react-router";
import { FilePlus2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { can, canViewArticle } from "@/auth/permissions";
import { LifecycleStepper } from "@/components/knowledge/LifecycleStepper";
import { ReviewDialog } from "@/components/knowledge/ReviewDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { Panel } from "@/components/shared/Panel";
import { StatusPill } from "@/components/shared/Pill";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { daysUntil, fmtDate } from "@/lib/format";
import { REVIEW_STAGES, reviewCheck } from "@/lib/workflow";
import { useAppStore, useCurrentUser } from "@/store/app-store";
import type { Article } from "@/types";

export const Route = createFileRoute("/approvals")({
  head: () => ({
    meta: [
      { title: "Knowledge Approvals | NSE AI-KBMS" },
      { name: "description", content: "Review queue and lifecycle for knowledge articles: draft, technical review, security review, owner approval, publish and periodic review." },
      { property: "og:title", content: "Knowledge Approvals | NSE AI-KBMS" },
      { property: "og:description", content: "Review queue and lifecycle for knowledge articles, with segregation of duties." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Approvals,
});

function ArticleTable({ rows, action, empty }: { rows: Article[]; action: (a: Article) => React.ReactNode; empty: string }) {
  if (rows.length === 0) return <p className="py-8 text-center text-sm text-muted-foreground">{empty}</p>;
  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Article</TableHead>
            <TableHead>Stage</TableHead>
            <TableHead>Classification</TableHead>
            <TableHead>Author</TableHead>
            <TableHead>Updated</TableHead>
            <TableHead className="text-right">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((a) => (
            <TableRow key={a.id}>
              <TableCell>
                <Link to="/knowledge/$articleId" params={{ articleId: a.id }} className="font-medium hover:text-info-fg hover:underline">
                  {a.title}
                </Link>
                <div className="font-mono text-xs text-muted-foreground">{a.id} · v{a.version}</div>
              </TableCell>
              <TableCell><StatusPill status={a.status} /></TableCell>
              <TableCell><StatusPill status={a.classification} /></TableCell>
              <TableCell className="whitespace-nowrap">{a.author}</TableCell>
              <TableCell className="whitespace-nowrap text-muted-foreground">{fmtDate(a.lastUpdated)}</TableCell>
              <TableCell className="text-right">{action(a)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

function Approvals() {
  const user = useCurrentUser();
  const store = useAppStore();
  const [reviewId, setReviewId] = useState<string | null>(null);
  const run = (res: { ok: boolean; message: string }) => (res.ok ? toast.success(res.message) : toast.error(res.message));

  const visible = store.articles.filter((a) => canViewArticle(user.role, user.id, a));
  const queue = visible.filter((a) => REVIEW_STAGES.includes(a.status));
  const mine = visible.filter((a) => a.authorId === user.id && ["Draft", "Changes Requested", "Rejected"].includes(a.status));
  const ready = visible.filter((a) => a.status === "Approved");
  const due = visible.filter((a) => a.status === "Published" && daysUntil(a.reviewDue) <= 30);
  const archived = visible.filter((a) => a.status === "Archived");
  const canPublish = can(user.role, "article.publish");
  const reviewing = store.articles.find((a) => a.id === reviewId) ?? null;

  return (
    <div>
      <PageHeader
        title="Knowledge approvals"
        description="Quality before publication. Every article moves through review stages, and each decision is recorded in the audit log."
        actions={
          can(user.role, "article.create") ? (
            <Button asChild>
              <Link to="/knowledge/new"><FilePlus2 className="size-4" /> New article</Link>
            </Button>
          ) : null
        }
      />

      <Panel title="Article lifecycle" description="Draft → Technical review → Security review (where required) → Owner approval → Published → Periodic review → Archived" className="mb-4">
        <LifecycleStepper />
        <p className="mt-3 text-xs text-muted-foreground">
          Segregation of duties: contributors cannot approve their own restricted articles. Rejected or returned articles go back to the author with comments.
        </p>
      </Panel>

      <Panel>
        <Tabs defaultValue="queue">
          <TabsList className="h-auto flex-wrap justify-start">
            <TabsTrigger value="queue">Review queue ({queue.length})</TabsTrigger>
            <TabsTrigger value="mine">My drafts ({mine.length})</TabsTrigger>
            <TabsTrigger value="ready">Ready to publish ({ready.length})</TabsTrigger>
            <TabsTrigger value="due">Periodic review ({due.length})</TabsTrigger>
            <TabsTrigger value="archived">Archived ({archived.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="queue" className="mt-4">
            <ArticleTable
              rows={queue}
              empty="Nothing is waiting for review."
              action={(a) => {
                const check = reviewCheck(user, a);
                return (
                  <Button size="sm" variant={check.allowed ? "default" : "outline"} onClick={() => setReviewId(a.id)}>
                    {check.allowed ? "Review" : "View"}
                  </Button>
                );
              }}
            />
          </TabsContent>
          <TabsContent value="mine" className="mt-4">
            <ArticleTable
              rows={mine}
              empty="You have no drafts or returned articles."
              action={(a) => (
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="outline" asChild>
                    <Link to="/knowledge/$articleId/edit" params={{ articleId: a.id }}>Edit</Link>
                  </Button>
                  <Button size="sm" onClick={() => run(store.submitForReview(a.id))}>Submit</Button>
                </div>
              )}
            />
          </TabsContent>
          <TabsContent value="ready" className="mt-4">
            <ArticleTable
              rows={ready}
              empty="No approved articles are waiting to be published."
              action={(a) => (
                <Button size="sm" disabled={!canPublish} title={canPublish ? "" : "Your role cannot publish"} onClick={() => run(store.publishArticle(a.id))}>
                  Publish
                </Button>
              )}
            />
          </TabsContent>
          <TabsContent value="due" className="mt-4">
            <ArticleTable
              rows={due}
              empty="No published articles are due for review."
              action={(a) => (
                <div className="flex items-center justify-end gap-2">
                  <span className="whitespace-nowrap text-xs text-warn-fg">
                    {daysUntil(a.reviewDue) < 0 ? `Overdue ${-daysUntil(a.reviewDue)}d` : `Due in ${daysUntil(a.reviewDue)}d`}
                  </span>
                  <Button size="sm" variant="outline" disabled={!canPublish} onClick={() => run(store.reviseArticle(a.id))}>Revise</Button>
                  <Button size="sm" variant="outline" disabled={!canPublish} onClick={() => run(store.archiveArticle(a.id))}>Archive</Button>
                </div>
              )}
            />
          </TabsContent>
          <TabsContent value="archived" className="mt-4">
            <ArticleTable rows={archived} empty="No archived articles." action={() => <span className="text-xs text-muted-foreground">History retained</span>} />
          </TabsContent>
        </Tabs>
      </Panel>

      <ReviewDialog article={reviewing} onClose={() => setReviewId(null)} />
    </div>
  );
}
