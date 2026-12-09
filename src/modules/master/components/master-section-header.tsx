"use client";

import { usePathname } from "next/navigation";

import { ModuleSectionHeader } from "@/components/ds/module-section-header";
import { ToneBadge } from "@/components/ds/tone-badge";
import { useTenantHref } from "@/components/tenant-context";
import { stripTenantPrefix } from "@/lib/tenant-routes";
import type { StatusTone } from "@/modules/itam/mock-assets";

export type MasterSectionId = "organization" | "catalog" | "rules" | "iam";

export function MasterToneBadge({
  label,
  icon,
  tone,
}: {
  label: string;
  icon: string;
  tone: StatusTone;
}) {
  return <ToneBadge label={label} icon={icon} tone={tone} />;
}

export function MasterSectionHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  const pathname = usePathname();
  const normalizedPath = stripTenantPrefix(pathname);
  const tenantHref = useTenantHref();

  const activeSection: MasterSectionId = normalizedPath.startsWith("/master/catalog")
    ? "catalog"
    : normalizedPath.startsWith("/master/rules")
      ? "rules"
      : normalizedPath.startsWith("/master/iam")
        ? "iam"
        : "organization";

  return (
    <ModuleSectionHeader
      dashboardHref={tenantHref("/dashboard")}
      moduleLabel="Master Data"
      moduleHref={tenantHref("/master")}
      navLabel="Master Data & IAM navigation"
      activeTabId={activeSection}
      title={title}
      description={description}
      actions={actions}
      tabs={[
        {
          id: "organization",
          label: "Organization",
          href: tenantHref("/master"),
          icon: "building",
        },
        {
          id: "catalog",
          label: "Item Catalog",
          href: tenantHref("/master/catalog"),
          icon: "boxes",
        },
        {
          id: "rules",
          label: "Statuses & Rules",
          href: tenantHref("/master/rules"),
          icon: "sliders",
        },
        {
          id: "iam",
          label: "IAM & RBAC",
          href: tenantHref("/master/iam"),
          icon: "shield",
        },
      ]}
    />
  );
}
