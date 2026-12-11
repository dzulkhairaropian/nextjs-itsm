"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRightIcon,
  FileCheck2Icon,
  FlameIcon,
  KeyRoundIcon,
  MinusIcon,
  PackageIcon,
  PenToolIcon,
} from "lucide-react";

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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AssetStatusBadge } from "@/modules/itam/components/asset-badges";
import { getComponentRemainingQty } from "@/modules/components/mock-components";
import {
  getAllocatedSeatsCount,
  getLicenseExpirationState,
} from "@/modules/licenses/mock-licenses";
import {
  type DashboardScopeCode,
  useLiveDashboardMetrics,
} from "./use-live-dashboard-metrics";

function TicketPriorityCell({ code, label }: { code: string; label: string }) {
  if (code === "P1_CRIT") {
    return (
      <Badge
        variant="outline"
        className="border-(--status-rose-border) bg-(--status-rose-bg) text-(--status-rose-fg)"
      >
        <FlameIcon data-icon="inline-start" />
        {label}
      </Badge>
    );
  }
  if (code === "P2_HIGH") {
    return (
      <Badge
        variant="outline"
        className="border-(--status-amber-border) bg-(--status-amber-bg) text-(--status-amber-fg)"
      >
        <MinusIcon data-icon="inline-start" />
        {label}
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="border-(--status-sky-border) bg-(--status-sky-bg) text-(--status-sky-fg)"
    >
      <MinusIcon data-icon="inline-start" />
      {label}
    </Badge>
  );
}

/**
 * Live unified operational action queue pulling real-time tickets, handover
 * notes, low stock/renewals, and recent asset custody movements.
 */
export function WorkspaceOperationsQueueCard({
  scopeCode,
}: {
  scopeCode?: DashboardScopeCode;
}) {
  const [tab, setTab] = useState<"tickets" | "handover" | "stock" | "assets">(
    "tickets",
  );
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const resolvedScope =
    scopeCode ??
    ((tenant.isGroupMode ? "GRPA" : tenant.companyCode ?? "DB") as DashboardScopeCode);
  const metrics = useLiveDashboardMetrics(resolvedScope);

  const ticketRows = (
    metrics.openTickets.length > 0 ? metrics.openTickets : metrics.ticketsWithSla
  ).slice(0, 5);
  const handoverRows = [...metrics.pendinghandovers, ...metrics.signedhandovers].slice(0, 5);
  const stockRenewalCount =
    metrics.lowStockConsumables.length +
    metrics.lowStockComponents.length +
    metrics.expiringLicenses.length;

  return (
    <Card className="min-w-0 lg:col-span-7">
      <CardHeader>
        <CardTitle>Live Action Queue</CardTitle>
        <CardDescription>
          Real-time service desk tickets, pending handovers, stock alerts, and
          custody updates
        </CardDescription>
        <CardAction>
          <Button variant="outline" size="sm" asChild>
            <Link
              href={tenantHref(
                tab === "tickets"
                  ? "/tickets"
                  : tab === "handover"
                    ? "/handover"
                    : tab === "stock"
                      ? "/consumables/low-stock"
                      : "/assets",
              )}
            >
              View Module
              <ArrowUpRightIcon data-icon="inline-end" />
            </Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <Tabs
          value={tab}
          onValueChange={(next) =>
            setTab(next as "tickets" | "handover" | "stock" | "assets")
          }
          className="flex flex-col gap-4"
        >
          <TabsList className="flex h-auto flex-wrap justify-start gap-1">
            <TabsTrigger value="tickets">
              Service Tickets ({metrics.openTickets.length})
            </TabsTrigger>
            <TabsTrigger value="handover">
              Handover Notes ({metrics.pendinghandovers.length} pending)
            </TabsTrigger>
            <TabsTrigger value="stock">
              Stock &amp; Renewals ({stockRenewalCount})
            </TabsTrigger>
            <TabsTrigger value="assets">
              Recent Assets ({metrics.recentAssets.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="tickets">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs font-medium">Ticket</TableHead>
                  <TableHead className="text-xs font-medium">Subject</TableHead>
                  <TableHead className="text-xs font-medium">Priority</TableHead>
                  <TableHead className="text-xs font-medium">SLA</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ticketRows.length > 0 ? (
                  ticketRows.map(({ ticket, sla }) => (
                    <TableRow key={ticket.id}>
                      <TableCell className="font-mono text-[13px] font-medium tabular-nums">
                        <Link
                          href={tenantHref(`/tickets/${ticket.id}`)}
                          className="text-primary hover:underline"
                        >
                          {ticket.ticketCode}
                        </Link>
                      </TableCell>
                      <TableCell className="max-w-xs truncate text-[13px]">
                        {ticket.subject}
                      </TableCell>
                      <TableCell>
                        <TicketPriorityCell
                          code={ticket.priority.code}
                          label={ticket.priority.name}
                        />
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">
                        {sla.slaState}
                        {!ticket.status.isResolved &&
                        !ticket.status.isPaused &&
                        sla.ttrRemainingMinutes > 0
                          ? ` · ${Math.floor(sla.ttrRemainingMinutes / 60)}h ${sla.ttrRemainingMinutes % 60}m`
                          : ""}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="h-20 text-center text-xs text-muted-foreground"
                    >
                      No open tickets in this scope.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TabsContent>

          <TabsContent value="handover">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs font-medium">Document</TableHead>
                  <TableHead className="text-xs font-medium">
                    Recipient
                  </TableHead>
                  <TableHead className="text-xs font-medium">Items</TableHead>
                  <TableHead className="text-xs font-medium">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {handoverRows.length > 0 ? (
                  handoverRows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="font-mono text-[13px] font-medium tabular-nums">
                        <Link
                          href={tenantHref(`/HANDOVER/${row.id}`)}
                          className="text-primary hover:underline"
                        >
                          {row.handoverNumber}
                        </Link>
                      </TableCell>
                      <TableCell className="text-[13px]">
                        {row.receivedByName}
                      </TableCell>
                      <TableCell className="text-[13px] text-muted-foreground">
                        {row.items.length} item{row.items.length > 1 ? "s" : ""} (
                        {row.items[0]?.name ?? row.docType})
                      </TableCell>
                      <TableCell>
                        {row.status.isSigned ? (
                          <Badge
                            variant="outline"
                            className="border-(--status-emerald-border) bg-(--status-emerald-bg) text-(--status-emerald-fg)"
                          >
                            <FileCheck2Icon data-icon="inline-start" />
                            Signed
                          </Badge>
                        ) : (
                          <Badge
                            variant="outline"
                            className="border-(--status-amber-border) bg-(--status-amber-bg) text-(--status-amber-fg)"
                          >
                            <PenToolIcon data-icon="inline-start" />
                            {row.status.label}
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="h-20 text-center text-xs text-muted-foreground"
                    >
                      No handover notes recorded yet.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TabsContent>

          <TabsContent value="stock">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs font-medium">Type</TableHead>
                  <TableHead className="text-xs font-medium">Item</TableHead>
                  <TableHead className="text-xs font-medium">Entity</TableHead>
                  <TableHead className="text-xs font-medium">
                    Condition
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {metrics.lowStockConsumables.slice(0, 3).map((c) => (
                  <TableRow key={`con-${c.id}`}>
                    <TableCell>
                      <Badge variant="outline" className="gap-1">
                        <PackageIcon className="size-3" />
                        Consumable
                      </Badge>
                    </TableCell>
                    <TableCell className="text-[13px] font-medium">
                      <Link
                        href={tenantHref(`/consumables/${c.id}`)}
                        className="text-primary hover:underline"
                      >
                        {c.name}
                      </Link>
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {c.entityCode}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-(--status-amber-fg) tabular-nums">
                      {c.qtyAvailable} / min {c.minAmt} {c.unit}
                    </TableCell>
                  </TableRow>
                ))}
                {metrics.lowStockComponents.slice(0, 2).map((cmp) => (
                  <TableRow key={`cmp-${cmp.id}`}>
                    <TableCell>
                      <Badge variant="outline">Component</Badge>
                    </TableCell>
                    <TableCell className="text-[13px] font-medium">
                      <Link
                        href={tenantHref(`/components/${cmp.id}`)}
                        className="text-primary hover:underline"
                      >
                        {cmp.name}
                      </Link>
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {cmp.entityCode}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-(--status-amber-fg) tabular-nums">
                      {getComponentRemainingQty(cmp)} spare / min {cmp.minAmt}
                    </TableCell>
                  </TableRow>
                ))}
                {metrics.expiringLicenses.slice(0, 3).map((lic) => (
                  <TableRow key={`lic-${lic.id}`}>
                    <TableCell>
                      <Badge variant="outline" className="gap-1">
                        <KeyRoundIcon className="size-3" />
                        License
                      </Badge>
                    </TableCell>
                    <TableCell className="text-[13px] font-medium">
                      <Link
                        href={tenantHref(`/licenses/${lic.id}`)}
                        className="text-primary hover:underline"
                      >
                        {lic.name}
                      </Link>
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {lic.entityCode}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-(--status-rose-fg) tabular-nums">
                      {getLicenseExpirationState(lic.expirationDate)} ·{" "}
                      {getAllocatedSeatsCount(lic)}/{lic.totalSeats} seats
                    </TableCell>
                  </TableRow>
                ))}
                {stockRenewalCount === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={4}
                      className="h-20 text-center text-xs text-muted-foreground"
                    >
                      All consumable stocks, spare parts, and licenses are
                      healthy.
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </TabsContent>

          <TabsContent value="assets">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-xs font-medium">Asset</TableHead>
                  <TableHead className="text-xs font-medium">Model</TableHead>
                  <TableHead className="text-xs font-medium">Status</TableHead>
                  <TableHead className="text-xs font-medium">
                    Holder / Previous
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {metrics.recentAssets.map(({ asset, prevHolder }) => (
                  <TableRow key={asset.id}>
                    <TableCell className="font-mono text-[13px] font-medium tabular-nums">
                      <Link
                        href={tenantHref(`/assets/${asset.id}`)}
                        className="text-primary hover:underline"
                      >
                        {asset.assetTag}
                      </Link>
                    </TableCell>
                    <TableCell className="text-[13px] text-muted-foreground">
                      {asset.brand} {asset.productName}
                    </TableCell>
                    <TableCell>
                      <AssetStatusBadge status={asset.status} />
                    </TableCell>
                    <TableCell className="text-[13px]">
                      <div className="flex flex-col">
                        <span>{asset.assignedUser ?? asset.locationName}</span>
                        {prevHolder ? (
                          <span className="text-[11px] text-primary">
                            Prev: {prevHolder.name}
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
