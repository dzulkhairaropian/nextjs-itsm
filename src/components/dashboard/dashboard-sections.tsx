"use client";

import Link from "next/link";
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  BookOpenIcon,
  CheckCircle2Icon,
  ClipboardListIcon,
  CpuIcon,
  FileCheck2Icon,
  KeyRoundIcon,
  LaptopIcon,
  LifeBuoyIcon,
  PackageIcon,
  ShieldCheckIcon,
} from "lucide-react";

import { useCan } from "@/components/ability-context";
import { KpiMetricCard } from "@/components/ds/module-section-header";
import { useTenantHref } from "@/components/tenant-context";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatIdr, getAssetAgeYears } from "@/modules/itam/mock-assets";
import {
  getAllocatedSeatsCount,
  getLicenseExpirationState,
} from "@/modules/licenses/mock-licenses";
import type { LiveDashboardMetrics } from "./use-live-dashboard-metrics";

/**
 * Shared 6-card KPI strip summarizing live metrics across all ITAM and ITSM
 * modules, filtered by the user's CASL permissions.
 */
export function UnifiedKpiStrip({
  metrics,
}: {
  metrics: LiveDashboardMetrics;
}) {
  const canReadAssets = useCan("assets:read");
  const canReadTickets = useCan("tickets:read");
  const canReadBast = useCan("bast:read");
  const canReadConsumables = useCan("consumables:read");
  const canReadLicenses = useCan("licenses:read");

  const lowAlerts =
    metrics.lowStockConsumables.length + metrics.lowStockComponents.length;

  return (
    <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {canReadAssets ? (
        <KpiMetricCard
          tone="lavender"
          label="IT Assets"
          value={metrics.assets.length}
          hint={`${metrics.deployedAssets} deployed · ${metrics.readyAssets} ready`}
          icon={<LaptopIcon className="size-4 text-primary" />}
        />
      ) : null}

      {canReadTickets ? (
        <KpiMetricCard
          tone="blush"
          label="Open Tickets"
          value={metrics.openTickets.length}
          hint={`${metrics.slaCompliancePct}% SLA · ${metrics.atRiskTickets.length} at risk`}
          icon={<LifeBuoyIcon className="size-4 text-(--status-rose-fg)" />}
        />
      ) : null}

      {canReadBast ? (
        <KpiMetricCard
          tone="peach"
          label="Pending Handovers"
          value={metrics.pendingBasts.length}
          hint={`${metrics.signedBasts.length} signed total`}
          icon={<FileCheck2Icon className="size-4 text-(--status-amber-fg)" />}
        />
      ) : null}

      {canReadConsumables ? (
        <KpiMetricCard
          tone="mint"
          label="Stock & Parts"
          value={`${metrics.totalConsumableUnits + metrics.spareComponentUnits}`}
          monoValue
          hint={`${lowAlerts} low alert${lowAlerts === 1 ? "" : "s"} across ${metrics.consumables.length + metrics.components.length} pools`}
          icon={<PackageIcon className="size-4 text-(--status-emerald-fg)" />}
        />
      ) : null}

      {canReadLicenses ? (
        <KpiMetricCard
          tone="lavender"
          label="License Seats"
          value={`${metrics.usedSeats}/${metrics.totalSeats}`}
          monoValue
          hint={`${metrics.expiringLicenses.length} expiring or expired`}
          icon={<KeyRoundIcon className="size-4 text-primary" />}
        />
      ) : null}

      <KpiMetricCard
        tone="mint"
        label="Opname & KB"
        value={metrics.activeOpnameSessions.length}
        hint={`${metrics.varianceItemsCount} variances · ${metrics.kbArticles.length} KB docs`}
        icon={<ClipboardListIcon className="size-4 text-(--status-emerald-fg)" />}
      />
    </div>
  );
}

/**
 * Clickable "Action Required Today" strip highlighting immediate operational
 * items across Tickets, BAST, Stock, Licenses, Stock Opname, and Refresh.
 */
export function ActionRequiredRadar({
  metrics,
}: {
  metrics: LiveDashboardMetrics;
}) {
  const tenantHref = useTenantHref();

  const items = [
    metrics.atRiskTickets.length > 0
      ? {
          id: "tickets-risk",
          label: `${metrics.atRiskTickets.length} Ticket SLA At Risk / Breached`,
          detail: `${metrics.criticalOrHighTickets.length} P1/P2 open`,
          href: tenantHref("/tickets"),
          toneClass:
            "border-(--status-rose-border) bg-(--status-rose-bg) text-(--status-rose-fg)",
          icon: LifeBuoyIcon,
        }
      : null,
    metrics.pendingBasts.length > 0
      ? {
          id: "bast-pending",
          label: `${metrics.pendingBasts.length} Handover Notes Awaiting Sign-Off`,
          detail: "Pending employee signature",
          href: tenantHref("/bast"),
          toneClass:
            "border-(--status-amber-border) bg-(--status-amber-bg) text-(--status-amber-fg)",
          icon: FileCheck2Icon,
        }
      : null,
    metrics.lowStockConsumables.length + metrics.lowStockComponents.length > 0
      ? {
          id: "stock-low",
          label: `${metrics.lowStockConsumables.length + metrics.lowStockComponents.length} Low Stock / Spare Alerts`,
          detail: `${metrics.lowStockConsumables.length} consumables · ${metrics.lowStockComponents.length} components`,
          href: tenantHref("/consumables/low-stock"),
          toneClass:
            "border-(--status-amber-border) bg-(--status-amber-bg) text-(--status-amber-fg)",
          icon: PackageIcon,
        }
      : null,
    metrics.expiringLicenses.length > 0
      ? {
          id: "licenses-expiring",
          label: `${metrics.expiringLicenses.length} License Pool(s) Expiring / Expired`,
          detail: "Review renewals & seat reclamation",
          href: tenantHref("/licenses/expiring"),
          toneClass:
            "border-(--status-purple-border) bg-(--status-purple-bg) text-(--status-purple-fg)",
          icon: KeyRoundIcon,
        }
      : null,
    metrics.varianceItemsCount > 0 || metrics.activeOpnameSessions.length > 0
      ? {
          id: "opname-variance",
          label: `${metrics.activeOpnameSessions.length} Active Opname · ${metrics.varianceItemsCount} Variance(s)`,
          detail: "Physical audit reconciliation",
          href: tenantHref("/stock-counts"),
          toneClass:
            "border-(--status-sky-border) bg-(--status-sky-bg) text-(--status-sky-fg)",
          icon: ClipboardListIcon,
        }
      : null,
    metrics.agingAssets.length > 0
      ? {
          id: "assets-aging",
          label: `${metrics.agingAssets.length} Hardware Refresh Candidate(s) (4y+)`,
          detail: `CapEx footprint ${formatIdr(metrics.totalCapexIdr)}`,
          href: tenantHref("/assets/replacements"),
          toneClass:
            "border-border bg-(--pastel-lavender) text-foreground",
          icon: LaptopIcon,
        }
      : null,
  ].filter((x): x is NonNullable<typeof x> => x !== null);

  if (items.length === 0) {
    return (
      <div className="flex items-center gap-2.5 rounded-xl border border-(--status-emerald-border) bg-(--status-emerald-bg) px-4 py-3 text-xs font-medium text-(--status-emerald-fg)">
        <CheckCircle2Icon className="size-4 shrink-0" />
        All SLA timers, handover signatures, stock thresholds, and license
        renewals are currently healthy.
      </div>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <AlertTriangleIcon className="size-4 text-(--status-amber-fg)" />
          <CardTitle className="text-base">Action Required Today</CardTitle>
        </div>
        <CardDescription>
          Click any radar item to jump directly to the queue that needs review
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.id}
                href={item.href}
                className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background p-3 transition-colors hover:bg-secondary/60"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex size-9 shrink-0 items-center justify-center rounded-lg border ${item.toneClass}`}
                  >
                    <Icon className="size-4" />
                  </span>
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate text-xs font-semibold text-foreground">
                      {item.label}
                    </span>
                    <span className="truncate text-[11px] text-muted-foreground">
                      {item.detail}
                    </span>
                  </div>
                </div>
                <ArrowRightIcon className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Focused ITAM & Inventory tab inside the unified dashboard covering Assets,
 * Consumables, Components, Licenses, and Stock Opname.
 */
export function ItamFocusTabContent({
  metrics,
}: {
  metrics: LiveDashboardMetrics;
}) {
  const tenantHref = useTenantHref();

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Asset Category &amp; Lifecycle Breakdown</CardTitle>
            <CardDescription>
              Hardware fleet composition ({formatIdr(metrics.totalCapexIdr)}{" "}
              total valuation)
            </CardDescription>
            <CardAction>
              <Button variant="outline" size="sm" asChild>
                <Link href={tenantHref("/assets")}>Open Assets</Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid gap-2.5 sm:grid-cols-2">
              {metrics.categoryBreakdown.map((cat) => (
                <div
                  key={cat.category}
                  className="flex items-center justify-between rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs"
                >
                  <span className="font-medium text-foreground">
                    {cat.category}
                  </span>
                  <Badge variant="secondary" className="font-mono tabular-nums">
                    {cat.units}
                  </Badge>
                </div>
              ))}
            </div>

            {metrics.agingAssets.length > 0 ? (
              <div className="flex flex-col gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  Top Refresh Candidates (Age &ge; 4 Years)
                </span>
                {metrics.agingAssets.slice(0, 4).map((a) => (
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
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Consumables, Components &amp; Licenses</CardTitle>
            <CardDescription>
              Warehouse spare capacity and software seat renewals
            </CardDescription>
            <CardAction>
              <Button variant="outline" size="sm" asChild>
                <Link href={tenantHref("/consumables")}>Open Inventory</Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-xs">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-border bg-(--pastel-mint) p-3">
                <span className="text-muted-foreground">Consumable SKUs</span>
                <p className="pt-1 font-mono text-lg font-bold tabular-nums text-foreground">
                  {metrics.consumables.length}
                </p>
                <span className="text-[11px] text-muted-foreground">
                  {metrics.lowStockConsumables.length} low stock
                </span>
              </div>
              <div className="rounded-xl border border-border bg-(--pastel-lavender) p-3">
                <span className="text-muted-foreground">Spare Parts</span>
                <p className="pt-1 font-mono text-lg font-bold tabular-nums text-foreground">
                  {metrics.spareComponentUnits}
                </p>
                <span className="text-[11px] text-muted-foreground">
                  {metrics.components.length} component pools
                </span>
              </div>
              <div className="rounded-xl border border-border bg-(--pastel-sky) p-3">
                <span className="text-muted-foreground">Software Seats</span>
                <p className="pt-1 font-mono text-lg font-bold tabular-nums text-foreground">
                  {metrics.usedSeats}/{metrics.totalSeats}
                </p>
                <span className="text-[11px] text-muted-foreground">
                  {metrics.expiringLicenses.length} expiring
                </span>
              </div>
            </div>

            {metrics.licenses.slice(0, 4).map((lic) => {
              const state = getLicenseExpirationState(lic.expirationDate);
              return (
                <Link
                  key={lic.id}
                  href={tenantHref(`/licenses/${lic.id}`)}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 hover:bg-secondary/60"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <CpuIcon className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="truncate font-medium text-foreground">
                      {lic.name}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 font-mono tabular-nums">
                    <span className="text-muted-foreground">
                      {getAllocatedSeatsCount(lic)}/{lic.totalSeats}
                    </span>
                    <Badge
                      variant="outline"
                      className={
                        state === "Expired" || state === "Expiring Soon"
                          ? "border-(--status-rose-border) bg-(--status-rose-bg) text-(--status-rose-fg)"
                          : ""
                      }
                    >
                      {state}
                    </Badge>
                  </div>
                </Link>
              );
            })}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Stock Opname &amp; Physical Audit Sessions</CardTitle>
          <CardDescription>
            Live inventory reconciliation across warehouse and storage locations
          </CardDescription>
          <CardAction>
            <Button variant="outline" size="sm" asChild>
              <Link href={tenantHref("/stock-counts")}>Open Opname</Link>
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="px-0">
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead className="px-4">Session</TableHead>
                <TableHead className="px-4">Location</TableHead>
                <TableHead className="px-4">Auditor</TableHead>
                <TableHead className="px-4">Items</TableHead>
                <TableHead className="px-4">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {metrics.stockCounts.slice(0, 5).map((sc) => (
                <TableRow key={sc.id}>
                  <TableCell className="px-4 font-mono text-xs font-semibold">
                    <Link
                      href={tenantHref(`/stock-counts/${sc.id}`)}
                      className="text-primary hover:underline"
                    >
                      {sc.countNumber}
                    </Link>
                  </TableCell>
                  <TableCell className="px-4 text-xs">
                    {sc.title} · {sc.locationName}
                  </TableCell>
                  <TableCell className="px-4 text-xs text-muted-foreground">
                    {sc.auditorName}
                  </TableCell>
                  <TableCell className="px-4 font-mono text-xs tabular-nums">
                    {sc.items.length} tracked
                  </TableCell>
                  <TableCell className="px-4">
                    <Badge variant="outline">{sc.statusCode}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * Focused Service Desk, Handover Notes (BAST), and Knowledge Base tab inside
 * the unified dashboard.
 */
export function ItsmFocusTabContent({
  metrics,
}: {
  metrics: LiveDashboardMetrics;
}) {
  const tenantHref = useTenantHref();

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Service Desk Queue &amp; SLA Health</CardTitle>
            <CardDescription>
              {metrics.slaCompliancePct}% SLA compliance across{" "}
              {metrics.tickets.length} tracked requests
            </CardDescription>
            <CardAction>
              <Button variant="outline" size="sm" asChild>
                <Link href={tenantHref("/tickets")}>Open Tickets</Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {metrics.ticketStatusBreakdown.map((item) => (
                <div
                  key={item.status}
                  className="rounded-xl border border-border bg-secondary p-3 text-center"
                >
                  <p className="text-[11px] text-muted-foreground">
                    {item.status}
                  </p>
                  <p className="pt-1 font-mono text-lg font-bold tabular-nums text-foreground">
                    {item.count}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-2">
              {metrics.openTickets.slice(0, 5).map(({ ticket, sla }) => (
                <Link
                  key={ticket.id}
                  href={tenantHref(`/tickets/${ticket.id}`)}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2 text-xs hover:bg-secondary/60"
                >
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate font-medium text-foreground">
                      <span className="font-mono text-primary">
                        {ticket.ticketCode}
                      </span>{" "}
                      · {ticket.subject}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {ticket.requesterName} →{" "}
                      {ticket.assigneeName ?? "Unassigned"}
                    </span>
                  </div>
                  <Badge variant="outline" className="shrink-0 font-mono">
                    {sla.slaState}
                  </Badge>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Handover Notes &amp; Self-Service KB</CardTitle>
            <CardDescription>
              {metrics.pendingBasts.length} handover notes pending signature ·{" "}
              {metrics.kbArticles.length} KB articles available
            </CardDescription>
            <CardAction>
              <Button variant="outline" size="sm" asChild>
                <Link href={tenantHref("/bast")}>Open Handovers</Link>
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent className="flex flex-col gap-3 text-xs">
            <div className="flex flex-col gap-2">
              <span className="flex items-center gap-1.5 font-medium text-muted-foreground">
                <ShieldCheckIcon className="size-3.5" />
                Recent Handover Documents
              </span>
              {metrics.basts.slice(0, 4).map((b) => (
                <Link
                  key={b.id}
                  href={tenantHref(`/bast/${b.id}`)}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 hover:bg-secondary/60"
                >
                  <span className="truncate font-medium text-foreground">
                    <span className="font-mono text-primary">
                      {b.bastNumber}
                    </span>{" "}
                    · {b.receivedByName}
                  </span>
                  <Badge variant="outline">{b.status.label}</Badge>
                </Link>
              ))}
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <span className="flex items-center gap-1.5 font-medium text-muted-foreground">
                <BookOpenIcon className="size-3.5" />
                Popular Knowledge Base SOPs
              </span>
              {metrics.kbArticles.slice(0, 3).map((kb) => (
                <Link
                  key={kb.id}
                  href={tenantHref(`/kb/${kb.id}`)}
                  className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 hover:bg-secondary/60"
                >
                  <span className="truncate font-medium text-foreground">
                    {kb.title}
                  </span>
                  <Badge variant="secondary" className="shrink-0">
                    {kb.audience === "public_portal" ? "Portal" : "Internal"}
                  </Badge>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
