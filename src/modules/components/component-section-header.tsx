"use client";

import { ModuleSectionHeader } from "@/components/ds/module-section-header";
import { useTenantHref } from "@/components/tenant-context";

export type ComponentSectionId = "inventory" | "installations";

export function ComponentSectionHeader({
  activeSection,
  title,
  description,
  actions,
}: {
  activeSection: ComponentSectionId;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  const tenantHref = useTenantHref();

  return (
    <ModuleSectionHeader
      dashboardHref={tenantHref("/dashboard")}
      moduleLabel="Components"
      moduleHref={tenantHref("/components")}
      navLabel="Components sections"
      activeTabId={activeSection}
      title={title}
      description={description}
      actions={actions}
      tabs={[
        {
          id: "inventory",
          label: "Parts Inventory",
          href: tenantHref("/components"),
          icon: "cpu",
        },
        {
          id: "installations",
          label: "Installed Parts",
          href: tenantHref("/components/installations"),
          icon: "layers-3",
        },
      ]}
    />
  );
}
