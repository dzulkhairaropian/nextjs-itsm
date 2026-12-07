"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  DownloadIcon,
  PackagePlusIcon,
  ShoppingCartIcon,
  WalletIcon,
  XCircleIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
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
import { useConsumables } from "@/modules/consumables/consumable-store";
import {
  type ConsumableRecord,
  getStockHealth,
  getSuggestedReorderQty,
} from "@/modules/consumables/mock-consumables";
import {
  downloadFormulaSafeCsv,
  getTodayIsoDate,
} from "@/modules/itam/asset-store";
import { CodeTagBadge } from "@/modules/itam/components/asset-badges";
import { ItamKpiCard } from "@/modules/itam/components/itam-section-header";
import { formatIdr } from "@/modules/itam/mock-assets";
import { ConsumableHealthBadge } from "./consumable-badges";
import { RestockConsumableDialog } from "./consumable-dialogs";
import { ConsumableSectionHeader } from "./consumable-section-header";

export function ConsumablesLowStockView() {
  const items = useConsumables();
  const [entityFilter, setEntityFilter] = useState("all");
  const [restockTarget, setRestockTarget] = useState<{
    item: ConsumableRecord;
    suggestedQty: number;
  } | null>(null);

  const alertRows = useMemo(() => {
    return items
      .filter((item) => {
        if (entityFilter !== "all" && item.entityCode !== entityFilter) {
          return false;
        }
        return item.qtyAvailable <= item.minAmt;
      })
      .map((item) => {
        const health = getStockHealth(item.qtyAvailable, item.minAmt);
        const suggestedQty = getSuggestedReorderQty(
          item.qtyAvailable,
          item.minAmt,
        );
        return {
          item,
          health,
          suggestedQty,
          estimatedCostIdr: suggestedQty * item.unitCostIdr,
        };
      })
      .sort((a, b) => a.item.qtyAvailable - b.item.qtyAvailable);
  }, [entityFilter, items]);

  const summary = useMemo(() => {
    const outCount = alertRows.filter((r) => r.health === "out").length;
    const lowCount = alertRows.filter((r) => r.health === "low").length;
    const totalOrderUnits = alertRows.reduce(
      (sum, r) => sum + r.suggestedQty,
      0,
    );
    const totalBudgetIdr = alertRows.reduce(
      (sum, r) => sum + r.estimatedCostIdr,
      0,
    );
    return { outCount, lowCount, totalOrderUnits, totalBudgetIdr };
  }, [alertRows]);

  function handleExportPurchaseRequest() {
    downloadFormulaSafeCsv(
      `consumables-reorder-request-${getTodayIsoDate()}.csv`,
      [
        "Priority",
        "SKU",
        "Item Code",
        "Item Name",
        "Entity",
        "Location",
        "On Hand",
        "Min Threshold",
        "Suggested Reorder Qty",
        "Unit",
        "Est. Cost (IDR)",
      ],
      alertRows.map((r) => [
        r.health === "out" ? "CRITICAL (Out of Stock)" : "LOW STOCK",
        r.item.sku,
        r.item.itemCode,
        r.item.name,
        r.item.entityName,
        r.item.locationName,
        r.item.qtyAvailable,
        r.item.minAmt,
        r.suggestedQty,
        r.item.unit,
        r.estimatedCostIdr,
      ]),
    );
    toast.success(`Exported ${alertRows.length} reorder item(s)`);
  }

  return (
    <div className="flex flex-col gap-6">
      <ConsumableSectionHeader
        activeSection="low-stock"
        title="Low-Stock & Reorder Queue"
        description="Consumable SKUs at or below minimum warehouse thresholds with suggested replenishment quantities and CapEx/OpEx budget."
        actions={
          <Button variant="outline" onClick={handleExportPurchaseRequest}>
            <DownloadIcon data-icon="inline-start" />
            Export Purchase Request
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ItamKpiCard
          tone="blush"
          label="Out of Stock (Critical)"
          value={summary.outCount}
          hint="Zero units available for BAST"
          icon={<XCircleIcon className="size-4 text-(--status-rose-fg)" />}
        />
        <ItamKpiCard
          tone="peach"
          label="Below Minimum Threshold"
          value={summary.lowCount}
          hint="qty_available <= min_amt"
          icon={<AlertTriangleIcon className="size-4 text-(--status-amber-fg)" />}
        />
        <ItamKpiCard
          tone="lavender"
          label="Suggested Order Units"
          value={summary.totalOrderUnits}
          hint="Restores 2x safety stock buffer"
          icon={<ShoppingCartIcon className="size-4 text-primary" />}
        />
        <ItamKpiCard
          tone="mint"
          label="Estimated Restock Cost"
          value={formatIdr(summary.totalBudgetIdr)}
          monoValue
          hint="Based on latest unit cost"
          icon={<WalletIcon className="size-4 text-(--status-emerald-fg)" />}
        />
      </div>

      <Card className="min-w-0">
        <CardHeader className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-0.5">
            <CardTitle>Replenishment Action Queue</CardTitle>
            <CardDescription>
              Click Restock to receive incoming vendor shipment directly into
              the warehouse balance.
            </CardDescription>
          </div>

          <Select value={entityFilter} onValueChange={setEntityFilter}>
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All Entities</SelectItem>
                <SelectItem value="DB">PT Daya Buana</SelectItem>
                <SelectItem value="ABC">PT ABC</SelectItem>
                <SelectItem value="DEF">PT DEF</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </CardHeader>

        <CardContent className="px-0">
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead className="px-4">SKU &amp; Item</TableHead>
                <TableHead className="px-4">Entity &amp; Location</TableHead>
                <TableHead className="px-4">Current vs Min</TableHead>
                <TableHead className="px-4">Suggested Order</TableHead>
                <TableHead className="px-4 text-right">Est. Budget</TableHead>
                <TableHead className="px-4 text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {alertRows.length ? (
                alertRows.map((row) => (
                  <TableRow key={row.item.id}>
                    <TableCell className="px-4 py-3">
                      <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-2">
                          <Link
                            href={`/consumables/${row.item.id}`}
                            className="font-mono text-xs font-semibold text-primary hover:underline tabular-nums"
                          >
                            {row.item.sku}
                          </Link>
                          <CodeTagBadge
                            code={row.item.itemCode}
                            copyable={false}
                          />
                        </div>
                        <span className="text-sm font-medium text-foreground">
                          {row.item.name}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">
                        {row.item.entityName}
                      </span>
                      <span className="block">{row.item.locationName}</span>
                    </TableCell>

                    <TableCell className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                          {row.item.qtyAvailable} / min {row.item.minAmt}{" "}
                          {row.item.unit}
                        </span>
                        <ConsumableHealthBadge
                          qtyAvailable={row.item.qtyAvailable}
                          minAmt={row.item.minAmt}
                        />
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3 font-mono text-xs font-semibold tabular-nums text-foreground">
                      +{row.suggestedQty} {row.item.unit}
                    </TableCell>

                    <TableCell className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums text-foreground">
                      {formatIdr(row.estimatedCostIdr)}
                    </TableCell>

                    <TableCell className="px-4 py-3 text-right">
                      <Button
                        size="xs"
                        onClick={() =>
                          setRestockTarget({
                            item: row.item,
                            suggestedQty: row.suggestedQty,
                          })
                        }
                      >
                        <PackagePlusIcon data-icon="inline-start" />
                        Restock +{row.suggestedQty}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-32 text-center text-sm text-muted-foreground"
                  >
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <CheckCircle2Icon className="size-5 text-(--status-emerald-fg)" />
                      <span>All consumable SKUs are above minimum levels.</span>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <RestockConsumableDialog
        item={restockTarget?.item ?? null}
        suggestedQty={restockTarget?.suggestedQty}
        open={Boolean(restockTarget)}
        onOpenChange={(open) => {
          if (!open) setRestockTarget(null);
        }}
      />
    </div>
  );
}
