import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/shared/PageHeader";
import { Panel } from "@/components/shared/Panel";

export const Route = createFileRoute("/soc")({
  head: () => ({
    meta: [
      { title: "SOC Dashboard | NSE AI-KBMS" },
      { name: "description", content: "Wazuh and Splunk alerts, alert-to-playbook matching and analyst-approved ticket drafts." },
      { property: "og:title", content: "SOC Dashboard | NSE AI-KBMS" },
      { property: "og:description", content: "Wazuh and Splunk alerts, alert-to-playbook matching and analyst-approved ticket drafts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <div>
      <PageHeader title="SOC Dashboard" description="Wazuh and Splunk alerts, alert-to-playbook matching and analyst-approved ticket drafts." />
      <Panel>
        <p className="py-10 text-center text-sm text-muted-foreground">This module has not been built yet.</p>
      </Panel>
    </div>
  );
}
