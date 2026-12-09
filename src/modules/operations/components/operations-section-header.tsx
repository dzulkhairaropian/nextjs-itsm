"use client";

import { ModuleSectionHeader } from "@/components/ds/module-section-header";
import { useTenantHref } from "@/components/tenant-context";

export type OperationsSectionId = "calendar" | "requests" | "kits" | "import";

export function OperationsSectionHeader({
  activeSection,
  title,
  description,
  actions,
}: {
  activeSection: OperationsSectionId;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  const tenantHref = useTenantHref();

  return (
    <ModuleSectionHeader
      dashboardHref={tenantHref("/dashboard")}
      moduleLabel="Operations & Fulfillment"
      moduleHref={tenantHref("/calendar")}
      navLabel="Operations sections"
      activeTabId={activeSection}
      title={title}
      description={description}
      actions={actions}
      tabs={[
        {
          id: "calendar",
          label: "Asset Calendar",
          href: tenantHref("/calendar"),
          icon: "calendar-clock",
        },
        {
          id: "requests",
          label: "Asset Requests",
          href: tenantHref("/requests"),
          icon: "clipboard-list",
        },
        {
          id: "kits",
          label: "Onboarding Kits",
          href: tenantHref("/kits"),
          icon: "boxes",
        },
        {
          id: "import",
          label: "Bulk Import",
          href: tenantHref("/import"),
          icon: "file-spreadsheet",
        },
      ]}
    />
  );
}
