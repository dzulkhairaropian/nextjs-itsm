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
  AlertTriangleIcon,
  ArrowUpDownIcon,
  ArrowUpRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EyeIcon,
  EyeOffIcon,
  KeyRoundIcon,
  MoreVerticalIcon,
  PanelRightIcon,
  PencilIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UsersIcon,
  WalletIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";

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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCan } from "@/components/ability-context";
import { CodeChip } from "@/components/ds/code-chip";
import { ExportMenuButton } from "@/components/ds/export-menu-button";
import { KpiMetricCard } from "@/components/ds/module-section-header";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
import { formatIdr } from "@/modules/itam/mock-assets";
import {
  deleteLicenseInStore,
  exportLicensesToCsv,
  exportLicensesToXlsx,
  resetLicensesStore,
  useLicenses,
} from "@/modules/licenses/license-store";
import { deleteLicenseFromUiAction } from "@/modules/licenses/ui-actions";
import {
  getAllocatedSeatsCount,
  getAvailableSeatsCount,
  getLicenseExpirationState,
  type LicenseRecord,
  maskProductKey,
  MOCK_LICENSES,
} from "@/modules/licenses/mock-licenses";
import { LicenseExpirationBadge } from "./license-badges";
import { AllocateSeatDialog } from "./license-dialogs";
import { LicenseSectionHeader } from "./license-section-header";

type PoolFilter = "all" | "open" | "full" | "attention";

export function LicensesPoolsView() {
  const router = useRouter();
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const items = useLicenses();
  const [poolParam, setPoolFilter] = useQueryState(
    "pool",
    parseAsString.withDefault("all"),
  );
  const poolFilter: PoolFilter =
    poolParam === "open" ||
    poolParam === "full" ||
    poolParam === "attention"
      ? poolParam
      : "all";
  const [entityFilter, setEntityFilter] = useState(tenant.companyCode ?? "all");
  const [categoryFilter, setCategoryFilter] = useQueryState(
    "category",
    parseAsString.withDefault("all"),
  );
  const [search, setSearch] = useQueryState("q", parseAsString.withDefault(""));
  const canViewKeysPerm = useCan("licenses:view_keys", entityFilter === "all" ? undefined : entityFilter);
  const canWriteLicenses = useCan("licenses:write", entityFilter === "all" ? undefined : entityFilter);
  const [revealKeysToggle, setRevealKeysToggle] = useState(false);
  const canViewKeys = canViewKeysPerm && revealKeysToggle;
  const [sorting, setSorting] = useState<SortingState>([]);

  const [inspectId, setInspectId] = useState<string | null>(null);
  const [allocateTarget, setAllocateTarget] = useState<LicenseRecord | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<LicenseRecord | null>(null);

  const inspectLicense = useMemo(
    () => (inspectId ? items.find((i) => i.id === inspectId) ?? null : null),
    [inspectId, items],
  );
  const isModified = items !== MOCK_LICENSES;

  const summary = useMemo(() => {
    let totalSeats = 0;
    let allocatedSeats = 0;
    let openPools = 0;
    let fullPools = 0;
    let attentionPools = 0;
    let totalCostIdr = 0;

    for (const lic of items) {
      const alloc = getAllocatedSeatsCount(lic);
      const avail = getAvailableSeatsCount(lic);
      const exp = getLicenseExpirationState(lic.expirationDate);
      totalSeats += lic.totalSeats;
      allocatedSeats += alloc;
      totalCostIdr += lic.purchaseCostIdr;
      if (avail > 0) openPools += 1;
      else fullPools += 1;
      if (exp === "Expiring Soon" || exp === "Expired") attentionPools += 1;
    }

    return {
      totalPools: items.length,
      totalSeats,
      allocatedSeats,
      availableSeats: Math.max(0, totalSeats - allocatedSeats),
      openPools,
      fullPools,
      attentionPools,
      totalCostIdr,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((lic) => {
      const avail = getAvailableSeatsCount(lic);
      const exp = getLicenseExpirationState(lic.expirationDate);
      if (poolFilter === "open" && avail <= 0) return false;
      if (poolFilter === "full" && avail > 0) return false;
      if (
        poolFilter === "attention" &&
        exp !== "Expiring Soon" &&
        exp !== "Expired"
      ) {
        return false;
      }
      if (entityFilter !== "all" && lic.entityCode !== entityFilter) {
        return false;
      }
      if (categoryFilter !== "all" && lic.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        lic.licenseCode.toLowerCase().includes(q) ||
        lic.name.toLowerCase().includes(q) ||
        lic.manufacturer.toLowerCase().includes(q) ||
        lic.licensedToName.toLowerCase().includes(q) ||
        lic.seats.some((s) =>
          (s.assignedName ?? "").toLowerCase().includes(q),
        )
      );
    });
  }, [categoryFilter, entityFilter, items, poolFilter, search]);

  const columns = useMemo<ColumnDef<LicenseRecord>[]>(
    () => [
      {
        accessorKey: "licenseCode",
        header: ({ column }) => (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-2.5 h-8 font-medium"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            License &amp; Software
            <ArrowUpDownIcon data-icon="inline-end" />
          </Button>
        ),
        cell: ({ row }) => {
          const lic = row.original;
          return (
            <div className="flex max-w-xs flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <Link
                  href={tenantHref(`/licenses/${lic.id}`)}
                  onClick={(e) => e.stopPropagation()}
                  className="font-mono text-xs font-semibold text-primary hover:underline tabular-nums"
                >
                  {lic.licenseCode}
                </Link>
                <Badge variant="outline" className="font-mono text-[11px]">
                  {lic.entityCode}
                </Badge>
              </div>
              <span className="truncate text-sm font-medium text-foreground">
                {lic.name}
              </span>
              <span className="text-xs text-muted-foreground">
                {lic.manufacturer} · {lic.category}
              </span>
              {lic.notes ? (
                <span
                  title={lic.notes}
                  className="truncate text-[11px] text-muted-foreground"
                >
                  Note: {lic.notes}
                </span>
              ) : null}
            </div>
          );
        },
      },
      {
        id: "productKey",
        header: "Product Key (RBAC Masked)",
        cell: ({ row }) => {
          const lic = row.original;
          const displayKey = canViewKeys
            ? lic.productKey
            : maskProductKey(lic.productKey);
          return (
            <div onClick={(e) => e.stopPropagation()}>
              <CodeChip code={displayKey} copyable={canViewKeys} />
            </div>
          );
        },
      },
      {
        id: "seats",
        header: "Seat Utilization",
        cell: ({ row }) => {
          const lic = row.original;
          const allocated = getAllocatedSeatsCount(lic);
          const available = getAvailableSeatsCount(lic);
          const pct =
            lic.totalSeats > 0
              ? Math.round((allocated / lic.totalSeats) * 100)
              : 0;
          return (
            <div className="flex w-40 flex-col gap-1.5">
              <div className="flex items-center justify-between font-mono text-xs tabular-nums">
                <span className="font-semibold text-foreground">
                  {allocated}/{lic.totalSeats} used
                </span>
                <span className="text-muted-foreground">{available} open</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: "expirationDate",
        header: "Validity & Reassignable",
        cell: ({ row }) => {
          const lic = row.original;
          return (
            <div className="flex flex-col items-start gap-1">
              <LicenseExpirationBadge expirationDate={lic.expirationDate} />
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {lic.expirationDate
                  ? `Exp ${lic.expirationDate}`
                  : "Perpetual"}{" "}
                Â· {lic.reassignable ? "Reassignable" : "Bound"}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "purchaseCostIdr",
        header: "Cost",
        cell: ({ row }) => (
          <span className="font-mono text-xs font-medium tabular-nums text-foreground">
            {formatIdr(row.original.purchaseCostIdr)}
          </span>
        ),
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const lic = row.original;
          const avail = getAvailableSeatsCount(lic);
          return (
            <div
              className="flex items-center justify-end gap-1"
              onClick={(e) => e.stopPropagation()}
            >
              <Button
                size="xs"
                variant="outline"
                disabled={avail <= 0 || !canWriteLicenses}
                onClick={() => setAllocateTarget(lic)}
              >
                Allocate
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Actions for ${lic.licenseCode}`}
                  >
                    <MoreVerticalIcon />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="font-mono text-xs">
                      {lic.licenseCode}
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem onSelect={() => setInspectId(lic.id)}>
                      <PanelRightIcon />
                      Quick Inspect
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href={tenantHref(`/licenses/${lic.id}`)}>
                        <EyeIcon />
                        Manage Seats ({lic.totalSeats})
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href={tenantHref(`/licenses/${lic.id}/edit`)}>
                        <PencilIcon />
                        Edit License
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={avail <= 0}
                      onSelect={() => setAllocateTarget(lic)}
                    >
                      <KeyRoundIcon />
                      Allocate Seat
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem
                      variant="destructive"
                      onSelect={() => setDeleteTarget(lic)}
                    >
                      <Trash2Icon />
                      Delete License
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [canViewKeys, canWriteLicenses, tenantHref],
  );

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: filteredItems,
    columns,
    state: { sorting },
    initialState: { pagination: { pageSize: 8 } },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  async function confirmDelete() {
    if (!deleteTarget) return;
    const code = deleteTarget.licenseCode;
    const dbRes = await deleteLicenseFromUiAction({ id: deleteTarget.id });
    if (!dbRes.ok) {
      toast.error("Failed to remove license", { description: dbRes.error });
      return;
    }
    deleteLicenseInStore(deleteTarget.id);
    if (inspectId === deleteTarget.id) setInspectId(null);
    setDeleteTarget(null);
    if (dbRes.persisted) router.refresh();
    toast.success(`Removed ${code} from Licenses`);
  }

  return (
    <div className="flex flex-col gap-5">
      <LicenseSectionHeader
        activeSection="pools"
        title="Software Licenses & Seat Pools"
        description="Allocate software seats exclusively to employees or hardware assets, manage renewals, and enforce masked key access."
        actions={
          <>
            {isModified ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  resetLicensesStore();
                  toast.info("Restored default license pools");
                }}
              >
                <RotateCcwIcon data-icon="inline-start" />
                Reset Demo
              </Button>
            ) : null}
            <Button
              variant={canViewKeys ? "secondary" : "outline"}
              size="sm"
              disabled={!canViewKeysPerm}
              onClick={() => {
                if (!canViewKeysPerm) {
                  toast.error("Permission denied (CASL)", {
                    description:
                      "Current role lacks licenses:view_keys permission.",
                  });
                  return;
                }
                setRevealKeysToggle((prev) => !prev);
                toast.info(
                  canViewKeys
                    ? "Product keys masked"
                    : "CASL RBAC: licenses:view_keys active",
                );
              }}
              title={
                canViewKeysPerm
                  ? "Toggle decrypted product keys"
                  : "Requires licenses:view_keys CASL permission"
              }
            >
              {canViewKeys ? (
                <EyeOffIcon data-icon="inline-start" />
              ) : (
                <EyeIcon data-icon="inline-start" />
              )}
              {canViewKeys
                ? "Hide Keys"
                : canViewKeysPerm
                  ? "Reveal Keys"
                  : "Keys Locked"}
            </Button>
            <ExportMenuButton
              label="Export"
              onExportCsv={() => {
                exportLicensesToCsv(filteredItems, canViewKeys);
                toast.success(`Exported ${filteredItems.length} license pool(s) to CSV`);
              }}
              onExportXlsx={async () => {
                await exportLicensesToXlsx(filteredItems, canViewKeys);
                toast.success(`Exported ${filteredItems.length} license pool(s) to XLSX`);
              }}
            />
            <Button size="sm" asChild>
              <Link href={tenantHref("/licenses/new")}>
                <PlusIcon data-icon="inline-start" />
                Add License
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiMetricCard
          tone="lavender"
          label="Active License Pools"
          value={summary.totalPools}
          hint={`${summary.openPools} with seats · ${summary.fullPools} full`}
          icon={<KeyRoundIcon className="size-4 text-primary" />}
        />
        <KpiMetricCard
          tone="mint"
          label="Seat Allocation"
          value={`${summary.allocatedSeats} / ${summary.totalSeats}`}
          hint={`${summary.availableSeats} open seats remaining`}
          icon={<UsersIcon className="size-4 text-(--status-emerald-fg)" />}
        />
        <KpiMetricCard
          tone="peach"
          label="Renewals Needed"
          value={summary.attentionPools}
          hint="Expiring within 90d or expired"
          icon={<AlertTriangleIcon className="size-4 text-(--status-amber-fg)" />}
        />
        <KpiMetricCard
          tone="blush"
          label="Total License Value"
          value={formatIdr(summary.totalCostIdr)}
          monoValue
          hint="Combined software portfolio"
          icon={<WalletIcon className="size-4 text-(--status-rose-fg)" />}
        />
      </div>

      <Card className="min-w-0">
        <CardHeader className="flex flex-col items-stretch gap-4 border-b border-border pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              value={poolFilter}
              onValueChange={(v) => {
                setPoolFilter(v as PoolFilter);
                table.setPageIndex(0);
              }}
            >
              <TabsList className="flex h-auto flex-wrap justify-start gap-1">
                <TabsTrigger value="all">
                  All ({summary.totalPools})
                </TabsTrigger>
                <TabsTrigger value="open">
                  Seats Available ({summary.openPools})
                </TabsTrigger>
                <TabsTrigger value="full">
                  Fully Allocated ({summary.fullPools})
                </TabsTrigger>
                <TabsTrigger value="attention">
                  Renewal Attention ({summary.attentionPools})
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <Badge variant="outline" className="gap-1.5">
              <ShieldCheckIcon data-icon="inline-start" />
              RBAC Key Guard: {canViewKeys ? "licenses:view_keys" : "Masked"}
            </Badge>
          </div>

          <Separator />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="w-full sm:max-w-sm">
              <InputGroup>
                <InputGroupAddon align="inline-start">
                  <SearchIcon />
                </InputGroupAddon>
                <InputGroupInput
                  placeholder="Search license, software, vendor, assignee..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    table.setPageIndex(0);
                  }}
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

            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={entityFilter}
                onValueChange={(v) => {
                  setEntityFilter(v);
                  table.setPageIndex(0);
                }}
              >
                <SelectTrigger className="w-40">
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

              <Select
                value={categoryFilter}
                onValueChange={(v) => {
                  setCategoryFilter(v);
                  table.setPageIndex(0);
                }}
              >
                <SelectTrigger className="w-44">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">All Categories</SelectItem>
                    <SelectItem value="Productivity Suite">
                      Productivity Suite
                    </SelectItem>
                    <SelectItem value="Operating System">
                      Operating System
                    </SelectItem>
                    <SelectItem value="Design & CAD">Design &amp; CAD</SelectItem>
                    <SelectItem value="Developer Tools">
                      Developer Tools
                    </SelectItem>
                    <SelectItem value="Security & Endpoint">
                      Security &amp; Endpoint
                    </SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent className="px-0">
          <Table>
            <TableHeader className="bg-muted/40">
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <TableHead
                      key={header.id}
                      className="px-4 text-xs font-medium"
                    >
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
              {table.getRowModel().rows.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    onClick={() => setInspectId(row.original.id)}
                    className="cursor-pointer"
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
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-32 text-center text-sm text-muted-foreground"
                  >
                    No license pools match your active filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs text-muted-foreground">
          <span className="tabular-nums">
            Showing {table.getRowModel().rows.length} of {filteredItems.length}{" "}
            license pools
          </span>
          <div className="flex items-center gap-2">
            <span className="tabular-nums">
              Page {table.getState().pagination.pageIndex + 1} of{" "}
              {Math.max(1, table.getPageCount())}
            </span>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              aria-label="Previous page"
            >
              <ChevronLeftIcon />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              aria-label="Next page"
            >
              <ChevronRightIcon />
            </Button>
          </div>
        </CardFooter>
      </Card>

      <Sheet
        open={Boolean(inspectLicense)}
        onOpenChange={(open) => {
          if (!open) setInspectId(null);
        }}
      >
        <SheetContent side="right" className="sm:max-w-md">
          {inspectLicense ? (
            <>
              <SheetHeader className="border-b border-border bg-(--pastel-lavender) pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-card text-foreground">
                    <KeyRoundIcon className="size-4" />
                  </span>
                  <div className="flex min-w-0 flex-col">
                    <SheetTitle className="truncate">
                      {inspectLicense.name}
                    </SheetTitle>
                    <SheetDescription className="text-xs">
                      {inspectLicense.manufacturer} Â· {inspectLicense.category}
                    </SheetDescription>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-2">
                  <CodeChip
                    code={inspectLicense.licenseCode}
                    className="bg-card"
                  />
                  <Badge variant="outline" className="bg-card font-mono">
                    {inspectLicense.entityCode}
                  </Badge>
                </div>
              </SheetHeader>

              <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-4 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <LicenseExpirationBadge
                    expirationDate={inspectLicense.expirationDate}
                  />
                  <span className="font-mono text-xs font-bold tabular-nums text-foreground">
                    {getAllocatedSeatsCount(inspectLicense)} /{" "}
                    {inspectLicense.totalSeats} seats
                  </span>
                </div>

                <Separator />

                <div className="flex flex-col gap-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Product Key</span>
                    <CodeChip
                      code={
                        canViewKeys
                          ? inspectLicense.productKey
                          : maskProductKey(inspectLicense.productKey)
                      }
                      copyable={canViewKeys}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Licensed To</span>
                    <span className="font-medium text-foreground">
                      {inspectLicense.licensedToName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Supplier</span>
                    <span className="text-foreground">
                      {inspectLicense.supplier}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Reassignable</span>
                    <span className="text-foreground">
                      {inspectLicense.reassignable
                        ? "Yes (Transferable)"
                        : "No (Hardware Bound)"}
                    </span>
                  </div>
                </div>

                <Button
                  size="sm"
                  disabled={getAvailableSeatsCount(inspectLicense) <= 0}
                  onClick={() => setAllocateTarget(inspectLicense)}
                >
                  <KeyRoundIcon data-icon="inline-start" />
                  Allocate Open Seat
                </Button>
              </div>

              <SheetFooter className="flex flex-wrap gap-2 border-t border-border">
                <Button variant="outline" asChild>
                  <Link href={tenantHref(`/licenses/${inspectLicense.id}/edit`)}>
                    <PencilIcon data-icon="inline-start" />
                    Edit
                  </Link>
                </Button>
                <Button asChild className="flex-1">
                  <Link href={tenantHref(`/licenses/${inspectLicense.id}`)}>
                    Manage All Seats
                    <ArrowUpRightIcon data-icon="inline-end" />
                  </Link>
                </Button>
              </SheetFooter>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Delete license {deleteTarget?.licenseCode}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This removes {deleteTarget?.name} and all{" "}
              {deleteTarget?.totalSeats} seat records from the demo store.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>
              Delete License
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AllocateSeatDialog
        license={allocateTarget}
        open={Boolean(allocateTarget)}
        onOpenChange={(open) => {
          if (!open) setAllocateTarget(null);
        }}
      />
    </div>
  );
}
