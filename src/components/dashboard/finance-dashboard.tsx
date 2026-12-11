"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  AlertTriangleIcon,
  ArrowDownRightIcon,
  CoinsIcon,
  LandmarkIcon,
  TrendingDownIcon,
  WalletIcon,
} from "lucide-react";

import { DashboardModuleHeader, DashboardPulse } from "@/components/dashboard/module-dashboards";
import { type DashboardScopeCode } from "@/components/dashboard/use-live-dashboard-metrics";
import { CodeChip } from "@/components/ds/code-chip";
import { KpiMetricCard } from "@/components/ds/module-section-header";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useComponents } from "@/modules/components/component-store";
import { useConsumables } from "@/modules/consumables/consumable-store";
import { useAssets } from "@/modules/itam/asset-store";
import { computeFinanceDashboardMetrics } from "@/modules/itam/finance-utils";
import { formatIdr } from "@/modules/itam/mock-assets";
import { useLicenses } from "@/modules/licenses/license-store";

function inScope<T extends { entityCode: string }>(
  items: T[],
  scope: DashboardScopeCode,
): T[] {
  if (scope === "GRPA") return items;
  return items.filter((item) => item.entityCode === scope);
}

export function FinanceModuleDashboard() {
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const scope = (
    tenant.isGroupMode ? "GRPA" : (tenant.companyCode ?? "DB")
  ) as DashboardScopeCode;

  const allAssets = useAssets();
  const allLicenses = useLicenses();
  const allConsumables = useConsumables();
  const allComponents = useComponents();

  const metrics = useMemo(() => {
    return computeFinanceDashboardMetrics(
      inScope(allAssets, scope),
      inScope(allLicenses, scope),
      inScope(allConsumables, scope),
      inScope(allComponents, scope),
    );
  }, [allAssets, allComponents, allConsumables, allLicenses, scope]);

  return (
    <div className="flex flex-col gap-5">
      <DashboardModuleHeader
        activeModule="finance"
        title="Financial & Book Value Dashboard"
        description="CAPEX valuation, straight-line asset depreciation, current net book value, and TCO spend across categories and departments."
        primaryAction={
          <Button asChild size="sm">
            <Link href={tenantHref("/assets")}>Open Asset Ledger</Link>
          </Button>
        }
      />

      <DashboardPulse eyebrow="FINANCE CONTROL" title="Asset value and depreciation" description="Review acquisition spend, current carrying value, and depreciated capital for this scope." stats={[{ label: "Purchase cost", value: formatIdr(metrics.totalPurchaseCostIdr) }, { label: "Net book value", value: formatIdr(metrics.totalBookValueIdr) }, { label: "Depreciated", value: `${metrics.depreciatedPct}%` }]} />

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiMetricCard
          label="Total Purchase Cost"
          value={formatIdr(metrics.totalPurchaseCostIdr)}
          hint={`Avg ${formatIdr(metrics.avgAssetCostIdr)} per asset`}
          tone="blush"
          monoValue
          icon={<WalletIcon className="size-4" />}
        />
        <KpiMetricCard
          label="Current Net Book Value"
          value={formatIdr(metrics.totalBookValueIdr)}
          hint={`${100 - metrics.depreciatedPct}% remaining carrying value`}
          tone="mint"
          monoValue
          icon={<LandmarkIcon className="size-4" />}
        />
        <KpiMetricCard
          label="Accumulated Depreciation"
          value={formatIdr(metrics.totalAccumulatedDepreciationIdr)}
          hint={`${metrics.depreciatedPct}% straight-line depreciated`}
          tone="peach"
          monoValue
          icon={<TrendingDownIcon className="size-4" />}
        />
        <KpiMetricCard
          label="Consumables, Parts & Licenses"
          value={formatIdr(
            metrics.licenseAnnualSpendIdr +
              metrics.consumablesStockValueIdr +
              metrics.componentsStockValueIdr,
          )}
          hint={`Maint. TCO: ${formatIdr(metrics.totalMaintenanceCostIdr)}`}
          tone="lavender"
          monoValue
          icon={<CoinsIcon className="size-4" />}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Valuation by Hardware Category</CardTitle>
            <CardDescription>
              Historical acquisition cost vs straight-line net book value
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="px-4">Category</TableHead>
                  <TableHead className="px-4 text-right">Units</TableHead>
                  <TableHead className="px-4 text-right">Purchase Cost</TableHead>
                  <TableHead className="px-4 text-right">Book Value</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {metrics.costByCategory.map((row) => (
                  <TableRow key={row.category}>
                    <TableCell className="px-4 py-2.5 font-medium">
                      {row.category}
                    </TableCell>
                    <TableCell className="px-4 py-2.5 text-right font-mono text-xs tabular-nums">
                      {row.assetCount}
                    </TableCell>
                    <TableCell className="px-4 py-2.5 text-right font-mono text-xs tabular-nums">
                      {formatIdr(row.purchaseCostIdr)}
                    </TableCell>
                    <TableCell className="px-4 py-2.5 text-right font-mono text-xs font-semibold tabular-nums text-(--status-emerald-fg)">
                      {formatIdr(row.bookValueIdr)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Allocation by Department</CardTitle>
            <CardDescription>
              Capital concentration across cost centers and business units
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="px-4">Department</TableHead>
                  <TableHead className="px-4 text-right">Assets</TableHead>
                  <TableHead className="px-4 text-right">Acquisition Cost</TableHead>
                  <TableHead className="px-4 text-right">Book Value</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {metrics.costByDepartment.map((row) => (
                  <TableRow key={row.departmentName}>
                    <TableCell className="px-4 py-2.5 font-medium">
                      {row.departmentName}
                    </TableCell>
                    <TableCell className="px-4 py-2.5 text-right font-mono text-xs tabular-nums">
                      {row.assetCount}
                    </TableCell>
                    <TableCell className="px-4 py-2.5 text-right font-mono text-xs tabular-nums">
                      {formatIdr(row.purchaseCostIdr)}
                    </TableCell>
                    <TableCell className="px-4 py-2.5 text-right font-mono text-xs font-semibold tabular-nums">
                      {formatIdr(row.bookValueIdr)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Top High-Value Assets</CardTitle>
            <CardDescription>
              Highest capital value hardware with remaining useful life
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="px-4">Asset Tag</TableHead>
                  <TableHead className="px-4">Model</TableHead>
                  <TableHead className="px-4 text-right">Purchase Cost</TableHead>
                  <TableHead className="px-4 text-right">Book Value</TableHead>
                  <TableHead className="px-4 text-right">Depr. %</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {metrics.highValueAssets.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="px-4 py-2.5">
                      <Link
                        href={tenantHref(`/assets/${a.id}`)}
                        className="hover:underline"
                      >
                        <CodeChip code={a.assetTag} copyable={false} />
                      </Link>
                    </TableCell>
                    <TableCell className="px-4 py-2.5 text-xs">
                      <span className="font-medium text-foreground">
                        {a.brand} {a.productName}
                      </span>
                      <span className="block text-muted-foreground">
                        {a.departmentCode} · {a.purchaseDate}
                      </span>
                    </TableCell>
                    <TableCell className="px-4 py-2.5 text-right font-mono text-xs tabular-nums">
                      {formatIdr(a.purchaseCostIdr)}
                    </TableCell>
                    <TableCell className="px-4 py-2.5 text-right font-mono text-xs font-semibold tabular-nums">
                      {formatIdr(a.bookValueIdr)}
                    </TableCell>
                    <TableCell className="px-4 py-2.5 text-right">
                      <Badge variant="outline" className="font-mono text-xs">
                        {a.depreciationPct}%
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ArrowDownRightIcon className="size-4 text-(--status-amber-fg)" />
              CAPEX Timeline &amp; Fully Depreciated
            </CardTitle>
            <CardDescription>
              Annual acquisition spend &amp; end-of-book-life units
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              {metrics.spendByYear.map((y) => (
                <div
                  key={y.year}
                  className="flex items-center justify-between rounded-lg border border-border bg-muted/25 px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-mono font-semibold text-foreground">
                      {y.year}
                    </span>
                    <span className="ml-2 text-muted-foreground">
                      ({y.assetCount} units)
                    </span>
                  </div>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatIdr(y.purchaseCostIdr)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-border pt-3">
              <div className="mb-2 flex items-center justify-between text-xs font-medium text-muted-foreground">
                <span>Fully Depreciated (Salvage Floor)</span>
                <Badge variant="secondary">
                  {metrics.fullyDepreciatedAssets.length}
                </Badge>
              </div>
              {metrics.fullyDepreciatedAssets.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No assets have reached 100% straight-line depreciation yet.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {metrics.fullyDepreciatedAssets.slice(0, 4).map((a) => (
                    <Link
                      key={a.id}
                      href={tenantHref(`/assets/${a.id}`)}
                      className="flex items-center justify-between rounded-lg border border-border px-2.5 py-2 text-xs hover:bg-muted/40"
                    >
                      <span className="flex items-center gap-1.5 font-mono font-medium">
                        <AlertTriangleIcon className="size-3.5 text-(--status-amber-fg)" />
                        {a.assetTag}
                      </span>
                      <span className="text-muted-foreground">
                        {formatIdr(a.bookValueIdr)}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
