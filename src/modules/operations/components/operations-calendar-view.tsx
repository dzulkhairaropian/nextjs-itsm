"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  CalendarIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";

import { useTenantHref, useTenantScope } from "@/components/tenant-context";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useAssets } from "@/modules/itam/asset-store";
import { getDefaultUsefulLifeMonths } from "@/modules/itam/finance-utils";
import { formatIdr } from "@/modules/itam/mock-assets";
import { useTickets } from "@/modules/itsm/ticket-store";
import { useLicenses } from "@/modules/licenses/license-store";
import {
  createCustomCalendarEvent,
  type CustomCalendarColor,
  deleteCustomCalendarEvent,
  useCustomCalendarEvents,
} from "@/modules/operations/calendar-store";
import { useStockCounts } from "@/modules/stock-counts/stock-count-store";

type CalendarFilterKey =
  | "all"
  | "checked_out"
  | "checkin_due"
  | "tickets"
  | "custom";

type CalendarViewMode = "month" | "week" | "day" | "list";

type PillVariant = "blue" | "orange" | "red" | "emerald" | "teal" | "purple";

interface CalendarEventItem {
  id: string;
  date: string; // YYYY-MM-DD
  filterGroup: Exclude<CalendarFilterKey, "all">;
  categoryLabel: string;
  badgeText: string;
  pillTitle: string;
  subtitle: string;
  variant: PillVariant;
  entityCode: string;
  href?: string;
  checkinHref?: string;
  isCustom?: boolean;
  details: Array<{ label: string; value: string }>;
}

const PILL_STYLES: Record<PillVariant, string> = {
  blue: "border-blue-600/20 bg-blue-600 text-white hover:bg-blue-700",
  orange: "border-amber-500/30 bg-amber-500 text-white hover:bg-amber-600",
  red: "border-rose-600/25 bg-rose-600 text-white hover:bg-rose-700",
  emerald:
    "border-emerald-700/20 bg-emerald-700 text-white hover:bg-emerald-800",
  teal: "border-teal-700/20 bg-teal-700 text-white hover:bg-teal-800",
  purple: "border-violet-600/25 bg-violet-600 text-white hover:bg-violet-700",
};

const WEEKDAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split("-").map((n) => Number.parseInt(n, 10));
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

function addMonths(base: Date, delta: number): Date {
  return new Date(base.getFullYear(), base.getMonth() + delta, 1);
}

function addDays(base: Date, delta: number): Date {
  const copy = new Date(base);
  copy.setDate(copy.getDate() + delta);
  return copy;
}

function normalizeDatePrefix(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const match = raw.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : null;
}

function buildMonthGridDays(cursorDate: Date): Date[] {
  const firstOfMonth = new Date(
    cursorDate.getFullYear(),
    cursorDate.getMonth(),
    1,
  );
  const startOffset = firstOfMonth.getDay();
  const gridStart = addDays(firstOfMonth, -startOffset);
  return Array.from({ length: 42 }, (_, idx) => addDays(gridStart, idx));
}

function buildWeekDays(cursorDate: Date): Date[] {
  const start = addDays(cursorDate, -cursorDate.getDay());
  return Array.from({ length: 7 }, (_, idx) => addDays(start, idx));
}

function formatMonthTitle(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

export function OperationsCalendarView() {
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const assets = useAssets();
  const licenses = useLicenses();
  const tickets = useTickets();
  const stockCounts = useStockCounts();
  const customEvents = useCustomCalendarEvents();

  const todayIso = useMemo(() => toIsoDate(new Date()), []);
  const [cursorDate, setCursorDate] = useState<Date>(() => new Date());
  const [viewMode, setViewMode] = useState<CalendarViewMode>("month");
  const [activeFilter, setActiveFilter] = useState<CalendarFilterKey>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [jumpDate, setJumpDate] = useState(todayIso);

  const [selectedEvent, setSelectedEvent] =
    useState<CalendarEventItem | null>(null);
  const [dayOverflowIso, setDayOverflowIso] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  // Add Event modal state
  const [newTitle, setNewTitle] = useState("");
  const [newDate, setNewDate] = useState(todayIso);
  const [newColor, setNewColor] = useState<CustomCalendarColor>("teal");
  const [newNotes, setNewNotes] = useState("");

  const allEvents = useMemo(() => {
    const items: CalendarEventItem[] = [];

    for (const a of assets) {
      if (tenant.companyCode && a.entityCode !== tenant.companyCode) continue;

      // 1. Active / historical handovers (Checked Out)
      const handovers = a.custodyHistory.filter(
        (c) => c.eventType === "Handover",
      );
      if (handovers.length > 0) {
        const latest = handovers[0];
        const dateIso = normalizeDatePrefix(latest.date);
        if (dateIso) {
          items.push({
            id: `co-${a.id}-${latest.id}`,
            date: dateIso,
            filterGroup: "checked_out",
            categoryLabel: "Checked Out",
            badgeText: a.status.isDeployed ? "Active Custody" : "Returned",
            pillTitle: `Checked out: ${a.assetTag} -> ${latest.target}`,
            subtitle: `${a.brand} ${a.productName}`,
            variant: "blue",
            entityCode: a.entityCode,
            href: tenantHref(`/assets/${a.id}`),
            checkinHref: a.status.isDeployed
              ? tenantHref(`/assets/${a.id}/checkin`)
              : undefined,
            details: [
              { label: "Asset Tag", value: a.assetTag },
              { label: "Model", value: `${a.brand} ${a.productName}` },
              { label: "Holder", value: latest.target },
              { label: "Handover Note", value: latest.bastNumber ?? "-" },
              {
                label: "Expected Return",
                value: a.expectedReturnDate ?? "Standard Assignment",
              },
              { label: "Notes", value: latest.notes || "-" },
            ],
          });
        }
      }

      // 2. Expected Check-in / Loan return due dates
      if (a.expectedReturnDate) {
        const overdue = a.expectedReturnDate < todayIso && a.status.isDeployed;
        items.push({
          id: `due-${a.id}`,
          date: a.expectedReturnDate,
          filterGroup: "checkin_due",
          categoryLabel: "Expected Check-in",
          badgeText: overdue ? "Overdue" : "Return Due",
          pillTitle: `Expected Check-in: ${a.assetTag} (${a.assignedUser ?? "Holder"})`,
          subtitle: `${a.brand} ${a.productName}`,
          variant: overdue ? "red" : "orange",
          entityCode: a.entityCode,
          href: tenantHref(`/assets/${a.id}`),
          checkinHref: tenantHref(`/assets/${a.id}/checkin`),
          details: [
            { label: "Asset Tag", value: a.assetTag },
            { label: "Holder", value: a.assignedUser ?? "-" },
            { label: "Expected Check-in", value: a.expectedReturnDate },
            { label: "Location", value: a.locationName },
          ],
        });
      }

      // 3. Maintenance windows
      for (const m of a.maintenanceHistory) {
        const mDate = normalizeDatePrefix(m.date);
        if (!mDate) continue;
        items.push({
          id: `maint-${a.id}-${m.id}`,
          date: mDate,
          filterGroup: "custom",
          categoryLabel: "Maintenance",
          badgeText: a.status.isInRepair ? "In Repair" : "Logged",
          pillTitle: `Maintenance: ${a.assetTag} - ${m.vendor}`,
          subtitle: m.summary,
          variant: "emerald",
          entityCode: a.entityCode,
          href: tenantHref(`/assets/${a.id}`),
          details: [
            { label: "Asset Tag", value: a.assetTag },
            { label: "Service Type", value: m.type },
            { label: "Vendor / Workshop", value: m.vendor },
            { label: "Cost", value: formatIdr(m.costIdr) },
            { label: "Summary", value: m.summary },
          ],
        });
      }

      // 4. Warranty & Asset EOL
      if (a.warrantyUntil && !a.status.isTerminal) {
        const expired = a.warrantyUntil < todayIso;
        items.push({
          id: `war-${a.id}`,
          date: a.warrantyUntil,
          filterGroup: "custom",
          categoryLabel: "Warranty Expiry",
          badgeText: expired ? "Expired" : "Warranty",
          pillTitle: `Warranty: ${a.assetTag} - ${a.productName}`,
          subtitle: `${a.departmentName} · ${a.locationName}`,
          variant: expired ? "orange" : "teal",
          entityCode: a.entityCode,
          href: tenantHref(`/assets/${a.id}`),
          details: [
            { label: "Asset Tag", value: a.assetTag },
            { label: "Model", value: `${a.brand} ${a.productName}` },
            { label: "Warranty Ends", value: a.warrantyUntil },
            { label: "Department", value: a.departmentName },
          ],
        });
      }

      if (!a.status.isTerminal && a.purchaseDate) {
        const pDate = parseIsoDate(a.purchaseDate);
        const lifeMonths = getDefaultUsefulLifeMonths(a.category);
        const eolDate = new Date(pDate);
        eolDate.setMonth(eolDate.getMonth() + lifeMonths);
        const eolIso = toIsoDate(eolDate);
        items.push({
          id: `eol-${a.id}`,
          date: eolIso,
          filterGroup: "custom",
          categoryLabel: "Asset EOL",
          badgeText: `${Math.round(lifeMonths / 12)}y Useful Life`,
          pillTitle: `Asset EOL: ${a.assetTag} - ${a.productName}`,
          subtitle: `Acquired ${a.purchaseDate}`,
          variant: "teal",
          entityCode: a.entityCode,
          href: tenantHref(`/assets/${a.id}`),
          details: [
            { label: "Asset Tag", value: a.assetTag },
            { label: "Acquired Date", value: a.purchaseDate },
            { label: "Projected EOL", value: eolIso },
            { label: "Status", value: a.status.label },
          ],
        });
      }
    }

    // 5. Software Licenses
    for (const lic of licenses) {
      if (tenant.companyCode && lic.entityCode !== tenant.companyCode) continue;
      if (!lic.expirationDate) continue;
      const expired = lic.expirationDate < todayIso;
      items.push({
        id: `lic-${lic.id}`,
        date: lic.expirationDate,
        filterGroup: "custom",
        categoryLabel: "License Renewal",
        badgeText: expired ? "Expired" : "Expiring",
        pillTitle: `License: ${lic.licenseCode} - ${lic.name}`,
        subtitle: `${lic.totalSeats} seats · ${lic.supplier}`,
        variant: expired ? "red" : "teal",
        entityCode: lic.entityCode,
        href: tenantHref(`/licenses/${lic.id}`),
        details: [
          { label: "License Code", value: lic.licenseCode },
          { label: "Software", value: lic.name },
          { label: "Total Seats", value: String(lic.totalSeats) },
          { label: "Expiration", value: lic.expirationDate },
          { label: "Supplier", value: lic.supplier },
        ],
      });
    }

    // 6. Service Desk Tickets
    for (const t of tickets) {
      if (tenant.companyCode && t.entityCode !== tenant.companyCode) continue;
      const dateIso = normalizeDatePrefix(t.createdAtIso);
      if (!dateIso) continue;
      const isDone = t.status.isResolved || t.status.isClosed;
      items.push({
        id: `tkt-${t.id}`,
        date: dateIso,
        filterGroup: "tickets",
        categoryLabel: "Ticket",
        badgeText: t.status.label,
        pillTitle: `Ticket #${t.ticketCode}: ${t.subject}`,
        subtitle: `${t.requesterName} · ${t.priority.name}`,
        variant: isDone ? "emerald" : "red",
        entityCode: t.entityCode,
        href: tenantHref(`/tickets/${t.id}`),
        details: [
          { label: "Ticket Code", value: t.ticketCode },
          { label: "Subject", value: t.subject },
          { label: "Status", value: t.status.label },
          { label: "Priority", value: t.priority.name },
          { label: "Requester", value: t.requesterName },
          { label: "Assignee", value: t.assigneeName ?? "Unassigned" },
        ],
      });
    }

    // 7. Stock Audits
    for (const sc of stockCounts) {
      if (tenant.companyCode && sc.entityCode !== tenant.companyCode) continue;
      const dateIso = normalizeDatePrefix(sc.startedAt);
      if (!dateIso) continue;
      items.push({
        id: `opn-${sc.id}`,
        date: dateIso,
        filterGroup: "custom",
        categoryLabel: "Stock Audit",
        badgeText: sc.statusCode,
        pillTitle: `Audit: ${sc.countNumber} - ${sc.title}`,
        subtitle: sc.locationName,
        variant: sc.statusCode === "COMPLETED" ? "emerald" : "purple",
        entityCode: sc.entityCode,
        href: tenantHref(`/stock-counts/${sc.id}`),
        details: [
          { label: "Session #", value: sc.countNumber },
          { label: "Title", value: sc.title },
          { label: "Location", value: sc.locationName },
          { label: "Auditor", value: sc.auditorName },
        ],
      });
    }

    // 8. Custom Events
    for (const ce of customEvents) {
      if (
        tenant.companyCode &&
        ce.entityCode !== "GRPA" &&
        ce.entityCode !== tenant.companyCode
      ) {
        continue;
      }
      const mapColor: Record<CustomCalendarColor, PillVariant> = {
        blue: "blue",
        emerald: "emerald",
        amber: "orange",
        rose: "red",
        purple: "purple",
        teal: "teal",
      };
      items.push({
        id: ce.id,
        date: ce.date,
        filterGroup: "custom",
        categoryLabel: "Custom Event",
        badgeText: "Scheduled",
        pillTitle: ce.title,
        subtitle: ce.description || "Custom IT operational milestone",
        variant: mapColor[ce.color],
        entityCode: ce.entityCode,
        isCustom: true,
        details: [
          { label: "Event Title", value: ce.title },
          { label: "Date", value: ce.date },
          { label: "Scope", value: ce.entityCode },
          { label: "Created By", value: ce.createdBy },
          { label: "Notes", value: ce.description || "-" },
        ],
      });
    }

    return items.sort((a, b) => a.date.localeCompare(b.date));
  }, [
    assets,
    customEvents,
    licenses,
    stockCounts,
    tenant.companyCode,
    tenantHref,
    tickets,
    todayIso,
  ]);

  const searchedEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allEvents;
    return allEvents.filter((ev) =>
      `${ev.pillTitle} ${ev.subtitle} ${ev.categoryLabel} ${ev.entityCode} ${ev.details.map((d) => d.value).join(" ")}`
        .toLowerCase()
        .includes(q),
    );
  }, [allEvents, searchQuery]);

  const counts = useMemo(
    () => ({
      all: searchedEvents.length,
      checked_out: searchedEvents.filter((e) => e.filterGroup === "checked_out")
        .length,
      checkin_due: searchedEvents.filter((e) => e.filterGroup === "checkin_due")
        .length,
      tickets: searchedEvents.filter((e) => e.filterGroup === "tickets").length,
      custom: searchedEvents.filter((e) => e.filterGroup === "custom").length,
    }),
    [searchedEvents],
  );

  const visibleEvents = useMemo(() => {
    if (activeFilter === "all") return searchedEvents;
    return searchedEvents.filter((e) => e.filterGroup === activeFilter);
  }, [activeFilter, searchedEvents]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEventItem[]>();
    for (const ev of visibleEvents) {
      const list = map.get(ev.date) ?? [];
      list.push(ev);
      map.set(ev.date, list);
    }
    return map;
  }, [visibleEvents]);

  const monthGridDays = useMemo(
    () => buildMonthGridDays(cursorDate),
    [cursorDate],
  );
  const weekDays = useMemo(() => buildWeekDays(cursorDate), [cursorDate]);

  function handleNavigate(delta: number) {
    if (viewMode === "month" || viewMode === "list") {
      setCursorDate((prev) => addMonths(prev, delta));
    } else if (viewMode === "week") {
      setCursorDate((prev) => addDays(prev, delta * 7));
    } else {
      setCursorDate((prev) => addDays(prev, delta));
    }
  }

  function handleJumpDate(val: string) {
    setJumpDate(val);
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
      setCursorDate(parseIsoDate(val));
    }
  }

  function handleCreateCustomEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || !newDate) {
      toast.error("Event title and date are required.");
      return;
    }
    createCustomCalendarEvent({
      title: newTitle.trim(),
      date: newDate,
      color: newColor,
      entityCode: tenant.companyCode ?? "GRPA",
      description: newNotes.trim(),
      createdBy: "Alex Pratama",
    });
    setCursorDate(parseIsoDate(newDate));
    setAddOpen(false);
    setNewTitle("");
    setNewNotes("");
    toast.success("Scheduled custom event on calendar.");
  }

  const filterChips: Array<{
    key: CalendarFilterKey;
    label: string;
    dotClass?: string;
    count: number;
  }> = [
    { key: "all", label: "All Events", count: counts.all },
    {
      key: "checked_out",
      label: "Checked Out",
      dotClass: "bg-blue-600",
      count: counts.checked_out,
    },
    {
      key: "checkin_due",
      label: "Expected Check-in",
      dotClass: "bg-amber-500",
      count: counts.checkin_due,
    },
    {
      key: "tickets",
      label: "Tickets",
      dotClass: "bg-rose-600",
      count: counts.tickets,
    },
    {
      key: "custom",
      label: "Maintenance, Licenses & Custom",
      dotClass: "bg-emerald-600",
      count: counts.custom,
    },
  ];

  const activeMonthStr = `${cursorDate.getFullYear()}-${String(
    cursorDate.getMonth() + 1,
  ).padStart(2, "0")}`;

  const listEvents = useMemo(
    () => visibleEvents.filter((e) => e.date.startsWith(activeMonthStr)),
    [activeMonthStr, visibleEvents],
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Page Title & Breadcrumb */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Asset Calendar
          </h1>
          <p className="text-sm text-muted-foreground">
            Schedule and monitor asset check-in due dates, maintenance windows, warranties, licenses, stock audits, and renewals.
          </p>
        </div>

        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href={tenantHref("/dashboard")}>Home</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Asset Calendar</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </div>

      {/* Category Filter Pills + Search + Jump Date + Add Event */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {filterChips.map((chip) => {
            const active = activeFilter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => setActiveFilter(chip.key)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-background text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                )}
              >
                {chip.dotClass ? (
                  <span
                    className={cn("size-2 rounded-full", chip.dotClass)}
                  />
                ) : null}
                <span>{chip.label}</span>
                <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-foreground">
                  {chip.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-56">
            <SearchIcon className="pointer-events-none absolute top-2.5 left-2.5 size-3.5 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search asset, user, item..."
              className="h-8 pl-8 pr-7 text-xs"
            />
            {searchQuery ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery("")}
                className="absolute top-2 right-2 text-muted-foreground hover:text-foreground"
              >
                <XIcon className="size-3.5" />
              </button>
            ) : null}
          </div>

          <Input
            type="date"
            value={jumpDate}
            onChange={(e) => handleJumpDate(e.target.value)}
            aria-label="Jump to date"
            className="h-8 w-36 text-xs font-mono"
          />

          <Button
            size="sm"
            onClick={() => {
              setNewDate(jumpDate || todayIso);
              setAddOpen(true);
            }}
          >
            <PlusIcon data-icon="inline-start" />
            Add Event
          </Button>
        </div>
      </div>

      {/* Main Interactive Calendar Card */}
      <Card className="overflow-hidden">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3 border-b border-border py-3.5">
          <div className="flex items-center gap-2">
            <div className="inline-flex overflow-hidden rounded-lg border border-border bg-background">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => handleNavigate(-1)}
                aria-label="Previous period"
                className="rounded-none border-r border-border"
              >
                <ChevronLeftIcon className="size-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => handleNavigate(1)}
                aria-label="Next period"
                className="rounded-none"
              >
                <ChevronRightIcon className="size-4" />
              </Button>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                const now = new Date();
                setCursorDate(now);
                setJumpDate(toIsoDate(now));
              }}
            >
              Today
            </Button>
          </div>

          <h2 className="text-lg font-semibold tracking-tight text-foreground">
            {viewMode === "day"
              ? cursorDate.toLocaleDateString("en-US", {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })
              : formatMonthTitle(cursorDate)}
          </h2>

          <Tabs
            value={viewMode}
            onValueChange={(v) => setViewMode(v as CalendarViewMode)}
          >
            <TabsList>
              <TabsTrigger value="month">Month</TabsTrigger>
              <TabsTrigger value="week">Week</TabsTrigger>
              <TabsTrigger value="day">Day</TabsTrigger>
              <TabsTrigger value="list">List</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>

        <CardContent className="p-0">
          {viewMode === "month" ? (
            <div>
              {/* Weekday headers */}
              <div className="grid grid-cols-7 border-b border-border bg-muted/40">
                {WEEKDAYS.map((day) => (
                  <div
                    key={day}
                    className="border-r border-border px-3 py-2 text-center text-[11px] font-semibold tracking-wide text-muted-foreground last:border-r-0"
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* 42-day Grid */}
              <div className="grid grid-cols-7">
                {monthGridDays.map((dayDate) => {
                  const dateIso = toIsoDate(dayDate);
                  const isCurrentMonth =
                    dayDate.getMonth() === cursorDate.getMonth();
                  const isToday = dateIso === todayIso;
                  const dayEvents = eventsByDate.get(dateIso) ?? [];
                  const overflowCount = Math.max(0, dayEvents.length - 3);

                  return (
                    <div
                      key={dateIso}
                      className={cn(
                        "flex min-h-28 flex-col gap-1 border-r border-b border-border p-1.5 transition-colors last:border-r-0",
                        !isCurrentMonth && "bg-muted/20 text-muted-foreground/60",
                        isToday && "bg-primary/5 ring-1 ring-inset ring-primary/30",
                      )}
                    >
                      <div className="flex items-center justify-between px-1">
                        <button
                          type="button"
                          onClick={() => {
                            setCursorDate(dayDate);
                            setViewMode("day");
                          }}
                          className={cn(
                            "rounded px-1 text-xs font-medium tabular-nums hover:bg-muted",
                            isToday &&
                              "bg-primary font-semibold text-primary-foreground hover:bg-primary/90",
                          )}
                        >
                          {dayDate.getDate()}
                        </button>
                      </div>

                      <div className="flex flex-col gap-1">
                        {dayEvents.slice(0, 3).map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => setSelectedEvent(ev)}
                            className={cn(
                              "w-full truncate rounded border px-1.5 py-0.5 text-left text-[11px] font-medium transition-colors",
                              PILL_STYLES[ev.variant],
                            )}
                            title={ev.pillTitle}
                          >
                            {ev.pillTitle}
                          </button>
                        ))}

                        {overflowCount > 0 ? (
                          <button
                            type="button"
                            onClick={() => setDayOverflowIso(dateIso)}
                            className="px-1 text-left text-[11px] font-semibold text-primary hover:underline"
                          >
                            +{overflowCount} more
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {viewMode === "week" ? (
            <div className="grid grid-cols-1 divide-y divide-border md:grid-cols-7 md:divide-x md:divide-y-0">
              {weekDays.map((dayDate) => {
                const dateIso = toIsoDate(dayDate);
                const dayEvents = eventsByDate.get(dateIso) ?? [];
                const isToday = dateIso === todayIso;
                return (
                  <div
                    key={dateIso}
                    className={cn(
                      "flex min-h-80 flex-col gap-2 p-2.5",
                      isToday && "bg-primary/5",
                    )}
                  >
                    <div className="flex items-center justify-between border-b border-border pb-1.5">
                      <span className="text-xs font-semibold text-muted-foreground">
                        {WEEKDAYS[dayDate.getDay()]}
                      </span>
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.5 font-mono text-xs font-semibold",
                          isToday && "bg-primary text-primary-foreground",
                        )}
                      >
                        {dayDate.getDate()}
                      </span>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      {dayEvents.length === 0 ? (
                        <span className="py-4 text-center text-xs text-muted-foreground">
                          No events
                        </span>
                      ) : (
                        dayEvents.map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => setSelectedEvent(ev)}
                            className={cn(
                              "flex flex-col gap-0.5 rounded border p-1.5 text-left text-xs transition-colors",
                              PILL_STYLES[ev.variant],
                            )}
                          >
                            <span className="line-clamp-2 font-medium">
                              {ev.pillTitle}
                            </span>
                            <span className="truncate text-[10px] opacity-85">
                              {ev.categoryLabel}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}

          {viewMode === "day" ? (
            <div className="flex flex-col gap-2 p-5">
              {(eventsByDate.get(toIsoDate(cursorDate)) ?? []).length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-sm text-muted-foreground">
                  <CalendarIcon className="size-8 opacity-40" />
                  <p>No scheduled asset, ticket, or renewal events on {toIsoDate(cursorDate)}.</p>
                </div>
              ) : (
                (eventsByDate.get(toIsoDate(cursorDate)) ?? []).map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => setSelectedEvent(ev)}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/20 p-3.5 text-left transition-colors hover:bg-muted/40"
                  >
                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <Badge
                          className={cn("border", PILL_STYLES[ev.variant])}
                        >
                          {ev.categoryLabel}
                        </Badge>
                        <Badge variant="outline">{ev.entityCode}</Badge>
                      </div>
                      <span className="font-medium text-foreground">
                        {ev.pillTitle}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {ev.subtitle}
                      </span>
                    </div>
                    <Badge variant="secondary">{ev.badgeText}</Badge>
                  </button>
                ))
              )}
            </div>
          ) : null}

          {viewMode === "list" ? (
            <div className="divide-y divide-border">
              {listEvents.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted-foreground">
                  No events scheduled in {formatMonthTitle(cursorDate)}.
                </div>
              ) : (
                listEvents.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => setSelectedEvent(ev)}
                    className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-3 text-left transition-colors hover:bg-muted/30"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-24 shrink-0 font-mono text-xs font-semibold tabular-nums text-foreground">
                        {ev.date}
                      </span>
                      <Badge className={cn("border", PILL_STYLES[ev.variant])}>
                        {ev.categoryLabel}
                      </Badge>
                      <span className="text-sm font-medium text-foreground">
                        {ev.pillTitle}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {ev.entityCode} · {ev.badgeText}
                    </span>
                  </button>
                ))
              )}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Overflow Day Events Dialog (+N more) */}
      <Dialog
        open={Boolean(dayOverflowIso)}
        onOpenChange={(open) => !open && setDayOverflowIso(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Events on {dayOverflowIso}</DialogTitle>
            <DialogDescription>
              Click any item to inspect full metadata or navigate to its record.
            </DialogDescription>
          </DialogHeader>
          <div className="flex max-h-80 flex-col gap-2 overflow-y-auto pr-1">
            {(dayOverflowIso ? eventsByDate.get(dayOverflowIso) ?? [] : []).map(
              (ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => {
                    setDayOverflowIso(null);
                    setSelectedEvent(ev);
                  }}
                  className={cn(
                    "w-full rounded-lg border px-3 py-2 text-left text-xs font-medium",
                    PILL_STYLES[ev.variant],
                  )}
                >
                  <div>{ev.pillTitle}</div>
                  <div className="text-[11px] opacity-85">{ev.subtitle}</div>
                </button>
              ),
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Event Details Modal */}
      <Dialog
        open={Boolean(selectedEvent)}
        onOpenChange={(open) => !open && setSelectedEvent(null)}
      >
        <DialogContent>
          {selectedEvent ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    className={cn("border", PILL_STYLES[selectedEvent.variant])}
                  >
                    {selectedEvent.categoryLabel}
                  </Badge>
                  <Badge variant="outline">{selectedEvent.entityCode}</Badge>
                  <Badge variant="secondary">{selectedEvent.badgeText}</Badge>
                </div>
                <DialogTitle>{selectedEvent.pillTitle}</DialogTitle>
                <DialogDescription>{selectedEvent.subtitle}</DialogDescription>
              </DialogHeader>

              <div className="flex flex-col divide-y divide-border rounded-xl border border-border bg-muted/20 text-xs">
                <div className="flex items-center justify-between px-3.5 py-2">
                  <span className="text-muted-foreground">Scheduled Date</span>
                  <span className="font-mono font-semibold text-foreground">
                    {selectedEvent.date}
                  </span>
                </div>
                {selectedEvent.details.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-4 px-3.5 py-2"
                  >
                    <span className="text-muted-foreground">{row.label}</span>
                    <span className="text-right font-medium text-foreground">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>

              <DialogFooter className="flex flex-wrap gap-2">
                {selectedEvent.isCustom ? (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      deleteCustomCalendarEvent(selectedEvent.id);
                      setSelectedEvent(null);
                      toast.success("Removed custom calendar event.");
                    }}
                  >
                    <Trash2Icon data-icon="inline-start" />
                    Delete Event
                  </Button>
                ) : null}
                {selectedEvent.checkinHref ? (
                  <Button variant="outline" size="sm" asChild>
                    <Link href={selectedEvent.checkinHref}>Check-in Asset</Link>
                  </Button>
                ) : null}
                {selectedEvent.href ? (
                  <Button size="sm" asChild>
                    <Link href={selectedEvent.href}>
                      Open Record
                      <ExternalLinkIcon data-icon="inline-end" />
                    </Link>
                  </Button>
                ) : null}
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* + Add Custom Event Modal */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Schedule Calendar Event</DialogTitle>
            <DialogDescription>
              Add a custom IT maintenance window, audit reminder, or renewal milestone.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateCustomEvent} className="flex flex-col gap-4">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="cal-title">Event Title *</FieldLabel>
                <Input
                  id="cal-title"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Q1 Server Rack Preventive Maintenance"
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="cal-date">Date *</FieldLabel>
                  <Input
                    id="cal-date"
                    type="date"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="cal-color">Category Color</FieldLabel>
                  <Select
                    value={newColor}
                    onValueChange={(v) => setNewColor(v as CustomCalendarColor)}
                  >
                    <SelectTrigger id="cal-color">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="teal">Teal (Renewal / EOL)</SelectItem>
                        <SelectItem value="emerald">Emerald (Maintenance)</SelectItem>
                        <SelectItem value="blue">Blue (Rollout / Handover)</SelectItem>
                        <SelectItem value="amber">Orange (Deadline)</SelectItem>
                        <SelectItem value="rose">Red (Critical Window)</SelectItem>
                        <SelectItem value="purple">Purple (Audit / Review)</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>
              </div>
              <Field>
                <FieldLabel htmlFor="cal-notes">Notes</FieldLabel>
                <Textarea
                  id="cal-notes"
                  rows={2}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Scope, PIC, or instructions..."
                />
              </Field>
            </FieldGroup>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Save Event</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
