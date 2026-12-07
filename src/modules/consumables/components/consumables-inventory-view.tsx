"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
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
  ClipboardCheckIcon,
  DownloadIcon,
  EyeIcon,
  LayoutGridIcon,
  ListIcon,
  LogOutIcon,
  MoreVerticalIcon,
  PackageIcon,
  PackagePlusIcon,
  PanelRightIcon,
  PencilIcon,
  PlusIcon,
  PrinterIcon,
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
  deleteConsumableInStore,
  exportConsumablesToCsv,
  resetConsumablesStore,
  useConsumables,
} from "@/modules/consumables/consumable-store";
import {
  type ConsumableRecord,
  getStockHealth,
  MOCK_CONSUMABLES,
  type StockHealth,
} from "@/modules/consumables/mock-consumables";
import { CodeTagBadge } from "@/modules/itam/components/asset-badges";
import { ItamKpiCard } from "@/modules/itam/components/itam-section-header";
import { formatIdr } from "@/modules/itam/mock-assets";
import { ConsumableHealthBadge } from "./consumable-badges";
import {
  AdjustStockDialog,
  ConsumableQrDialog,
  IssueConsumableDialog,
  RestockConsumableDialog,
} from "./consumable-dialogs";
import { ConsumableSectionHeader } from "./consumable-section-header";

type HealthFilter = "all" | StockHealth;
type ViewMode = "table" | "cards";

export function ConsumablesInventoryView() {
  const items = useConsumables();
  const [healthFilter, setHealthFilter] = useState<HealthFilter>("all");
  const [entityFilter, setEntityFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [sorting, setSorting] = useState<SortingState>([]);

  const [inspectId, setInspectId] = useState<string | null>(null);
  const [restockTarget, setRestockTarget] = useState<ConsumableRecord | null>(
    null,
  );
  const [issueTarget, setIssueTarget] = useState<ConsumableRecord | null>(null);
  const [adjustTarget, setAdjustTarget] = useState<ConsumableRecord | null>(
    null,
  );
  const [qrTarget, setQrTarget] = useState<ConsumableRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ConsumableRecord | null>(
    null,
  );

  const inspectItem = useMemo(
    () =>
      inspectId ? items.find((item) => item.id === inspectId) ?? null : null,
    [inspectId, items],
  );
  const isModified = items !== MOCK_CONSUMABLES;

  const summary = useMemo(() => {
    let healthy = 0;
    let low = 0;
    let out = 0;
    let totalUnits = 0;
    let totalValuation = 0;
    for (const item of items) {
      const h = getStockHealth(item.qtyAvailable, item.minAmt);
      if (h === "healthy") healthy += 1;
      else if (h === "low") low += 1;
      else out += 1;
      totalUnits += item.qtyAvailable;
      totalValuation += item.qtyAvailable * item.unitCostIdr;
    }
    return {
      totalSkus: items.length,
      healthy,
      low,
      out,
      totalUnits,
      totalValuation,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const h = getStockHealth(item.qtyAvailable, item.minAmt);
      if (healthFilter !== "all" && h !== healthFilter) return false;
      if (entityFilter !== "all" && item.entityCode !== entityFilter) {
        return false;
      }
      if (categoryFilter !== "all" && item.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.sku.toLowerCase().includes(q) ||
        item.itemCode.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.manufacturer.toLowerCase().includes(q) ||
        item.locationName.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, entityFilter, healthFilter, items, search]);

  const columns = useMemo<ColumnDef<ConsumableRecord>[]>(
    () => [
      {
        accessorKey: "sku",
        header: ({ column }) => (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-2.5 h-8 font-medium"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            SKU &amp; Model Code
            <ArrowUpDownIcon data-icon="inline-end" />
          </Button>
        ),
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex flex-col gap-0.5">
              <Link
                href={`/consumables/${item.id}`}
                onClick={(e) => e.stopPropagation()}
                className="font-mono text-xs font-semibold text-primary hover:underline tabular-nums"
              >
                {item.sku}
              </Link>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {item.itemCode}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "name",
        header: "Item & Category",
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex max-w-xs flex-col gap-0.5">
              <span className="truncate text-sm font-medium text-foreground">
                {item.name}
              </span>
              <span className="text-xs text-muted-foreground">
                {item.manufacturer} · {item.category}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "locationName",
        header: "Entity & Rack Location",
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-1.5">
                <Badge variant="outline" className="font-mono">
                  {item.entityCode}
                </Badge>
                {item.requestable ? (
                  <Badge variant="secondary" className="text-[11px]">
                    Portal
                  </Badge>
                ) : null}
              </div>
              <span className="text-xs text-muted-foreground">
                {item.locationName}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "qtyAvailable",
        header: ({ column }) => (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-2.5 h-8 font-medium"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Stock Balance
            <ArrowUpDownIcon data-icon="inline-end" />
          </Button>
        ),
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex flex-col items-start gap-1">
              <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
                <span className="text-sm font-bold text-foreground">
                  {item.qtyAvailable}
                </span>
                <span className="text-xs text-muted-foreground">
                  {item.unit} (min {item.minAmt})
                </span>
              </div>
              <ConsumableHealthBadge
                qtyAvailable={item.qtyAvailable}
                minAmt={item.minAmt}
              />
            </div>
          );
        },
      },
      {
        accessorKey: "unitCostIdr",
        header: "Unit Cost & Valuation",
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="flex flex-col gap-0.5 font-mono tabular-nums">
              <span className="text-xs font-medium text-foreground">
                {formatIdr(item.unitCostIdr * item.qtyAvailable)}
              </span>
              <span className="text-[11px] text-muted-foreground">
                @{formatIdr(item.unitCostIdr)} / {item.unit}
              </span>
            </div>
          );
        },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div
              className="flex items-center justify-end gap-1"
              onClick={(e) => e.stopPropagation()}
            >
              <Button
                size="xs"
                variant="outline"
                onClick={() => setRestockTarget(item)}
              >
                <PackagePlusIcon data-icon="inline-start" />
                Restock
              </Button>
              <Button
                size="xs"
                variant="secondary"
                disabled={item.qtyAvailable <= 0}
                onClick={() => setIssueTarget(item)}
              >
                Issue
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`More actions for ${item.sku}`}
                  >
                    <MoreVerticalIcon />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="font-mono text-xs">
                      {item.sku}
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem onSelect={() => setInspectId(item.id)}>
                      <PanelRightIcon />
                      Quick Inspect
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href={`/consumables/${item.id}`}>
                        <EyeIcon />
                        Open SKU Detail
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href={`/consumables/${item.id}/edit`}>
                        <PencilIcon />
                        Edit SKU
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setAdjustTarget(item)}>
                      <ClipboardCheckIcon />
                      Adjust Stock Count
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => setQrTarget(item)}>
                      <PrinterIcon />
                      Print Rack QR
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem
                      variant="destructive"
                      onSelect={() => setDeleteTarget(item)}
                    >
                      <Trash2Icon />
                      Delete SKU
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [],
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

  function confirmDelete() {
    if (!deleteTarget) return;
    const sku = deleteTarget.sku;
    deleteConsumableInStore(deleteTarget.id);
    if (inspectId === deleteTarget.id) setInspectId(null);
    setDeleteTarget(null);
    toast.success(`Removed ${sku} from Consumables inventory`);
  }

  return (
    <div className="flex flex-col gap-6">
      <ConsumableSectionHeader
        activeSection="inventory"
        title="Consumables Stock Inventory"
        description="Manage non-serialized IT supplies, warehouse minimum thresholds, BAST issuance, and rack QR labels across Group A."
        actions={
          <>
            {isModified ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  resetConsumablesStore();
                  toast.info("Restored default consumable SKUs");
                }}
              >
                <RotateCcwIcon data-icon="inline-start" />
                Reset Demo
              </Button>
            ) : null}
            <Button
              variant="outline"
              onClick={() => {
                exportConsumablesToCsv(filteredItems);
                toast.success(`Exported ${filteredItems.length} SKU(s)`);
              }}
            >
              <DownloadIcon data-icon="inline-start" />
              Export CSV
            </Button>
            <Button asChild>
              <Link href="/consumables/new">
                <PlusIcon data-icon="inline-start" />
                Add Consumable
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ItamKpiCard
          tone="lavender"
          label="Tracked SKUs"
          value={summary.totalSkus}
          hint={`${summary.healthy} healthy · ${summary.low + summary.out} alerts`}
          icon={<PackageIcon className="size-4 text-primary" />}
        />
        <ItamKpiCard
          tone="mint"
          label="Total Units On Hand"
          value={summary.totalUnits}
          hint="Ready across all warehouse bins"
          icon={<PackagePlusIcon className="size-4 text-(--status-emerald-fg)" />}
        />
        <ItamKpiCard
          tone="peach"
          label="Low & Out of Stock"
          value={summary.low + summary.out}
          hint={`${summary.out} out of stock · ${summary.low} below min`}
          icon={<AlertTriangleIcon className="size-4 text-(--status-amber-fg)" />}
        />
        <ItamKpiCard
          tone="blush"
          label="Stock Valuation"
          value={formatIdr(summary.totalValuation)}
          monoValue
          hint="On-hand inventory book value"
          icon={<WalletIcon className="size-4 text-(--status-rose-fg)" />}
        />
      </div>

      <Card className="min-w-0">
        <CardHeader className="flex flex-col gap-4 border-b border-border pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              value={healthFilter}
              onValueChange={(next) => {
                setHealthFilter(next as HealthFilter);
                table.setPageIndex(0);
              }}
            >
              <TabsList className="flex h-auto flex-wrap justify-start gap-1">
                <TabsTrigger value="all">
                  All ({summary.totalSkus})
                </TabsTrigger>
                <TabsTrigger value="healthy">
                  In Stock ({summary.healthy})
                </TabsTrigger>
                <TabsTrigger value="low">Low Stock ({summary.low})</TabsTrigger>
                <TabsTrigger value="out">
                  Out of Stock ({summary.out})
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <Tabs
              value={viewMode}
              onValueChange={(next) => setViewMode(next as ViewMode)}
            >
              <TabsList>
                <TabsTrigger value="table" className="gap-1.5">
                  <ListIcon data-icon="inline-start" />
                  Table
                </TabsTrigger>
                <TabsTrigger value="cards" className="gap-1.5">
                  <LayoutGridIcon data-icon="inline-start" />
                  Bin Cards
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
                  placeholder="Search SKU, item name, brand, rack..."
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
                    <SelectItem value="Peripherals">Peripherals</SelectItem>
                    <SelectItem value="Cables & Adapters">
                      Cables &amp; Adapters
                    </SelectItem>
                    <SelectItem value="Printing & Toner">
                      Printing &amp; Toner
                    </SelectItem>
                    <SelectItem value="Storage & Media">
                      Storage &amp; Media
                    </SelectItem>
                    <SelectItem value="Networking">Networking</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        {viewMode === "table" ? (
          <>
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
                        No consumable SKUs match your active filters.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>

            <CardFooter className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs text-muted-foreground">
              <span className="tabular-nums">
                Showing {table.getRowModel().rows.length} of{" "}
                {filteredItems.length} SKUs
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
          </>
        ) : (
          <CardContent className="pt-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4"
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <CodeTagBadge code={item.sku} />
                      <ConsumableHealthBadge
                        qtyAvailable={item.qtyAvailable}
                        minAmt={item.minAmt}
                      />
                    </div>
                    <Link
                      href={`/consumables/${item.id}`}
                      className="line-clamp-2 text-sm font-semibold text-foreground hover:text-primary"
                    >
                      {item.name}
                    </Link>
                    <span className="text-xs text-muted-foreground">
                      {item.entityCode} · {item.locationName}
                    </span>
                  </div>

                  <div className="flex flex-col gap-3 border-t border-border pt-3">
                    <div className="flex items-baseline justify-between font-mono text-xs">
                      <span className="text-muted-foreground">Available</span>
                      <span className="text-sm font-bold text-foreground tabular-nums">
                        {item.qtyAvailable} {item.unit}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => setRestockTarget(item)}
                      >
                        Restock
                      </Button>
                      <Button
                        size="xs"
                        disabled={item.qtyAvailable <= 0}
                        onClick={() => setIssueTarget(item)}
                      >
                        Issue
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        )}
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
                    <PackageIcon className="size-4" />
                  </span>
                  <div className="flex min-w-0 flex-col">
                    <SheetTitle className="truncate">
                      {inspectItem.name}
                    </SheetTitle>
                    <SheetDescription className="font-mono text-xs tabular-nums">
                      Code: {inspectItem.itemCode}
                    </SheetDescription>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-2">
                  <CodeTagBadge code={inspectItem.sku} className="bg-card" />
                  <Badge variant="outline" className="bg-card font-mono">
                    {inspectItem.entityCode}
                  </Badge>
                </div>
              </SheetHeader>

              <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <ConsumableHealthBadge
                    qtyAvailable={inspectItem.qtyAvailable}
                    minAmt={inspectItem.minAmt}
                  />
                  <span className="font-mono text-sm font-bold tabular-nums text-foreground">
                    {inspectItem.qtyAvailable} / min {inspectItem.minAmt}{" "}
                    {inspectItem.unit}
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
                    <span className="text-muted-foreground">Manufacturer</span>
                    <span className="text-foreground">
                      {inspectItem.manufacturer}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Rack Location</span>
                    <span className="text-foreground">
                      {inspectItem.locationName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Unit Cost</span>
                    <span className="font-mono tabular-nums text-foreground">
                      {formatIdr(inspectItem.unitCostIdr)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">
                      Self-Service Requestable
                    </span>
                    <span className="text-foreground">
                      {inspectItem.requestable ? "Yes (Portal)" : "Admin Only"}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setRestockTarget(inspectItem)}
                  >
                    <PackagePlusIcon data-icon="inline-start" />
                    Restock
                  </Button>
                  <Button
                    size="sm"
                    disabled={inspectItem.qtyAvailable <= 0}
                    onClick={() => setIssueTarget(inspectItem)}
                  >
                    <LogOutIcon data-icon="inline-start" />
                    Issue Stock
                  </Button>
                </div>
              </div>

              <SheetFooter className="flex flex-wrap gap-2 border-t border-border">
                <Button variant="outline" asChild>
                  <Link href={`/consumables/${inspectItem.id}/edit`}>
                    <PencilIcon data-icon="inline-start" />
                    Edit
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setQrTarget(inspectItem)}
                >
                  <PrinterIcon data-icon="inline-start" />
                  Rack QR
                </Button>
                <Button asChild className="flex-1">
                  <Link href={`/consumables/${inspectItem.id}`}>
                    Full Detail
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
            <AlertDialogTitle>Delete SKU {deleteTarget?.sku}?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes {deleteTarget?.name} from the consumable inventory
              store.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>
              Delete SKU
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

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

      <AdjustStockDialog
        item={adjustTarget}
        open={Boolean(adjustTarget)}
        onOpenChange={(open) => {
          if (!open) setAdjustTarget(null);
        }}
      />

      <ConsumableQrDialog
        item={qrTarget}
        open={Boolean(qrTarget)}
        onOpenChange={(open) => {
          if (!open) setQrTarget(null);
        }}
      />
    </div>
  );
}
