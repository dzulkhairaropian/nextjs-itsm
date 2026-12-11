"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { parseAsString, useQueryState } from "nuqs";
import {
  ArrowLeftRightIcon,
  ArrowUpRightIcon,
  ClipboardCheckIcon,
  DownloadIcon,
  FileCheck2Icon,
  LogInIcon,
  LogOutIcon,
  SearchIcon,
  WrenchIcon,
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
import {
  downloadhandoverDocument,
} from "@/modules/handover/handover-document-export";
import { ExportMenuButton } from "@/components/ds/export-menu-button";
import {
  downloadFormulaSafeCsv,
  downloadFormulaSafeXlsx,
  getTodayIsoDate,
  useAssets,
} from "@/modules/itam/asset-store";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
import { type AssetRecord, formatIdr } from "@/modules/itam/mock-assets";
import { CodeTagBadge } from "./asset-badges";
import {
  ItamKpiCard,
  ItamSectionHeader,
  ItamTablePagination,
} from "./itam-section-header";

type TransactionKind =
  | "Handover"
  | "Return"
  | "Transfer"
  | "Audit"
  | "Maintenance";
type KindFilter = "all" | TransactionKind;

type LedgerEntry = {
  id: string;
  date: string;
  kind: TransactionKind;
  assetId: string;
  assetTag: string;
  deviceName: string;
  serialNumber: string;
  entityCode: AssetRecord["entityCode"];
  entityName: string;
  assetLabel: string;
  referenceCode: string | null;
  actor: string;
  target: string;
  notes: string;
  costIdr: number | null;
};

const KIND_BADGE_MAP: Record<
  TransactionKind,
  {
    label: string;
    className: string;
  }
> = {
  Handover: {
    label: "Checkout / Handover",
    className:
      "border-(--status-sky-border) bg-(--status-sky-bg) text-(--status-sky-fg)",
  },
  Return: {
    label: "Check-in",
    className:
      "border-(--status-emerald-border) bg-(--status-emerald-bg) text-(--status-emerald-fg)",
  },
  Transfer: {
    label: "Transfer",
    className:
      "border-(--status-purple-border) bg-(--status-purple-bg) text-(--status-purple-fg)",
  },
  Audit: {
    label: "QR Audit",
    className:
      "border-(--status-stone-border) bg-(--status-stone-bg) text-(--status-stone-fg)",
  },
  Maintenance: {
    label: "Maintenance",
    className:
      "border-(--status-amber-border) bg-(--status-amber-bg) text-(--status-amber-fg)",
  },
};

function KindPrefixIcon({ kind }: { kind: TransactionKind }) {
  switch (kind) {
    case "Handover":
      return <LogOutIcon data-icon="inline-start" />;
    case "Return":
      return <LogInIcon data-icon="inline-start" />;
    case "Transfer":
      return <ArrowLeftRightIcon data-icon="inline-start" />;
    case "Audit":
      return <ClipboardCheckIcon data-icon="inline-start" />;
    case "Maintenance":
      return <WrenchIcon data-icon="inline-start" />;
  }
}

export function AssetTransactionsView() {
  const router = useRouter();
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const assets = useAssets();
  const [kindParam, setKindFilter] = useQueryState(
    "kind",
    parseAsString.withDefault("all"),
  );
  const kindFilter: KindFilter =
    kindParam === "Handover" ||
    kindParam === "Return" ||
    kindParam === "Transfer" ||
    kindParam === "Audit" ||
    kindParam === "Maintenance"
      ? kindParam
      : "all";
  const [entityFilter, setEntityFilter] = useState(tenant.companyCode ?? "all");
  const [search, setSearch] = useQueryState("q", parseAsString.withDefault(""));

  const [pickMode, setPickMode] = useState<"checkout" | "checkin" | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const pageSize = 8;

  const allEntries = useMemo<LedgerEntry[]>(() => {
    const rows: LedgerEntry[] = [];
    for (const asset of assets) {
      for (const c of asset.custodyHistory) {
        rows.push({
          id: `${asset.id}-${c.id}`,
          date: c.date,
          kind: c.eventType,
          assetId: asset.id,
          assetTag: asset.assetTag,
          deviceName: asset.deviceName,
          serialNumber: asset.serialNumber,
          entityCode: asset.entityCode,
          entityName: asset.entityName,
          assetLabel: `${asset.brand} ${asset.productName}`,
          referenceCode: c.handoverNumber,
          actor: c.actor,
          target: c.target,
          notes: c.notes,
          costIdr: null,
        });
      }
      for (const m of asset.maintenanceHistory) {
        rows.push({
          id: `${asset.id}-${m.id}`,
          date: m.date,
          kind: "Maintenance",
          assetId: asset.id,
          assetTag: asset.assetTag,
          deviceName: asset.deviceName,
          serialNumber: asset.serialNumber,
          entityCode: asset.entityCode,
          entityName: asset.entityName,
          assetLabel: `${asset.brand} ${asset.productName}`,
          referenceCode: m.id,
          actor: m.vendor,
          target: m.type,
          notes: m.summary,
          costIdr: m.costIdr,
        });
      }
    }
    return rows.sort((a, b) => b.date.localeCompare(a.date));
  }, [assets]);

  const scopedEntries = useMemo(
    () =>
      entityFilter === "all"
        ? allEntries
        : allEntries.filter((entry) => entry.entityCode === entityFilter),
    [allEntries, entityFilter],
  );

  const counts = useMemo(
    () => ({
      all: scopedEntries.length,
      Handover: scopedEntries.filter((e) => e.kind === "Handover").length,
      Return: scopedEntries.filter((e) => e.kind === "Return").length,
      Transfer: scopedEntries.filter((e) => e.kind === "Transfer").length,
      Audit: scopedEntries.filter((e) => e.kind === "Audit").length,
      Maintenance: scopedEntries.filter((e) => e.kind === "Maintenance").length,
    }),
    [scopedEntries],
  );

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedEntries.filter((entry) => {
      if (kindFilter !== "all" && entry.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        entry.assetTag.toLowerCase().includes(q) ||
        entry.assetLabel.toLowerCase().includes(q) ||
        (entry.referenceCode?.toLowerCase().includes(q) ?? false) ||
        entry.actor.toLowerCase().includes(q) ||
        entry.target.toLowerCase().includes(q) ||
        entry.notes.toLowerCase().includes(q)
      );
    });
  }, [kindFilter, scopedEntries, search]);

  const pageEntries = filteredEntries.slice(
    pageIndex * pageSize,
    (pageIndex + 1) * pageSize,
  );

  const deployableAssets = useMemo(
    () =>
      assets.filter(
        (a) =>
          a.status.isDeployable &&
          (entityFilter === "all" || a.entityCode === entityFilter),
      ),
    [assets, entityFilter],
  );
  const deployedAssets = useMemo(
    () =>
      assets.filter(
        (a) =>
          a.status.isDeployed &&
          (entityFilter === "all" || a.entityCode === entityFilter),
      ),
    [assets, entityFilter],
  );

  function handleExportCsv() {
    downloadFormulaSafeCsv(
      `asset-transactions-${getTodayIsoDate()}.csv`,
      [
        "Date",
        "Event Type",
        "Reference / Handover",
        "Entity",
        "Asset Tag",
        "Hardware Model",
        "Actor / Vendor",
        "Target / Scope",
        "Cost (IDR)",
        "Notes",
      ],
      filteredEntries.map((e) => [
        e.date,
        KIND_BADGE_MAP[e.kind].label,
        e.referenceCode ?? "-",
        e.entityCode,
        e.assetTag,
        e.assetLabel,
        e.actor,
        e.target,
        e.costIdr ?? 0,
        e.notes,
      ]),
    );
    toast.success(`Exported ${filteredEntries.length} transaction event(s)`, {
      description: "Formula-safe CSV ledger download started.",
    });
  }

  async function handleExportXlsx() {
    await downloadFormulaSafeXlsx(`asset-transactions-${getTodayIsoDate()}.xlsx`, {
      sheetName: "Asset Transactions",
      columns: [
        { header: "Date", isTextCode: true },
        { header: "Event Type" },
        { header: "Reference / Handover", isTextCode: true },
        { header: "Entity Code", isTextCode: true },
        { header: "Asset Tag", isTextCode: true },
        { header: "Hardware Model" },
        { header: "Actor / Vendor" },
        { header: "Target / Scope" },
        { header: "Cost (IDR)", numFmt: "#,##0" },
        { header: "Notes" },
      ],
      rows: filteredEntries.map((e) => [
        e.date,
        KIND_BADGE_MAP[e.kind].label,
        e.referenceCode ?? "-",
        e.entityCode,
        e.assetTag,
        e.assetLabel,
        e.actor,
        e.target,
        e.costIdr ?? 0,
        e.notes,
      ]),
    });
    toast.success(`Exported ${filteredEntries.length} transaction event(s) to XLSX`);
  }

  return (
    <div className="flex flex-col gap-5">
      <ItamSectionHeader
        activeSection="transactions"
        title="Asset Transactions Ledger"
        description="Review custody, handover, return, relocation, audit, and maintenance events for this workspace."
        actions={
          <>
            <ExportMenuButton
              label="Export Ledger"
              onExportCsv={handleExportCsv}
              onExportXlsx={handleExportXlsx}
            />
            <Button
              variant="outline"
              size="sm"
              disabled={deployedAssets.length === 0}
              onClick={() => setPickMode("checkin")}
            >
              <LogInIcon data-icon="inline-start" />
              Check-in Unit
            </Button>
            <Button
              size="sm"
              disabled={deployableAssets.length === 0}
              onClick={() => setPickMode("checkout")}
            >
              <FileCheck2Icon data-icon="inline-start" />
              Checkout &amp; Handover
            </Button>
          </>
        }
      />

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <ItamKpiCard
          tone="lavender"
          label="Total Logged Events"
          value={counts.all}
          hint={`Across ${entityFilter === "all" ? assets.length : assets.filter((asset) => asset.entityCode === entityFilter).length} tracked hardware units`}
          icon={<ArrowLeftRightIcon className="size-4 text-primary" />}
        />
        <ItamKpiCard
          tone="mint"
          label="Equipment Handovers"
          value={counts.Handover}
          hint={`${deployableAssets.length} units Ready to Deploy`}
          icon={<FileCheck2Icon className="size-4 text-(--status-emerald-fg)" />}
        />
        <ItamKpiCard
          tone="peach"
          label="Returns & Transfers"
          value={counts.Return + counts.Transfer}
          hint={`${counts.Return} returns · ${counts.Transfer} transfers`}
          icon={<LogInIcon className="size-4 text-(--status-amber-fg)" />}
        />
        <ItamKpiCard
          tone="blush"
          label="Audits & Maintenance"
          value={counts.Audit + counts.Maintenance}
          hint={`${counts.Audit} audits · ${counts.Maintenance} repairs`}
          icon={<WrenchIcon className="size-4 text-(--status-rose-fg)" />}
        />
      </div>

      <Card className="min-w-0">
        <CardHeader className="flex flex-col items-stretch gap-4 border-b border-border pb-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex min-w-0 flex-col gap-0.5">
              <CardTitle>Custody &amp; Servicing Stream</CardTitle>
              <CardDescription>
                Filter by event type or search handover numbers and asset
                tags.
              </CardDescription>
            </div>

            <Tabs
              value={kindFilter}
              onValueChange={(v) => {
                setPageIndex(0);
                void setKindFilter(v as KindFilter);
              }}
              className="shrink-0"
            >
              <TabsList className="flex h-auto flex-wrap justify-start gap-1">
                <TabsTrigger value="all">All ({counts.all})</TabsTrigger>
                <TabsTrigger value="Handover">
                  Handovers ({counts.Handover})
                </TabsTrigger>
                <TabsTrigger value="Return">
                  Returns ({counts.Return})
                </TabsTrigger>
                <TabsTrigger value="Transfer">
                  Transfers ({counts.Transfer})
                </TabsTrigger>
                <TabsTrigger value="Audit">
                  Audits ({counts.Audit})
                </TabsTrigger>
                <TabsTrigger value="Maintenance">
                  Maintenance ({counts.Maintenance})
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
                  placeholder="Search tag, handover no, holder, notes..."
                  value={search}
                  onChange={(e) => {
                    setPageIndex(0);
                    void setSearch(e.target.value);
                  }}
                />
                {search ? (
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton
                      size="icon-xs"
                      aria-label="Clear search"
                      onClick={() => {
                        setPageIndex(0);
                        void setSearch("");
                      }}
                    >
                      <XIcon />
                    </InputGroupButton>
                  </InputGroupAddon>
                ) : null}
              </InputGroup>
            </div>

            <Select
              value={entityFilter}
              onValueChange={(value) => {
                setPageIndex(0);
                setEntityFilter(value);
              }}
            >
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
                <TableHead className="px-4">Asset</TableHead>
                <TableHead className="px-4">Reference / Handover</TableHead>
                <TableHead className="px-4">Target &amp; Notes</TableHead>
                <TableHead className="px-4">Actor / Vendor</TableHead>
                <TableHead className="px-4 text-right">Record</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEntries.length ? (
                pageEntries.map((entry) => {
                  const meta = KIND_BADGE_MAP[entry.kind];
                  return (
                    <TableRow key={entry.id}>
                      <TableCell className="px-4 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <Badge variant="outline" className={meta.className}>
                            <KindPrefixIcon kind={entry.kind} />
                            {meta.label}
                          </Badge>
                          <span className="font-mono text-xs text-muted-foreground tabular-nums">
                            {entry.date}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="px-4 py-3">
                        <div className="flex flex-col gap-0.5">
                          <Link
                            href={tenantHref(`/assets/${entry.assetId}`)}
                            className="font-mono text-xs font-semibold text-primary hover:underline tabular-nums"
                          >
                            {entry.assetTag}
                          </Link>
                          <span className="text-xs text-muted-foreground">
                            {entry.assetLabel}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="px-4 py-3">
                        {entry.referenceCode ? (
                          <CodeTagBadge code={entry.referenceCode} />
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            None
                          </span>
                        )}
                      </TableCell>

                      <TableCell className="px-4 py-3">
                        <div className="flex max-w-sm flex-col gap-0.5">
                          <span className="text-sm font-medium text-foreground">
                            {entry.target}
                            {entry.costIdr !== null
                              ? ` · ${formatIdr(entry.costIdr)}`
                              : ""}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {entry.notes}
                          </span>
                        </div>
                      </TableCell>

                      <TableCell className="px-4 py-3 text-xs text-foreground">
                        {entry.actor}
                      </TableCell>

                      <TableCell className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {entry.referenceCode?.startsWith("HANDOVER/") ? (
                            <Button
                              type="button"
                              size="xs"
                              variant="outline"
                              onClick={() =>
                                void downloadhandoverDocument({
                                  handoverNumber: entry.referenceCode!,
                                  docTypeLabel: KIND_BADGE_MAP[entry.kind].label,
                                  date: entry.date,
                                  entityCode: entry.entityCode,
                                  entityName: entry.entityName,
                                  actor: entry.actor,
                                  recipientOrTarget: entry.target,
                                  itemCode: entry.assetTag,
                                  secondaryCode: entry.deviceName,
                                  itemName: entry.assetLabel,
                                  serialOrUnit: entry.serialNumber,
                                  qtyLabel: "1 Unit",
                                  notes: entry.notes,
                                })
                              }
                            >
                              <DownloadIcon data-icon="inline-start" />
                              Download PDF
                            </Button>
                          ) : null}
                          <Button size="xs" variant="ghost" asChild>
                            <Link href={tenantHref(`/assets/${entry.assetId}`)}>
                              View
                              <ArrowUpRightIcon data-icon="inline-end" />
                            </Link>
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-32 text-center text-sm text-muted-foreground"
                  >
                    No asset transactions match your current filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
        <ItamTablePagination
          count={filteredEntries.length}
          pageIndex={pageIndex}
          pageSize={pageSize}
          onPageChange={setPageIndex}
        />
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
              {pickMode === "checkout"
                ? "Select Ready Asset for Checkout"
                : "Select Deployed Asset to Check-in"}
            </DialogTitle>
            <DialogDescription>
              {pickMode === "checkout"
                ? "Choose a Ready to Deploy unit to issue a handover note."
                : "Choose an active deployed unit returning to IT storage."}
            </DialogDescription>
          </DialogHeader>
          <div className="flex max-h-72 flex-col gap-2 overflow-y-auto">
            {(pickMode === "checkout" ? deployableAssets : deployedAssets).map(
              (asset) => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    const currentMode = pickMode;
                    setPickMode(null);
                    if (currentMode) {
                      router.push(tenantHref(`/assets/${asset.id}/${currentMode}`));
                    }
                  }}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3 text-left transition-colors hover:bg-secondary"
                >
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="font-mono text-xs font-semibold text-primary tabular-nums">
                      {asset.assetTag}
                    </span>
                    <span className="truncate text-sm font-medium text-foreground">
                      {asset.brand} {asset.productName}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {asset.assignedUser ?? asset.locationName}
                    </span>
                  </div>
                  <Badge variant="outline" className="font-mono">
                    {asset.entityCode}
                  </Badge>
                </button>
              ),
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
