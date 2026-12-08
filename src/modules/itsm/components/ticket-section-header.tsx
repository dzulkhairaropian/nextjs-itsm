"use client";

import { ModuleSectionHeader } from "@/components/ds/module-section-header";
import { useTenantHref } from "@/components/tenant-context";

export type TicketSectionId = "queue" | "sla" | "new";

export function TicketSectionHeader({
  activeSection,
  title,
  description,
  actions,
}: {
  activeSection: TicketSectionId;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  const tenantHref = useTenantHref();

  return (
    <ModuleSectionHeader
      dashboardHref={tenantHref("/dashboard")}
      moduleLabel="Service Tickets"
      moduleHref={tenantHref("/tickets")}
      navLabel="Service Desk sections"
      activeTabId={activeSection}
      title={title}
      description={description}
      actions={actions}
      tabs={[
        {
          id: "queue",
          label: "Tickets Queue",
          href: tenantHref("/tickets"),
          icon: "life-buoy",
        },
        {
          id: "sla",
          label: "SLA & Escalations",
          href: tenantHref("/tickets/sla"),
          icon: "clock",
        },
        {
          id: "new",
          label: "New Ticket",
          href: tenantHref("/tickets/new"),
          icon: "sparkles",
        },
      ]}
    />
  );
}
