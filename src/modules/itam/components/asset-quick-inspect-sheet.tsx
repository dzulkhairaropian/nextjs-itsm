"use client";

import Link from "next/link";
import {
  ArrowUpRightIcon,
  LaptopIcon,
  LogInIcon,
  LogOutIcon,
  PencilIcon,
  PrinterIcon,
} from "lucide-react";

import { CodeChip } from "@/components/ds/code-chip";
import { useTenantHref } from "@/components/tenant-context";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  type AssetRecord,
  formatIdr,
  getPreviousAssetHolder,
  getWarrantyState,
} from "@/modules/itam/mock-assets";
import { AssetStatusBadge, WarrantyBadge } from "./asset-badges";

export function AssetQuickInspectSheet({
  asset,
  open,
  onOpenChange,
  onPrintQr,
}: {
  asset: AssetRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPrintQr: (asset: AssetRecord) => void;
}) {
  const tenantHref = useTenantHref();
  const prevHolder = asset ? getPreviousAssetHolder(asset) : null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="sm:max-w-md">
        {asset ? (
          <>
            <SheetHeader className="border-b border-border bg-(--pastel-lavender) pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-card text-foreground">
                  <LaptopIcon className="size-4" />
                </span>
                <div className="flex min-w-0 flex-col">
                  <SheetTitle className="truncate">
                    {asset.brand} {asset.productName}
                  </SheetTitle>
                  <SheetDescription className="font-mono text-xs tabular-nums">
                    S/N: {asset.serialNumber}
                  </SheetDescription>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-2">
                <CodeChip code={asset.assetTag} className="bg-card" />
                <CodeChip code={asset.deviceName} className="bg-card" />
              </div>
            </SheetHeader>

            <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-4 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <AssetStatusBadge status={asset.status} />
                <WarrantyBadge state={getWarrantyState(asset.warrantyUntil)} />
              </div>

              <Separator />

              <div className="flex flex-col gap-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Company</span>
                  <span className="font-medium text-foreground">
                    {asset.entityName} ({asset.entityCode})
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Current Holder</span>
                  <span className="font-medium text-foreground">
                    {asset.assignedUser ?? "Unassigned (In Storage)"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">
                    Previously Used By
                  </span>
                  <span className="text-right font-medium text-foreground">
                    {prevHolder
                      ? `${prevHolder.name} (${prevHolder.date.slice(0, 10)})`
                      : "None (First Custody)"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Department</span>
                  <span className="text-foreground">{asset.departmentName}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Location</span>
                  <span className="text-foreground">{asset.locationName}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Latest Handover</span>
                  <span className="font-mono text-foreground tabular-nums">
                    {asset.custodyHistory[0]?.handoverNumber ?? "None"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Linked Tickets</span>
                  <span className="font-mono text-foreground tabular-nums">
                    {asset.linkedTickets.length}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Purchase Cost</span>
                  <span className="font-mono font-medium tabular-nums text-foreground">
                    {formatIdr(asset.purchaseCostIdr)}
                  </span>
                </div>
                <div className="flex flex-col gap-1 rounded-lg border border-border bg-muted/40 p-2.5">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Notes &amp; Remarks
                  </span>
                  <span className="text-xs text-foreground">
                    {asset.notes?.trim() || "No remarks recorded."}
                  </span>
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-secondary p-2.5">
                  <p className="text-muted-foreground">CPU</p>
                  <p className="truncate font-medium text-foreground">
                    {asset.specs.processor}
                  </p>
                </div>
                <div className="rounded-lg bg-secondary p-2.5">
                  <p className="text-muted-foreground">Memory</p>
                  <p className="truncate font-medium text-foreground">
                    {asset.specs.memory}
                  </p>
                </div>
                <div className="rounded-lg bg-secondary p-2.5">
                  <p className="text-muted-foreground">Storage</p>
                  <p className="truncate font-medium text-foreground">
                    {asset.specs.storage}
                  </p>
                </div>
                <div className="rounded-lg bg-secondary p-2.5">
                  <p className="text-muted-foreground">OS</p>
                  <p className="truncate font-medium text-foreground">
                    {asset.specs.os}
                  </p>
                </div>
              </div>
            </div>

            <SheetFooter className="flex flex-wrap gap-2 border-t border-border">
              <Button variant="outline" asChild>
                <Link href={tenantHref(`/assets/${asset.id}/edit`)}>
                  <PencilIcon data-icon="inline-start" />
                  Edit
                </Link>
              </Button>
              {asset.status.isDeployable ? (
                <Button variant="outline" asChild>
                  <Link href={tenantHref(`/assets/${asset.id}/checkout`)}>
                    <LogOutIcon data-icon="inline-start" />
                    Checkout
                  </Link>
                </Button>
              ) : asset.status.isDeployed ? (
                <Button variant="outline" asChild>
                  <Link href={tenantHref(`/assets/${asset.id}/checkin`)}>
                    <LogInIcon data-icon="inline-start" />
                    Check-in
                  </Link>
                </Button>
              ) : (
                <Button variant="outline" onClick={() => onPrintQr(asset)}>
                  <PrinterIcon data-icon="inline-start" />
                  Print QR
                </Button>
              )}
              <Button asChild className="flex-1">
                <Link href={tenantHref(`/assets/${asset.id}`)}>
                  Open Full Record
                  <ArrowUpRightIcon data-icon="inline-end" />
                </Link>
              </Button>
            </SheetFooter>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
