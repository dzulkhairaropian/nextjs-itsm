"use client";

import {
  ArrowLeftIcon,
  LockIcon,
  MinusIcon,
  PlusIcon,
  QrCodeIcon,
  RotateCcwIcon,
  ScanBarcodeIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { CodeChip } from "@/components/ds/code-chip";
import { EmptyResourceState } from "@/components/ds/empty-resource-state";
import { ExportMenuButton } from "@/components/ds/export-menu-button";
import { KpiMetricCard } from "@/components/ds/module-section-header";
import { ToneBadge } from "@/components/ds/tone-badge";
import { useTenantHref } from "@/components/tenant-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  downloadFormulaSafeCsv,
  downloadFormulaSafeXlsx,
} from "@/lib/export-tabular";
import {
  getItemDiscrepancyState,
  STOCK_COUNT_STATUS_META,
} from "@/modules/stock-counts/mock-stock-counts";
import {
  completeStockCountInStore,
  computeOpnameSummary,
  reopenStockCountInStore,
  scanBarcodeInOpnameStore,
  updateOpnameItemQtyInStore,
  useStockCounts,
} from "@/modules/stock-counts/stock-count-store";
import {
  scanBarcodeInOpnameFromUiAction,
  transitionStockCountStatusFromUiAction,
  updateOpnameItemQtyFromUiAction,
} from "@/modules/stock-counts/ui-actions";
import { StockCountSectionHeader } from "./stock-count-section-header";

export function StockCountDetailView({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const sessions = useStockCounts();
  const tenantHref = useTenantHref();
  const [scanInput, setScanInput] = useState("");

  const session = sessions.find((s) => s.id === sessionId);

  if (!session) {
    return (
      <EmptyResourceState
        icon="clipboard-check"
        title="Opname session not found"
        id={sessionId}
        storeLabel="Stock Opname"
        backHref={tenantHref("/stock-counts")}
        backLabel="Back to Opname Sessions"
      />
    );
  }

  const summary = computeOpnameSummary(session);
  const statusMeta = STOCK_COUNT_STATUS_META[session.statusCode];

  async function handleScanSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!session) return;
    const dbRes = await scanBarcodeInOpnameFromUiAction({
      sessionId: session.id,
      rawCode: scanInput,
    });
    if (!dbRes.ok) {
      toast.error(dbRes.error);
      return;
    }
    const res = scanBarcodeInOpnameStore(session.id, scanInput, "Alex Pratama");
    if (res.matched || (dbRes.persisted && dbRes.matched)) {
      if (dbRes.persisted) router.refresh();
      toast.success(dbRes.persisted ? dbRes.message : res.message);
      setScanInput("");
    } else {
      toast.error(dbRes.persisted ? dbRes.message : res.message);
    }
  }

  function buildVarianceRows() {
    if (!session) return [];
    return session.items.map((item) => {
      const check = getItemDiscrepancyState(item);
      return [
        item.code,
        item.secondaryCode ?? "-",
        item.name,
        item.itemType,
        item.locationName,
        item.expectedQty,
        item.countedQty,
        check.variance,
        check.state,
        item.verifiedBy ?? "-",
        item.scannedAt ?? "-",
      ];
    });
  }

  function handleExportCsv() {
    if (!session) return;
    downloadFormulaSafeCsv(
      `${session.countNumber.replaceAll("/", "-")}-variance.csv`,
      [
        "Tag / SKU",
        "Serial / Part No",
        "Item Name",
        "Type",
        "Location",
        "Expected Qty",
        "Counted Qty",
        "Variance",
        "Result",
        "Verified By",
        "Scanned At",
      ],
      buildVarianceRows(),
    );
    toast.success("Exported Opname variance report to CSV.");
  }

  async function handleExportXlsx() {
    if (!session) return;
    await downloadFormulaSafeXlsx(
      `${session.countNumber.replaceAll("/", "-")}-variance.xlsx`,
      {
        sheetName: "Opname Variance",
        columns: [
          { header: "Tag / SKU", width: 22, isTextCode: true },
          { header: "Serial / Part No", width: 18, isTextCode: true },
          { header: "Item Name", width: 34 },
          { header: "Type", width: 12 },
          { header: "Location", width: 22 },
          { header: "Expected", width: 12, numFmt: "#,##0" },
          { header: "Counted", width: 12, numFmt: "#,##0" },
          { header: "Variance", width: 12, numFmt: "+#,##0;-#,##0;0" },
          { header: "Result", width: 14 },
          { header: "Verified By", width: 18 },
          { header: "Scanned At", width: 18, isTextCode: true },
        ],
        rows: buildVarianceRows(),
      },
    );
    toast.success("Exported Opname variance report to Excel (.xlsx).");
  }

  return (
    <div className="flex flex-col gap-5">
      <StockCountSectionHeader
        activeSection="sessions"
        title={`${session.countNumber} — ${session.title}`}
        description={`${session.entityCode} · ${session.locationName} · Auditor: ${session.auditorName}`}
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link href={tenantHref("/stock-counts")}>
                <ArrowLeftIcon data-icon="inline-start" />
                All Sessions
              </Link>
            </Button>
            <ExportMenuButton
              label="Variance Report"
              onExportCsv={handleExportCsv}
              onExportXlsx={handleExportXlsx}
            />
            {statusMeta.isLocked ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={async () => {
                  const dbRes = await transitionStockCountStatusFromUiAction({
                    sessionId: session.id,
                    statusCode: "IN_PROGRESS",
                  });
                  if (!dbRes.ok) {
                    toast.error(dbRes.error);
                    return;
                  }
                  reopenStockCountInStore(session.id);
                  if (dbRes.persisted) router.refresh();
                  toast.success("Audit session reopened for scanning.");
                }}
              >
                <RotateCcwIcon data-icon="inline-start" />
                Reopen Session
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={async () => {
                  const dbRes = await transitionStockCountStatusFromUiAction({
                    sessionId: session.id,
                    statusCode: "COMPLETED",
                  });
                  if (!dbRes.ok) {
                    toast.error(dbRes.error);
                    return;
                  }
                  completeStockCountInStore(session.id);
                  if (dbRes.persisted) router.refresh();
                  toast.success(`${session.countNumber} finalized and locked.`);
                }}
              >
                <LockIcon data-icon="inline-start" />
                Complete &amp; Lock
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiMetricCard
          label="Completion"
          value={`${summary.completionPct}%`}
          monoValue
          hint={`${summary.verifiedCount} of ${summary.totalItems} items checked`}
          tone="lavender"
          icon={<QrCodeIcon className="size-4" />}
        />
        <KpiMetricCard
          label="Exact Matches"
          value={summary.matchedCount}
          hint="Expected == Counted"
          tone="mint"
          icon={<ScanBarcodeIcon className="size-4" />}
        />
        <KpiMetricCard
          label="Discrepancies"
          value={summary.discrepancyCount}
          hint="Shortage or surplus detected"
          tone="blush"
          icon={<LockIcon className="size-4" />}
        />
        <KpiMetricCard
          label="Pending Scan"
          value={summary.pendingCount}
          hint="Not yet physically verified"
          tone="peach"
          icon={<QrCodeIcon className="size-4" />}
        />
      </div>

      <Card>
        <CardHeader className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <ScanBarcodeIcon className="size-4 text-primary" />
              QR &amp; Barcode Verification Scanner
            </CardTitle>
            <CardDescription>
              Focus input and scan an Asset Tag, Serial Number, or Consumable SKU (e.g.{" "}
              <span className="font-mono">DB/NB/210901/004</span> or{" "}
              <span className="font-mono">DB-CON-MOU-001</span>).
            </CardDescription>
          </div>
          <ToneBadge
            label={statusMeta.label}
            icon={statusMeta.icon}
            tone={statusMeta.tone}
          />
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <form onSubmit={handleScanSubmit} className="flex flex-wrap gap-2">
            <Input
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              disabled={statusMeta.isLocked}
              placeholder="Scan QR / Barcode or type Asset Tag / Serial / SKU and press Enter..."
              className="min-w-64 flex-1 font-mono"
            />
            <Button type="submit" disabled={statusMeta.isLocked}>
              <ScanBarcodeIcon data-icon="inline-start" />
              Scan / Verify
            </Button>
          </form>

          <div className="rounded-xl border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code &amp; Serial</TableHead>
                  <TableHead>Item Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead className="text-right">Expected</TableHead>
                  <TableHead className="text-center">Counted</TableHead>
                  <TableHead>Result</TableHead>
                  <TableHead>Verified By</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {session.items.map((item) => {
                  const check = getItemDiscrepancyState(item);
                  return (
                    <TableRow key={item.id}>
                      <TableCell>
                        <CodeChip code={item.code} copyable />
                        {item.secondaryCode ? (
                          <div className="mt-1 font-mono text-[11px] text-muted-foreground">
                            {item.secondaryCode}
                          </div>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-foreground">
                          {item.name}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {item.locationName}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {item.itemType}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {item.expectedQty}
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-xs"
                            disabled={statusMeta.isLocked || item.countedQty <= 0}
                            aria-label={`Decrease counted qty for ${item.code}`}
                            onClick={async () => {
                              const nextQty = item.countedQty - 1;
                              const dbRes = await updateOpnameItemQtyFromUiAction({
                                sessionId: session.id,
                                itemId: item.id,
                                countedQty: nextQty,
                              });
                              if (!dbRes.ok) {
                                toast.error(dbRes.error);
                                return;
                              }
                              updateOpnameItemQtyInStore(
                                session.id,
                                item.id,
                                nextQty,
                                "Alex Pratama",
                              );
                              if (dbRes.persisted) router.refresh();
                            }}
                          >
                            <MinusIcon className="size-3" />
                          </Button>
                          <span className="w-8 text-center font-mono text-sm font-semibold tabular-nums">
                            {item.countedQty}
                          </span>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-xs"
                            disabled={statusMeta.isLocked}
                            aria-label={`Increase counted qty for ${item.code}`}
                            onClick={async () => {
                              const nextQty = item.countedQty + 1;
                              const dbRes = await updateOpnameItemQtyFromUiAction({
                                sessionId: session.id,
                                itemId: item.id,
                                countedQty: nextQty,
                              });
                              if (!dbRes.ok) {
                                toast.error(dbRes.error);
                                return;
                              }
                              updateOpnameItemQtyInStore(
                                session.id,
                                item.id,
                                nextQty,
                                "Alex Pratama",
                              );
                              if (dbRes.persisted) router.refresh();
                            }}
                          >
                            <PlusIcon className="size-3" />
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        <ToneBadge
                          label={
                            check.variance === 0
                              ? check.state
                              : `${check.state} (${check.variance > 0 ? "+" : ""}${check.variance})`
                          }
                          icon={check.icon}
                          tone={check.tone}
                        />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {item.verifiedBy ? (
                          <div>
                            <div className="font-medium text-foreground">
                              {item.verifiedBy}
                            </div>
                            <div>{item.scannedAt}</div>
                          </div>
                        ) : (
                          "Not scanned"
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
