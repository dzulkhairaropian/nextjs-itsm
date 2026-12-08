"use client";

import {
  KpiMetricCard,
  ModuleSectionHeader,
} from "@/components/ds/module-section-header";
import { useTenantHref } from "@/components/tenant-context";
import type { PastelSurfaceTone } from "@/lib/design-system";

export type ItamSectionId =
  | "inventory"
  | "replacements"
  | "transactions"
  | "transfers";

export function ItamSectionHeader({
  activeSection,
  title,
  description,
  actions,
}: {
  activeSection: ItamSectionId;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  const tenantHref = useTenantHref();

  return (
    <ModuleSectionHeader
      dashboardHref={tenantHref("/dashboard")}
      moduleLabel="IT Assets"
      moduleHref={tenantHref("/assets")}
      navLabel="IT Assets sections"
      activeTabId={activeSection}
      title={title}
      description={description}
      actions={actions}
      tabs={[
        {
          id: "inventory",
          label: "Inventory",
          href: tenantHref("/assets"),
          icon: "laptop",
        },
        {
          id: "replacements",
          label: "Replacements Planner",
          href: tenantHref("/assets/replacements"),
          icon: "refresh-cw",
        },
        {
          id: "transactions",
          label: "Transactions",
          href: tenantHref("/assets/transactions"),
          icon: "arrow-left-right",
        },
        {
          id: "transfers",
          label: "Transfers",
          href: tenantHref("/assets/transfers"),
          icon: "truck",
        },
      ]}
    />
  );
}

export type ItamKpiTone = PastelSurfaceTone;
export const ItamKpiCard = KpiMetricCard;
