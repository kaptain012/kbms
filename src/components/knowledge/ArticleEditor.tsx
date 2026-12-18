import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { Panel } from "@/components/shared/Panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAppStore } from "@/store/app-store";
import { CLASSIFICATIONS, type Article, type ArticleInput, type Classification } from "@/types";

const schema = z.object({
  title: z.string().trim().min(5, "Title must be at least 5 characters").max(120),
  description: z.string().trim().min(10, "Add a short description").max(500),
  category: z.string().min(1),
  affectedSystem: z.string().trim().min(2, "Name the affected system or service").max(80),
  classification: z.enum(CLASSIFICATIONS),
  owner: z.string().trim().min(2, "Name the owning team").max(80),
  symptoms: z.string().trim().min(5, "Describe what the user observes").max(1000),
  procedure: z.array(z.string().min(3)).min(1, "Add at least one step").max(25),
  escalation: z.string().trim().max(500),
  tags: z.array(z.string()).max(12),
});

function Field({ label, error, children, htmlFor }: { label: string; error?: string | undefined; children: React.ReactNode; htmlFor: string }) {
  return (
    <div>
      <Label htmlFor={htmlFor}>{label}</Label>
      <div className="mt-1.5">{children}</div>
      {error ? <p className="mt-1 text-xs text-crit-fg">{error}</p> : null}
    </div>
  );
}

export function ArticleEditor({ article }: { article?: Article }) {
  const navigate = useNavigate();
  const categories = useAppStore((s) => s.categories);
  const saveArticle = useAppStore((s) => s.saveArticle);
  const submitForReview = useAppStore((s) => s.submitForReview);

  const [form, setForm] = useState({
    title: article?.title ?? "",
    description: article?.description ?? "",
    category: article?.category ?? "IT Support",
    affectedSystem: article?.affectedSystem ?? "",
    classification: (article?.classification ?? "Internal") as Classification,
    owner: article?.owner ?? "IT Service Desk",
    symptoms: article?.symptoms ?? "",
    procedure: article?.procedure.join("\n") ?? "",
    escalation: article?.escalation ?? "",
    tags: article?.tags.join(", ") ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = (submit: boolean) => {
    const parsed = schema.safeParse({
      ...form,
      procedure: form.procedure.split("\n").map((s) => s.trim()).filter(Boolean),
      tags: form.tags.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean),
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) next[String(issue.path[0])] = issue.message;
      setErrors(next);
      toast.error("Please fix the highlighted fields.");
      return;
    }
    setErrors({});
    const input: ArticleInput = parsed.data;
    const res = saveArticle(input, article?.id);
    if (!res.ok) {
      toast.error(res.message);
      return;
    }
    if (submit) {
      const sub = submitForReview(res.id);
      if (sub.ok) toast.success(sub.message);
      else toast.error(sub.message);
    } else toast.success(res.message);
    void navigate({ to: "/knowledge/$articleId", params: { articleId: res.id } });
  };

  return (
    <div className="grid gap-4 xl:grid-cols-3">
      <Panel className="xl:col-span-2" title="Article content">
        <div className="space-y-4">
          <Field label="Title" htmlFor="title" error={errors["title"]}>
            <Input id="title" value={form.title} onChange={set("title")} placeholder="Example: Printer queue not responding" maxLength={120} />
          </Field>
          <Field label="Description" htmlFor="description" error={errors["description"]}>
            <Textarea id="description" rows={2} value={form.description} onChange={set("description")} maxLength={500} />
          </Field>
          <Field label="Symptoms / problem" htmlFor="symptoms" error={errors["symptoms"]}>
            <Textarea id="symptoms" rows={2} value={form.symptoms} onChange={set("symptoms")} placeholder="Describe what the user observes" maxLength={1000} />
          </Field>
          <Field label="Troubleshooting procedure (one step per line)" htmlFor="procedure" error={errors["procedure"]}>
            <Textarea id="procedure" rows={7} value={form.procedure} onChange={set("procedure")} placeholder={"Confirm the incident ticket\nCheck service health\n…"} />
          </Field>
          <Field label="Escalation guidance" htmlFor="escalation" error={errors["escalation"]}>
            <Textarea id="escalation" rows={2} value={form.escalation} onChange={set("escalation")} maxLength={500} />
          </Field>
        </div>
      </Panel>
      <div className="space-y-4">
        <Panel title="Metadata">
          <div className="space-y-4">
            <Field label="Category" htmlFor="category">
              <Select value={form.category} onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}>
                <SelectTrigger id="category"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Affected system" htmlFor="affectedSystem" error={errors["affectedSystem"]}>
              <Input id="affectedSystem" value={form.affectedSystem} onChange={set("affectedSystem")} placeholder="Printing" maxLength={80} />
            </Field>
            <Field label="Classification" htmlFor="classification">
              <Select value={form.classification} onValueChange={(v) => setForm((f) => ({ ...f, classification: v as Classification }))}>
                <SelectTrigger id="classification"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CLASSIFICATIONS.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="mt-1 text-xs text-muted-foreground">Restricted classifications add a security review stage.</p>
            </Field>
            <Field label="Owner" htmlFor="owner" error={errors["owner"]}>
              <Input id="owner" value={form.owner} onChange={set("owner")} maxLength={80} />
            </Field>
            <Field label="Tags (comma separated)" htmlFor="tags">
              <Input id="tags" value={form.tags} onChange={set("tags")} placeholder="printer, queue" />
            </Field>
          </div>
        </Panel>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => save(false)}>Save draft</Button>
          <Button onClick={() => save(true)}>Submit for review</Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Drafts are not approved procedures. They stay out of the library and the AI assistant until published.
        </p>
      </div>
    </div>
  );
}
