"use client";

import {
  KpiMetricCard,
  ModuleSectionHeader,
} from "@/components/ds/module-section-header";
import { Button } from "@/components/ui/button";
import { useTenantHref } from "@/components/tenant-context";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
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

export function ItamTablePagination({
  count,
  pageIndex,
  pageSize = 8,
  onPageChange,
}: {
  count: number;
  pageIndex: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
}) {
  const pageCount = Math.max(1, Math.ceil(count / pageSize));
  const start = count === 0 ? 0 : pageIndex * pageSize + 1;
  const end = Math.min(count, (pageIndex + 1) * pageSize);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-muted-foreground">
      <span className="tabular-nums">
        Showing {start}–{end} of {count} records
      </span>
      <div className="flex items-center gap-2">
        <span className="tabular-nums">Page {pageIndex + 1} of {pageCount}</span>
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => onPageChange(pageIndex - 1)}
          disabled={pageIndex <= 0}
          aria-label="Previous page"
        >
          <ChevronLeftIcon />
        </Button>
        <Button
          variant="outline"
          size="icon-sm"
          onClick={() => onPageChange(pageIndex + 1)}
          disabled={pageIndex + 1 >= pageCount}
          aria-label="Next page"
        >
          <ChevronRightIcon />
        </Button>
      </div>
    </div>
  );
}
