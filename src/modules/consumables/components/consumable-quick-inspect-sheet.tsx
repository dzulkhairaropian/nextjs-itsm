"use client";

import Link from "next/link";
import {
  ArrowUpRightIcon,
  LogOutIcon,
  PackageIcon,
  PackagePlusIcon,
  PencilIcon,
  PrinterIcon,
} from "lucide-react";

import { CodeChip } from "@/components/ds/code-chip";
import { useTenantHref } from "@/components/tenant-context";
import { Badge } from "@/components/ui/badge";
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
import type { ConsumableRecord } from "@/modules/consumables/mock-consumables";
import { formatIdr } from "@/modules/itam/mock-assets";
import { ConsumableHealthBadge } from "./consumable-badges";

export function ConsumableQuickInspectSheet({
  item,
  open,
  onOpenChange,
  onRestock,
  onIssue,
  onPrintQr,
}: {
  item: ConsumableRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRestock: (item: ConsumableRecord) => void;
  onIssue: (item: ConsumableRecord) => void;
  onPrintQr: (item: ConsumableRecord) => void;
}) {
  const tenantHref = useTenantHref();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="sm:max-w-md">
        {item ? (
          <>
            <SheetHeader className="border-b border-border bg-(--pastel-lavender) pb-4">
              <div className="flex items-center gap-2.5">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-card text-foreground">
                  <PackageIcon className="size-4" />
                </span>
                <div className="flex min-w-0 flex-col">
                  <SheetTitle className="truncate">{item.name}</SheetTitle>
                  <SheetDescription className="font-mono text-xs tabular-nums">
                    Code: {item.itemCode}
                  </SheetDescription>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-2">
                <CodeChip code={item.sku} className="bg-card" />
                <Badge variant="outline" className="bg-card font-mono">
                  {item.entityCode}
                </Badge>
              </div>
            </SheetHeader>

            <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <ConsumableHealthBadge
                  qtyAvailable={item.qtyAvailable}
                  minAmt={item.minAmt}
                />
                <span className="font-mono text-sm font-bold tabular-nums text-foreground">
                  {item.qtyAvailable} / min {item.minAmt} {item.unit}
                </span>
              </div>

              <Separator />

              <div className="flex flex-col gap-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Category</span>
                  <span className="font-medium text-foreground">
                    {item.category}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Manufacturer</span>
                  <span className="text-foreground">{item.manufacturer}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Rack Location</span>
                  <span className="text-foreground">{item.locationName}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Unit Cost</span>
                  <span className="font-mono tabular-nums text-foreground">
                    {formatIdr(item.unitCostIdr)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">
                    Self-Service Requestable
                  </span>
                  <span className="text-foreground">
                    {item.requestable ? "Yes (Portal)" : "Admin Only"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onRestock(item)}
                >
                  <PackagePlusIcon data-icon="inline-start" />
                  Restock
                </Button>
                <Button
                  size="sm"
                  disabled={item.qtyAvailable <= 0}
                  onClick={() => onIssue(item)}
                >
                  <LogOutIcon data-icon="inline-start" />
                  Issue Stock
                </Button>
              </div>
            </div>

            <SheetFooter className="flex flex-wrap gap-2 border-t border-border">
              <Button variant="outline" asChild>
                <Link href={tenantHref(`/consumables/${item.id}/edit`)}>
                  <PencilIcon data-icon="inline-start" />
                  Edit
                </Link>
              </Button>
              <Button variant="outline" onClick={() => onPrintQr(item)}>
                <PrinterIcon data-icon="inline-start" />
                Rack QR
              </Button>
              <Button asChild className="flex-1">
                <Link href={tenantHref(`/consumables/${item.id}`)}>
                  Full Detail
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
