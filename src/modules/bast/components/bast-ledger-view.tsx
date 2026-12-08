"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { parseAsString, useQueryState } from "nuqs";
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import {
  ArrowUpDownIcon,
  BanIcon,
  CheckCircle2Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  ExternalLinkIcon,
  EyeIcon,
  FileCheck2Icon,
  MoreVerticalIcon,
  PenToolIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
  XCircleIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";

import { useCan } from "@/components/ability-context";
import { CodeChip } from "@/components/ds/code-chip";
import { ExportMenuButton } from "@/components/ds/export-menu-button";
import { KpiMetricCard } from "@/components/ds/module-section-header";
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
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { downloadBastDocument } from "@/modules/bast/bast-document-export";
import {
  exportBastsToCsv,
  exportBastsToXlsx,
  resetBastStore,
  useBastDocuments,
  voidBastInStore,
} from "@/modules/bast/bast-store";
import {
  BAST_DOC_TYPE_META,
  type BastDocTypeCode,
  type BastDocumentRecord,
  type BastStatusCode,
  MOCK_BAST_DOCUMENTS,
} from "@/modules/bast/mock-bast";
import { BastStatusBadge, BastTypeBadge } from "./bast-badges";
import { BastSectionHeader } from "./bast-section-header";

type StatusFilter = "all" | BastStatusCode;

export function BastLedgerView() {
  const router = useRouter();
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const canIssueBast = useCan(
    "assets:checkout",
    tenant.companyCode ?? undefined,
  );
  const docs = useBastDocuments();

  const [statusParam, setStatusFilter] = useQueryState(
    "status",
    parseAsString.withDefault("all"),
  );
  const statusFilter: StatusFilter =
    statusParam === "DRAFT" ||
    statusParam === "PENDING_SIG" ||
    statusParam === "SIGNED" ||
    statusParam === "REJECTED" ||
    statusParam === "VOID"
      ? statusParam
      : "all";
  const [typeFilter, setTypeFilter] = useQueryState(
    "type",
    parseAsString.withDefault("all"),
  );
  const [search, setSearch] = useQueryState("q", parseAsString.withDefault(""));
  const [sorting, setSorting] = useState<SortingState>([]);
  const [voidTarget, setVoidTarget] = useState<BastDocumentRecord | null>(null);

  const scopedDocs = useMemo(
    () =>
      tenant.companyCode
        ? docs.filter((d) => d.entityCode === tenant.companyCode)
        : docs,
    [docs, tenant.companyCode],
  );

  const summary = useMemo(() => {
    let pending = 0;
    let signed = 0;
    let rejectedOrVoid = 0;
    for (const d of scopedDocs) {
      if (d.status.isPendingSignature) pending += 1;
      else if (d.status.isSigned) signed += 1;
      else if (d.status.isRejected || d.status.isVoid) rejectedOrVoid += 1;
    }
    return {
      total: scopedDocs.length,
      pending,
      signed,
      rejectedOrVoid,
    };
  }, [scopedDocs]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedDocs.filter((doc) => {
      if (statusFilter !== "all" && doc.status.code !== statusFilter) {
        return false;
      }
      if (typeFilter !== "all" && doc.docType !== typeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        doc.bastNumber.toLowerCase().includes(q) ||
        doc.receivedByName.toLowerCase().includes(q) ||
        doc.receivedByEmpNo.toLowerCase().includes(q) ||
        doc.entityName.toLowerCase().includes(q) ||
        doc.departmentName.toLowerCase().includes(q) ||
        doc.items.some(
          (item) =>
            item.primaryCode.toLowerCase().includes(q) ||
            item.name.toLowerCase().includes(q),
        )
      );
    });
  }, [scopedDocs, search, statusFilter, typeFilter]);

  const columns = useMemo<ColumnDef<BastDocumentRecord>[]>(
    () => [
      {
        accessorKey: "bastNumber",
        header: ({ column }) => (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-2 h-8 px-2 text-xs font-semibold"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Handover Number
            <ArrowUpDownIcon data-icon="inline-end" />
          </Button>
        ),
        cell: ({ row }) => {
          const doc = row.original;
          return (
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-1.5">
                <Link
                  href={tenantHref(`/bast/${doc.id}`)}
                  onClick={(e) => e.stopPropagation()}
                  className="font-mono text-xs font-semibold text-foreground underline-offset-4 hover:underline tabular-nums"
                >
                  {doc.bastNumber}
                </Link>
                <Badge variant="outline" className="font-mono text-[10px]">
                  {doc.entityCode}
                </Badge>
              </div>
              <span className="text-xs text-muted-foreground">
                Issued {doc.issuedAt} · by {doc.issuedByName}
              </span>
            </div>
          );
        },
      },
      {
        id: "docType",
        header: "Type",
        cell: ({ row }) => <BastTypeBadge docType={row.original.docType} />,
      },
      {
        id: "recipient",
        header: "Recipient & Scope",
        cell: ({ row }) => {
          const doc = row.original;
          return (
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium text-foreground">
                {doc.receivedByName}
              </span>
              <span className="font-mono text-[11px] text-muted-foreground">
                {doc.receivedByEmpNo} · {doc.departmentCode} · {doc.locationName}
              </span>
            </div>
          );
        },
      },
      {
        id: "items",
        header: "Bundled Items",
        cell: ({ row }) => {
          const doc = row.original;
          const assetCount = doc.items.filter(
            (i) => i.itemKind === "asset",
          ).length;
          const consumableCount = doc.items.filter(
            (i) => i.itemKind === "consumable",
          ).length;
          const firstItem = doc.items[0];
          return (
            <div className="flex flex-col gap-1">
              <div className="flex flex-wrap items-center gap-1">
                {assetCount > 0 ? (
                  <Badge variant="secondary" className="text-[11px]">
                    {assetCount} Asset{assetCount > 1 ? "s" : ""}
                  </Badge>
                ) : null}
                {consumableCount > 0 ? (
                  <Badge variant="outline" className="text-[11px]">
                    {consumableCount} Consumable
                    {consumableCount > 1 ? "s" : ""}
                  </Badge>
                ) : null}
              </div>
              {firstItem ? (
                <span className="max-w-[230px] truncate text-xs text-muted-foreground">
                  {firstItem.primaryCode} — {firstItem.name}
                </span>
              ) : null}
            </div>
          );
        },
      },
      {
        id: "status",
        header: "Status & Signature",
        cell: ({ row }) => {
          const doc = row.original;
          return (
            <div className="flex flex-col items-start gap-1">
              <BastStatusBadge status={doc.status} />
              {doc.signedAt ? (
                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  Signed {doc.signedAt}
                </span>
              ) : doc.rejectedAt ? (
                <span className="font-mono text-[11px] text-(--status-rose-fg) tabular-nums">
                  Rejected {doc.rejectedAt}
                </span>
              ) : null}
            </div>
          );
        },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const doc = row.original;
          const firstItem = doc.items[0];
          return (
            <div
              className="flex items-center justify-end gap-1"
              onClick={(e) => e.stopPropagation()}
            >
              {doc.status.isPendingSignature ? (
                <Button size="xs" variant="outline" asChild>
                  <Link href={`/portal/bast/${doc.id}`}>
                    <PenToolIcon data-icon="inline-start" />
                    Sign
                  </Link>
                </Button>
              ) : null}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Actions for ${doc.bastNumber}`}
                  >
                    <MoreVerticalIcon />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuLabel className="font-mono text-xs">
                    {doc.bastNumber}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem asChild>
                      <Link href={tenantHref(`/bast/${doc.id}`)}>
                        <EyeIcon />
                        View Document
                      </Link>
                    </DropdownMenuItem>
                    {doc.status.isPendingSignature ? (
                      <DropdownMenuItem asChild>
                        <Link href={`/portal/bast/${doc.id}`}>
                          <PenToolIcon />
                          Open Signing Portal
                        </Link>
                      </DropdownMenuItem>
                    ) : null}
                    <DropdownMenuItem asChild>
                      <Link
                        href={`/verify/${doc.verificationToken}`}
                        target="_blank"
                      >
                        <ExternalLinkIcon />
                        Public QR Verification
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onSelect={() => {
                        if (!firstItem) return;
                        void downloadBastDocument({
                          bastNumber: doc.bastNumber,
                          docTypeLabel: BAST_DOC_TYPE_META[doc.docType].label,
                          date: doc.issuedAt,
                          entityCode: doc.entityCode,
                          entityName: doc.entityName,
                          actor: doc.issuedByName,
                          recipientOrTarget: `${doc.receivedByName} (${doc.departmentCode})`,
                          supervisorName: doc.supervisorName,
                          itemCode: firstItem.primaryCode,
                          secondaryCode: firstItem.secondaryCode,
                          itemName: firstItem.name,
                          serialOrUnit: firstItem.serialOrUnit,
                          qtyLabel: firstItem.unitLabel,
                          extraItems: doc.items.slice(1).map((item) => ({
                            itemCode: item.primaryCode,
                            secondaryCode: item.secondaryCode,
                            itemName: item.name,
                            serialOrUnit: item.serialOrUnit,
                            qtyLabel: item.unitLabel,
                          })),
                          notes: doc.notes,
                          verificationToken: doc.verificationToken,
                          signedAt: doc.signedAt,
                          signaturePngDataUrl: doc.signature?.pngDataUrl,
                        });
                      }}
                    >
                      <FileCheck2Icon />
                      Download A4 Handover PDF
                    </DropdownMenuItem>
                    {doc.status.isPendingSignature && canIssueBast ? (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          onSelect={() => setVoidTarget(doc)}
                        >
                          <BanIcon />
                          Void &amp; Rollback
                        </DropdownMenuItem>
                      </>
                    ) : null}
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [canIssueBast, tenantHref],
  );

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: filteredDocs,
    columns,
    state: { sorting },
    initialState: { pagination: { pageSize: 8 } },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const isModified = docs !== MOCK_BAST_DOCUMENTS;

  function confirmVoid() {
    if (!voidTarget) return;
    const res = voidBastInStore(voidTarget.id, {
      actorEmail: "admin@group-a.local",
      actorName: "Alex Pratama",
      reason: "Voided by IT Admin from Handover Ledger.",
    });
    if (!res.ok) {
      toast.error(res.error);
    } else {
      toast.success(`Voided ${voidTarget.bastNumber}`, {
        description: "Linked asset custody & consumable stock rolled back safely.",
      });
    }
    setVoidTarget(null);
  }

  return (
    <div className="flex flex-col gap-6">
      <BastSectionHeader
        activeSection="ledger"
        title="Handover Notes"
        description="Official digital equipment handover notes bundling multiple IT Assets & Consumables with signature verification and atomic rollback."
        actions={
          <>
            {isModified ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  resetBastStore();
                  toast.info("Restored default handover notes");
                }}
              >
                <RotateCcwIcon data-icon="inline-start" />
                Reset Demo
              </Button>
            ) : null}
            <ExportMenuButton
              label="Export"
              onExportCsv={() => {
                exportBastsToCsv(filteredDocs);
                toast.success(`Exported ${filteredDocs.length} handover note(s) to CSV`);
              }}
              onExportXlsx={async () => {
                await exportBastsToXlsx(filteredDocs);
                toast.success(`Exported ${filteredDocs.length} handover note(s) to XLSX`);
              }}
            />
            {canIssueBast ? (
              <Button asChild>
                <Link href={tenantHref("/bast/new")}>
                  <PlusIcon data-icon="inline-start" />
                  New Handover Note
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiMetricCard
          tone="lavender"
          label="Total Handover Notes"
          value={summary.total}
          hint="All handover, loan & return records"
          icon={<FileCheck2Icon className="size-4 text-primary" />}
        />
        <KpiMetricCard
          tone="peach"
          label="Pending Signature"
          value={summary.pending}
          hint="Awaiting employee confirmation"
          icon={<ClockIcon className="size-4 text-(--status-amber-fg)" />}
        />
        <KpiMetricCard
          tone="mint"
          label="Signed & Verified"
          value={summary.signed}
          hint="Immutable custody confirmed"
          icon={<CheckCircle2Icon className="size-4 text-(--status-emerald-fg)" />}
        />
        <KpiMetricCard
          tone="blush"
          label="Rejected / Voided"
          value={summary.rejectedOrVoid}
          hint="Rolled back to warehouse/RTD"
          icon={<XCircleIcon className="size-4 text-(--status-rose-fg)" />}
        />
      </div>

      <Card>
        <CardHeader className="gap-4 border-b border-border pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              value={statusFilter}
              onValueChange={(v) => void setStatusFilter(v)}
            >
              <TabsList>
                <TabsTrigger value="all">All ({summary.total})</TabsTrigger>
                <TabsTrigger value="PENDING_SIG">
                  Pending ({summary.pending})
                </TabsTrigger>
                <TabsTrigger value="SIGNED">
                  Signed ({summary.signed})
                </TabsTrigger>
                <TabsTrigger value="REJECTED">Rejected</TabsTrigger>
                <TabsTrigger value="VOID">Void</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={typeFilter}
                onValueChange={(v) => void setTypeFilter(v)}
              >
                <SelectTrigger className="h-9 w-40">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">All Types</SelectItem>
                    {(Object.keys(BAST_DOC_TYPE_META) as BastDocTypeCode[]).map(
                      (code) => (
                        <SelectItem key={code} value={code}>
                          {BAST_DOC_TYPE_META[code].label}
                        </SelectItem>
                      ),
                    )}
                  </SelectGroup>
                </SelectContent>
              </Select>

              <InputGroup className="w-full sm:w-68">
                <InputGroupAddon>
                  <SearchIcon />
                </InputGroupAddon>
                <InputGroupInput
                  placeholder="Search handover no, employee, tag..."
                  value={search}
                  onChange={(e) => void setSearch(e.target.value)}
                />
                {search ? (
                  <InputGroupAddon align="inline-end">
                    <InputGroupButton
                      size="icon-xs"
                      aria-label="Clear search"
                      onClick={() => void setSearch("")}
                    >
                      <XIcon />
                    </InputGroupButton>
                  </InputGroupAddon>
                ) : null}
              </InputGroup>
            </div>
          </div>
        </CardHeader>

        <CardContent className="px-0">
          <Table>
            <TableHeader className="bg-muted/40">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead key={header.id} className="px-4">
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-32 text-center text-sm text-muted-foreground"
                  >
                    No handover notes match your current filters.
                  </TableCell>
                </TableRow>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    className="cursor-pointer hover:bg-muted/40"
                    onClick={() =>
                      router.push(tenantHref(`/bast/${row.original.id}`))
                    }
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id} className="px-4 py-3">
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>
              Showing {table.getRowModel().rows.length} of {filteredDocs.length}{" "}
              handover record(s)
            </span>
            <CodeChip code={tenant.scopeCode} />
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!table.getCanPreviousPage()}
              onClick={() => table.previousPage()}
            >
              <ChevronLeftIcon data-icon="inline-start" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!table.getCanNextPage()}
              onClick={() => table.nextPage()}
            >
              Next
              <ChevronRightIcon data-icon="inline-end" />
            </Button>
          </div>
        </CardFooter>
      </Card>

      <AlertDialog
        open={Boolean(voidTarget)}
        onOpenChange={(open) => {
          if (!open) setVoidTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Void {voidTarget?.bastNumber} &amp; Rollback Items?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This marks the pending handover note as Voided and atomically restores any
              linked IT Assets back to Ready to Deploy and restores deducted
              Consumable quantities.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmVoid}>
              Void &amp; Rollback
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
