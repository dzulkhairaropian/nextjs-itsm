"use client";

import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  ClipboardCheckIcon,
  ClockIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
  Trash2Icon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { parseAsString, useQueryState } from "nuqs";
import { useState } from "react";
import { toast } from "sonner";
import { CodeChip } from "@/components/ds/code-chip";
import { ExportMenuButton } from "@/components/ds/export-menu-button";
import { KpiMetricCard } from "@/components/ds/module-section-header";
import { ToneBadge } from "@/components/ds/tone-badge";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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
import {
  downloadFormulaSafeCsv,
  downloadFormulaSafeXlsx,
} from "@/lib/export-tabular";
import {
  STOCK_COUNT_STATUS_META,
  type StockCountSessionRecord,
} from "@/modules/stock-counts/mock-stock-counts";
import {
  computeOpnameSummary,
  deleteStockCountInStore,
  resetStockCountsStore,
  useStockCounts,
} from "@/modules/stock-counts/stock-count-store";
import { deleteStockCountFromUiAction } from "@/modules/stock-counts/ui-actions";
import { StockCountSectionHeader } from "./stock-count-section-header";

export function StockCountsLedgerView() {
  const router = useRouter();
  const sessions = useStockCounts();
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();

  const [search, setSearch] = useQueryState("q", parseAsString.withDefault(""));
  const [statusFilter, setStatusFilter] = useQueryState(
    "status",
    parseAsString.withDefault("all"),
  );
  const [deleteTarget, setDeleteTarget] =
    useState<StockCountSessionRecord | null>(null);

  const q = search.trim().toLowerCase();
  const filtered = sessions.filter((s) => {
    if (
      !tenant.isGroupMode &&
      s.entityCode !== (tenant.companyCode ?? "DB")
    ) {
      return false;
    }
    if (statusFilter !== "all" && s.statusCode !== statusFilter) {
      return false;
    }
    if (!q) return true;
    return `${s.countNumber} ${s.title} ${s.locationName} ${s.auditorName}`
      .toLowerCase()
      .includes(q);
  });

  const activeCount = sessions.filter(
    (s) => s.statusCode === "IN_PROGRESS",
  ).length;
  const completedCount = sessions.filter(
    (s) => s.statusCode === "COMPLETED",
  ).length;
  const totalDiscrepancies = sessions.reduce(
    (sum, s) => sum + computeOpnameSummary(s).discrepancyCount,
    0,
  );

  function buildExportRows(rows: StockCountSessionRecord[]) {
    return rows.map((s) => {
      const summary = computeOpnameSummary(s);
      return [
        s.countNumber,
        s.title,
        s.entityCode,
        s.locationName,
        s.scopeType,
        STOCK_COUNT_STATUS_META[s.statusCode].label,
        summary.totalItems,
        summary.verifiedCount,
        summary.discrepancyCount,
        `${summary.completionPct}%`,
        s.auditorName,
        s.startedAt,
      ];
    });
  }

  function handleExportCsv() {
    downloadFormulaSafeCsv(
      `stock-opname-sessions-${tenant.scopeCode.toLowerCase()}.csv`,
      [
        "Opname No",
        "Session Title",
        "Entity",
        "Location",
        "Scope",
        "Status",
        "Total Items",
        "Verified",
        "Discrepancies",
        "Completion",
        "Auditor",
        "Started At",
      ],
      buildExportRows(filtered),
    );
    toast.success("Exported Stock Opname sessions to CSV.");
  }

  async function handleExportXlsx() {
    await downloadFormulaSafeXlsx(
      `stock-opname-sessions-${tenant.scopeCode.toLowerCase()}.xlsx`,
      {
        sheetName: "Stock Opname",
        columns: [
          { header: "Opname No", width: 20, isTextCode: true },
          { header: "Session Title", width: 38 },
          { header: "Entity", width: 10, isTextCode: true },
          { header: "Location", width: 24 },
          { header: "Scope", width: 14 },
          { header: "Status", width: 20 },
          { header: "Total Items", width: 12, numFmt: "#,##0" },
          { header: "Verified", width: 12, numFmt: "#,##0" },
          { header: "Discrepancies", width: 14, numFmt: "#,##0" },
          { header: "Completion", width: 12 },
          { header: "Auditor", width: 18 },
          { header: "Started At", width: 18, isTextCode: true },
        ],
        rows: buildExportRows(filtered),
      },
    );
    toast.success("Exported Stock Opname sessions to Excel (.xlsx).");
  }

  return (
    <div className="flex flex-col gap-6">
      <StockCountSectionHeader
        activeSection="sessions"
        title="Physical Stock Opname & QR Audits"
        description="Run scheduled warehouse and floor audits using QR/Barcode scanning and reconcile physical vs ledger stock."
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                resetStockCountsStore();
                toast.success("Stock Opname sessions reset to demo state.");
              }}
            >
              <RotateCcwIcon data-icon="inline-start" />
              Reset Demo Data
            </Button>
            <ExportMenuButton
              onExportCsv={handleExportCsv}
              onExportXlsx={handleExportXlsx}
              disabled={filtered.length === 0}
            />
            <Button asChild size="sm">
              <Link href={tenantHref("/stock-counts/new")}>
                <PlusIcon data-icon="inline-start" />
                Start New Count
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiMetricCard
          label="Total Opname Sessions"
          value={sessions.length}
          hint="Scheduled & historical audits"
          tone="lavender"
          icon={<ClipboardCheckIcon className="size-4" />}
        />
        <KpiMetricCard
          label="Active Audits"
          value={activeCount}
          hint="Open for QR / Barcode scans"
          tone="peach"
          icon={<ClockIcon className="size-4" />}
        />
        <KpiMetricCard
          label="Completed & Locked"
          value={completedCount}
          hint="Signed-off count snapshots"
          tone="mint"
          icon={<CheckCircle2Icon className="size-4" />}
        />
        <KpiMetricCard
          label="Open Discrepancies"
          value={totalDiscrepancies}
          hint="Items with variance != 0"
          tone="blush"
          icon={<AlertTriangleIcon className="size-4" />}
        />
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4 pt-6">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-56 flex-1">
              <SearchIcon className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => void setSearch(e.target.value || null)}
                placeholder="Search OPN number, location, auditor..."
                className="pl-8"
              />
            </div>

            <Select
              value={statusFilter}
              onValueChange={(v) => void setStatusFilter(v === "all" ? null : v)}
            >
              <SelectTrigger className="w-48">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                  <SelectItem value="COMPLETED">Completed & Locked</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          {filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border p-8 text-center">
              <ClipboardCheckIcon className="size-8 text-muted-foreground" />
              <div className="text-base font-medium">
                No Stock Opname sessions found
              </div>
              <p className="max-w-md text-sm text-muted-foreground">
                Start a new physical audit session to snapshot assets and
                consumables at a location.
              </p>
              <Button asChild size="sm">
                <Link href={tenantHref("/stock-counts/new")}>
                  <PlusIcon data-icon="inline-start" />
                  Start New Count
                </Link>
              </Button>
            </div>
          ) : (
            <div className="rounded-xl border border-border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Opname No</TableHead>
                    <TableHead>Session & Location</TableHead>
                    <TableHead>Scope</TableHead>
                    <TableHead>Progress</TableHead>
                    <TableHead>Variance</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((session) => {
                    const summary = computeOpnameSummary(session);
                    const statusMeta =
                      STOCK_COUNT_STATUS_META[session.statusCode];
                    return (
                      <TableRow key={session.id}>
                        <TableCell>
                          <CodeChip code={session.countNumber} copyable />
                        </TableCell>
                        <TableCell>
                          <Link
                            href={tenantHref(`/stock-counts/${session.id}`)}
                            className="font-medium text-foreground hover:underline"
                          >
                            {session.title}
                          </Link>
                          <div className="text-xs text-muted-foreground">
                            {session.entityCode} · {session.locationName} ·{" "}
                            {session.auditorName}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">
                            {session.scopeType}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex w-32 flex-col gap-1">
                            <div className="flex justify-between text-xs tabular-nums">
                              <span>
                                {summary.verifiedCount}/{summary.totalItems}
                              </span>
                              <span>{summary.completionPct}%</span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                              <div
                                className="h-full bg-primary transition-all"
                                style={{ width: `${summary.completionPct}%` }}
                              />
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {summary.discrepancyCount > 0 ? (
                            <ToneBadge
                              label={`${summary.discrepancyCount} mismatch`}
                              icon="alert-triangle"
                              tone="rose"
                            />
                          ) : (
                            <ToneBadge
                              label="Clean"
                              icon="check-circle-2"
                              tone="emerald"
                            />
                          )}
                        </TableCell>
                        <TableCell>
                          <ToneBadge
                            label={statusMeta.label}
                            icon={statusMeta.icon}
                            tone={statusMeta.tone}
                          />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button asChild variant="outline" size="xs">
                              <Link
                                href={tenantHref(`/stock-counts/${session.id}`)}
                              >
                                Open Audit
                              </Link>
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Delete ${session.countNumber}`}
                              onClick={() => setDeleteTarget(session)}
                            >
                              <Trash2Icon className="size-3.5 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Stock Opname Session?</AlertDialogTitle>
            <AlertDialogDescription>
              Remove <strong>{deleteTarget?.countNumber}</strong> and its audit
              checklist from local storage.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (deleteTarget) {
                  const dbRes = await deleteStockCountFromUiAction({
                    sessionId: deleteTarget.id,
                  });
                  if (!dbRes.ok) {
                    toast.error(dbRes.error);
                    return;
                  }
                  deleteStockCountInStore(deleteTarget.id);
                  toast.success(`Deleted ${deleteTarget.countNumber}.`);
                  setDeleteTarget(null);
                  if (dbRes.persisted) router.refresh();
                }
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
