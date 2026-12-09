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
  ArrowUpRightIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CpuIcon,
  EyeIcon,
  Layers3Icon,
  MoreVerticalIcon,
  PackagePlusIcon,
  PanelRightIcon,
  PencilIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
  Trash2Icon,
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
import {
  deleteComponentInStore,
  exportComponentsToCsv,
  exportComponentsToXlsx,
  resetComponentsStore,
  useComponents,
} from "@/modules/components/component-store";
import { deleteComponentFromUiAction } from "@/modules/components/ui-actions";
import { ExportMenuButton } from "@/components/ds/export-menu-button";
import {
  type ComponentRecord,
  type ComponentStockHealth,
  getComponentHealth,
  getComponentInstalledQty,
  getComponentRemainingQty,
  MOCK_COMPONENTS,
} from "@/modules/components/mock-components";
import { useCan } from "@/components/ability-context";
import { CodeChip } from "@/components/ds/code-chip";
import { KpiMetricCard } from "@/components/ds/module-section-header";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
import { formatIdr } from "@/modules/itam/mock-assets";
import { ComponentHealthBadge } from "./component-badges";
import {
  InstallComponentDialog,
  ReceiveComponentDialog,
} from "./component-dialogs";
import { ComponentSectionHeader } from "./component-section-header";

type HealthFilter = "all" | ComponentStockHealth;

export function ComponentsInventoryView() {
  const router = useRouter();
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const canWriteComponents = useCan("components:write", tenant.companyCode ?? undefined);
  const items = useComponents();
  const [healthParam, setHealthFilter] = useQueryState(
    "health",
    parseAsString.withDefault("all"),
  );
  const healthFilter: HealthFilter =
    healthParam === "available" ||
    healthParam === "low" ||
    healthParam === "depleted"
      ? healthParam
      : "all";
  const [entityFilter, setEntityFilter] = useState(tenant.companyCode ?? "all");
  const [categoryFilter, setCategoryFilter] = useQueryState(
    "category",
    parseAsString.withDefault("all"),
  );
  const [search, setSearch] = useQueryState("q", parseAsString.withDefault(""));
  const [sorting, setSorting] = useState<SortingState>([]);

  const [inspectId, setInspectId] = useState<string | null>(null);
  const [installTarget, setInstallTarget] = useState<ComponentRecord | null>(
    null,
  );
  const [receiveTarget, setReceiveTarget] = useState<ComponentRecord | null>(
    null,
  );
  const [deleteTarget, setDeleteTarget] = useState<ComponentRecord | null>(
    null,
  );

  const inspectItem = useMemo(
    () => (inspectId ? items.find((i) => i.id === inspectId) ?? null : null),
    [inspectId, items],
  );
  const isModified = items !== MOCK_COMPONENTS;

  const summary = useMemo(() => {
    let available = 0;
    let low = 0;
    let depleted = 0;
    let spareUnits = 0;
    let installedUnits = 0;
    let totalValue = 0;

    for (const item of items) {
      const h = getComponentHealth(item);
      if (h === "available") available += 1;
      else if (h === "low") low += 1;
      else depleted += 1;
      spareUnits += getComponentRemainingQty(item);
      installedUnits += getComponentInstalledQty(item);
      totalValue += item.qtyTotal * item.purchaseCostIdr;
    }

    return {
      totalTypes: items.length,
      available,
      low,
      depleted,
      spareUnits,
      installedUnits,
      totalValue,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (healthFilter !== "all" && getComponentHealth(item) !== healthFilter) {
        return false;
      }
      if (entityFilter !== "all" && item.entityCode !== entityFilter) {
        return false;
      }
      if (categoryFilter !== "all" && item.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.partCode.toLowerCase().includes(q) ||
        item.serialOrBatch.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.manufacturer.toLowerCase().includes(q) ||
        item.locationName.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, entityFilter, healthFilter, items, search]);

  const columns = useMemo<ColumnDef<ComponentRecord>[]>(
    () => [
      {
        accessorKey: "partCode",
        header: ({ column }) => (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-2.5 h-8 font-medium"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Part Code &amp; S/N
            <ArrowUpDownIcon data-icon="inline-end" />
          </Button>
        ),
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex flex-col gap-0.5">
              <Link
                href={tenantHref(`/components/${item.id}`)}
                onClick={(e) => e.stopPropagation()}
                className="font-mono text-xs font-semibold text-primary hover:underline tabular-nums"
              >
                {item.partCode}
              </Link>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {item.serialOrBatch}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "name",
        header: "Component & Category",
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex max-w-xs flex-col gap-0.5">
              <span className="truncate text-sm font-medium text-foreground">
                {item.name}
              </span>
              <span className="text-xs text-muted-foreground">
                {item.manufacturer} Â· {item.category}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "locationName",
        header: "Entity & Location",
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex flex-col gap-1">
              <Badge variant="outline" className="w-fit font-mono">
                {item.entityCode}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {item.locationName}
              </span>
            </div>
          );
        },
      },
      {
        id: "stock",
        header: "Remaining / Installed",
        cell: ({ row }) => {
          const item = row.original;
          const remaining = getComponentRemainingQty(item);
          const installed = getComponentInstalledQty(item);
          const mountedHost = item.installations[0];
          const prevHost = item.detachmentHistory?.[0];
          return (
            <div className="flex max-w-60 flex-col items-start gap-1">
              <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                {remaining} spare / {item.qtyTotal} total ({installed} installed)
              </span>
              <ComponentHealthBadge item={item} />
              {mountedHost ? (
                <span className="truncate font-mono text-[11px] text-primary">
                  Mounted: {mountedHost.assetTag}
                  {item.installations.length > 1
                    ? ` (+${item.installations.length - 1})`
                    : ""}
                </span>
              ) : prevHost ? (
                <span className="truncate font-mono text-[11px] text-muted-foreground">
                  Prev host: {prevHost.assetTag}
                </span>
              ) : null}
              {item.notes ? (
                <span
                  title={item.notes}
                  className="max-w-full truncate text-[11px] text-muted-foreground"
                >
                  Note: {item.notes}
                </span>
              ) : null}
            </div>
          );
        },
      },
      {
        accessorKey: "purchaseCostIdr",
        header: "Unit Cost",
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
          const item = row.original;
          const remaining = getComponentRemainingQty(item);
          return (
            <div
              className="flex items-center justify-end gap-1"
              onClick={(e) => e.stopPropagation()}
            >
              <Button
                size="xs"
                variant="outline"
                disabled={remaining <= 0}
                onClick={() => setInstallTarget(item)}
              >
                Install
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Actions for ${item.partCode}`}
                  >
                    <MoreVerticalIcon />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="font-mono text-xs">
                      {item.partCode}
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem onSelect={() => setInspectId(item.id)}>
                      <PanelRightIcon />
                      Quick Inspect
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href={tenantHref(`/components/${item.id}`)}>
                        <EyeIcon />
                        Open Detail
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href={tenantHref(`/components/${item.id}/edit`)}>
                        <PencilIcon />
                        Edit Component
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      disabled={remaining <= 0}
                      onSelect={() => setInstallTarget(item)}
                    >
                      <CpuIcon />
                      Install into Asset
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setReceiveTarget(item)}>
                      <PackagePlusIcon />
                      Add Spare Stock
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem
                      variant="destructive"
                      onSelect={() => setDeleteTarget(item)}
                    >
                      <Trash2Icon />
                      Delete Component
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [tenantHref],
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
    const code = deleteTarget.partCode;
    const dbRes = await deleteComponentFromUiAction({ id: deleteTarget.id });
    if (!dbRes.ok) {
      toast.error("Failed to remove component", { description: dbRes.error });
      return;
    }
    deleteComponentInStore(deleteTarget.id);
    if (inspectId === deleteTarget.id) setInspectId(null);
    setDeleteTarget(null);
    if (dbRes.persisted) router.refresh();
    toast.success(`Removed ${code} from Components catalog`);
  }

  return (
    <div className="flex flex-col gap-5">
      <ComponentSectionHeader
        activeSection="inventory"
        title="Hardware Components Inventory"
        description="Track modular internal parts (RAM, SSD, batteries, keyboards) across spare stock and parent hardware installations."
        actions={
          <>
            {isModified ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  resetComponentsStore();
                  toast.info("Restored default components");
                }}
              >
                <RotateCcwIcon data-icon="inline-start" />
                Reset Demo
              </Button>
            ) : null}
            <ExportMenuButton
              label="Export"
              onExportCsv={() => {
                exportComponentsToCsv(filteredItems);
                toast.success(`Exported ${filteredItems.length} component(s) to CSV`);
              }}
              onExportXlsx={async () => {
                await exportComponentsToXlsx(filteredItems);
                toast.success(`Exported ${filteredItems.length} component(s) to XLSX`);
              }}
            />
            {canWriteComponents ? (
              <Button size="sm" asChild>
                <Link href={tenantHref("/components/new")}>
                  <PlusIcon data-icon="inline-start" />
                  Add Component
                </Link>
              </Button>
            ) : null}
          </>
        }
      />

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiMetricCard
          tone="lavender"
          label="Component Pools"
          value={summary.totalTypes}
          hint={`${summary.available} in stock · ${summary.low + summary.depleted} low/empty`}
          icon={<CpuIcon className="size-4 text-primary" />}
        />
        <KpiMetricCard
          tone="mint"
          label="Spare Units Remaining"
          value={summary.spareUnits}
          hint="Ready in IT storage bins"
          icon={<PackagePlusIcon className="size-4 text-(--status-emerald-fg)" />}
        />
        <KpiMetricCard
          tone="peach"
          label="Installed in Assets"
          value={summary.installedUnits}
          hint="Linked to tracked host devices"
          icon={<Layers3Icon className="size-4 text-(--status-amber-fg)" />}
        />
        <KpiMetricCard
          tone="blush"
          label="Total Part Valuation"
          value={formatIdr(summary.totalValue)}
          monoValue
          hint="Combined spare + installed pool"
          icon={<WalletIcon className="size-4 text-(--status-rose-fg)" />}
        />
      </div>

      <Card className="min-w-0">
        <CardHeader className="flex flex-col items-stretch gap-4 border-b border-border pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              value={healthFilter}
              onValueChange={(v) => {
                setHealthFilter(v as HealthFilter);
                table.setPageIndex(0);
              }}
            >
              <TabsList className="flex h-auto flex-wrap justify-start gap-1">
                <TabsTrigger value="all">
                  All ({summary.totalTypes})
                </TabsTrigger>
                <TabsTrigger value="available">
                  In Stock ({summary.available})
                </TabsTrigger>
                <TabsTrigger value="low">Low Spare ({summary.low})</TabsTrigger>
                <TabsTrigger value="depleted">
                  Depleted ({summary.depleted})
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
                  placeholder="Search part code, S/N, model, rack..."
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
                    <SelectItem value="Memory (RAM)">Memory (RAM)</SelectItem>
                    <SelectItem value="Storage (SSD/NVMe)">
                      Storage (SSD/NVMe)
                    </SelectItem>
                    <SelectItem value="Battery & Power">
                      Battery &amp; Power
                    </SelectItem>
                    <SelectItem value="Input & Display">
                      Input &amp; Display
                    </SelectItem>
                    <SelectItem value="Networking & Card">
                      Networking &amp; Card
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
                    No components match your active filters.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs text-muted-foreground">
          <span className="tabular-nums">
            Showing {table.getRowModel().rows.length} of {filteredItems.length}{" "}
            component pools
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
        open={Boolean(inspectItem)}
        onOpenChange={(open) => {
          if (!open) setInspectId(null);
        }}
      >
        <SheetContent side="right" className="sm:max-w-md">
          {inspectItem ? (
            <>
              <SheetHeader className="border-b border-border bg-(--pastel-lavender) pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-card text-foreground">
                    <CpuIcon className="size-4" />
                  </span>
                  <div className="flex min-w-0 flex-col">
                    <SheetTitle className="truncate">
                      {inspectItem.name}
                    </SheetTitle>
                    <SheetDescription className="font-mono text-xs tabular-nums">
                      Model/S/N: {inspectItem.serialOrBatch}
                    </SheetDescription>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-2">
                  <CodeChip
                    code={inspectItem.partCode}
                    className="bg-card"
                  />
                  <Badge variant="outline" className="bg-card font-mono">
                    {inspectItem.entityCode}
                  </Badge>
                </div>
              </SheetHeader>

              <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-4 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <ComponentHealthBadge item={inspectItem} />
                  <span className="font-mono text-xs font-bold tabular-nums text-foreground">
                    {getComponentRemainingQty(inspectItem)} spare /{" "}
                    {inspectItem.qtyTotal} total
                  </span>
                </div>
                <Separator />
                <div className="flex flex-col gap-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Category</span>
                    <span className="font-medium text-foreground">
                      {inspectItem.category}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Location</span>
                    <span className="text-foreground">
                      {inspectItem.locationName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Unit Cost</span>
                    <span className="font-mono tabular-nums text-foreground">
                      {formatIdr(inspectItem.purchaseCostIdr)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">
                      Active Installations
                    </span>
                    <span className="font-mono tabular-nums text-foreground">
                      {inspectItem.installations.length} host(s)
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setReceiveTarget(inspectItem)}
                  >
                    <PackagePlusIcon data-icon="inline-start" />
                    Add Spare
                  </Button>
                  <Button
                    size="sm"
                    disabled={getComponentRemainingQty(inspectItem) <= 0}
                    onClick={() => setInstallTarget(inspectItem)}
                  >
                    <CpuIcon data-icon="inline-start" />
                    Install
                  </Button>
                </div>
              </div>

              <SheetFooter className="flex flex-wrap gap-2 border-t border-border">
                <Button variant="outline" asChild>
                  <Link href={tenantHref(`/components/${inspectItem.id}/edit`)}>
                    <PencilIcon data-icon="inline-start" />
                    Edit
                  </Link>
                </Button>
                <Button asChild className="flex-1">
                  <Link href={tenantHref(`/components/${inspectItem.id}`)}>
                    Open Full Detail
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
              Delete component {deleteTarget?.partCode}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This removes {deleteTarget?.name} from the Components catalog.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>
              Delete Component
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <InstallComponentDialog
        item={installTarget}
        open={Boolean(installTarget)}
        onOpenChange={(open) => {
          if (!open) setInstallTarget(null);
        }}
      />

      <ReceiveComponentDialog
        item={receiveTarget}
        open={Boolean(receiveTarget)}
        onOpenChange={(open) => {
          if (!open) setReceiveTarget(null);
        }}
      />
    </div>
  );
}
