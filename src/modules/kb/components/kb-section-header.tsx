"use client";

import { ModuleSectionHeader } from "@/components/ds/module-section-header";
import { useTenantHref } from "@/components/tenant-context";

export type KbSectionId = "articles" | "new";

export function KbSectionHeader({
  activeSection,
  title,
  description,
  actions,
}: {
  activeSection: KbSectionId;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  const tenantHref = useTenantHref();

  return (
    <ModuleSectionHeader
      dashboardHref={tenantHref("/dashboard")}
      moduleLabel="Knowledge Base"
      moduleHref={tenantHref("/kb")}
      navLabel="Knowledge Base sections"
      activeTabId={activeSection}
      title={title}
      description={description}
      actions={actions}
      tabs={[
        {
          id: "articles",
          label: "Articles & SOPs",
          href: tenantHref("/kb"),
          icon: "book-open",
        },
        {
          id: "new",
          label: "New Article",
          href: tenantHref("/kb/new"),
          icon: "sparkles",
        },
      ]}
    />
  );
}
