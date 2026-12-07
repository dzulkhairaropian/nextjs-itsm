"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  ArrowLeftIcon,
  Building2Icon,
  CalendarIcon,
  CheckCircle2Icon,
  ClipboardCheckIcon,
  CpuIcon,
  DownloadIcon,
  FileCheck2Icon,
  HardDriveIcon,
  HistoryIcon,
  LaptopIcon,
  LifeBuoyIcon,
  MapPinIcon,
  MemoryStickIcon,
  MonitorCheckIcon,
  PencilIcon,
  PrinterIcon,
  QrCodeIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
  WrenchIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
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
import { downloadBastDocument } from "@/modules/bast/bast-document-export";
import { markAssetAuditedInStore } from "@/modules/itam/asset-store";
import {
  type AssetRecord,
  formatIdr,
  getAssetAgeYears,
  getWarrantyState,
} from "@/modules/itam/mock-assets";
import {
  AssetStatusBadge,
  CodeTagBadge,
  TicketPriorityBadge,
  WarrantyBadge,
} from "./asset-badges";
import {
  LogMaintenanceDialog,
} from "./asset-lifecycle-dialogs";
import { QrLabelDialog } from "./qr-label-dialog";

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function getWarrantyProgress(purchaseDate: string, warrantyUntil: string): number {
  const start = new Date(purchaseDate).getTime();
  const end = new Date(warrantyUntil).getTime();
  const ref = new Date("2026-12-07").getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return 100;
  }
  const pct = ((ref - start) / (end - start)) * 100;
  return Math.min(100, Math.max(0, Math.round(pct)));
}

export function AssetDetailView({ asset }: { asset: AssetRecord }) {
  const [qrOpen, setQrOpen] = useState(false);
  const [maintenanceOpen, setMaintenanceOpen] = useState(false);
  const [inlineQrUrl, setInlineQrUrl] = useState("");

  const totalMaintenanceCost = asset.maintenanceHistory.reduce(
    (sum, m) => sum + m.costIdr,
    0,
  );
  const totalTco = asset.purchaseCostIdr + totalMaintenanceCost;
  const ageYears = getAssetAgeYears(asset.purchaseDate);
  const warrantyState = getWarrantyState(asset.warrantyUntil);
  const warrantyElapsedPct = getWarrantyProgress(
    asset.purchaseDate,
    asset.warrantyUntil,
  );

  useEffect(() => {
    let active = true;
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "http://localhost:3000";
    QRCode.toDataURL(`${origin}/assets/${asset.id}`, {
      width: 160,
      margin: 1,
      color: {
        dark: "#1e1b2e",
        light: "#ffffff",
      },
    })
      .then((url) => {
        if (active) setInlineQrUrl(url);
      })
      .catch(() => {
        if (active) setInlineQrUrl("");
      });
    return () => {
      active = false;
    };
  }, [asset.id]);

  const specTiles = [
    {
      label: "Processor",
      value: asset.specs.processor,
      icon: CpuIcon,
      tint: "bg-(--pastel-lavender)",
    },
    {
      label: "Memory",
      value: asset.specs.memory,
      icon: MemoryStickIcon,
      tint: "bg-(--pastel-mint)",
    },
    {
      label: "Storage",
      value: asset.specs.storage,
      icon: HardDriveIcon,
      tint: "bg-(--pastel-peach)",
    },
    {
      label: "Operating System",
      value: asset.specs.os,
      icon: MonitorCheckIcon,
      tint: "bg-(--pastel-blush)",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/dashboard">Dashboard</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/assets">Asset Registry</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-mono">
                {asset.assetTag}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <Button variant="ghost" size="sm" asChild>
          <Link href="/assets">
            <ArrowLeftIcon data-icon="inline-start" />
            Back to Registry
          </Link>
        </Button>
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border bg-(--pastel-lavender) px-6 py-5">
          <div className="flex min-w-0 items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-card text-foreground">
              <LaptopIcon className="size-6" />
            </span>
            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                  {asset.brand} {asset.productName}
                </h1>
                <AssetStatusBadge status={asset.status} />
                <WarrantyBadge state={warrantyState} />
              </div>
              <p className="text-sm text-muted-foreground">
                {asset.category} owned by {asset.entityName} (
                {asset.departmentName})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" asChild>
              <Link href={`/assets/${asset.id}/edit`}>
                <PencilIcon data-icon="inline-start" />
                Edit
              </Link>
            </Button>
            <Button variant="outline" onClick={() => setQrOpen(true)}>
              <QrCodeIcon data-icon="inline-start" />
              Print QR Label
            </Button>
            <Button
              variant="outline"
              onClick={() => setMaintenanceOpen(true)}
            >
              <WrenchIcon data-icon="inline-start" />
              Log Maintenance
            </Button>
            {asset.status.isDeployable ? (
              <Button asChild>
                <Link href={`/assets/${asset.id}/checkout`}>
                  <FileCheck2Icon data-icon="inline-start" />
                  Checkout &amp; Issue BAST
                </Link>
              </Button>
            ) : asset.status.isDeployed ? (
              <Button asChild>
                <Link href={`/assets/${asset.id}/checkin`}>
                  <RotateCcwIcon data-icon="inline-start" />
                  Check-in Asset
                </Link>
              </Button>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 px-6 py-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Asset Tag</span>
            <div>
              <CodeTagBadge code={asset.assetTag} />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">
              Device Name (Hostname)
            </span>
            <div>
              <CodeTagBadge code={asset.deviceName} />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Serial Number</span>
            <span className="font-mono text-sm font-medium text-foreground tabular-nums">
              {asset.serialNumber}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">
              Total Cost of Ownership
            </span>
            <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
              {formatIdr(totalTco)}
            </span>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <Tabs defaultValue="overview" className="flex flex-col gap-4">
            <TabsList className="flex h-auto flex-wrap justify-start gap-1">
              <TabsTrigger value="overview">Overview & Specs</TabsTrigger>
              <TabsTrigger value="custody">
                Custody & BAST ({asset.custodyHistory.length})
              </TabsTrigger>
              <TabsTrigger value="maintenance">
                Maintenance & TCO ({asset.maintenanceHistory.length})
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
                  <CardTitle>Hardware Specifications</CardTitle>
                  <CardDescription>
                    Dynamic JSONB specification profile attached to this product
                    model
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
                      <CardTitle>Warranty & Financial Lifecycle</CardTitle>
                      <CardDescription>
                        Acquisition valuation, service spend, and coverage
                        horizon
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
                    Latest custody and audit events recorded for{" "}
                    {asset.assetTag}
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
                  <CardTitle>Custody & BAST Ledger</CardTitle>
                  <CardDescription>
                    Immutable REA handover, return, and physical audit events
                  </CardDescription>
                  <CardAction>
                    {asset.status.isDeployed ? (
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/assets/${asset.id}/checkin`}>
                          <FileCheck2Icon data-icon="inline-start" />
                          Check-in BAST
                        </Link>
                      </Button>
                    ) : asset.status.isDeployable ? (
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/assets/${asset.id}/checkout`}>
                          <FileCheck2Icon data-icon="inline-start" />
                          New BAST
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
                          <TableHead className="text-xs font-medium">
                            Event
                          </TableHead>
                          <TableHead className="text-xs font-medium">
                            BAST Number
                          </TableHead>
                          <TableHead className="text-xs font-medium">
                            Target
                          </TableHead>
                          <TableHead className="text-xs font-medium">
                            Performed By
                          </TableHead>
                          <TableHead className="text-xs font-medium">
                            Date
                          </TableHead>
                          <TableHead className="text-xs font-medium">
                            Notes
                          </TableHead>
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
                              {item.bastNumber ?? "N/A"}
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
                              {item.bastNumber?.startsWith("BAST/") ? (
                                <Button
                                  type="button"
                                  size="xs"
                                  variant="outline"
                                  onClick={() =>
                                    void downloadBastDocument({
                                      bastNumber: item.bastNumber!,
                                      docTypeLabel: `${item.eventType} BAST`,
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
                                  Download BAST
                                </Button>
                              ) : (
                                <span className="text-xs text-muted-foreground">
                                  -
                                </span>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="flex flex-col items-center gap-3 py-10 text-center">
                      <p className="text-sm text-muted-foreground">
                        No custody or BAST movements recorded yet for this
                        asset.
                      </p>
                      {asset.status.isDeployable ? (
                        <Button variant="outline" size="sm" asChild>
                          <Link href={`/assets/${asset.id}/checkout`}>
                            <FileCheck2Icon data-icon="inline-start" />
                            Issue First BAST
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
                  <CardTitle>Maintenance & Repair History</CardTitle>
                  <CardDescription>
                    Service records and vendor repair costs rolled into TCO
                  </CardDescription>
                  <CardAction>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setMaintenanceOpen(true)}
                    >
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
                          <TableHead className="text-xs font-medium">
                            Vendor
                          </TableHead>
                          <TableHead className="text-xs font-medium">
                            Cost
                          </TableHead>
                          <TableHead className="text-xs font-medium">
                            Date
                          </TableHead>
                          <TableHead className="text-xs font-medium">
                            Summary
                          </TableHead>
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
                        onClick={() => setMaintenanceOpen(true)}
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
                    Internal RAM, SSD, battery, and replacement parts attached
                    to this host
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
                          <TableHead className="text-xs font-medium">
                            Name
                          </TableHead>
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
                          description:
                            "ITSM ticket linking will be wired in Phase 3.",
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
                          <TableHead className="text-xs font-medium">
                            Status
                          </TableHead>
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
        </div>

        <aside className="flex flex-col gap-6 xl:sticky xl:top-20 xl:self-start">
          <Card>
            <CardHeader>
              <CardTitle>Custody & Location</CardTitle>
              <CardDescription>
                Assigned holder and organizational scope
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 text-sm">
              <div className="flex items-center gap-3 rounded-xl border border-border bg-(--pastel-mint) p-3.5">
                <Avatar size="lg">
                  <AvatarFallback>
                    {asset.assignedUser
                      ? getInitials(asset.assignedUser)
                      : "ST"}
                  </AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-semibold text-foreground">
                    {asset.assignedUser ?? "Unassigned (In Storage)"}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {asset.assignedEmail ?? asset.locationName}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <Building2Icon className="size-3.5" />
                    Company
                  </span>
                  <span className="font-medium text-foreground">
                    {asset.entityName} ({asset.entityCode})
                  </span>
                </div>
                <Separator />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Department</span>
                  <span className="text-right text-foreground">
                    {asset.departmentName}
                  </span>
                </div>
                <Separator />
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <MapPinIcon className="size-3.5" />
                    Location
                  </span>
                  <span className="text-right text-foreground">
                    {asset.locationName}
                  </span>
                </div>
                <Separator />
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <CalendarIcon className="size-3.5" />
                    Last Audit
                  </span>
                  <span className="font-mono tabular-nums text-foreground">
                    {asset.lastAuditAt}
                  </span>
                </div>
                <Separator />
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <ShieldCheckIcon className="size-3.5" />
                    Notes
                  </span>
                  <span className="text-right text-foreground">
                    {asset.notes ?? "None"}
                  </span>
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => {
                  markAssetAuditedInStore(asset.id);
                  toast.success(`Audited ${asset.assetTag}`, {
                    description: `Last physical audit stamped at ${asset.locationName}.`,
                  });
                }}
              >
                <ClipboardCheckIcon data-icon="inline-start" />
                Mark Audited Today
              </Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>QR Label Preview</CardTitle>
              <CardDescription>
                50×30mm thermal sticker identifier
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-3">
              <div className="flex w-full items-center gap-3 rounded-xl border border-border bg-secondary p-3">
                {inlineQrUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={inlineQrUrl}
                    alt={`QR code for ${asset.assetTag}`}
                    className="size-20 shrink-0 rounded-md border border-border bg-card"
                  />
                ) : (
                  <div className="size-20 shrink-0 rounded-md border border-border bg-muted" />
                )}
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="font-mono text-xs font-semibold text-foreground">
                    {asset.entityCode}
                  </span>
                  <span className="truncate font-mono text-xs font-bold text-foreground tabular-nums">
                    {asset.assetTag}
                  </span>
                  <span className="truncate font-mono text-xs text-muted-foreground tabular-nums">
                    {asset.deviceName}
                  </span>
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setQrOpen(true)}
              >
                <PrinterIcon data-icon="inline-start" />
                Print / Download Label
              </Button>
            </CardFooter>
          </Card>
        </aside>
      </div>

      <QrLabelDialog asset={asset} open={qrOpen} onOpenChange={setQrOpen} />
      <LogMaintenanceDialog
        asset={asset}
        open={maintenanceOpen}
        onOpenChange={setMaintenanceOpen}
      />
    </div>
  );
}
