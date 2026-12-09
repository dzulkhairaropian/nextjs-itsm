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
  CheckCircle2Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EyeIcon,
  FileCheck2Icon,
  LifeBuoyIcon,
  MoreVerticalIcon,
  PauseCircleIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";

import { CodeChip } from "@/components/ds/code-chip";
import { ExportMenuButton } from "@/components/ds/export-menu-button";
import { KpiMetricCard } from "@/components/ds/module-section-header";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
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
import {
  computeTicketSla,
  MOCK_SERVICE_TICKETS,
  type ServiceTicketRecord,
  TICKET_PRIORITY_MAP,
  TICKET_TYPE_META,
  type TicketPriorityCode,
  type TicketStatusCode,
  type TicketTypeCode,
} from "@/modules/itsm/mock-tickets";
import {
  exportTicketsToCsv,
  exportTicketsToXlsx,
  resetTicketsStore,
  transitionTicketStatusInStore,
  useTickets,
} from "@/modules/itsm/ticket-store";
import { transitionTicketStatusFromUiAction } from "@/modules/itsm/ui-actions";
import {
  SlaHealthBadge,
  TicketPriorityBadge,
  TicketStatusBadge,
  TicketTypeBadge,
} from "./ticket-badges";
import { TicketSectionHeader } from "./ticket-section-header";

type StatusTab = "all" | "ACTIVE" | TicketStatusCode;

export function TicketsQueueView() {
  const router = useRouter();
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const tickets = useTickets();

  const [statusParam, setStatusParam] = useQueryState(
    "status",
    parseAsString.withDefault("all"),
  );
  const statusFilter: StatusTab =
    statusParam === "ACTIVE" ||
    statusParam === "NEW" ||
    statusParam === "IN_PROGRESS" ||
    statusParam === "PENDING" ||
    statusParam === "RESOLVED" ||
    statusParam === "CLOSED"
      ? statusParam
      : "all";
  const [priorityFilter, setPriorityFilter] = useQueryState(
    "priority",
    parseAsString.withDefault("all"),
  );
  const [typeFilter, setTypeFilter] = useQueryState(
    "type",
    parseAsString.withDefault("all"),
  );
  const [search, setSearch] = useQueryState("q", parseAsString.withDefault(""));
  const [sorting, setSorting] = useState<SortingState>([]);

  const scopedTickets = useMemo(
    () =>
      tenant.companyCode
        ? tickets.filter((t) => t.entityCode === tenant.companyCode)
        : tickets,
    [tenant.companyCode, tickets],
  );

  const summary = useMemo(() => {
    let openCount = 0;
    let pausedCount = 0;
    let attentionSla = 0;
    let resolvedCount = 0;

    for (const t of scopedTickets) {
      const sla = computeTicketSla(t);
      if (!t.status.isResolved && !t.status.isClosed) {
        openCount += 1;
      } else {
        resolvedCount += 1;
      }
      if (t.status.isPaused) pausedCount += 1;
      if (sla.slaState === "Breached" || sla.slaState === "At Risk") {
        attentionSla += 1;
      }
    }
    return {
      total: scopedTickets.length,
      openCount,
      pausedCount,
      attentionSla,
      resolvedCount,
    };
  }, [scopedTickets]);

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedTickets.filter((t) => {
      if (statusFilter === "ACTIVE") {
        if (t.status.isResolved || t.status.isClosed) return false;
      } else if (statusFilter !== "all" && t.status.code !== statusFilter) {
        return false;
      }
      if (priorityFilter !== "all" && t.priority.code !== priorityFilter) {
        return false;
      }
      if (typeFilter !== "all" && t.ticketType !== typeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        t.ticketCode.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.requesterName.toLowerCase().includes(q) ||
        (t.assigneeName ?? "").toLowerCase().includes(q) ||
        (t.linkedAssetTag ?? "").toLowerCase().includes(q) ||
        (t.linkedBastNumber ?? "").toLowerCase().includes(q)
      );
    });
  }, [priorityFilter, scopedTickets, search, statusFilter, typeFilter]);

  const columns = useMemo<ColumnDef<ServiceTicketRecord>[]>(
    () => [
      {
        accessorKey: "ticketCode",
        header: ({ column }) => (
          <Button
            variant="ghost"
            size="sm"
            className="-ml-2 h-8 px-2 text-xs font-semibold"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          >
            Ticket &amp; Subject
            <ArrowUpDownIcon data-icon="inline-end" />
          </Button>
        ),
        cell: ({ row }) => {
          const t = row.original;
          return (
            <div className="flex max-w-md flex-col gap-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <Link
                  href={tenantHref(`/tickets/${t.id}`)}
                  onClick={(e) => e.stopPropagation()}
                  className="font-mono text-xs font-semibold text-foreground underline-offset-4 hover:underline tabular-nums"
                >
                  {t.ticketCode}
                </Link>
                <Badge variant="outline" className="font-mono text-[10px]">
                  {t.entityCode}
                </Badge>
                <TicketTypeBadge ticketType={t.ticketType} />
              </div>
              <span className="truncate text-sm font-medium text-foreground">
                {t.subject}
              </span>
              <span className="text-xs text-muted-foreground">
                {t.category} · {t.requesterName} ({t.departmentCode})
              </span>
            </div>
          );
        },
      },
      {
        id: "priority",
        header: "Priority & SLA",
        cell: ({ row }) => {
          const t = row.original;
          const sla = computeTicketSla(t);
          return (
            <div className="flex flex-col items-start gap-1">
              <TicketPriorityBadge priority={t.priority} />
              <SlaHealthBadge sla={sla} />
            </div>
          );
        },
      },
      {
        id: "links",
        header: "Linked Asset / Handover",
        cell: ({ row }) => {
          const t = row.original;
          return (
            <div
              className="flex flex-col items-start gap-1"
              onClick={(e) => e.stopPropagation()}
            >
              {t.linkedAssetTag ? (
                <Link
                  href={tenantHref(`/assets/${t.linkedAssetId}`)}
                  className="font-mono text-xs font-medium text-foreground hover:underline"
                >
                  {t.linkedAssetTag}
                </Link>
              ) : (
                <span className="text-xs text-muted-foreground">No asset</span>
              )}
              {t.linkedBastNumber ? (
                <Link
                  href={tenantHref(`/bast/${t.linkedBastId}`)}
                  className="font-mono text-[11px] text-primary hover:underline"
                >
                  {t.linkedBastNumber}
                </Link>
              ) : null}
            </div>
          );
        },
      },
      {
        id: "status",
        header: "Status & Assignee",
        cell: ({ row }) => {
          const t = row.original;
          return (
            <div className="flex flex-col items-start gap-1">
              <TicketStatusBadge status={t.status} />
              <span className="text-xs text-muted-foreground">
                {t.assigneeName ?? "Unassigned"}
              </span>
            </div>
          );
        },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const t = row.original;
          return (
            <div
              className="flex items-center justify-end gap-1"
              onClick={(e) => e.stopPropagation()}
            >
              {!t.linkedBastId && !t.status.isClosed ? (
                <Button size="xs" variant="outline" asChild>
                  <Link href={tenantHref(`/bast/new?ticketId=${t.id}`)}>
                    <FileCheck2Icon data-icon="inline-start" />
                    Handover
                  </Link>
                </Button>
              ) : null}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Actions for ${t.ticketCode}`}
                  >
                    <MoreVerticalIcon />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuLabel className="font-mono text-xs">
                    {t.ticketCode}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuGroup>
                    <DropdownMenuItem asChild>
                      <Link href={tenantHref(`/tickets/${t.id}`)}>
                        <EyeIcon />
                        Open Ticket Detail
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href={tenantHref(`/bast/new?ticketId=${t.id}`)}>
                        <FileCheck2Icon />
                        Issue Handover Note
                      </Link>
                    </DropdownMenuItem>
                    {!t.status.isResolved && !t.status.isClosed ? (
                      <DropdownMenuItem
                        onSelect={async () => {
                          const dbRes = await transitionTicketStatusFromUiAction({
                            ticketId: t.id,
                            nextStatusCode: "RESOLVED",
                          });
                          if (!dbRes.ok) {
                            toast.error(dbRes.error);
                            return;
                          }
                          const res = transitionTicketStatusInStore(
                            t.id,
                            "RESOLVED",
                            {
                              name: "Alex Pratama",
                              email: "admin@group-a.local",
                            },
                          );
                          if (dbRes.persisted) router.refresh();
                          if (res.ok) {
                            toast.success(`Resolved ${t.ticketCode}`);
                          }
                        }}
                      >
                        <CheckCircle2Icon />
                        Mark Resolved
                      </DropdownMenuItem>
                    ) : null}
                  </DropdownMenuGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [router, tenantHref],
  );

  // eslint-disable-next-line react-hooks/incompatible-library
  const table = useReactTable({
    data: filteredTickets,
    columns,
    state: { sorting },
    initialState: { pagination: { pageSize: 8 } },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const isModified = tickets !== MOCK_SERVICE_TICKETS;

  return (
    <div className="flex flex-col gap-5">
      <TicketSectionHeader
        activeSection="queue"
        title="Service Desk Tickets"
        description="Manage IT Incidents & Service Requests with SLA pause/resume tracking, asset linking, and 1-click handover note issuance."
        actions={
          <>
            {isModified ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  resetTicketsStore();
                  toast.info("Restored default service tickets");
                }}
              >
                <RotateCcwIcon data-icon="inline-start" />
                Reset Demo
              </Button>
            ) : null}
            <ExportMenuButton
              label="Export"
              onExportCsv={() => {
                exportTicketsToCsv(filteredTickets);
                toast.success(`Exported ${filteredTickets.length} ticket(s) to CSV`);
              }}
              onExportXlsx={async () => {
                await exportTicketsToXlsx(filteredTickets);
                toast.success(`Exported ${filteredTickets.length} ticket(s) to XLSX`);
              }}
            />
            <Button size="sm" asChild>
              <Link href={tenantHref("/tickets/new")}>
                <PlusIcon data-icon="inline-start" />
                New Ticket
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiMetricCard
          tone="lavender"
          label="Open Queue"
          value={summary.openCount}
          hint="New, In Progress & Pending"
          icon={<LifeBuoyIcon className="size-4 text-primary" />}
        />
        <KpiMetricCard
          tone="peach"
          label="SLA Clock Paused"
          value={summary.pausedCount}
          hint="Waiting for user confirmation"
          icon={<PauseCircleIcon className="size-4 text-(--status-amber-fg)" />}
        />
        <KpiMetricCard
          tone="blush"
          label="SLA At Risk / Breached"
          value={summary.attentionSla}
          hint="Needs immediate technician response"
          icon={<AlertTriangleIcon className="size-4 text-(--status-rose-fg)" />}
        />
        <KpiMetricCard
          tone="mint"
          label="Resolved / Closed"
          value={summary.resolvedCount}
          hint="Completed service records"
          icon={<CheckCircle2Icon className="size-4 text-(--status-emerald-fg)" />}
        />
      </div>

      <Card>
        <CardHeader className="gap-4 border-b border-border pb-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              value={statusFilter}
              onValueChange={(v) => void setStatusParam(v)}
            >
              <TabsList>
                <TabsTrigger value="all">All ({summary.total})</TabsTrigger>
                <TabsTrigger value="ACTIVE">
                  Active ({summary.openCount})
                </TabsTrigger>
                <TabsTrigger value="NEW">New</TabsTrigger>
                <TabsTrigger value="IN_PROGRESS">In Progress</TabsTrigger>
                <TabsTrigger value="PENDING">Pending</TabsTrigger>
                <TabsTrigger value="RESOLVED">Resolved</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={priorityFilter}
                onValueChange={(v) => void setPriorityFilter(v)}
              >
                <SelectTrigger className="w-36">
                  <SelectValue placeholder="Priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">All Priorities</SelectItem>
                    {(Object.keys(TICKET_PRIORITY_MAP) as TicketPriorityCode[]).map(
                      (code) => (
                        <SelectItem key={code} value={code}>
                          {TICKET_PRIORITY_MAP[code].name}
                        </SelectItem>
                      ),
                    )}
                  </SelectGroup>
                </SelectContent>
              </Select>

              <Select
                value={typeFilter}
                onValueChange={(v) => void setTypeFilter(v)}
              >
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">All Types</SelectItem>
                    {(Object.keys(TICKET_TYPE_META) as TicketTypeCode[]).map(
                      (code) => (
                        <SelectItem key={code} value={code}>
                          {TICKET_TYPE_META[code].label}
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
                  placeholder="Search ticket, subject, asset..."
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
                    No service tickets match your current filters.
                  </TableCell>
                </TableRow>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <TableRow
                    key={row.id}
                    className="cursor-pointer hover:bg-muted/40"
                    onClick={() =>
                      router.push(tenantHref(`/tickets/${row.original.id}`))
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
              Showing {table.getRowModel().rows.length} of{" "}
              {filteredTickets.length} ticket(s)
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
    </div>
  );
}
