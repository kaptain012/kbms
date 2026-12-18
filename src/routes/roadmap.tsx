import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, CircleDashed } from "lucide-react";

import { PageHeader } from "@/components/shared/PageHeader";
import { Panel } from "@/components/shared/Panel";
import { Pill, SimBadge } from "@/components/shared/Pill";

export const Route = createFileRoute("/roadmap")({
  head: () => ({
    meta: [
      { title: "Roadmap | NSE KBMS" },
      { name: "description", content: "Three-stage delivery roadmap: governed knowledge, grounded AI assistant, then SOC and ITSM intelligence." },
      { property: "og:title", content: "Roadmap | NSE KBMS" },
      { property: "og:description", content: "Three-stage delivery roadmap: governed knowledge, grounded AI assistant, then SOC and ITSM intelligence." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Roadmap,
});

const STAGES = [
  {
    n: 1,
    name: "Governed knowledge base",
    goal: "One trusted home for IT procedures, with review and approval before anything is published.",
    platform: "SharePoint Online, Microsoft Lists, Power Automate, Entra ID",
    shown: ["Knowledge library with search and categories", "Article editor and version history", "Review, approval and publishing steps", "Periodic review and archiving", "Dashboard of knowledge health"],
    next: ["Confirm article owners per department", "Migrate the first 50 procedures", "Agree review cycle and classification labels"],
  },
  {
    n: 2,
    name: "Grounded AI assistant",
    goal: "Staff ask in plain language and get the approved procedure, with its source, in seconds.",
    platform: "Azure OpenAI, Azure AI Search with security filters, Python API",
    shown: ["Answers only from published articles", "Citations with article and version", "Role-based filtering before retrieval", "Refuses to carry out actions", "Every question audited"],
    next: ["Security and data-protection review", "Pilot with the IT service desk", "Measure answer quality with a test set"],
  },
  {
    n: 3,
    name: "SOC and ITSM intelligence",
    goal: "Alerts and incidents arrive with the right playbook attached, and tickets are drafted for a person to approve.",
    platform: "Wazuh, Splunk, ITSM platform (to be confirmed)",
    shown: ["Alert queue matched to playbooks", "Guided investigation checklist", "Ticket draft with analyst approval", "Incident SLA tracking and escalation", "Knowledge gaps flagged where no playbook exists"],
    next: ["Confirm the ITSM platform", "Read-only connection to Wazuh and Splunk", "Agree which actions always need human approval"],
  },
];

function Roadmap() {
  return (
    <div>
      <PageHeader
        title="Roadmap"
        description="Three stages, each useful on its own. This prototype demonstrates all three with synthetic data and simulated connections."
        eyebrow={<SimBadge label="Proposal, not a committed plan" />}
      />
      <div className="grid gap-4 xl:grid-cols-3">
        {STAGES.map((s) => (
          <Panel key={s.n} className="flex flex-col">
            <div className="flex items-center justify-between gap-2">
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-sm font-semibold text-primary-foreground">{s.n}</span>
              <Pill tone="info">Demonstrated in prototype</Pill>
            </div>
            <h2 className="mt-3 text-lg font-semibold">{s.name}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{s.goal}</p>
            <div className="mt-3 rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">Proposed platform: </span>
              {s.platform}
            </div>
            <h3 className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Shown in this prototype</h3>
            <ul className="mt-2 space-y-1.5 text-sm">
              {s.shown.map((x) => (
                <li key={x} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok-fg" /> {x}
                </li>
              ))}
            </ul>
            <h3 className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Needed for production</h3>
            <ul className="mt-2 space-y-1.5 text-sm">
              {s.next.map((x) => (
                <li key={x} className="flex items-start gap-2">
                  <CircleDashed className="mt-0.5 size-4 shrink-0 text-muted-foreground" /> {x}
                </li>
              ))}
            </ul>
          </Panel>
        ))}
      </div>
      <Panel className="mt-4" title="What is simulated here">
        <ul className="grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
          {[
            "All articles, incidents, alerts and people are fictional",
            "Sign-in and roles are switched from the top bar, not checked by a server",
            "The assistant uses keyword matching in place of a language model",
            "Nothing connects to SharePoint, Azure, Wazuh, Splunk or an ITSM tool",
            "Changes you make reset when the page is reloaded",
            "A local Python API for the same rules ships in the backend folder",
          ].map((x) => (
            <li key={x} className="flex items-start gap-2">
              <CircleDashed className="mt-0.5 size-4 shrink-0 text-info-fg" /> {x}
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
