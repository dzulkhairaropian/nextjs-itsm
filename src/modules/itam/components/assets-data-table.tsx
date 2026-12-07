"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type RowSelectionState,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import {
  AlertOctagonIcon,
  ArrowUpDownIcon,
  ArrowUpRightIcon,
  CheckCircle2Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  Columns3Icon,
  CopyIcon,
  DownloadIcon,
  EyeIcon,
  FileCheck2Icon,
  LaptopIcon,
  LifeBuoyIcon,
  ListIcon,
  LogInIcon,
  LogOutIcon,
  MoreVerticalIcon,
  PanelRightIcon,
  PencilIcon,
  PlusIcon,
  PrinterIcon,
  QrCodeIcon,
  RotateCcwIcon,
  SearchIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
  UserCheckIcon,
  WrenchIcon,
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
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
  deleteAssetInStore,
  exportAssetsToCsv,
  resetAssetsStore,
  useAssets,
} from "@/modules/itam/asset-store";
import {
  type AssetRecord,
  formatIdr,
  getWarrantyState,
  MOCK_ASSETS,
} from "@/modules/itam/mock-assets";
import {
  AssetStatusBadge,
  CodeTagBadge,
  WarrantyBadge,
} from "./asset-badges";
import { ItamKpiCard, ItamSectionHeader } from "./itam-section-header";
import { QrLabelDialog } from "./qr-label-dialog";

type CoreStatusFilter = "all" | "RTD" | "DEPLOYED" | "REPAIR" | "ATTENTION";
type ViewMode = "table" | "board";

function getHolderInitial(name: string): string {
  return name.trim()[0]?.toUpperCase() ?? "U";
}

function matchesCoreFilter(asset: AssetRecord, filter: CoreStatusFilter) {
  if (filter === "all") return true;
  if (filter === "ATTENTION") {
    return asset.status.code === "BROKEN" || asset.status.code === "DISPOSED";
  }
  return asset.status.code === filter;
}

export function AssetsDataTable() {
  const router = useRouter();
  const assets = useAssets();
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [statusFilter, setStatusFilter] = useState<CoreStatusFilter>("all");
  const [search, setSearch] = useState("");
  const [entityFilter, setEntityFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [warrantyFilter, setWarrantyFilter] = useState("all");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const [qrAsset, setQrAsset] = useState<AssetRecord | null>(null);
  const [inspectAssetId, setInspectAssetId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AssetRecord | null>(null);

  const inspectAsset = useMemo(
    () =>
      inspectAssetId
        ? assets.find((item) => item.id === inspectAssetId) ?? null
        : null,
    [assets, inspectAssetId],
  );
  const isModified = assets !== MOCK_ASSETS;

  const counts = useMemo(() => {
    let rtd = 0;
    let deployed = 0;
    let repair = 0;
    let attention = 0;

    for (const item of assets) {
      if (item.status.code === "RTD") rtd += 1;
      else if (item.status.code === "DEPLOYED") deployed += 1;
      else if (item.status.code === "REPAIR") repair += 1;
      else if (
        item.status.code === "BROKEN" ||
        item.status.code === "DISPOSED"
      ) {
        attention += 1;
      }
    }

    return {
      all: assets.length,
      RTD: rtd,
      DEPLOYED: deployed,
      REPAIR: repair,
      ATTENTION: attention,
    };
  }, [assets]);

  const activeFilterCount =
    (entityFilter !== "all" ? 1 : 0) +
    (categoryFilter !== "all" ? 1 : 0) +
    (warrantyFilter !== "all" ? 1 : 0);

  const filteredData = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((asset) => {
      if (!matchesCoreFilter(asset, statusFilter)) return false;
      if (entityFilter !== "all" && asset.entityCode !== entityFilter) {
        return false;
      }
      if (categoryFilter !== "all" && asset.category !== categoryFilter) {
        return false;
      }
      if (
        warrantyFilter !== "all" &&
        getWarrantyState(asset.warrantyUntil) !== warrantyFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        asset.assetTag.toLowerCase().includes(q) ||
        asset.deviceName.toLowerCase().includes(q) ||
        asset.serialNumber.toLowerCase().includes(q) ||
        asset.productName.toLowerCase().includes(q) ||
        asset.brand.toLowerCase().includes(q) ||
        (asset.assignedUser?.toLowerCase().includes(q) ?? false) ||
        asset.departmentName.toLowerCase().includes(q) ||
        asset.custodyHistory.some((c) =>
          (c.bastNumber ?? "").toLowerCase().includes(q),
        ) ||
        asset.linkedTickets.some((t) => t.code.toLowerCase().includes(q))
      );
    });
  }, [assets, categoryFilter, entityFilter, search, statusFilter, warrantyFilter]);

  const columns = useMemo<ColumnDef<AssetRecord>[]>(
    () => [
      {
        id: "select",
        header: ({ table }) => (
          <Checkbox
            checked={
              table.getIsAllPageRowsSelected() ||
              (table.getIsSomePageRowsSelected() && "indeterminate")
            }
            onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
            aria-label="Select all rows"
          />
        ),
        cell: ({ row }) => (
          <div onClick={(e) => e.stopPropagation()}>
            <Checkbox
              checked={row.getIsSelected()}
              onCheckedChange={(value) => row.toggleSelected(!!value)}
              aria-label={`Select ${row.original.assetTag}`}
            />
          </div>
        ),
        enableSorting: false,
      },
      {
        accessorKey: "assetTag",
        header: ({ column }) => (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-2 h-8 text-xs font-medium"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Asset
            <ArrowUpDownIcon data-icon="inline-end" />
          </Button>
        ),
        cell: ({ row }) => {
          const asset = row.original;
          return (
            <div className="flex flex-col gap-0.5">
              <div className="flex items-center gap-2">
                <Link
                  href={`/assets/${asset.id}`}
                  onClick={(e) => e.stopPropagation()}
                  className="font-mono text-[13px] font-semibold text-primary underline-offset-4 hover:underline tabular-nums"
                >
                  {asset.assetTag}
                </Link>
                <Badge variant="outline" className="font-mono text-[11px]">
                  {asset.entityCode}
                </Badge>
              </div>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {asset.deviceName}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "productName",
        header: "Model & Serial",
        cell: ({ row }) => {
          const asset = row.original;
          return (
            <div className="flex flex-col gap-0.5">
              <span className="text-[13px] font-medium text-foreground">
                {asset.brand} {asset.productName}
              </span>
              <span className="font-mono text-xs text-muted-foreground tabular-nums">
                {asset.serialNumber}
              </span>
            </div>
          );
        },
      },
      {
        accessorKey: "assignedUser",
        header: "Custody & Active BAST",
        cell: ({ row }) => {
          const asset = row.original;
          const latestBast = asset.custodyHistory[0]?.bastNumber ?? null;

          return (
            <div className="flex items-center gap-2.5">
              <Avatar size="sm">
                <AvatarFallback>
                  {asset.assignedUser
                    ? getHolderInitial(asset.assignedUser)
                    : "S"}
                </AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="truncate text-[13px] font-medium text-foreground">
                  {asset.assignedUser ?? asset.locationName}
                </span>
                <span className="truncate font-mono text-xs text-muted-foreground tabular-nums">
                  {latestBast ?? asset.departmentName}
                </span>
              </div>
            </div>
          );
        },
      },
      {
        id: "service",
        header: "Service & Warranty",
        cell: ({ row }) => {
          const asset = row.original;
          const ticketCount = asset.linkedTickets.length;
          return (
            <div className="flex flex-wrap items-center gap-1.5">
              <WarrantyBadge state={getWarrantyState(asset.warrantyUntil)} />
              {ticketCount > 0 ? (
                <Badge variant="secondary" className="gap-1 font-mono tabular-nums">
                  <LifeBuoyIcon data-icon="inline-start" />
                  {ticketCount} ticket{ticketCount > 1 ? "s" : ""}
                </Badge>
              ) : null}
            </div>
          );
        },
      },
      {
        id: "status",
        accessorFn: (row) => row.status.label,
        header: "Status",
        cell: ({ row }) => <AssetStatusBadge status={row.original.status} />,
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        cell: ({ row }) => {
          const asset = row.original;
          return (
            <div onClick={(e) => e.stopPropagation()}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Actions for ${asset.assetTag}`}
                  >
                    <MoreVerticalIcon />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="font-mono text-xs">
                      {asset.assetTag}
                    </DropdownMenuLabel>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem
                      onSelect={() => setInspectAssetId(asset.id)}
                    >
                      <PanelRightIcon />
                      Quick Inspect
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href={`/assets/${asset.id}`}>
                        <EyeIcon />
                        Open Full Record
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href={`/assets/${asset.id}/edit`}>
                        <PencilIcon />
                        Edit Asset
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href={`/assets/new?clone=${asset.id}`}>
                        <CopyIcon />
                        Clone Specs
                      </Link>
                    </DropdownMenuItem>
                    {asset.status.isDeployed ? (
                      <DropdownMenuItem asChild>
                        <Link href={`/assets/${asset.id}/checkin`}>
                          <LogInIcon />
                          Check-in
                        </Link>
                      </DropdownMenuItem>
                    ) : asset.status.isDeployable ? (
                      <DropdownMenuItem asChild>
                        <Link href={`/assets/${asset.id}/checkout`}>
                          <LogOutIcon />
                          Checkout &amp; BAST
                        </Link>
                      </DropdownMenuItem>
                    ) : null}
                    <DropdownMenuItem onSelect={() => setQrAsset(asset)}>
                      <PrinterIcon />
                      Print QR Label
                    </DropdownMenuItem>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem
                      variant="destructive"
                      onSelect={() => setDeleteTarget(asset)}
                    >
                      <Trash2Icon />
                      Delete Asset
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
    data: filteredData,
    columns,
    state: {
      sorting,
      rowSelection,
    },
    initialState: {
      pagination: {
        pageSize: 8,
      },
    },
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const selectedCount = table.getFilteredSelectedRowModel().rows.length;

  const boardColumns = useMemo(
    () => [
      {
        key: "RTD",
        title: "Ready to Deploy",
        tint: "bg-(--pastel-mint)",
        icon: CheckCircle2Icon,
        items: filteredData.filter((a) => a.status.code === "RTD"),
      },
      {
        key: "DEPLOYED",
        title: "Deployed",
        tint: "bg-(--pastel-lavender)",
        icon: UserCheckIcon,
        items: filteredData.filter((a) => a.status.code === "DEPLOYED"),
      },
      {
        key: "REPAIR",
        title: "In Repair",
        tint: "bg-(--pastel-peach)",
        icon: WrenchIcon,
        items: filteredData.filter((a) => a.status.code === "REPAIR"),
      },
      {
        key: "ATTENTION",
        title: "Broken & Retired",
        tint: "bg-(--pastel-blush)",
        icon: AlertOctagonIcon,
        items: filteredData.filter(
          (a) => a.status.code === "BROKEN" || a.status.code === "DISPOSED",
        ),
      },
    ],
    [filteredData],
  );

  function confirmDeleteAsset() {
    if (!deleteTarget) return;
    const removedTag = deleteTarget.assetTag;
    deleteAssetInStore(deleteTarget.id);
    if (inspectAssetId === deleteTarget.id) {
      setInspectAssetId(null);
    }
    setDeleteTarget(null);
    toast.success(`Removed ${removedTag} from Asset Registry.`);
  }

  return (
    <div className="flex flex-col gap-6">
      <ItamSectionHeader
        activeSection="inventory"
        title="Asset & Custody Registry"
        description="Track hardware lifecycle, active BAST handovers, and linked service tickets across Group A."
        actions={
          <>
            {isModified ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  resetAssetsStore();
                  setRowSelection({});
                  toast.info("Restored default demo assets");
                }}
              >
                <RotateCcwIcon data-icon="inline-start" />
                Reset Demo
              </Button>
            ) : null}
            <Button
              variant="outline"
              onClick={() => {
                exportAssetsToCsv(filteredData);
                toast.success(
                  `Exported ${filteredData.length} asset(s) to CSV`,
                  {
                    description: "Formula-safe CSV download started.",
                  },
                );
              }}
            >
              <DownloadIcon data-icon="inline-start" />
              Export CSV
            </Button>
            <Button asChild>
              <Link href="/assets/new">
                <PlusIcon data-icon="inline-start" />
                Register Asset
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ItamKpiCard
          tone="lavender"
          label="Total Tracked Fleet"
          value={counts.all}
          hint="Active + archived hardware units"
          icon={<LaptopIcon className="size-4 text-primary" />}
        />
        <ItamKpiCard
          tone="mint"
          label="Ready to Deploy"
          value={counts.RTD}
          hint="Available for BAST checkout"
          icon={<CheckCircle2Icon className="size-4 text-(--status-emerald-fg)" />}
        />
        <ItamKpiCard
          tone="peach"
          label="Deployed Custody"
          value={counts.DEPLOYED}
          hint="Assigned to holders & departments"
          icon={<UserCheckIcon className="size-4 text-(--status-amber-fg)" />}
        />
        <ItamKpiCard
          tone="blush"
          label="Repair & Attention"
          value={counts.REPAIR + counts.ATTENTION}
          hint={`${counts.REPAIR} in repair · ${counts.ATTENTION} broken/retired`}
          icon={<WrenchIcon className="size-4 text-(--status-rose-fg)" />}
        />
      </div>

      {selectedCount > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-(--pastel-lavender) px-4 py-2.5">
          <span className="text-sm font-medium text-foreground tabular-nums">
            {selectedCount} asset{selectedCount > 1 ? "s" : ""} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const firstSelected =
                  table.getFilteredSelectedRowModel().rows[0]?.original;
                if (firstSelected) setQrAsset(firstSelected);
              }}
            >
              <QrCodeIcon data-icon="inline-start" />
              Print QR Labels
            </Button>
            <Button
              size="sm"
              onClick={() => {
                const selectedDeployable = table
                  .getFilteredSelectedRowModel()
                  .rows.map((r) => r.original)
                  .find((a) => a.status.isDeployable);
                if (selectedDeployable) {
                  router.push(`/assets/${selectedDeployable.id}/checkout`);
                  return;
                }
                toast.info("No deployable asset selected", {
                  description:
                    "Select an asset with Ready to Deploy status to checkout.",
                });
              }}
            >
              <FileCheck2Icon data-icon="inline-start" />
              Checkout &amp; BAST
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setRowSelection({})}
            >
              Clear
            </Button>
          </div>
        </div>
      ) : null}

      <Card className="min-w-0">
        <CardHeader className="flex flex-col gap-4 border-b border-border pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              value={statusFilter}
              onValueChange={(next) => {
                setStatusFilter(next as CoreStatusFilter);
                table.setPageIndex(0);
              }}
            >
              <TabsList className="flex h-auto flex-wrap justify-start gap-1">
                <TabsTrigger value="all">All ({counts.all})</TabsTrigger>
                <TabsTrigger value="RTD">Ready ({counts.RTD})</TabsTrigger>
                <TabsTrigger value="DEPLOYED">
                  Deployed ({counts.DEPLOYED})
                </TabsTrigger>
                <TabsTrigger value="REPAIR">
                  In Repair ({counts.REPAIR})
                </TabsTrigger>
                <TabsTrigger value="ATTENTION">
                  Broken & Retired ({counts.ATTENTION})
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
                <TabsTrigger value="board" className="gap-1.5">
                  <Columns3Icon data-icon="inline-start" />
                  Status Board
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <Separator />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <div className="w-full sm:max-w-sm">
                <InputGroup>
                  <InputGroupAddon align="inline-start">
                    <SearchIcon />
                  </InputGroupAddon>
                  <InputGroupInput
                    placeholder="Search tag, device, holder, BAST, ticket..."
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

              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline">
                    <SlidersHorizontalIcon data-icon="inline-start" />
                    <span>Filters</span>
                    {activeFilterCount > 0 ? (
                      <Badge
                        variant="secondary"
                        className="ml-1 font-mono tabular-nums"
                      >
                        {activeFilterCount}
                      </Badge>
                    ) : null}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" className="w-72">
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-foreground">
                        Filter Registry
                      </span>
                      {activeFilterCount > 0 ? (
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() => {
                            setEntityFilter("all");
                            setCategoryFilter("all");
                            setWarrantyFilter("all");
                            table.setPageIndex(0);
                          }}
                        >
                          Reset
                        </Button>
                      ) : null}
                    </div>

                    <FieldGroup>
                      <Field>
                        <FieldLabel htmlFor="filter-company">Company</FieldLabel>
                        <Select
                          value={entityFilter}
                          onValueChange={(value) => {
                            setEntityFilter(value);
                            table.setPageIndex(0);
                          }}
                        >
                          <SelectTrigger id="filter-company">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              <SelectItem value="all">All Companies</SelectItem>
                              <SelectItem value="DB">
                                PT Daya Buana (DB)
                              </SelectItem>
                              <SelectItem value="ABC">PT ABC (ABC)</SelectItem>
                              <SelectItem value="DEF">PT DEF (DEF)</SelectItem>
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </Field>

                      <Field>
                        <FieldLabel htmlFor="filter-category">
                          Category
                        </FieldLabel>
                        <Select
                          value={categoryFilter}
                          onValueChange={(value) => {
                            setCategoryFilter(value);
                            table.setPageIndex(0);
                          }}
                        >
                          <SelectTrigger id="filter-category">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              <SelectItem value="all">All Categories</SelectItem>
                              <SelectItem value="Notebook">Notebook</SelectItem>
                              <SelectItem value="Desktop">Desktop</SelectItem>
                              <SelectItem value="Printer">Printer</SelectItem>
                              <SelectItem value="Monitor">Monitor</SelectItem>
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </Field>

                      <Field>
                        <FieldLabel htmlFor="filter-warranty">
                          Warranty
                        </FieldLabel>
                        <Select
                          value={warrantyFilter}
                          onValueChange={(value) => {
                            setWarrantyFilter(value);
                            table.setPageIndex(0);
                          }}
                        >
                          <SelectTrigger id="filter-warranty">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectGroup>
                              <SelectItem value="all">All Warranty</SelectItem>
                              <SelectItem value="Active">Active</SelectItem>
                              <SelectItem value="Expiring Soon">
                                Expiring Soon
                              </SelectItem>
                              <SelectItem value="Expired">Expired</SelectItem>
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                      </Field>
                    </FieldGroup>
                  </div>
                </PopoverContent>
              </Popover>
            </div>

            <span className="text-xs text-muted-foreground">
              Click any item to quick-inspect specs, BAST & QR
            </span>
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
                        data-state={row.getIsSelected() ? "selected" : undefined}
                        onClick={() => setInspectAssetId(row.original.id)}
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
                        No assets match your active filters.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>

            <CardFooter className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs text-muted-foreground">
              <span className="tabular-nums">
                Showing {table.getRowModel().rows.length} of{" "}
                {filteredData.length} assets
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
          <CardContent className="pt-2">
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              {boardColumns.map((col) => {
                const ColIcon = col.icon;
                return (
                  <div
                    key={col.key}
                    className={`flex min-w-0 flex-col gap-3 rounded-xl border border-border p-3 ${col.tint}`}
                  >
                    <div className="flex items-center justify-between gap-2 px-1">
                      <div className="flex items-center gap-2">
                        <ColIcon className="size-4 text-foreground" />
                        <span className="text-xs font-semibold text-foreground">
                          {col.title}
                        </span>
                      </div>
                      <Badge variant="secondary" className="font-mono tabular-nums">
                        {col.items.length}
                      </Badge>
                    </div>

                    <div className="flex flex-col gap-2.5">
                      {col.items.length ? (
                        col.items.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setInspectAssetId(item.id)}
                            className="flex w-full flex-col gap-2 rounded-lg border border-border bg-card p-3 text-left transition-colors hover:bg-secondary/60"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate font-mono text-xs font-semibold text-primary tabular-nums">
                                {item.assetTag}
                              </span>
                              <Badge variant="outline" className="font-mono text-[11px]">
                                {item.entityCode}
                              </Badge>
                            </div>

                            <div className="flex flex-col gap-0.5">
                              <span className="truncate text-xs font-medium text-foreground">
                                {item.brand} {item.productName}
                              </span>
                              <span className="truncate font-mono text-[11px] text-muted-foreground tabular-nums">
                                {item.deviceName}
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-2 border-t border-border pt-2 text-xs text-muted-foreground">
                              <span className="truncate">
                                {item.assignedUser ?? item.locationName}
                              </span>
                              {item.linkedTickets.length > 0 ? (
                                <Badge variant="secondary" className="font-mono text-[11px]">
                                  {item.linkedTickets.length} ticket
                                </Badge>
                              ) : null}
                            </div>
                          </button>
                        ))
                      ) : (
                        <div className="rounded-lg border border-dashed border-border bg-card/60 px-3 py-6 text-center text-xs text-muted-foreground">
                          No assets in this stage
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        )}
      </Card>

      <Sheet
        open={Boolean(inspectAsset)}
        onOpenChange={(open) => {
          if (!open) setInspectAssetId(null);
        }}
      >
        <SheetContent side="right" className="sm:max-w-md">
          {inspectAsset ? (
            <>
              <SheetHeader className="border-b border-border bg-(--pastel-lavender) pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-card text-foreground">
                    <LaptopIcon className="size-4" />
                  </span>
                  <div className="flex min-w-0 flex-col">
                    <SheetTitle className="truncate">
                      {inspectAsset.brand} {inspectAsset.productName}
                    </SheetTitle>
                    <SheetDescription className="font-mono text-xs tabular-nums">
                      S/N: {inspectAsset.serialNumber}
                    </SheetDescription>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-2">
                  <CodeTagBadge code={inspectAsset.assetTag} className="bg-card" />
                  <CodeTagBadge code={inspectAsset.deviceName} className="bg-card" />
                </div>
              </SheetHeader>

              <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-4 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <AssetStatusBadge status={inspectAsset.status} />
                  <WarrantyBadge
                    state={getWarrantyState(inspectAsset.warrantyUntil)}
                  />
                </div>

                <Separator />

                <div className="flex flex-col gap-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Company</span>
                    <span className="font-medium text-foreground">
                      {inspectAsset.entityName} ({inspectAsset.entityCode})
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Holder</span>
                    <span className="font-medium text-foreground">
                      {inspectAsset.assignedUser ?? "Unassigned"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Department</span>
                    <span className="text-foreground">
                      {inspectAsset.departmentName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Location</span>
                    <span className="text-foreground">
                      {inspectAsset.locationName}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Latest BAST</span>
                    <span className="font-mono text-foreground tabular-nums">
                      {inspectAsset.custodyHistory[0]?.bastNumber ?? "None"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Linked Tickets</span>
                    <span className="font-mono text-foreground tabular-nums">
                      {inspectAsset.linkedTickets.length}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Purchase Cost</span>
                    <span className="font-mono font-medium tabular-nums text-foreground">
                      {formatIdr(inspectAsset.purchaseCostIdr)}
                    </span>
                  </div>
                </div>

                <Separator />

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded-lg bg-secondary p-2.5">
                    <p className="text-muted-foreground">CPU</p>
                    <p className="truncate font-medium text-foreground">
                      {inspectAsset.specs.processor}
                    </p>
                  </div>
                  <div className="rounded-lg bg-secondary p-2.5">
                    <p className="text-muted-foreground">Memory</p>
                    <p className="truncate font-medium text-foreground">
                      {inspectAsset.specs.memory}
                    </p>
                  </div>
                  <div className="rounded-lg bg-secondary p-2.5">
                    <p className="text-muted-foreground">Storage</p>
                    <p className="truncate font-medium text-foreground">
                      {inspectAsset.specs.storage}
                    </p>
                  </div>
                  <div className="rounded-lg bg-secondary p-2.5">
                    <p className="text-muted-foreground">OS</p>
                    <p className="truncate font-medium text-foreground">
                      {inspectAsset.specs.os}
                    </p>
                  </div>
                </div>
              </div>

              <SheetFooter className="flex flex-wrap gap-2 border-t border-border">
                <Button variant="outline" asChild>
                  <Link href={`/assets/${inspectAsset.id}/edit`}>
                    <PencilIcon data-icon="inline-start" />
                    Edit
                  </Link>
                </Button>
                {inspectAsset.status.isDeployable ? (
                  <Button variant="outline" asChild>
                    <Link href={`/assets/${inspectAsset.id}/checkout`}>
                      <LogOutIcon data-icon="inline-start" />
                      Checkout
                    </Link>
                  </Button>
                ) : inspectAsset.status.isDeployed ? (
                  <Button variant="outline" asChild>
                    <Link href={`/assets/${inspectAsset.id}/checkin`}>
                      <LogInIcon data-icon="inline-start" />
                      Check-in
                    </Link>
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    onClick={() => setQrAsset(inspectAsset)}
                  >
                    <PrinterIcon data-icon="inline-start" />
                    Print QR
                  </Button>
                )}
                <Button asChild className="flex-1">
                  <Link href={`/assets/${inspectAsset.id}`}>
                    Open Full Record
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
              Delete asset {deleteTarget?.assetTag}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This removes {deleteTarget?.brand} {deleteTarget?.productName}{" "}
              from the active inventory preview. In production, terminal
              deletion is restricted and logged to audit events.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteAsset}>
              Delete Asset
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <QrLabelDialog
        asset={qrAsset}
        open={Boolean(qrAsset)}
        onOpenChange={(open) => {
          if (!open) setQrAsset(null);
        }}
      />
    </div>
  );
}
