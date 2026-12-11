"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDownRightIcon,
  ArrowLeftRightIcon,
  ArrowUpRightIcon,
  ClipboardCheckIcon,
  DownloadIcon,
  LogOutIcon,
  PackagePlusIcon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { downloadhandoverDocument } from "@/modules/handover/handover-document-export";
import { useConsumables } from "@/modules/consumables/consumable-store";
import type {
  ConsumableMovementType,
  ConsumableRecord,
} from "@/modules/consumables/mock-consumables";
import { CodeChip } from "@/components/ds/code-chip";
import { ExportMenuButton } from "@/components/ds/export-menu-button";
import { KpiMetricCard } from "@/components/ds/module-section-header";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
import {
  downloadFormulaSafeCsv,
  downloadFormulaSafeXlsx,
  getTodayIsoDate,
} from "@/modules/itam/asset-store";
import { MovementTypeBadge } from "./consumable-badges";
import {
  IssueConsumableDialog,
  RestockConsumableDialog,
} from "./consumable-dialogs";
import { ConsumableSectionHeader } from "./consumable-section-header";

type MovementFilter = "all" | ConsumableMovementType;

export function ConsumablesMovementsView() {
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const items = useConsumables();
  const [typeFilter, setTypeFilter] = useState<MovementFilter>("all");
  const [entityFilter, setEntityFilter] = useState(tenant.companyCode ?? "all");
  const [search, setSearch] = useState("");
  const [pickMode, setPickMode] = useState<"restock" | "issue" | null>(null);
  const [restockTarget, setRestockTarget] = useState<ConsumableRecord | null>(
    null,
  );
  const [issueTarget, setIssueTarget] = useState<ConsumableRecord | null>(null);

  const allMovements = useMemo(() => {
    const rows = items.flatMap((item) =>
      item.movements.map((mov) => ({
        ...mov,
        consumableId: item.id,
        sku: item.sku,
        itemCode: item.itemCode,
        name: item.name,
        unit: item.unit,
        entityCode: item.entityCode,
        entityName: item.entityName,
      })),
    );
    return rows.sort((a, b) => b.date.localeCompare(a.date));
  }, [items]);

  const counts = useMemo(
    () => ({
      all: allMovements.length,
      restock: allMovements.filter((m) => m.type === "Restock").length,
      issue: allMovements.filter((m) => m.type === "Issue / handover").length,
      adjustment: allMovements.filter((m) => m.type === "Adjustment").length,
      unitsIn: allMovements
        .filter((m) => m.qtyDelta > 0)
        .reduce((s, m) => s + m.qtyDelta, 0),
      unitsOut: allMovements
        .filter((m) => m.qtyDelta < 0)
        .reduce((s, m) => s + Math.abs(m.qtyDelta), 0),
    }),
    [allMovements],
  );

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allMovements.filter((row) => {
      if (typeFilter !== "all" && row.type !== typeFilter) return false;
      if (entityFilter !== "all" && row.entityCode !== entityFilter) {
        return false;
      }
      if (!q) return true;
      return (
        row.sku.toLowerCase().includes(q) ||
        row.name.toLowerCase().includes(q) ||
        (row.referenceNo?.toLowerCase().includes(q) ?? false) ||
        row.recipientOrSource.toLowerCase().includes(q) ||
        row.notes.toLowerCase().includes(q)
      );
    });
  }, [allMovements, entityFilter, search, typeFilter]);

  function handleExportCsv() {
    downloadFormulaSafeCsv(
      `consumable-movements-${getTodayIsoDate()}.csv`,
      [
        "Date",
        "Type",
        "Reference",
        "Entity",
        "SKU",
        "Item Name",
        "Qty Change",
        "Balance After",
        "Unit",
        "Recipient / Source",
        "Actor",
        "Notes",
      ],
      filteredRows.map((r) => [
        r.date,
        r.type,
        r.referenceNo ?? "-",
        r.entityCode,
        r.sku,
        r.name,
        r.qtyDelta,
        r.balanceAfter,
        r.unit,
        r.recipientOrSource,
        r.actor,
        r.notes,
      ]),
    );
    toast.success(`Exported ${filteredRows.length} movement record(s)`);
  }

  async function handleExportXlsx() {
    await downloadFormulaSafeXlsx(
      `consumable-movements-${getTodayIsoDate()}.xlsx`,
      {
        sheetName: "Stock Movements",
        columns: [
          { header: "Date", isTextCode: true },
          { header: "Type" },
          { header: "Reference", isTextCode: true },
          { header: "Entity Code", isTextCode: true },
          { header: "SKU", isTextCode: true },
          { header: "Item Name" },
          { header: "Qty Change", numFmt: "#,##0" },
          { header: "Balance After", numFmt: "#,##0" },
          { header: "Unit" },
          { header: "Recipient / Source" },
          { header: "Actor" },
          { header: "Notes" },
        ],
        rows: filteredRows.map((r) => [
          r.date,
          r.type,
          r.referenceNo ?? "-",
          r.entityCode,
          r.sku,
          r.name,
          r.qtyDelta,
          r.balanceAfter,
          r.unit,
          r.recipientOrSource,
          r.actor,
          r.notes,
        ]),
      },
    );
    toast.success(`Exported ${filteredRows.length} movement record(s) to XLSX`);
  }

  return (
    <div className="flex flex-col gap-5">
      <ConsumableSectionHeader
        activeSection="movements"
        title="Consumables Stock Movements"
        description="Track every warehouse restock, handover consumable depletion, and stock opname adjustment across Group A."
        actions={
          <>
            <ExportMenuButton
              label="Export"
              onExportCsv={handleExportCsv}
              onExportXlsx={handleExportXlsx}
            />
            <Button variant="outline" size="sm" onClick={() => setPickMode("restock")}>
              <PackagePlusIcon data-icon="inline-start" />
              Receive Stock
            </Button>
            <Button size="sm" onClick={() => setPickMode("issue")}>
              <LogOutIcon data-icon="inline-start" />
              Issue Stock
            </Button>
          </>
        }
      />

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiMetricCard
          tone="lavender"
          label="Total Stock Events"
          value={counts.all}
          hint="Restocks, issues, & opname adjustments"
          icon={<ArrowLeftRightIcon className="size-4 text-primary" />}
        />
        <KpiMetricCard
          tone="mint"
          label="Units Received (+)"
          value={`+${counts.unitsIn}`}
          hint={`${counts.restock} replenishment batches`}
          icon={<ArrowUpRightIcon className="size-4 text-(--status-emerald-fg)" />}
        />
        <KpiMetricCard
          tone="peach"
          label="Units Issued (-)"
          value={`-${counts.unitsOut}`}
          hint={`${counts.issue} handover / consumption issues`}
          icon={<ArrowDownRightIcon className="size-4 text-(--status-amber-fg)" />}
        />
        <KpiMetricCard
          tone="blush"
          label="Opname Adjustments"
          value={counts.adjustment}
          hint="Physical count reconciliations"
          icon={<ClipboardCheckIcon className="size-4 text-(--status-rose-fg)" />}
        />
      </div>

      <Card className="min-w-0">
        <CardHeader className="flex flex-col items-stretch gap-4 border-b border-border pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <CardTitle>In/Out Stock Ledger</CardTitle>
              <CardDescription>
                Each issuance deducts available balance atomically and records
                its handover or PO reference.
              </CardDescription>
            </div>

            <Tabs
              value={typeFilter}
              onValueChange={(v) => setTypeFilter(v as MovementFilter)}
            >
              <TabsList className="flex h-auto flex-wrap justify-start gap-1">
                <TabsTrigger value="all">All ({counts.all})</TabsTrigger>
                <TabsTrigger value="Restock">
                  Restock ({counts.restock})
                </TabsTrigger>
                <TabsTrigger value="Issue / handover">
                  Handover Issue ({counts.issue})
                </TabsTrigger>
                <TabsTrigger value="Adjustment">
                  Adjustments ({counts.adjustment})
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <Separator />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="w-full sm:max-w-sm">
              <InputGroup>
                <InputGroupAddon align="inline-start">
                  <SearchIcon />
                </InputGroupAddon>
                <InputGroupInput
                  placeholder="Search SKU, PO/handover ref, recipient..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {search ? (
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton
                      size="icon-xs"
                      aria-label="Clear search"
                      onClick={() => setSearch("")}
                    >
                      <XIcon />
                    </InputGroupButton>
                  </InputGroupAddon>
                ) : null}
              </InputGroup>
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
          </div>
        </CardHeader>

        <CardContent className="px-0">
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead className="px-4">Date &amp; Type</TableHead>
                <TableHead className="px-4">Consumable SKU</TableHead>
                <TableHead className="px-4">Reference</TableHead>
                <TableHead className="px-4">Qty &amp; Balance</TableHead>
                <TableHead className="px-4">Recipient / Source</TableHead>
                <TableHead className="px-4">Notes</TableHead>
                <TableHead className="px-4 text-right">Document</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRows.length ? (
                filteredRows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <MovementTypeBadge type={row.type} />
                        <span className="font-mono text-xs text-muted-foreground tabular-nums">
                          {row.date}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3">
                      <div className="flex flex-col gap-0.5">
                        <Link
                          href={tenantHref(`/consumables/${row.consumableId}`)}
                          className="font-mono text-xs font-semibold text-primary hover:underline tabular-nums"
                        >
                          {row.sku}
                        </Link>
                        <span className="max-w-xs truncate text-xs text-muted-foreground">
                          {row.name}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3">
                      {row.referenceNo ? (
                        <CodeChip code={row.referenceNo} />
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                      )}
                    </TableCell>

                    <TableCell className="px-4 py-3 font-mono tabular-nums">
                      <div className="flex flex-col gap-0.5">
                        <span
                          className={
                            row.qtyDelta >= 0
                              ? "text-xs font-bold text-(--status-emerald-fg)"
                              : "text-xs font-bold text-(--status-rose-fg)"
                          }
                        >
                          {row.qtyDelta > 0
                            ? `+${row.qtyDelta}`
                            : row.qtyDelta}{" "}
                          {row.unit}
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          Bal: {row.balanceAfter} {row.unit}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3 text-xs text-foreground">
                      <span className="font-medium">
                        {row.recipientOrSource}
                      </span>
                      <span className="block text-muted-foreground">
                        by {row.actor}
                      </span>
                    </TableCell>

                    <TableCell className="px-4 py-3 text-xs text-muted-foreground">
                      <span className="line-clamp-2 max-w-xs">{row.notes}</span>
                    </TableCell>

                    <TableCell className="px-4 py-3 text-right">
                      {row.referenceNo?.startsWith("HANDOVER/") ? (
                        <Button
                          type="button"
                          size="xs"
                          variant="outline"
                          onClick={() =>
                            void downloadhandoverDocument({
                              handoverNumber: row.referenceNo!,
                              docTypeLabel: "Consumable Issue Handover",
                              date: row.date,
                              entityCode: row.entityCode,
                              entityName: row.entityName,
                              actor: row.actor,
                              recipientOrTarget: row.recipientOrSource,
                              itemCode: row.sku,
                              secondaryCode: row.itemCode,
                              itemName: row.name,
                              serialOrUnit: `Consumable (${row.unit})`,
                              qtyLabel: `${Math.abs(row.qtyDelta)} ${row.unit}`,
                              notes: row.notes,
                            })
                          }
                        >
                          <DownloadIcon data-icon="inline-start" />
                          Download Handover
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={7}
                    className="h-32 text-center text-sm text-muted-foreground"
                  >
                    No consumable stock movements match your current filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(pickMode)}
        onOpenChange={(open) => {
          if (!open) setPickMode(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {pickMode === "restock"
                ? "Select Consumable to Restock"
                : "Select Consumable to Issue"}
            </DialogTitle>
            <DialogDescription>
              Choose a SKU from warehouse inventory.
            </DialogDescription>
          </DialogHeader>
          <div className="flex max-h-72 flex-col gap-2 overflow-y-auto">
            {items
              .filter((c) => (pickMode === "issue" ? c.qtyAvailable > 0 : true))
              .map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    const m = pickMode;
                    setPickMode(null);
                    if (m === "restock") setRestockTarget(item);
                    else setIssueTarget(item);
                  }}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3 text-left transition-colors hover:bg-secondary"
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="font-mono text-xs font-semibold text-primary tabular-nums">
                      {item.sku}
                    </span>
                    <span className="truncate text-sm font-medium text-foreground">
                      {item.name}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {item.locationName}
                    </span>
                  </div>
                  <Badge variant="outline" className="font-mono tabular-nums">
                    {item.qtyAvailable} {item.unit}
                  </Badge>
                </button>
              ))}
          </div>
        </DialogContent>
      </Dialog>

      <RestockConsumableDialog
        item={restockTarget}
        open={Boolean(restockTarget)}
        onOpenChange={(open) => {
          if (!open) setRestockTarget(null);
        }}
      />

      <IssueConsumableDialog
        item={issueTarget}
        open={Boolean(issueTarget)}
        onOpenChange={(open) => {
          if (!open) setIssueTarget(null);
        }}
      />
    </div>
  );
}
