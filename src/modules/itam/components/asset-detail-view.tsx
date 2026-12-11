"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  ArrowLeftIcon,
  Building2Icon,
  CalendarIcon,
  ClipboardCheckIcon,
  CpuIcon,
  FileCheck2Icon,
  HardDriveIcon,
  LaptopIcon,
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

import { CodeChip } from "@/components/ds/code-chip";
import { useTenantHref } from "@/components/tenant-context";
import { buildAssetScanUrl } from "@/lib/asset-scan";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { markAssetAuditedInStore } from "@/modules/itam/asset-store";
import {
  type AssetRecord,
  formatIdr,
  getAssetAgeYears,
  getPreviousAssetHolder,
  getWarrantyState,
} from "@/modules/itam/mock-assets";
import { AssetStatusBadge, WarrantyBadge } from "./asset-badges";
import { AssetDetailTabs } from "./asset-detail-tabs";
import { LogMaintenanceDialog } from "./asset-lifecycle-dialogs";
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
  const ref = Date.now();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return 100;
  }
  const pct = ((ref - start) / (end - start)) * 100;
  return Math.min(100, Math.max(0, Math.round(pct)));
}

export function AssetDetailView({ asset }: { asset: AssetRecord }) {
  const tenantHref = useTenantHref();
  const [qrOpen, setQrOpen] = useState(false);
  const [maintenanceOpen, setMaintenanceOpen] = useState(false);
  const [inlineQrUrl, setInlineQrUrl] = useState("");

  const totalMaintenanceCost = asset.maintenanceHistory.reduce(
    (sum, m) => sum + m.costIdr,
    0,
  );
  const totalTco = asset.purchaseCostIdr + totalMaintenanceCost;
  const ageYears = getAssetAgeYears(asset.purchaseDate);
  const prevHolder = getPreviousAssetHolder(asset);
  const warrantyState = getWarrantyState(asset.warrantyUntil);
  const lastCheckout = asset.custodyHistory.find(
    (event) => event.eventType === "Handover",
  );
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
    QRCode.toDataURL(buildAssetScanUrl(origin, asset.entityCode, asset.id), {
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
  }, [asset.entityCode, asset.id]);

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
                <Link href={tenantHref("/dashboard")}>Dashboard</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href={tenantHref("/assets")}>Asset Registry</Link>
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
          <Link href={tenantHref("/assets")}>
            <ArrowLeftIcon data-icon="inline-start" />
            Back to Registry
          </Link>
        </Button>
      </div>

      <section className="overflow-hidden rounded-lg border border-border bg-card shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-6 border-b border-border bg-gradient-to-br from-(--pastel-lavender) via-card to-card px-6 py-7 sm:px-8">
          <div className="flex min-w-0 items-start gap-4">
            <span className="flex size-14 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-primary shadow-sm">
              <LaptopIcon className="size-7" />
            </span>
            <div className="flex min-w-0 flex-col gap-1.5">
              <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Asset profile · {asset.entityCode}</span>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                  {asset.brand} {asset.productName}
                </h1>
                <AssetStatusBadge status={asset.status} />
                <WarrantyBadge state={warrantyState} />
              </div>
              <p className="text-sm text-muted-foreground">
                {asset.category} owned by {asset.entityName} (
                {asset.departmentName})
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <CodeChip code={asset.assetTag} />
                <CodeChip code={asset.deviceName} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href={tenantHref(`/assets/${asset.id}/edit`)}>
                <PencilIcon data-icon="inline-start" />
                Edit
              </Link>
            </Button>
            <Button variant="outline" size="sm" onClick={() => setQrOpen(true)}>
              <QrCodeIcon data-icon="inline-start" />
              Print QR Label
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setMaintenanceOpen(true)}
            >
              <WrenchIcon data-icon="inline-start" />
              Log Maintenance
            </Button>
            {asset.status.isDeployable ? (
              <Button size="sm" asChild>
                <Link href={tenantHref(`/assets/${asset.id}/checkout`)}>
                  <FileCheck2Icon data-icon="inline-start" />
                  Checkout &amp; Handover
                </Link>
              </Button>
            ) : asset.status.isDeployed ? (
              <Button size="sm" asChild>
                <Link href={tenantHref(`/assets/${asset.id}/checkin`)}>
                  <RotateCcwIcon data-icon="inline-start" />
                  Check-in Asset
                </Link>
              </Button>
            ) : null}
          </div>
        </div>

        <div className="grid gap-x-5 gap-y-0 border-t border-border px-6 py-2 sm:grid-cols-2 lg:grid-cols-3 sm:px-8">
          <div className="flex flex-col gap-1 py-4 lg:pr-4">
            <span className="text-xs text-muted-foreground">Serial number</span>
            <span className="truncate font-mono text-sm font-medium text-foreground tabular-nums">
              {asset.serialNumber}
            </span>
          </div>

          <div className="flex flex-col gap-1 py-4 lg:border-l lg:border-border lg:px-4">
            <span className="text-xs text-muted-foreground">Last checkout</span>
            <span className="font-mono text-sm font-medium text-foreground tabular-nums">
              {lastCheckout?.date ?? "No checkout recorded"}
            </span>
          </div>

          <div className="flex flex-col gap-1 py-4 lg:border-l lg:border-border lg:px-4">
            <span className="text-xs text-muted-foreground">Expected check-in</span>
            <span className="font-mono text-sm font-medium text-foreground tabular-nums">
              {asset.expectedReturnDate ?? "No due date"}
            </span>
          </div>

          <div className="flex flex-col gap-1 py-4 lg:border-t lg:border-border lg:pr-4">
            <span className="text-xs text-muted-foreground">Default location</span>
            <span className="truncate text-sm font-medium text-foreground">{asset.locationName}</span>
          </div>

          <div className="flex flex-col gap-1 py-4 lg:border-l lg:border-t lg:border-border lg:px-4">
            <span className="text-xs text-muted-foreground">Purchase cost</span>
            <span className="font-mono text-sm font-medium text-foreground tabular-nums">
              {formatIdr(asset.purchaseCostIdr)}
            </span>
          </div>

          <div className="flex flex-col gap-1 py-4 lg:border-l lg:border-t lg:border-border lg:pl-4">
            <span className="text-xs text-muted-foreground">
              Total Cost of Ownership
            </span>
            <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
              {formatIdr(totalTco)}
            </span>
          </div>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <AssetDetailTabs
            asset={asset}
            specTiles={specTiles}
            warrantyState={warrantyState}
            warrantyElapsedPct={warrantyElapsedPct}
            totalMaintenanceCost={totalMaintenanceCost}
            totalTco={totalTco}
            ageYears={ageYears}
            onOpenMaintenance={() => setMaintenanceOpen(true)}
          />
        </div>

        <aside className="flex flex-col gap-6 xl:sticky xl:top-20 xl:self-start">
          <Card>
            <CardHeader>
              <CardTitle>Custody &amp; Location</CardTitle>
              <CardDescription>
                Assigned holder and organizational scope
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 text-sm">
              <div className="flex items-center gap-3 rounded-lg border border-border bg-(--pastel-mint) p-3.5">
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
                  <span className="text-muted-foreground">
                    Previously Used By
                  </span>
                  <span className="text-right font-medium text-foreground">
                    {prevHolder ? prevHolder.name : "None (First Custody)"}
                  </span>
                </div>
                {asset.expectedReturnDate ? (
                  <>
                    <Separator />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">
                        Expected Return
                      </span>
                      <span
                        className={cn(
                          "font-mono font-medium tabular-nums",
                          new Date(asset.expectedReturnDate) < new Date()
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-foreground",
                        )}
                      >
                        {asset.expectedReturnDate}
                        {new Date(asset.expectedReturnDate) < new Date()
                          ? " (Overdue)"
                          : ""}
                      </span>
                    </div>
                  </>
                ) : null}
                <Separator />
                <div className="flex flex-col gap-1 rounded-lg border border-border bg-muted/40 p-2.5">
                  <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                    <ShieldCheckIcon className="size-3.5" />
                    Remarks / Notes
                  </span>
                  <span className="text-xs text-foreground">
                    {asset.notes?.trim() || "No remarks recorded."}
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
              <div className="flex w-full items-center gap-3 rounded-lg border border-border bg-secondary p-3">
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
