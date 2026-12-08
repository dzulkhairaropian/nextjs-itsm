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
      moduleLabel="Handover Notes"
      moduleHref={tenantHref("/bast")}
      navLabel="Handover sections"
      activeTabId={activeSection}
      title={title}
      description={description}
      actions={actions}
      tabs={[
        {
          id: "ledger",
          label: "Handover Ledger",
          href: tenantHref("/bast"),
          icon: "layers",
        },
        {
          id: "new",
          label: "New Handover Note",
          href: tenantHref("/bast/new"),
          icon: "file-edit",
        },
      ]}
    />
  );
}
