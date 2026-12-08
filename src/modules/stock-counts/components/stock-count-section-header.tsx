"use client";

import { ModuleSectionHeader } from "@/components/ds/module-section-header";
import { useTenantHref } from "@/components/tenant-context";

export type StockCountSectionId = "sessions" | "new";

export function StockCountSectionHeader({
  activeSection,
  title,
  description,
  actions,
}: {
  activeSection: StockCountSectionId;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  const tenantHref = useTenantHref();

  return (
    <ModuleSectionHeader
      dashboardHref={tenantHref("/dashboard")}
      moduleLabel="Stock Opname"
      moduleHref={tenantHref("/stock-counts")}
      navLabel="Stock Opname sections"
      activeTabId={activeSection}
      title={title}
      description={description}
      actions={actions}
      tabs={[
        {
          id: "sessions",
          label: "Opname Sessions",
          href: tenantHref("/stock-counts"),
          icon: "clipboard-check",
        },
        {
          id: "new",
          label: "Start New Count",
          href: tenantHref("/stock-counts/new"),
          icon: "sparkles",
        },
      ]}
    />
  );
}
