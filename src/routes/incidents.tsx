import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/shared/PageHeader";
import { Panel } from "@/components/shared/Panel";

export const Route = createFileRoute("/incidents")({
  head: () => ({
    meta: [
      { title: "Incidents | NSE AI-KBMS" },
      { name: "description", content: "IT incident list, priority, SLA tracking, escalation and resolution documentation." },
      { property: "og:title", content: "Incidents | NSE AI-KBMS" },
      { property: "og:description", content: "IT incident list, priority, SLA tracking, escalation and resolution documentation." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <div>
      <PageHeader title="Incidents" description="IT incident list, priority, SLA tracking, escalation and resolution documentation." />
      <Panel>
        <p className="py-10 text-center text-sm text-muted-foreground">This module has not been built yet.</p>
      </Panel>
    </div>
  );
}
