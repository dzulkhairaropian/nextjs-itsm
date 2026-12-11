"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { parseAsString, useQueryState } from "nuqs";
import {
  ArrowRightIcon,
  CheckCircle2Icon,
  ClockIcon,
  MoveRightIcon,
  PlusIcon,
  SearchIcon,
  TruckIcon,
  WalletIcon,
  XCircleIcon,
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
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
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { ExportMenuButton } from "@/components/ds/export-menu-button";
import {
  type AssetTransferRecord,
  cancelTransferInStore,
  completeTransferInStore,
  createTransferInStore,
  downloadFormulaSafeCsv,
  downloadFormulaSafeXlsx,
  getTodayIsoDate,
  type TransferScope,
  type TransferStatus,
  useAssets,
  useTransfers,
} from "@/modules/itam/asset-store";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
import { type AssetRecord, formatIdr } from "@/modules/itam/mock-assets";
import { CodeTagBadge } from "./asset-badges";
import {
  ItamKpiCard,
  ItamSectionHeader,
  ItamTablePagination,
} from "./itam-section-header";

type StatusFilter = "all" | TransferStatus;

const ENTITY_LIST: Array<{ code: AssetRecord["entityCode"]; name: string }> = [
  { code: "DB", name: "PT Daya Buana" },
  { code: "ABC", name: "PT ABC" },
  { code: "DEF", name: "PT DEF" },
];

const DEPT_LIST = [
  { code: "FAT", name: "Finance, Accounting & Tax" },
  { code: "IT", name: "Information Technology" },
  { code: "TS", name: "Technical Support" },
  { code: "SCL", name: "Supply Chain & Logistics" },
  { code: "SLS", name: "Sales" },
];

const LOCATION_LIST = [
  "Jakarta HQ - Floor 4",
  "Jakarta HQ - Floor 2",
  "IT Storage Room A",
  "PT ABC - Floor 7",
  "Surabaya Plant - Server Desk",
];

const TRANSFER_STATUS_STYLE: Record<TransferStatus, string> = {
  "Pending Approval":
    "border-(--status-amber-border) bg-(--status-amber-bg) text-(--status-amber-fg)",
  "In Transit":
    "border-(--status-sky-border) bg-(--status-sky-bg) text-(--status-sky-fg)",
  Completed:
    "border-(--status-emerald-border) bg-(--status-emerald-bg) text-(--status-emerald-fg)",
  Cancelled:
    "border-(--status-stone-border) bg-(--status-stone-bg) text-(--status-stone-fg)",
};

function NewTransferModalBody({
  assets,
  onClose,
}: {
  assets: AssetRecord[];
  onClose: () => void;
}) {
  const transferableAssets = useMemo(
    () => assets.filter((a) => !a.status.isTerminal),
    [assets],
  );
  const defaultAsset = transferableAssets[0] ?? assets[0];

  const [selectedAssetId, setSelectedAssetId] = useState(
    defaultAsset?.id ?? "",
  );
  const selectedAsset =
    transferableAssets.find((a) => a.id === selectedAssetId) ?? defaultAsset;

  const [scope, setScope] = useState<TransferScope>("Location Move");
  const [toEntityCode, setToEntityCode] = useState<AssetRecord["entityCode"]>(
    selectedAsset?.entityCode ?? "DB",
  );
  const [toDeptCode, setToDeptCode] = useState(
    selectedAsset?.departmentCode ?? "IT",
  );
  const [toLocation, setToLocation] = useState("Surabaya Plant - Server Desk");
  const [carrierOrPic, setCarrierOrPic] = useState("Internal IT Courier");
  const [reason, setReason] = useState("");
  const [completeImmediately, setCompleteImmediately] = useState(false);

  function handleAssetChange(nextId: string) {
    setSelectedAssetId(nextId);
    const found = transferableAssets.find((a) => a.id === nextId);
    if (found) {
      setToEntityCode(found.entityCode);
      setToDeptCode(found.departmentCode);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedAsset) return;
    const entityObj =
      ENTITY_LIST.find((x) => x.code === toEntityCode) ?? ENTITY_LIST[0];
    const deptObj =
      DEPT_LIST.find((x) => x.code === toDeptCode) ?? DEPT_LIST[0];

    const created = createTransferInStore({
      asset: selectedAsset,
      scope,
      toEntityCode,
      toEntityName: entityObj.name,
      toDepartmentCode: toDeptCode,
      toDepartmentName: deptObj.name,
      toLocation,
      carrierOrPic,
      reason,
      completeImmediately,
    });

    toast.success(`Created ${created.transferNumber}`, {
      description: completeImmediately
        ? `${selectedAsset.assetTag} relocated immediately to ${toLocation}.`
        : `${selectedAsset.assetTag} queued as In Transit to ${toLocation}.`,
    });
    onClose();
  }

  if (!selectedAsset) {
    return (
      <p className="text-sm text-muted-foreground">
        No transferable assets available.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="trf-asset">Select Asset</FieldLabel>
          <Select value={selectedAsset.id} onValueChange={handleAssetChange}>
            <SelectTrigger id="trf-asset">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {transferableAssets.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.assetTag} — {a.brand} {a.productName}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-(--pastel-lavender) px-3.5 py-2.5 text-xs">
          <span className="font-medium text-muted-foreground">
            Current Placement:
          </span>
          <span className="font-mono font-semibold text-foreground">
            {selectedAsset.entityCode} · {selectedAsset.departmentCode} ·{" "}
            {selectedAsset.locationName}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="trf-scope">Transfer Scope</FieldLabel>
            <Select
              value={scope}
              onValueChange={(v) => setScope(v as TransferScope)}
            >
              <SelectTrigger id="trf-scope">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="Location Move">Location Move</SelectItem>
                  <SelectItem value="Department Reallocation">
                    Department Reallocation
                  </SelectItem>
                  <SelectItem value="Inter-Entity Transfer">
                    Inter-Entity Transfer
                  </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>

          <Field>
            <FieldLabel htmlFor="trf-entity">Destination Entity</FieldLabel>
            <Select
              value={toEntityCode}
              onValueChange={(v) =>
                setToEntityCode(v as AssetRecord["entityCode"])
              }
            >
              <SelectTrigger id="trf-entity">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {ENTITY_LIST.map((ent) => (
                    <SelectItem key={ent.code} value={ent.code}>
                      {ent.name} ({ent.code})
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="trf-dept">Destination Department</FieldLabel>
            <Select value={toDeptCode} onValueChange={setToDeptCode}>
              <SelectTrigger id="trf-dept">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {DEPT_LIST.map((d) => (
                    <SelectItem key={d.code} value={d.code}>
                      {d.name} ({d.code})
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>

          <Field>
            <FieldLabel htmlFor="trf-location">Destination Location</FieldLabel>
            <Select value={toLocation} onValueChange={setToLocation}>
              <SelectTrigger id="trf-location">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {LOCATION_LIST.map((loc) => (
                    <SelectItem key={loc} value={loc}>
                      {loc}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="trf-carrier">
            Courier / Handover PIC / Waybill
          </FieldLabel>
          <Input
            id="trf-carrier"
            value={carrierOrPic}
            onChange={(e) => setCarrierOrPic(e.target.value)}
            placeholder="Internal courier or logistics tracking code"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="trf-reason">Transfer Reason</FieldLabel>
          <Textarea
            id="trf-reason"
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Operational justification for relocation..."
          />
        </Field>
      </FieldGroup>

      <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-secondary p-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-medium text-foreground">
            Complete arrival immediately
          </span>
          <span className="text-xs text-muted-foreground">
            Apply new location &amp; department to the asset record right now.
          </span>
        </div>
        <Switch
          checked={completeImmediately}
          onCheckedChange={setCompleteImmediately}
        />
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">
          <TruckIcon data-icon="inline-start" />
          Submit Transfer
        </Button>
      </DialogFooter>
    </form>
  );
}

export function AssetTransfersView() {
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const assets = useAssets();
  const allTransfers = useTransfers();
  const transfers = useMemo(
    () =>
      tenant.companyCode
        ? allTransfers.filter(
            (t) =>
              t.fromEntityCode === tenant.companyCode ||
              t.toEntityCode === tenant.companyCode,
          )
        : allTransfers,
    [allTransfers, tenant.companyCode],
  );
  const [statusParam, setStatusFilter] = useQueryState(
    "status",
    parseAsString.withDefault("all"),
  );
  const statusFilter: StatusFilter =
    statusParam === "Pending Approval" ||
    statusParam === "In Transit" ||
    statusParam === "Completed" ||
    statusParam === "Cancelled"
      ? statusParam
      : "all";
  const [search, setSearch] = useQueryState("q", parseAsString.withDefault(""));
  const [createOpen, setCreateOpen] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const pageSize = 8;

  const counts = useMemo(
    () => ({
      all: transfers.length,
      "Pending Approval": transfers.filter(
        (t) => t.status === "Pending Approval",
      ).length,
      "In Transit": transfers.filter((t) => t.status === "In Transit").length,
      Completed: transfers.filter((t) => t.status === "Completed").length,
      Cancelled: transfers.filter((t) => t.status === "Cancelled").length,
      activeValueIdr: transfers
        .filter((t) => t.status === "In Transit" || t.status === "Pending Approval")
        .reduce((sum, t) => sum + t.estimatedValueIdr, 0),
    }),
    [transfers],
  );

  const filteredTransfers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transfers.filter((t) => {
      if (statusFilter !== "all" && t.status !== statusFilter) return false;
      if (!q) return true;
      return (
        t.transferNumber.toLowerCase().includes(q) ||
        t.assetTag.toLowerCase().includes(q) ||
        t.assetModel.toLowerCase().includes(q) ||
        t.fromLocation.toLowerCase().includes(q) ||
        t.toLocation.toLowerCase().includes(q) ||
        t.carrierOrPic.toLowerCase().includes(q)
      );
    });
  }, [search, statusFilter, transfers]);

  const pageTransfers = filteredTransfers.slice(
    pageIndex * pageSize,
    (pageIndex + 1) * pageSize,
  );

  function handleExportCsv() {
    downloadFormulaSafeCsv(
      `asset-transfers-${getTodayIsoDate()}.csv`,
      [
        "Transfer No.",
        "Status",
        "Scope",
        "Asset Tag",
        "Model",
        "From",
        "To",
        "Carrier / PIC",
        "Requested At",
        "Completed At",
        "Value (IDR)",
      ],
      filteredTransfers.map((t) => [
        t.transferNumber,
        t.status,
        t.scope,
        t.assetTag,
        t.assetModel,
        `${t.fromEntityCode}/${t.fromDepartmentCode} (${t.fromLocation})`,
        `${t.toEntityCode}/${t.toDepartmentCode} (${t.toLocation})`,
        t.carrierOrPic,
        t.requestedAt,
        t.completedAt ?? "-",
        t.estimatedValueIdr,
      ]),
    );
    toast.success(`Exported ${filteredTransfers.length} transfer record(s)`);
  }

  async function handleExportXlsx() {
    await downloadFormulaSafeXlsx(`asset-transfers-${getTodayIsoDate()}.xlsx`, {
      sheetName: "Asset Transfers",
      columns: [
        { header: "Transfer No.", isTextCode: true },
        { header: "Status" },
        { header: "Scope" },
        { header: "Asset Tag", isTextCode: true },
        { header: "Model" },
        { header: "From Entity", isTextCode: true },
        { header: "From Dept", isTextCode: true },
        { header: "From Location" },
        { header: "To Entity", isTextCode: true },
        { header: "To Dept", isTextCode: true },
        { header: "To Location" },
        { header: "Carrier / PIC" },
        { header: "Requested At", isTextCode: true },
        { header: "Completed At", isTextCode: true },
        { header: "Value (IDR)", numFmt: "#,##0" },
      ],
      rows: filteredTransfers.map((t) => [
        t.transferNumber,
        t.status,
        t.scope,
        t.assetTag,
        t.assetModel,
        t.fromEntityCode,
        t.fromDepartmentCode,
        t.fromLocation,
        t.toEntityCode,
        t.toDepartmentCode,
        t.toLocation,
        t.carrierOrPic,
        t.requestedAt,
        t.completedAt ?? "-",
        t.estimatedValueIdr,
      ]),
    });
    toast.success(`Exported ${filteredTransfers.length} transfer record(s) to XLSX`);
  }

  function handleComplete(t: AssetTransferRecord) {
    completeTransferInStore(t.id);
    toast.success(`Completed ${t.transferNumber}`, {
      description: `${t.assetTag} updated to ${t.toEntityName} · ${t.toLocation}.`,
    });
  }

  function handleCancel(t: AssetTransferRecord) {
    cancelTransferInStore(t.id);
    toast.info(`Cancelled ${t.transferNumber}`);
  }

  return (
    <div className="flex flex-col gap-5">
      <ItamSectionHeader
        activeSection="transfers"
        title="Asset Transfers & Relocations"
        description="Manage location moves, department reassignments, and inter-company transfers through arrival confirmation."
        actions={
          <>
            <ExportMenuButton
              label="Export"
              onExportCsv={handleExportCsv}
              onExportXlsx={handleExportXlsx}
            />
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <PlusIcon data-icon="inline-start" />
              New Transfer
            </Button>
          </>
        }
      />

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <ItamKpiCard
          tone="lavender"
          label="In Transit"
          value={counts["In Transit"]}
          hint="Awaiting arrival confirmation"
          icon={<TruckIcon className="size-4 text-primary" />}
        />
        <ItamKpiCard
          tone="peach"
          label="Pending Approval"
          value={counts["Pending Approval"]}
          hint="Inter-entity / cross-dept"
          icon={<ClockIcon className="size-4 text-(--status-amber-fg)" />}
        />
        <ItamKpiCard
          tone="mint"
          label="Completed Relocations"
          value={counts.Completed}
          hint="Updated asset placement & audit"
          icon={<CheckCircle2Icon className="size-4 text-(--status-emerald-fg)" />}
        />
        <ItamKpiCard
          tone="blush"
          label="Open Transit Value"
          value={formatIdr(counts.activeValueIdr)}
          monoValue
          hint="Value currently moving"
          icon={<WalletIcon className="size-4 text-(--status-rose-fg)" />}
        />
      </div>

      <Card className="min-w-0">
        <CardHeader className="flex flex-col items-stretch gap-4 border-b border-border pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5">
              <CardTitle>Transfer Queue &amp; History</CardTitle>
              <CardDescription>
                Confirming arrival updates the asset&apos;s entity, department,
                and location across the entire ITAM module.
              </CardDescription>
            </div>

            <Tabs
              value={statusFilter}
              onValueChange={(v) => {
                setPageIndex(0);
                void setStatusFilter(v as StatusFilter);
              }}
            >
              <TabsList className="flex h-auto flex-wrap justify-start gap-1">
                <TabsTrigger value="all">All ({counts.all})</TabsTrigger>
                <TabsTrigger value="Pending Approval">
                  Pending ({counts["Pending Approval"]})
                </TabsTrigger>
                <TabsTrigger value="In Transit">
                  In Transit ({counts["In Transit"]})
                </TabsTrigger>
                <TabsTrigger value="Completed">
                  Completed ({counts.Completed})
                </TabsTrigger>
                <TabsTrigger value="Cancelled">
                  Cancelled ({counts.Cancelled})
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <Separator />

          <div className="w-full sm:max-w-sm">
            <InputGroup>
              <InputGroupAddon align="inline-start">
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput
                placeholder="Search TRF code, asset tag, location, carrier..."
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
        </CardHeader>

        <CardContent className="px-0">
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead className="px-4">Transfer &amp; Scope</TableHead>
                <TableHead className="px-4">Asset</TableHead>
                <TableHead className="px-4">Route (From &rarr; To)</TableHead>
                <TableHead className="px-4">Status</TableHead>
                <TableHead className="px-4">Carrier &amp; Reason</TableHead>
                <TableHead className="px-4 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTransfers.length ? (
                pageTransfers.map((trf) => (
                  <TableRow key={trf.id}>
                    <TableCell className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <CodeTagBadge code={trf.transferNumber} />
                        <span className="text-xs text-muted-foreground">
                          {trf.scope} · {trf.requestedAt}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3">
                      <div className="flex flex-col gap-0.5">
                        <Link
                          href={tenantHref(`/assets/${trf.assetId}`)}
                          className="font-mono text-xs font-semibold text-primary hover:underline tabular-nums"
                        >
                          {trf.assetTag}
                        </Link>
                        <span className="text-xs text-muted-foreground">
                          {trf.assetModel}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        <span className="rounded-md bg-secondary px-2 py-0.5 text-foreground">
                          {trf.fromEntityCode} · {trf.fromLocation}
                        </span>
                        <ArrowRightIcon className="size-3.5 text-muted-foreground" />
                        <span className="rounded-md bg-(--pastel-mint) px-2 py-0.5 font-medium text-foreground">
                          {trf.toEntityCode} · {trf.toLocation}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3">
                      <Badge
                        variant="outline"
                        className={TRANSFER_STATUS_STYLE[trf.status]}
                      >
                        {trf.status}
                      </Badge>
                    </TableCell>

                    <TableCell className="px-4 py-3">
                      <div className="flex max-w-xs flex-col gap-0.5">
                        <span className="text-xs font-medium text-foreground">
                          {trf.carrierOrPic}
                        </span>
                        <span className="truncate text-xs text-muted-foreground">
                          {trf.reason}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3 text-right">
                      {trf.status === "Pending Approval" ||
                      trf.status === "In Transit" ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => handleComplete(trf)}
                          >
                            <CheckCircle2Icon data-icon="inline-start" />
                            Confirm Arrival
                          </Button>
                          <Button
                            size="xs"
                            variant="ghost"
                            onClick={() => handleCancel(trf)}
                            aria-label={`Cancel ${trf.transferNumber}`}
                          >
                            <XCircleIcon />
                          </Button>
                        </div>
                      ) : (
                        <Button size="xs" variant="ghost" asChild>
                          <Link href={tenantHref(`/assets/${trf.assetId}`)}>
                            Asset
                            <MoveRightIcon data-icon="inline-end" />
                          </Link>
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-32 text-center text-sm text-muted-foreground"
                  >
                    No transfers match your current filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
        <ItamTablePagination
          count={filteredTransfers.length}
          pageIndex={pageIndex}
          pageSize={pageSize}
          onPageChange={setPageIndex}
        />
      </Card>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Asset Transfer</DialogTitle>
            <DialogDescription>
              Schedule an inter-location, department, or inter-company asset
              relocation.
            </DialogDescription>
          </DialogHeader>
          <NewTransferModalBody
            assets={assets}
            onClose={() => setCreateOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
