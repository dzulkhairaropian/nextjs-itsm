"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AlertTriangleIcon,
  ArrowLeftRightIcon,
  ArrowRightIcon,
  BookOpenIcon,
  ClipboardCheckIcon,
  ClockIcon,
  CpuIcon,
  FileCheck2Icon,
  KeyRoundIcon,
  LayersIcon,
  LifeBuoyIcon,
  PackageIcon,
  PlusIcon,
  ShieldCheckIcon,
  TagIcon,
} from "lucide-react";

import { useCan } from "@/components/ability-context";
import { KpiMetricCard } from "@/components/ds/module-section-header";
import { EntityBadge } from "@/components/ds/tone-badge";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getTenantEntity } from "@/lib/design-system";
import { buildSwitchScopeHref } from "@/lib/tenant-routes";
import { getComponentRemainingQty } from "@/modules/components/mock-components";
import { AssetStatusBadge } from "@/modules/itam/components/asset-badges";
import { getAssetAgeYears } from "@/modules/itam/mock-assets";
import { LicenseExpirationBadge } from "@/modules/licenses/license-badges";
import { getAllocatedSeatsCount } from "@/modules/licenses/mock-licenses";
import {
  AssetFleetHeroCard,
  AssetStatusDonutCard,
  ComponentAllocationDonutCard,
  ConsumableCheckoutsTable,
  DepartmentDonutCard,
  InstalledComponentsTable,
  LifecycleAgeBarCard,
  TopVendorsBarCard,
} from "./assets-fleet-panels";
import {
  type DashboardScopeCode,
  useLiveDashboardMetrics,
} from "./use-live-dashboard-metrics";

export function DashboardModuleHeader({
  title,
  description,
  activeModule,
  primaryAction,
}: {
  title: string;
  description: string;
  activeModule:
    | "overview"
    | "assets"
    | "inventory"
    | "licenses"
    | "service-desk"
    | "finance";
  primaryAction?: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const canReadAssets = useCan("assets:read");
  const canReadConsumables = useCan("consumables:read");
  const canReadLicenses = useCan("licenses:read");
  const canReadTickets = useCan("tickets:read");

  const scope = (
    tenant.isGroupMode ? "GRPA" : tenant.companyCode ?? "DB"
  ) as DashboardScopeCode;

  const tabs = [
    { id: "overview", label: "Overview", href: "/dashboard", show: true },
    {
      id: "assets",
      label: "IT Assets",
      href: "/dashboard/assets",
      show: canReadAssets,
    },
    {
      id: "inventory",
      label: "Consumables & Parts",
      href: "/dashboard/inventory",
      show: canReadConsumables,
    },
    {
      id: "licenses",
      label: "Licenses & Seats",
      href: "/dashboard/licenses",
      show: canReadLicenses,
    },
    {
      id: "service-desk",
      label: "Service Desk & handover",
      href: "/dashboard/service-desk",
      show: canReadTickets,
    },
    {
      id: "finance",
      label: "Financial & Depreciation",
      href: "/dashboard/finance",
      show: canReadAssets,
    },
  ].filter((t) => t.show);

  return (
    <header className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {title}
            </h1>
            <EntityBadge companyCode={scope} />
          </div>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={scope}
            onValueChange={(value) =>
              router.push(buildSwitchScopeHref(pathname, value))
            }
          >
            <SelectTrigger
              className="w-[215px]"
              aria-label="Filter entity scope"
            >
              <SelectValue placeholder="Select entity" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="GRPA">All Group A (GRPA)</SelectItem>
                <SelectItem value="DB">PT Daya Buana (DB)</SelectItem>
                <SelectItem value="ABC">PT ABC (ABC)</SelectItem>
                <SelectItem value="DEF">PT DEF (DEF)</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          {primaryAction}
        </div>
      </div>

      <nav
        aria-label="Module dashboards"
        className="flex items-center gap-1 overflow-x-auto rounded-md border border-border bg-card p-1"
      >
        {tabs.map((item) => {
          const active = item.id === activeModule;
          return (
            <Link
              key={item.id}
              href={tenantHref(item.href)}
              className={
                active
                  ? "inline-flex shrink-0 items-center gap-1.5 rounded-sm bg-(--pastel-lavender) px-3 py-1.5 text-sm font-medium whitespace-nowrap text-foreground shadow-xs transition-colors"
                  : "inline-flex shrink-0 items-center gap-1.5 rounded-sm px-3 py-1.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              }
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}

export function DashboardPulse({
  eyebrow,
  title,
  description,
  stats,
}: {
  eyebrow: string;
  title: string;
  description: string;
  stats: Array<{ label: string; value: string | number; tone?: string }>;
}) {
  return (
    <section className="grid gap-5 rounded-xl border border-border bg-gradient-to-br from-card via-card to-(--pastel-lavender) p-5 shadow-sm sm:p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
      <div className="space-y-2">
        <Badge variant="secondary" className="rounded-md">{eyebrow}</Badge>
        <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground">{description}</p>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {stats.map((stat) => (
          <div key={stat.label} className="min-w-24 rounded-lg border border-border/70 bg-background/80 px-3 py-2.5 text-center">
            <p className="font-mono text-xl font-semibold tabular-nums">{stat.value}</p>
            <p className="text-[11px] text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * Dedicated IT Assets Fleet Dashboard (/dashboard/assets).
 */
export function AssetsModuleDashboard() {
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const scope = (
    tenant.isGroupMode ? "GRPA" : tenant.companyCode ?? "DB"
  ) as DashboardScopeCode;
  const entityName =
    scope === "GRPA" ? "All Group A Entities" : getTenantEntity(scope).name;
  const metrics = useLiveDashboardMetrics(scope);

  return (
    <div className="flex flex-col gap-5">
      <DashboardModuleHeader
        title="IT Assets Dashboard"
        description={`Fleet lifecycle, custody history, warranty status, and CapEx for ${entityName}`}
        activeModule="assets"
        primaryAction={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link href={tenantHref("/assets")}>Open Asset Registry</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href={tenantHref("/assets/new")}>
                <PlusIcon data-icon="inline-start" />
                Register Asset
              </Link>
            </Button>
          </>
        }
      />

      <section className="relative overflow-hidden rounded-lg border border-border bg-gradient-to-br from-card via-card to-(--pastel-lavender) p-6 shadow-sm sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-16 size-64 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="max-w-2xl space-y-3">
            <Badge variant="secondary" className="rounded-md px-3 py-1">FLEET CONTROL</Badge>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Every device, one clear view.</h2>
            <p className="text-sm leading-6 text-muted-foreground">Track deployment, available stock, and hardware that needs action across {entityName}.</p>
          </div>
          <div className="grid grid-cols-3 gap-2 rounded-lg border border-border/70 bg-background/80 p-3 text-center backdrop-blur-sm">
            <div className="px-2"><p className="text-2xl font-semibold tabular-nums">{metrics.deployedAssets}</p><p className="text-xs text-muted-foreground">Deployed</p></div>
            <div className="border-x border-border px-2"><p className="text-2xl font-semibold tabular-nums">{metrics.readyAssets}</p><p className="text-xs text-muted-foreground">Ready</p></div>
            <div className="px-2"><p className="text-2xl font-semibold tabular-nums">{metrics.repairAssets}</p><p className="text-xs text-muted-foreground">In service</p></div>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-12">
        <AssetFleetHeroCard
          className="lg:col-span-8"
          totalAssets={metrics.assets.length}
          totalBookValueIdr={metrics.totalBookValueIdr}
          deployed={metrics.deployedAssets}
          ready={metrics.readyAssets}
          service={metrics.repairAssets}
          attention={metrics.brokenOrRetiredAssets}
          deploymentRate={metrics.utilizationPct}
        />
        <div className="flex flex-col gap-3.5 lg:col-span-4">
          <KpiMetricCard
            tone="mint"
            label="Ready to Deploy"
            value={metrics.readyAssets}
            hint="Available for immediate allocation"
            icon={<LayersIcon className="size-4 text-(--status-emerald-fg)" />}
          />
          <KpiMetricCard
            tone={metrics.overdueLoanAssets.length > 0 ? "blush" : "lavender"}
            label="Active Loans"
            value={metrics.activeLoanAssets.length}
            hint={
              metrics.overdueLoanAssets.length > 0
                ? `${metrics.overdueLoanAssets.length} overdue loan(s)`
                : "All loans on schedule"
            }
            icon={<ArrowLeftRightIcon className="size-4 text-primary" />}
          />
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiMetricCard
          tone="lavender"
          label="Hardware Components"
          value={metrics.components.length}
          hint={`${metrics.installedComponentUnits} installed • ${metrics.readyComponentUnits} in stock`}
          icon={<CpuIcon className="size-4 text-primary" />}
        />
        <KpiMetricCard
          tone={metrics.lowStockConsumables.length > 0 ? "blush" : "mint"}
          label="Consumables Stock"
          value={metrics.totalConsumableUnits}
          hint={`${metrics.lowStockConsumables.length} low stock item(s)`}
          icon={<PackageIcon className="size-4 text-(--status-emerald-fg)" />}
        />
        <KpiMetricCard
          tone="peach"
          label="Aging Hardware (4+ Yrs)"
          value={metrics.agingAssets.length}
          hint="Reached replacement lifecycle"
          icon={<ClockIcon className="size-4 text-(--status-amber-fg)" />}
        />
        <KpiMetricCard
          tone="mint"
          label="Ready for Sale"
          value={metrics.readyForSaleAssets.length}
          hint="Approved for liquidation & sale"
          icon={<TagIcon className="size-4 text-(--status-emerald-fg)" />}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <AssetStatusDonutCard assets={metrics.assets} />
        <DepartmentDonutCard departmentBreakdown={metrics.departmentBreakdown} />
        <ComponentAllocationDonutCard
          readyUnits={metrics.readyComponentUnits}
          installedUnits={metrics.installedComponentUnits}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <LifecycleAgeBarCard ageBuckets={metrics.ageBuckets} />
        <TopVendorsBarCard vendorBreakdown={metrics.vendorBreakdown} />
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="min-w-0 lg:col-span-7">
          <CardHeader>
            <CardTitle>Recent Asset Custody &amp; Previous Holders</CardTitle>
            <CardDescription>
              Active assignments, returned devices with prior user, and remarks
            </CardDescription>
            <CardAction>
              <Button variant="outline" size="sm" asChild>
                <Link href={tenantHref("/assets/transactions")}>
                  Transactions
                </Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="px-0">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead className="px-4">Asset</TableHead>
                  <TableHead className="px-4">Category</TableHead>
                  <TableHead className="px-4">Status</TableHead>
                  <TableHead className="px-4">Holder / Previous</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {metrics.recentAssets.map(({ asset, prevHolder }) => (
                  <TableRow key={asset.id}>
                    <TableCell className="px-4">
                      <Link
                        href={tenantHref(`/assets/${asset.id}`)}
                        className="font-mono text-xs font-semibold text-primary hover:underline"
                      >
                        {asset.assetTag}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        {asset.brand} {asset.productName}
                      </p>
                    </TableCell>
                    <TableCell className="px-4 text-xs">
                      {asset.category}
                    </TableCell>
                    <TableCell className="px-4">
                      <AssetStatusBadge status={asset.status} />
                    </TableCell>
                    <TableCell className="px-4 text-xs">
                      <span className="font-medium text-foreground">
                        {asset.assignedUser ?? asset.locationName}
                      </span>
                      {prevHolder ? (
                        <p className="text-[11px] text-primary">
                          Prev: {prevHolder.name}
                        </p>
                      ) : null}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="min-w-0 lg:col-span-5">
          <CardHeader>
            <CardTitle>Refresh &amp; Replacement Candidates</CardTitle>
            <CardDescription>
              Non-retired assets at or beyond 4 years of service
            </CardDescription>
            <CardAction>
              <Button variant="outline" size="sm" asChild>
                <Link href={tenantHref("/assets/replacements")}>Planner</Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {metrics.agingAssets.length > 0 ? (
              metrics.agingAssets.slice(0, 4).map((a) => (
                <Link
                  key={a.id}
                  href={tenantHref(`/assets/${a.id}`)}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-xs hover:bg-secondary/60"
                >
                  <span className="truncate font-medium text-foreground">
                    <span className="font-mono text-primary">{a.assetTag}</span>{" "}
                    · {a.brand} {a.productName}
                  </span>
                  <span className="shrink-0 font-mono text-muted-foreground tabular-nums">
                    {getAssetAgeYears(a.purchaseDate).toFixed(1)} yrs
                  </span>
                </Link>
              ))
            ) : (
              <p className="text-xs text-muted-foreground">
                No assets past the 4-year refresh horizon in this scope.
              </p>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <InstalledComponentsTable components={metrics.components} />
        <ConsumableCheckoutsTable consumables={metrics.consumables} />
      </div>
    </div>
  );
}

/**
 * Dedicated Consumables, Components & Stock Opname Dashboard (/dashboard/inventory).
 */
export function InventoryModuleDashboard() {
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const scope = (
    tenant.isGroupMode ? "GRPA" : tenant.companyCode ?? "DB"
  ) as DashboardScopeCode;
  const entityName =
    scope === "GRPA" ? "All Group A Entities" : getTenantEntity(scope).name;
  const metrics = useLiveDashboardMetrics(scope);

  return (
    <div className="flex flex-col gap-5">
      <DashboardModuleHeader
        title="Consumables, Parts & Opname Dashboard"
        description={`Warehouse stock thresholds, component spares, last recipients, and physical counts for ${entityName}`}
        activeModule="inventory"
        primaryAction={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link href={tenantHref("/stock-counts")}>Stock Opname</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href={tenantHref("/consumables")}>
                <PackageIcon data-icon="inline-start" />
                Open Stock Inventory
              </Link>
            </Button>
          </>
        }
      />

      <DashboardPulse eyebrow="INVENTORY CONTROL" title="Stock health at a glance" description={`Spot low balances and active stock counts across ${entityName}.`} stats={[{ label: "Units on hand", value: metrics.totalConsumableUnits }, { label: "Low stock", value: metrics.lowStockConsumables.length + metrics.lowStockComponents.length }, { label: "Opname active", value: metrics.activeOpnameSessions.length }]} />

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiMetricCard
          tone="mint"
          label="Consumable Units On Hand"
          value={metrics.totalConsumableUnits}
          hint={`Across ${metrics.consumables.length} warehouse SKUs`}
          icon={<PackageIcon className="size-4 text-(--status-emerald-fg)" />}
        />
        <KpiMetricCard
          tone="blush"
          label="Low / Critical Stock SKUs"
          value={
            metrics.lowStockConsumables.length +
            metrics.lowStockComponents.length
          }
          hint={`${metrics.lowStockConsumables.length} consumables · ${metrics.lowStockComponents.length} parts`}
          icon={<AlertTriangleIcon className="size-4 text-(--status-rose-fg)" />}
        />
        <KpiMetricCard
          tone="lavender"
          label="Spare Hardware Components"
          value={metrics.spareComponentUnits}
          hint={`${metrics.components.length} component pools tracked`}
          icon={<CpuIcon className="size-4 text-primary" />}
        />
        <KpiMetricCard
          tone="peach"
          label="Active Stock Opname"
          value={metrics.activeOpnameSessions.length}
          hint={`${metrics.varianceItemsCount} variance item(s) detected`}
          icon={<ClipboardCheckIcon className="size-4 text-(--status-amber-fg)" />}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Low Stock &amp; Reorder Watchlist</CardTitle>
            <CardDescription>
              Items at or below safety stock threshold with last recipient
            </CardDescription>
            <CardAction>
              <Button variant="outline" size="sm" asChild>
                <Link href={tenantHref("/consumables/low-stock")}>
                  View All Alerts
                </Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="px-0">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead className="px-4">Item</TableHead>
                  <TableHead className="px-4">Balance</TableHead>
                  <TableHead className="px-4">Last Used By</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {metrics.lowStockConsumables.slice(0, 5).map((item) => {
                  const lastIssue = item.movements.find(
                    (m) => m.type === "Issue / handover",
                  );
                  return (
                    <TableRow key={item.id}>
                      <TableCell className="px-4">
                        <Link
                          href={tenantHref(`/consumables/${item.id}`)}
                          className="text-xs font-medium text-primary hover:underline"
                        >
                          {item.name}
                        </Link>
                        <p className="font-mono text-[11px] text-muted-foreground">
                          {item.sku} · {item.entityCode}
                        </p>
                      </TableCell>
                      <TableCell className="px-4 font-mono text-xs text-(--status-rose-fg) tabular-nums">
                        {item.qtyAvailable} / min {item.minAmt} {item.unit}
                      </TableCell>
                      <TableCell className="px-4 text-xs text-muted-foreground">
                        {lastIssue
                          ? `${lastIssue.recipientOrSource} (${lastIssue.date})`
                          : "No issues yet"}
                      </TableCell>
                    </TableRow>
                  );
                })}
                {metrics.lowStockConsumables.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={3}
                      className="h-20 text-center text-xs text-muted-foreground"
                    >
                      All consumable SKUs are above minimum threshold.
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Component Pools &amp; Recent Opname</CardTitle>
            <CardDescription>
              Spare RAM/SSD availability and physical count reconciliation
            </CardDescription>
            <CardAction>
              <Button variant="outline" size="sm" asChild>
                <Link href={tenantHref("/components")}>Open Components</Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {metrics.components.slice(0, 4).map((cmp) => {
              const spare = getComponentRemainingQty(cmp);
              return (
                <Link
                  key={cmp.id}
                  href={tenantHref(`/components/${cmp.id}`)}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-xs hover:bg-secondary/60"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">
                      {cmp.name}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {cmp.installations[0]
                        ? `Mounted in ${cmp.installations[0].assetTag}`
                        : cmp.detachmentHistory?.[0]
                          ? `Prev host: ${cmp.detachmentHistory[0].assetTag}`
                          : "Ready in spare bin"}
                    </p>
                  </div>
                  <Badge variant="outline" className="shrink-0 font-mono">
                    {spare}/{cmp.qtyTotal} spare
                  </Badge>
                </Link>
              );
            })}

            {metrics.stockCounts.slice(0, 2).map((sc) => (
              <Link
                key={sc.id}
                href={tenantHref(`/stock-counts/${sc.id}`)}
                className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs hover:bg-secondary/60"
              >
                <span className="truncate font-medium text-foreground">
                  <span className="font-mono text-primary">
                    {sc.countNumber}
                  </span>{" "}
                  · {sc.title}
                </span>
                <Badge variant="secondary">{sc.statusCode}</Badge>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/**
 * Dedicated Software Licenses & Seats Dashboard (/dashboard/licenses).
 */
export function LicensesModuleDashboard() {
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const scope = (
    tenant.isGroupMode ? "GRPA" : tenant.companyCode ?? "DB"
  ) as DashboardScopeCode;
  const entityName =
    scope === "GRPA" ? "All Group A Entities" : getTenantEntity(scope).name;
  const metrics = useLiveDashboardMetrics(scope);
  const openSeats = Math.max(0, metrics.totalSeats - metrics.usedSeats);

  return (
    <div className="flex flex-col gap-5">
      <DashboardModuleHeader
        title="Licenses & Seats Dashboard"
        description={`Seat allocation, contract expiration radar, and historical seat assignments for ${entityName}`}
        activeModule="licenses"
        primaryAction={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link href={tenantHref("/licenses/expiring")}>
                Expiring &amp; Renewals
              </Link>
            </Button>
            <Button size="sm" asChild>
              <Link href={tenantHref("/licenses")}>
                <KeyRoundIcon data-icon="inline-start" />
                Open License Pools
              </Link>
            </Button>
          </>
        }
      />

      <DashboardPulse eyebrow="LICENSE CONTROL" title="Seat usage and renewals" description={`Track allocation capacity and upcoming contract risks across ${entityName}.`} stats={[{ label: "License pools", value: metrics.licenses.length }, { label: "Seats in use", value: `${metrics.usedSeats}/${metrics.totalSeats}` }, { label: "Renewals due", value: metrics.expiringLicenses.length }]} />

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiMetricCard
          tone="lavender"
          label="Software License Pools"
          value={metrics.licenses.length}
          hint="Enterprise & OEM agreements"
          icon={<KeyRoundIcon className="size-4 text-primary" />}
        />
        <KpiMetricCard
          tone="mint"
          label="Allocated Seats"
          value={`${metrics.usedSeats}/${metrics.totalSeats}`}
          monoValue
          hint="Assigned to users or hardware"
          icon={<ShieldCheckIcon className="size-4 text-(--status-emerald-fg)" />}
        />
        <KpiMetricCard
          tone="peach"
          label="Open Available Seats"
          value={openSeats}
          hint="Ready for onboarding allocation"
          icon={<LayersIcon className="size-4 text-(--status-amber-fg)" />}
        />
        <KpiMetricCard
          tone="blush"
          label="Expiring / Expired Pools"
          value={metrics.expiringLicenses.length}
          hint="Contracts needing renewal"
          icon={<AlertTriangleIcon className="size-4 text-(--status-rose-fg)" />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Software Pools &amp; Expiration Status</CardTitle>
          <CardDescription>
            Seat utilization and renewal readiness per contract
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead className="px-4">Software Pool</TableHead>
                <TableHead className="px-4">Entity</TableHead>
                <TableHead className="px-4">Seats Used</TableHead>
                <TableHead className="px-4">Expiration</TableHead>
                <TableHead className="px-4">Remarks</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {metrics.licenses.map((lic) => {
                const used = getAllocatedSeatsCount(lic);
                return (
                  <TableRow key={lic.id}>
                    <TableCell className="px-4">
                      <Link
                        href={tenantHref(`/licenses/${lic.id}`)}
                        className="text-xs font-semibold text-primary hover:underline"
                      >
                        {lic.name}
                      </Link>
                      <p className="font-mono text-[11px] text-muted-foreground">
                        {lic.licenseCode} · {lic.manufacturer}
                      </p>
                    </TableCell>
                    <TableCell className="px-4 font-mono text-xs">
                      {lic.entityCode}
                    </TableCell>
                    <TableCell className="px-4 font-mono text-xs tabular-nums">
                      {used} / {lic.totalSeats}
                    </TableCell>
                    <TableCell className="px-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <LicenseExpirationBadge
                          expirationDate={lic.expirationDate}
                        />
                        {lic.expirationDate ? (
                          <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                            {lic.expirationDate}
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-xs truncate px-4 text-xs text-muted-foreground">
                      {lic.notes ?? "No remarks"}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * Dedicated Service Desk, Handover Notes & KB Dashboard (/dashboard/service-desk).
 */
export function ServiceDeskModuleDashboard() {
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const scope = (
    tenant.isGroupMode ? "GRPA" : tenant.companyCode ?? "DB"
  ) as DashboardScopeCode;
  const entityName =
    scope === "GRPA" ? "All Group A Entities" : getTenantEntity(scope).name;
  const metrics = useLiveDashboardMetrics(scope);

  return (
    <div className="flex flex-col gap-5">
      <DashboardModuleHeader
        title="Service Desk & Handovers Dashboard"
        description={`Live ticket queue, SLA compliance, employee handover sign-offs, and KB guides for ${entityName}`}
        activeModule="service-desk"
        primaryAction={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link href={tenantHref("/HANDOVER/new")}>
                <FileCheck2Icon data-icon="inline-start" />
                New Handover Note
              </Link>
            </Button>
            <Button size="sm" asChild>
              <Link href={tenantHref("/tickets/new")}>
                <PlusIcon data-icon="inline-start" />
                New Ticket
              </Link>
            </Button>
          </>
        }
      />

      <DashboardPulse eyebrow="SERVICE OPERATIONS" title="Queue health and follow-up" description={`Prioritize open requests, SLA risks, and pending employee sign-offs across ${entityName}.`} stats={[{ label: "Open tickets", value: metrics.openTickets.length }, { label: "SLA at risk", value: metrics.atRiskTickets.length }, { label: "Sign-offs pending", value: metrics.pendinghandovers.length }]} />

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiMetricCard
          tone="blush"
          label="Open Service Tickets"
          value={metrics.openTickets.length}
          hint={`${metrics.criticalOrHighTickets.length} P1/P2 priority open`}
          icon={<LifeBuoyIcon className="size-4 text-(--status-rose-fg)" />}
        />
        <KpiMetricCard
          tone="mint"
          label="SLA Compliance"
          value={`${metrics.slaCompliancePct}%`}
          monoValue
          hint={`${metrics.atRiskTickets.length} at risk or breached`}
          icon={<ShieldCheckIcon className="size-4 text-(--status-emerald-fg)" />}
        />
        <KpiMetricCard
          tone="peach"
          label="Pending Handover Notes"
          value={metrics.pendinghandovers.length}
          hint={`${metrics.signedhandovers.length} signed total`}
          icon={<FileCheck2Icon className="size-4 text-(--status-amber-fg)" />}
        />
        <KpiMetricCard
          tone="lavender"
          label="Knowledge Base SOPs"
          value={metrics.kbArticles.length}
          hint="Self-service & internal guides"
          icon={<BookOpenIcon className="size-4 text-primary" />}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="min-w-0 lg:col-span-7">
          <CardHeader>
            <CardTitle>Active Service Queue &amp; SLA</CardTitle>
            <CardDescription>
              Priority incidents and requests sorted by live SLA state
            </CardDescription>
            <CardAction>
              <Button variant="outline" size="sm" asChild>
                <Link href={tenantHref("/tickets/sla")}>SLA Rules</Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="px-0">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead className="px-4">Ticket</TableHead>
                  <TableHead className="px-4">Requester</TableHead>
                  <TableHead className="px-4">Status</TableHead>
                  <TableHead className="px-4">SLA</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {metrics.openTickets.slice(0, 6).map(({ ticket, sla }) => (
                  <TableRow key={ticket.id}>
                    <TableCell className="px-4">
                      <Link
                        href={tenantHref(`/tickets/${ticket.id}`)}
                        className="font-mono text-xs font-semibold text-primary hover:underline"
                      >
                        {ticket.ticketCode}
                      </Link>
                      <p className="max-w-xs truncate text-xs text-muted-foreground">
                        {ticket.subject}
                      </p>
                    </TableCell>
                    <TableCell className="px-4 text-xs">
                      {ticket.requesterName}
                    </TableCell>
                    <TableCell className="px-4">
                      <Badge variant="outline">{ticket.status.label}</Badge>
                    </TableCell>
                    <TableCell className="px-4 font-mono text-xs tabular-nums">
                      {sla.slaState}
                    </TableCell>
                  </TableRow>
                ))}
                {metrics.openTickets.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="h-20 text-center text-xs text-muted-foreground"
                    >
                      No open service tickets in this scope.
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="min-w-0 lg:col-span-5">
          <CardHeader>
            <CardTitle>Pending Handovers &amp; Top KB</CardTitle>
            <CardDescription>
              Awaiting digital signatures and frequent IT guides
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {metrics.pendinghandovers.slice(0, 3).map((b) => (
              <Link
                key={b.id}
                href={tenantHref(`/HANDOVER/${b.id}`)}
                className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-xs hover:bg-secondary/60"
              >
                <span className="truncate font-medium text-foreground">
                  <span className="font-mono text-primary">{b.handoverNumber}</span>{" "}
                  · {b.receivedByName}
                </span>
                <Badge variant="outline">{b.status.label}</Badge>
              </Link>
            ))}

            {metrics.kbArticles.slice(0, 3).map((kb) => (
              <Link
                key={kb.id}
                href={tenantHref(`/kb/${kb.id}`)}
                className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2 text-xs hover:bg-secondary/60"
              >
                <span className="truncate font-medium text-foreground">
                  {kb.title}
                </span>
                <ArrowRightIcon className="size-3.5 shrink-0 text-muted-foreground" />
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
