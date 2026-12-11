"use client";

import Link from "next/link";
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  CalendarClockIcon,
  FileCheck2Icon,
  KeyRoundIcon,
  LaptopIcon,
  LifeBuoyIcon,
  PackageIcon,
  PlusIcon,
  ShieldCheckIcon,
  WrenchIcon,
} from "lucide-react";

import { useCan } from "@/components/ability-context";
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
import { getTenantEntity } from "@/lib/design-system";
import {
  AssetHealthOverviewCard,
  WorkspaceThroughputCard,
} from "./fleet-charts";
import { WorkspaceOperationsQueueCard } from "./fleet-tables";
import { DashboardModuleHeader } from "./module-dashboards";
import {
  type DashboardScopeCode,
  useLiveDashboardMetrics,
} from "./use-live-dashboard-metrics";

export function DashboardOverview({ userEmail }: { userEmail: string }) {
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const canReadAssets = useCan("assets:read");
  const canReadConsumables = useCan("consumables:read");
  const canReadLicenses = useCan("licenses:read");
  const canReadTickets = useCan("tickets:read");

  const scope = (
    tenant.isGroupMode ? "GRPA" : tenant.companyCode ?? "DB"
  ) as DashboardScopeCode;
  const entityName =
    scope === "GRPA" ? "All Group A Entities" : getTenantEntity(scope).name;
  const metrics = useLiveDashboardMetrics(scope);

  const assetHealthSummary = {
    deployed: metrics.deployedAssets,
    ready: metrics.readyAssets,
    service: metrics.repairAssets,
    attention: metrics.brokenOrRetiredAssets,
    allocationPercent: metrics.utilizationPct,
    departmentBreakdown: metrics.departmentBreakdown,
  };

  const moduleCards = [
    {
      show: canReadAssets,
      title: "IT Assets Dashboard",
      metric: `${metrics.assets.length} units`,
      subtitle: `${metrics.deployedAssets} deployed · ${metrics.readyAssets} ready`,
      href: "/dashboard/assets",
      icon: LaptopIcon,
      tint: "bg-(--pastel-lavender)",
    },
    {
      show: canReadConsumables,
      title: "Consumables & Parts",
      metric: `${metrics.lowStockConsumables.length + metrics.lowStockComponents.length} alerts`,
      subtitle: `${metrics.totalConsumableUnits} stock · ${metrics.spareComponentUnits} spares`,
      href: "/dashboard/inventory",
      icon: PackageIcon,
      tint: "bg-(--pastel-mint)",
    },
    {
      show: canReadLicenses,
      title: "Licenses & Seats",
      metric: `${metrics.usedSeats}/${metrics.totalSeats} seats`,
      subtitle: `${metrics.expiringLicenses.length} expiring or expired`,
      href: "/dashboard/licenses",
      icon: KeyRoundIcon,
      tint: "bg-(--pastel-peach)",
    },
    {
      show: canReadTickets,
      title: "Service Desk & handover",
      metric: `${metrics.openTickets.length} open`,
      subtitle: `${metrics.pendinghandovers.length} pending handovers · ${metrics.slaCompliancePct}% SLA`,
      href: "/dashboard/service-desk",
      icon: LifeBuoyIcon,
      tint: "bg-(--pastel-blush)",
    },
  ].filter((c) => c.show);

  return (
    <div className="flex flex-col gap-6">
      
      <DashboardModuleHeader
        title="Executive Operations Overview"
        description={`${entityName} consolidated snapshot for ${userEmail}`}
        activeModule="overview"
        primaryAction={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link href={tenantHref("/assets")}>Browse Assets</Link>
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
        <div className="pointer-events-none absolute -right-12 -top-20 size-64 rounded-full bg-primary/5 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <Badge variant="secondary" className="rounded-md px-3 py-1">IT OPERATIONS</Badge>
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Your IT, at a glance.</h2>
            <p className="text-sm leading-6 text-muted-foreground">A live view of equipment, service health, and work that needs attention across {entityName}.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" asChild><Link href={tenantHref("/assets")}>View inventory <ArrowRightIcon data-icon="inline-end" /></Link></Button>
            <Button asChild><Link href={tenantHref("/assets/new")}><PlusIcon data-icon="inline-start" /> Add equipment</Link></Button>
          </div>
        </div>
      </section>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiMetricCard
          tone="lavender"
          label="Cataloged Assets"
          value={metrics.assets.length}
          hint={`${metrics.deployedAssets} active in use`}
          icon={<LaptopIcon className="size-4 text-primary" />}
        />
        <KpiMetricCard
          tone="peach"
          label="Pending Handovers"
          value={metrics.pendinghandovers.length}
          hint="Awaiting employee sign-off"
          icon={<FileCheck2Icon className="size-4 text-(--status-amber-fg)" />}
        />
        <KpiMetricCard
          tone="blush"
          label="Open Service Tickets"
          value={metrics.openTickets.length}
          hint={`${metrics.atRiskTickets.length} SLA at risk / breached`}
          icon={<LifeBuoyIcon className="size-4 text-(--status-rose-fg)" />}
        />
        <KpiMetricCard
          tone="mint"
          label="SLA Compliance"
          value={`${metrics.slaCompliancePct}%`}
          monoValue
          hint={`${metrics.lowStockConsumables.length} low-stock SKUs`}
          icon={<ShieldCheckIcon className="size-4 text-(--status-emerald-fg)" />}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <Card className="min-w-0 lg:col-span-7">
          <CardHeader>
            <CardTitle>Recent Asset Activity</CardTitle>
            <CardDescription>Latest asset records and current custody across {entityName}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {metrics.recentAssets.length ? metrics.recentAssets.slice(0, 5).map(({ asset, prevHolder }) => (
              <Link key={asset.id} href={tenantHref(`/assets/${asset.id}`)} className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border px-3 py-2.5 transition-colors hover:bg-secondary/40">
                <span className="min-w-0"><span className="font-mono text-xs font-semibold text-primary">{asset.assetTag}</span><span className="ml-2 text-sm font-medium">{asset.brand} {asset.productName}</span><span className="block truncate text-xs text-muted-foreground">{asset.assignedUser ? `Assigned to ${asset.assignedUser}` : `Stored at ${asset.locationName}`}{prevHolder ? ` · Previous: ${prevHolder.name}` : ""}</span></span>
                <Badge variant="outline">{asset.status.label}</Badge>
              </Link>
            )) : <p className="py-8 text-center text-sm text-muted-foreground">No recent asset activity in this scope.</p>}
            <Button variant="ghost" size="sm" className="w-full" asChild><Link href={tenantHref("/assets/transactions")}>View all transactions <ArrowRightIcon data-icon="inline-end" /></Link></Button>
          </CardContent>
        </Card>

        <Card className="min-w-0 lg:col-span-5">
          <CardHeader>
            <CardTitle>Low Inventory</CardTitle>
            <CardDescription>Consumables and components at or below minimum stock</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {[...metrics.lowStockConsumables.map((item) => ({ id: item.id, name: item.name, available: item.qtyAvailable, minimum: item.minAmt, kind: "Consumable" })), ...metrics.lowStockComponents.map((item) => ({ id: item.id, name: item.name, available: Math.max(0, item.qtyTotal - item.installations.reduce((sum, installation) => sum + installation.quantity, 0)), minimum: item.minAmt, kind: "Component" }))].slice(0, 6).map((item) => (
              <div key={`${item.kind}-${item.id}`} className="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2.5">
                <span className="min-w-0"><span className="block truncate text-sm font-medium">{item.name}</span><span className="text-xs text-muted-foreground">{item.kind} · minimum {item.minimum}</span></span>
                <Badge variant={item.available === 0 ? "destructive" : "secondary"}>{item.available} left</Badge>
              </div>
            ))}
            {metrics.lowStockConsumables.length + metrics.lowStockComponents.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">No low inventory items.</p> : null}
            <Button variant="ghost" size="sm" className="w-full" asChild><Link href={tenantHref("/dashboard/inventory")}>Open inventory dashboard <ArrowRightIcon data-icon="inline-end" /></Link></Button>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Needs Attention</CardTitle>
          <CardDescription>Operational items that may need follow-up</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Audits overdue", value: metrics.assets.filter((asset) => asset.lastAuditAt && (Date.now() - new Date(asset.lastAuditAt).getTime()) > 365 * 24 * 60 * 60 * 1000).length, href: "/assets/transactions", icon: CalendarClockIcon },
            { label: "Assets in repair", value: metrics.repairAssets, href: "/dashboard/assets", icon: WrenchIcon },
            { label: "Past refresh age", value: metrics.agingAssets.length, href: "/assets/replacements", icon: AlertTriangleIcon },
            { label: "SLA at risk", value: metrics.atRiskTickets.length, href: "/dashboard/service-desk", icon: LifeBuoyIcon },
          ].map((item) => {
            const Icon = item.icon;
            return <Link key={item.label} href={tenantHref(item.href)} className="flex items-center justify-between gap-3 rounded-md border border-border p-4 transition-colors hover:bg-secondary/40"><span className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-md bg-secondary"><Icon className="size-4 text-muted-foreground" /></span><span className="text-sm font-medium">{item.label}</span></span><span className="font-mono text-xl font-semibold tabular-nums">{item.value}</span></Link>;
          })}
        </CardContent>
      </Card>

      {moduleCards.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {moduleCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={tenantHref(card.href)}
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-4 transition-colors hover:bg-secondary/50"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex size-10 shrink-0 items-center justify-center rounded-md text-foreground ${card.tint}`}
                  >
                    <Icon className="size-4" />
                  </span>
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate text-xs font-medium text-muted-foreground">
                      {card.title}
                    </span>
                    <span className="font-mono text-base font-bold text-foreground tabular-nums">
                      {card.metric}
                    </span>
                    <span className="truncate text-[11px] text-muted-foreground">
                      {card.subtitle}
                    </span>
                  </div>
                </div>
                <ArrowRightIcon className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            );
          })}
        </div>
      ) : null}

      <div className="grid gap-5 lg:grid-cols-12">
        <WorkspaceThroughputCard />
        <AssetHealthOverviewCard summary={assetHealthSummary} />
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <WorkspaceOperationsQueueCard scopeCode={scope} />

        <Card className="min-w-0 lg:col-span-5">
          <CardHeader>
            <CardTitle>Module Dashboards &amp; Shortcuts</CardTitle>
            <CardDescription>
              Open a dedicated dashboard or workflow for each module
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2.5">
            {moduleCards.map((card) => (
              <Button
                key={card.href}
                variant="outline"
                className="justify-between"
                asChild
              >
                <Link href={tenantHref(card.href)}>
                  <span>{card.title}</span>
                  <Badge variant="secondary" className="font-mono">
                    {card.metric}
                  </Badge>
                </Link>
              </Button>
            ))}
            <Button variant="outline" className="justify-between" asChild>
              <Link href="/portal">
                <span>Employee Portal Preview</span>
                <ArrowRightIcon data-icon="inline-end" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
