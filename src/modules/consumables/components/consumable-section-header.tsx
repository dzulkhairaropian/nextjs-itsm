"use client";

import { ModuleSectionHeader } from "@/components/ds/module-section-header";
import { useTenantHref } from "@/components/tenant-context";

export type ConsumableSectionId = "inventory" | "low-stock" | "movements";

export function ConsumableSectionHeader({
  activeSection,
  title,
  description,
  actions,
}: {
  activeSection: ConsumableSectionId;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  const tenantHref = useTenantHref();

  return (
    <ModuleSectionHeader
      dashboardHref={tenantHref("/dashboard")}
      moduleLabel="Consumables"
      moduleHref={tenantHref("/consumables")}
      navLabel="Consumables sections"
      activeTabId={activeSection}
      title={title}
      description={description}
      actions={actions}
      tabs={[
        {
          id: "inventory",
          label: "Stock Inventory",
          href: tenantHref("/consumables"),
          icon: "package",
        },
        {
          id: "low-stock",
          label: "Low-Stock Alerts",
          href: tenantHref("/consumables/low-stock"),
          icon: "alert-triangle",
        },
        {
          id: "movements",
          label: "Stock Movements",
          href: tenantHref("/consumables/movements"),
          icon: "arrow-left-right",
        },
      ]}
    />
  );
}
