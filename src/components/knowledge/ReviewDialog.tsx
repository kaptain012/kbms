import { Link } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { StatusPill } from "@/components/shared/Pill";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { fmtDateTime } from "@/lib/format";
import { requiresSecurityReview, reviewCheck } from "@/lib/workflow";
import { useAppStore, useCurrentUser, type Decision } from "@/store/app-store";
import type { Article } from "@/types";

import { LifecycleStepper } from "./LifecycleStepper";

export function ReviewDialog({ article, onClose }: { article: Article | null; onClose: () => void }) {
  const user = useCurrentUser();
  const decide = useAppStore((s) => s.decide);
  const [comment, setComment] = useState("");
  if (!article) return null;
  const check = reviewCheck(user, article);

  const act = (decision: Decision) => {
    const res = decide(article.id, decision, comment);
    if (res.ok) {
      toast.success(res.message);
      setComment("");
      onClose();
    } else toast.error(res.message);
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm text-muted-foreground">{article.id}</span>
            {article.title}
          </DialogTitle>
          <DialogDescription>
            Authored by {article.author} · Owner: {article.owner} · v{article.version}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-2">
          <StatusPill status={article.status} />
          <StatusPill status={article.classification} />
        </div>
        <LifecycleStepper current={article.status} skipSecurity={!requiresSecurityReview(article)} />

        <div className="rounded-xl border bg-muted/40 p-4 text-sm">
          <p className="text-muted-foreground">{article.description}</p>
          <ol className="mt-3 list-decimal space-y-1 pl-5">
            {article.procedure.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <Link to="/knowledge/$articleId" params={{ articleId: article.id }} className="mt-3 inline-block text-xs font-medium text-info-fg hover:underline">
            Open full article
          </Link>
        </div>

        <div>
          <div className="mb-2 text-sm font-semibold">Approval history</div>
          {article.history.length === 0 ? (
            <p className="text-sm text-muted-foreground">No review activity yet.</p>
          ) : (
            <ul className="space-y-2">
              {article.history.map((h) => (
                <li key={h.id} className="rounded-lg border px-3 py-2 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{h.action}</span>
                    <span className="text-xs text-muted-foreground">{fmtDateTime(h.at)}</span>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {h.actor} · {h.actorRole}
                  </div>
                  {h.comment ? <p className="mt-1 text-sm">“{h.comment}”</p> : null}
                </li>
              ))}
            </ul>
          )}
        </div>

        {!check.allowed && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-warn/40 bg-warn/12 p-3 text-sm text-warn-fg">
            <ShieldAlert className="mt-0.5 size-4 shrink-0" />
            <span>{check.reason}</span>
          </div>
        )}

        <div>
          <Label htmlFor="review-comment">Reviewer comment</Label>
          <Textarea id="review-comment" className="mt-1.5" rows={3} maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Required when requesting changes or rejecting" disabled={!check.allowed} />
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          <div className="flex gap-2">
            <Button variant="outline" disabled={!check.allowed} onClick={() => act("changes")}>
              Request changes
            </Button>
            <Button variant="destructive" disabled={!check.allowed} onClick={() => act("reject")}>
              Reject
            </Button>
          </div>
          <Button disabled={!check.allowed} onClick={() => act("approve")}>
            Approve {article.status.toLowerCase()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
