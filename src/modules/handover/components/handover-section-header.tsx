"use client";

import { ModuleSectionHeader } from "@/components/ds/module-section-header";
import { useTenantHref } from "@/components/tenant-context";

export type handoverSectionId = "ledger" | "new";

export function handoverSectionHeader({
  activeSection,
  title,
  description,
  actions,
}: {
  activeSection: handoverSectionId;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  const tenantHref = useTenantHref();

  return (
    <ModuleSectionHeader
      dashboardHref={tenantHref("/dashboard")}
      moduleLabel="Handover Notes"
      moduleHref={tenantHref("/handover")}
      navLabel="Handover sections"
      activeTabId={activeSection}
      title={title}
      description={description}
      actions={actions}
      tabs={[
        {
          id: "ledger",
          label: "Handover Ledger",
          href: tenantHref("/handover"),
          icon: "layers",
        },
        {
          id: "new",
          label: "New Handover Note",
          href: tenantHref("/HANDOVER/new"),
          icon: "file-edit",
        },
      ]}
    />
  );
}
