"use client";

import { ModuleSectionHeader } from "@/components/ds/module-section-header";
import { useTenantHref } from "@/components/tenant-context";

export type BastSectionId = "ledger" | "new";

export function BastSectionHeader({
  activeSection,
  title,
  description,
  actions,
}: {
  activeSection: BastSectionId;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  const tenantHref = useTenantHref();

  return (
    <ModuleSectionHeader
      dashboardHref={tenantHref("/dashboard")}
      moduleLabel="BAST Documents"
      moduleHref={tenantHref("/bast")}
      navLabel="BAST sections"
      activeTabId={activeSection}
      title={title}
      description={description}
      actions={actions}
      tabs={[
        {
          id: "ledger",
          label: "BAST Ledger",
          href: tenantHref("/bast"),
          icon: "layers",
        },
        {
          id: "new",
          label: "New Unified BAST",
          href: tenantHref("/bast/new"),
          icon: "file-edit",
        },
      ]}
    />
  );
}
