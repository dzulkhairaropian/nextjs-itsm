"use client";

import { ModuleSectionHeader } from "@/components/ds/module-section-header";
import { useTenantHref } from "@/components/tenant-context";

export type LicenseSectionId = "pools" | "expiring";

export function LicenseSectionHeader({
  activeSection,
  title,
  description,
  actions,
}: {
  activeSection: LicenseSectionId;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  const tenantHref = useTenantHref();

  return (
    <ModuleSectionHeader
      dashboardHref={tenantHref("/dashboard")}
      moduleLabel="Licenses & Seats"
      moduleHref={tenantHref("/licenses")}
      navLabel="Licenses sections"
      activeTabId={activeSection}
      title={title}
      description={description}
      actions={actions}
      tabs={[
        {
          id: "pools",
          label: "License Pools",
          href: tenantHref("/licenses"),
          icon: "key-round",
        },
        {
          id: "expiring",
          label: "Expiring & Renewals",
          href: tenantHref("/licenses/expiring"),
          icon: "calendar-clock",
        },
      ]}
    />
  );
}
