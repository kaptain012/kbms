import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/shared/PageHeader";
import { Panel } from "@/components/shared/Panel";

export const Route = createFileRoute("/roadmap")({
  head: () => ({
    meta: [
      { title: "Roadmap | NSE AI-KBMS" },
      { name: "description", content: "The three-stage implementation plan: knowledge management, AI intelligence, security and ITSM intelligence." },
      { property: "og:title", content: "Roadmap | NSE AI-KBMS" },
      { property: "og:description", content: "The three-stage implementation plan: knowledge management, AI intelligence, security and ITSM intelligence." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <div>
      <PageHeader title="Roadmap" description="The three-stage implementation plan: knowledge management, AI intelligence, security and ITSM intelligence." />
      <Panel>
        <p className="py-10 text-center text-sm text-muted-foreground">This module has not been built yet.</p>
      </Panel>
    </div>
  );
}
