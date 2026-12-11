"use client";

import Link from "next/link";
import {
  CheckCircle2Icon,
  DownloadIcon,
  FileCheck2Icon,
  HistoryIcon,
  LifeBuoyIcon,
  WrenchIcon,
} from "lucide-react";
import { toast } from "sonner";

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
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { downloadhandoverDocument } from "@/modules/HANDOVER/handover-document-export";
import {
  type AssetRecord,
  formatIdr,
  getPreviousAssetHolder,
  getWarrantyState,
} from "@/modules/itam/mock-assets";
import { TicketPriorityBadge, WarrantyBadge } from "./asset-badges";

export interface AssetSpecTile {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  tint: string;
}

export function AssetDetailTabs({
  asset,
  specTiles,
  warrantyState,
  warrantyElapsedPct,
  totalMaintenanceCost,
  totalTco,
  ageYears,
  onOpenMaintenance,
}: {
  asset: AssetRecord;
  specTiles: AssetSpecTile[];
  warrantyState: ReturnType<typeof getWarrantyState>;
  warrantyElapsedPct: number;
  totalMaintenanceCost: number;
  totalTco: number;
  ageYears: number;
  onOpenMaintenance: () => void;
}) {
  const tenantHref = useTenantHref();
  const prevHolder = getPreviousAssetHolder(asset);

  return (
    <Tabs defaultValue="overview" className="flex flex-col gap-4">
      <TabsList className="flex h-auto flex-wrap justify-start gap-1">
        <TabsTrigger value="overview">Overview &amp; Specs</TabsTrigger>
        <TabsTrigger value="custody">
          Custody &amp; Handovers ({asset.custodyHistory.length})
        </TabsTrigger>
        <TabsTrigger value="maintenance">
          Maintenance &amp; TCO ({asset.maintenanceHistory.length})
        </TabsTrigger>
        <TabsTrigger value="components">
          Components ({asset.installedComponents.length})
        </TabsTrigger>
        <TabsTrigger value="tickets">
          Tickets ({asset.linkedTickets.length})
        </TabsTrigger>
        <TabsTrigger value="audit">
          Audit Trail ({asset.auditTrail.length})
        </TabsTrigger>
      </TabsList>

      <TabsContent value="overview" className="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Custody Summary &amp; Remarks</CardTitle>
            <CardDescription>
              Current holder, previous user history, and operational remarks
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1 rounded-xl border border-border bg-(--pastel-mint) p-3.5">
                <span className="text-xs text-muted-foreground">
                  Current Holder
                </span>
                <span className="text-sm font-semibold text-foreground">
                  {asset.assignedUser ?? "Unassigned (In Storage)"}
                </span>
                <span className="text-xs text-muted-foreground">
                  {asset.assignedEmail ?? asset.locationName}
                </span>
              </div>
              <div className="flex flex-col gap-1 rounded-xl border border-border bg-(--pastel-sky) p-3.5">
                <span className="text-xs text-muted-foreground">
                  Previously Used By
                </span>
                <span className="text-sm font-semibold text-foreground">
                  {prevHolder ? prevHolder.name : "None (First Custody)"}
                </span>
                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                  {prevHolder
                    ? `${prevHolder.eventType}${prevHolder.handoverNumber ? ` · ${prevHolder.handoverNumber}` : ""} · ${prevHolder.date}`
                    : "No previous handover or return recorded"}
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-1 rounded-xl border border-border bg-muted/40 p-3.5">
              <span className="text-xs font-medium text-muted-foreground">
                Asset Notes &amp; Remarks
              </span>
              <p className="text-sm text-foreground">
                {asset.notes?.trim() || "No additional remarks recorded for this asset."}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Hardware Specifications</CardTitle>
            <CardDescription>
              Dynamic JSONB specification profile attached to this product model
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2">
              {specTiles.map((tile) => {
                const Icon = tile.icon;
                return (
                  <div
                    key={tile.label}
                    className="flex items-center gap-3 rounded-xl border border-border bg-background p-3.5"
                  >
                    <span
                      className={`flex size-9 shrink-0 items-center justify-center rounded-xl text-foreground ${tile.tint}`}
                    >
                      <Icon className="size-4" />
                    </span>
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-xs text-muted-foreground">
                        {tile.label}
                      </span>
                      <span className="truncate text-sm font-medium text-foreground">
                        {tile.value}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-col gap-1">
                <CardTitle>Warranty &amp; Financial Lifecycle</CardTitle>
                <CardDescription>
                  Acquisition valuation, service spend, and coverage horizon
                </CardDescription>
              </div>
              <WarrantyBadge state={warrantyState} />
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span className="font-mono tabular-nums">
                  Purchased {asset.purchaseDate}
                </span>
                <span className="font-medium text-foreground tabular-nums">
                  {warrantyElapsedPct}% of warranty period elapsed
                </span>
                <span className="font-mono tabular-nums">
                  Ends {asset.warrantyUntil}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-chart-1"
                  style={{ width: `${warrantyElapsedPct}%` }}
                />
              </div>
            </div>

            <Separator />

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-1">
                <span className="text-xs text-muted-foreground">
                  Acquisition Cost
                </span>
                <span className="font-mono text-base font-semibold tabular-nums text-foreground">
                  {formatIdr(asset.purchaseCostIdr)}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs text-muted-foreground">
                  Maintenance Spend
                </span>
                <span className="font-mono text-base font-semibold tabular-nums text-foreground">
                  {formatIdr(totalMaintenanceCost)}
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs text-muted-foreground">
                  Total TCO ({ageYears.toFixed(1)} yrs)
                </span>
                <span className="font-mono text-base font-bold tabular-nums text-primary">
                  {formatIdr(totalTco)}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Lifecycle Activity</CardTitle>
            <CardDescription>
              Latest custody and audit events recorded for {asset.assetTag}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {asset.auditTrail.length ? (
              <div className="flex flex-col gap-3">
                {asset.auditTrail.slice(0, 3).map((ev, index) => (
                  <div key={ev.id} className="flex flex-col gap-3">
                    {index > 0 ? <Separator /> : null}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-(--pastel-mint) text-(--status-emerald-fg)">
                          <HistoryIcon className="size-3.5" />
                        </span>
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <span className="font-mono text-xs font-semibold text-foreground">
                            {ev.action}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {ev.detail}
                          </span>
                        </div>
                      </div>
                      <span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
                        {ev.timestamp}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-4 text-sm text-muted-foreground">
                No recent lifecycle events captured for this sample record.
              </p>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="custody">
        <Card>
          <CardHeader>
            <CardTitle>Custody &amp; Handover Ledger</CardTitle>
            <CardDescription>
              Immutable REA handover, return, and physical audit events
            </CardDescription>
            <CardAction>
              {asset.status.isDeployed ? (
                <Button variant="outline" size="sm" asChild>
                  <Link href={tenantHref(`/assets/${asset.id}/checkin`)}>
                    <FileCheck2Icon data-icon="inline-start" />
                    Return Handover
                  </Link>
                </Button>
              ) : asset.status.isDeployable ? (
                <Button variant="outline" size="sm" asChild>
                  <Link href={tenantHref(`/assets/${asset.id}/checkout`)}>
                    <FileCheck2Icon data-icon="inline-start" />
                    New Handover
                  </Link>
                </Button>
              ) : null}
            </CardAction>
          </CardHeader>
          <CardContent>
            {asset.custodyHistory.length ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs font-medium">Event</TableHead>
                    <TableHead className="text-xs font-medium">
                      Handover No
                    </TableHead>
                    <TableHead className="text-xs font-medium">Target</TableHead>
                    <TableHead className="text-xs font-medium">
                      Performed By
                    </TableHead>
                    <TableHead className="text-xs font-medium">Date</TableHead>
                    <TableHead className="text-xs font-medium">Notes</TableHead>
                    <TableHead className="text-right text-xs font-medium">
                      Document
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {asset.custodyHistory.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="text-[13px] font-medium">
                        {item.eventType}
                      </TableCell>
                      <TableCell className="font-mono text-[13px] tabular-nums text-primary">
                        {item.handoverNumber ?? "N/A"}
                      </TableCell>
                      <TableCell className="text-[13px]">
                        {item.target}
                      </TableCell>
                      <TableCell className="text-[13px] text-muted-foreground">
                        {item.actor}
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">
                        {item.date}
                      </TableCell>
                      <TableCell className="text-[13px] text-muted-foreground">
                        {item.notes}
                      </TableCell>
                      <TableCell className="text-right">
                        {item.handoverNumber?.startsWith("HANDOVER/") ? (
                          <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            onClick={() =>
                              void downloadhandoverDocument({
                                handoverNumber: item.handoverNumber!,
                                docTypeLabel: `${item.eventType} Handover`,
                                date: item.date,
                                entityCode: asset.entityCode,
                                entityName: asset.entityName,
                                actor: item.actor,
                                recipientOrTarget: item.target,
                                itemCode: asset.assetTag,
                                secondaryCode: asset.deviceName,
                                itemName: `${asset.brand} ${asset.productName}`,
                                serialOrUnit: asset.serialNumber,
                                qtyLabel: "1 Unit",
                                notes: item.notes,
                              })
                            }
                          >
                            <DownloadIcon data-icon="inline-start" />
                            Download PDF
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground">-</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="flex flex-col items-center gap-3 py-10 text-center">
                <p className="text-sm text-muted-foreground">
                  No custody or handover movements recorded yet for this asset.
                </p>
                {asset.status.isDeployable ? (
                  <Button variant="outline" size="sm" asChild>
                    <Link href={tenantHref(`/assets/${asset.id}/checkout`)}>
                      <FileCheck2Icon data-icon="inline-start" />
                      Issue First Handover
                    </Link>
                  </Button>
                ) : null}
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="maintenance">
        <Card>
          <CardHeader>
            <CardTitle>Maintenance &amp; Repair History</CardTitle>
            <CardDescription>
              Service records and vendor repair costs rolled into TCO
            </CardDescription>
            <CardAction>
              <Button variant="outline" size="sm" onClick={onOpenMaintenance}>
                <WrenchIcon data-icon="inline-start" />
                Log Service
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            {asset.maintenanceHistory.length ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs font-medium">
                      Service Type
                    </TableHead>
                    <TableHead className="text-xs font-medium">Vendor</TableHead>
                    <TableHead className="text-xs font-medium">Cost</TableHead>
                    <TableHead className="text-xs font-medium">Date</TableHead>
                    <TableHead className="text-xs font-medium">Summary</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {asset.maintenanceHistory.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="text-[13px] font-medium">
                        {row.type}
                      </TableCell>
                      <TableCell className="text-[13px] text-muted-foreground">
                        {row.vendor}
                      </TableCell>
                      <TableCell className="font-mono text-[13px] tabular-nums">
                        {formatIdr(row.costIdr)}
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">
                        {row.date}
                      </TableCell>
                      <TableCell className="text-[13px] text-muted-foreground">
                        {row.summary}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="flex flex-col items-center gap-3 py-10 text-center">
                <p className="text-sm text-muted-foreground">
                  No maintenance or repair logs recorded for this asset.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={onOpenMaintenance}
                >
                  <WrenchIcon data-icon="inline-start" />
                  Log First Maintenance
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="components">
        <Card>
          <CardHeader>
            <CardTitle>Installed Components</CardTitle>
            <CardDescription>
              Internal RAM, SSD, battery, and replacement parts attached to this
              host
            </CardDescription>
          </CardHeader>
          <CardContent>
            {asset.installedComponents.length ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs font-medium">
                      Component Code
                    </TableHead>
                    <TableHead className="text-xs font-medium">Name</TableHead>
                    <TableHead className="text-xs font-medium">
                      Category
                    </TableHead>
                    <TableHead className="text-xs font-medium">
                      Installed Date
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {asset.installedComponents.map((comp) => (
                    <TableRow key={comp.code}>
                      <TableCell className="font-mono text-[13px] font-medium tabular-nums">
                        {comp.code}
                      </TableCell>
                      <TableCell className="text-[13px]">
                        {comp.name}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{comp.category}</Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">
                        {comp.installedAt}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="py-10 text-center text-sm text-muted-foreground">
                No attached hardware components recorded on this asset.
              </p>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="tickets">
        <Card>
          <CardHeader>
            <CardTitle>Linked Service Desk Tickets</CardTitle>
            <CardDescription>
              ITSM incidents and requests associated with {asset.assetTag}
            </CardDescription>
            <CardAction>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  toast.info(`Create Ticket for ${asset.assetTag}`, {
                    description: "ITSM ticket linking will be wired in Phase 3.",
                  })
                }
              >
                <LifeBuoyIcon data-icon="inline-start" />
                New Ticket
              </Button>
            </CardAction>
          </CardHeader>
          <CardContent>
            {asset.linkedTickets.length ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs font-medium">
                      Ticket Code
                    </TableHead>
                    <TableHead className="text-xs font-medium">
                      Subject
                    </TableHead>
                    <TableHead className="text-xs font-medium">
                      Priority
                    </TableHead>
                    <TableHead className="text-xs font-medium">Status</TableHead>
                    <TableHead className="text-xs font-medium">
                      Updated
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {asset.linkedTickets.map((tkt) => (
                    <TableRow key={tkt.code}>
                      <TableCell className="font-mono text-[13px] font-medium tabular-nums text-primary">
                        {tkt.code}
                      </TableCell>
                      <TableCell className="text-[13px]">
                        {tkt.subject}
                      </TableCell>
                      <TableCell>
                        <TicketPriorityBadge priority={tkt.priority} />
                      </TableCell>
                      <TableCell className="text-[13px] text-muted-foreground">
                        {tkt.status}
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums text-muted-foreground">
                        {tkt.updatedAt}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="py-10 text-center text-sm text-muted-foreground">
                No service desk tickets linked to this asset.
              </p>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="audit">
        <Card>
          <CardHeader>
            <CardTitle>Append-Only Audit Trail</CardTitle>
            <CardDescription>
              System events recorded for compliance and traceability
            </CardDescription>
          </CardHeader>
          <CardContent>
            {asset.auditTrail.length ? (
              <div className="flex flex-col gap-4">
                {asset.auditTrail.map((log, idx) => (
                  <div key={log.id} className="flex flex-col gap-4">
                    {idx > 0 ? <Separator /> : null}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-foreground">
                          <CheckCircle2Icon className="size-4" />
                        </span>
                        <div className="flex min-w-0 flex-col gap-1">
                          <span className="font-mono text-xs font-semibold text-foreground">
                            {log.action}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            {log.detail}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            Performed by {log.actor}
                          </span>
                        </div>
                      </div>
                      <span className="font-mono text-xs tabular-nums text-muted-foreground">
                        {log.timestamp}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-10 text-center text-sm text-muted-foreground">
                No audit events captured yet for this sample record.
              </p>
            )}
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
