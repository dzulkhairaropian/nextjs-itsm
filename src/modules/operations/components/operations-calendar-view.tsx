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
import { Card, CardContent, CardHeader } from "@/components/ui/card";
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
import { useBastDocuments } from "@/modules/bast/bast-store";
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
  date: string;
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

const PILL_HEX: Record<
  PillVariant,
  { bg: string; fg: string; border: string; dot: string }
> = {
  blue: {
    bg: "var(--status-sky-bg)",
    fg: "var(--status-sky-fg)",
    border: "var(--status-sky-border)",
    dot: "#2563eb",
  },
  orange: {
    bg: "var(--status-amber-bg)",
    fg: "var(--status-amber-fg)",
    border: "var(--status-amber-border)",
    dot: "#d97706",
  },
  red: {
    bg: "var(--status-rose-bg)",
    fg: "var(--status-rose-fg)",
    border: "var(--status-rose-border)",
    dot: "#e11d48",
  },
  emerald: {
    bg: "var(--status-emerald-bg)",
    fg: "var(--status-emerald-fg)",
    border: "var(--status-emerald-border)",
    dot: "#059669",
  },
  teal: {
    bg: "var(--accent)",
    fg: "var(--accent-foreground)",
    border: "var(--status-emerald-border)",
    dot: "#0d9488",
  },
  purple: {
    bg: "var(--status-purple-bg)",
    fg: "var(--status-purple-fg)",
    border: "var(--status-purple-border)",
    dot: "#7c3aed",
  },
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
  const basts = useBastDocuments();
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

  const [newTitle, setNewTitle] = useState("");
  const [newDate, setNewDate] = useState(todayIso);
  const [newColor, setNewColor] = useState<CustomCalendarColor>("teal");
  const [newNotes, setNewNotes] = useState("");

  const allEvents = useMemo(() => {
    const items: CalendarEventItem[] = [];

    // Index active Handover BASTs by primary asset code for fallback dates
    const bastByAssetTag = new Map<string, (typeof basts)[number]>();
    for (const b of basts) {
      if (tenant.companyCode && b.entityCode !== tenant.companyCode) continue;
      if (b.docType === "HO" || b.docType === "LN") {
        for (const item of b.items) {
          if (item.itemKind === "asset" && !bastByAssetTag.has(item.primaryCode)) {
            bastByAssetTag.set(item.primaryCode, b);
          }
        }
      }
    }

    for (const a of assets) {
      if (tenant.companyCode && a.entityCode !== tenant.companyCode) continue;

      // 1. Checked Out Assets (Handover custody, linked BAST, or deployed fallback)
      const handovers = a.custodyHistory.filter(
        (c) => c.eventType === "Handover",
      );
      const matchedBast = bastByAssetTag.get(a.assetTag);
      const latestHandover = handovers[0];
      const checkoutDateIso =
        normalizeDatePrefix(latestHandover?.date) ??
        normalizeDatePrefix(matchedBast?.issuedAt) ??
        (a.status.isDeployed
          ? normalizeDatePrefix(a.lastAuditAt) ??
            normalizeDatePrefix(a.purchaseDate)
          : null);

      if (checkoutDateIso && (latestHandover || a.status.isDeployed)) {
        const holder =
          latestHandover?.target ??
          a.assignedUser ??
          matchedBast?.receivedByName ??
          "Assigned Staff";

        items.push({
          id: `co-${a.id}`,
          date: checkoutDateIso,
          filterGroup: "checked_out",
          categoryLabel: "Checked Out",
          badgeText: a.status.isDeployed ? "Active Custody" : "Returned",
          pillTitle: `Out: ${a.assetTag} -> ${holder}`,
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
            { label: "Holder", value: holder },
            {
              label: "Handover Note",
              value: latestHandover?.bastNumber ?? matchedBast?.bastNumber ?? "-",
            },
            {
              label: "Expected Return",
              value: a.expectedReturnDate ?? "Standard Assignment",
            },
            { label: "Notes", value: latestHandover?.notes ?? a.notes ?? "-" },
          ],
        });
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
          pillTitle: `${overdue ? "Overdue" : "Due"}: ${a.assetTag} (${a.assignedUser ?? "Holder"})`,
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
          badgeText: a.status.isInRepair ? "In Repair" : "Completed",
          pillTitle: `Maint: ${a.assetTag} (${m.vendor})`,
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
          pillTitle: `EOL: ${a.assetTag} - ${a.productName}`,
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

    // Include BAST Handovers not already matched above
    for (const b of basts) {
      if (tenant.companyCode && b.entityCode !== tenant.companyCode) continue;
      if (b.docType !== "HO" && b.docType !== "LN") continue;
      const dateIso = normalizeDatePrefix(b.issuedAt);
      if (!dateIso) continue;
      const firstAssetCode = b.items[0]?.primaryCode ?? b.bastNumber;
      const duplicate = items.some(
        (ev) =>
          ev.filterGroup === "checked_out" &&
          ev.pillTitle.includes(firstAssetCode) &&
          ev.date === dateIso,
      );
      if (!duplicate) {
        items.push({
          id: `bast-ho-${b.id}`,
          date: dateIso,
          filterGroup: "checked_out",
          categoryLabel: b.docType === "LN" ? "Equipment Loan" : "Checked Out",
          badgeText: b.status.label,
          pillTitle: `Handover: ${firstAssetCode} -> ${b.receivedByName}`,
          subtitle: b.bastNumber,
          variant: "blue",
          entityCode: b.entityCode,
          href: tenantHref(`/bast/${b.id}`),
          details: [
            { label: "Handover Note", value: b.bastNumber },
            { label: "Recipient", value: b.receivedByName },
            { label: "Issued At", value: b.issuedAt },
            { label: "Status", value: b.status.label },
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
        pillTitle: `${t.ticketCode}: ${t.subject}`,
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
        pillTitle: `Audit: ${sc.countNumber} (${sc.locationName})`,
        subtitle: sc.title,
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
    basts,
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
    dotHex?: string;
    count: number;
  }> = [
    { key: "all", label: "All Events", count: counts.all },
    {
      key: "checked_out",
      label: "Checked Out",
      dotHex: PILL_HEX.blue.dot,
      count: counts.checked_out,
    },
    {
      key: "checkin_due",
      label: "Expected Check-in",
      dotHex: PILL_HEX.orange.dot,
      count: counts.checkin_due,
    },
    {
      key: "tickets",
      label: "Tickets",
      dotHex: PILL_HEX.red.dot,
      count: counts.tickets,
    },
    {
      key: "custom",
      label: "Maint & Renewals",
      dotHex: PILL_HEX.emerald.dot,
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
    <div className="flex flex-col gap-3">
      {/* Compact Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Asset Calendar
          </h1>
          <p className="text-xs text-muted-foreground">
            Track handovers, expected returns, maintenance, warranties, licenses, tickets, and stock audits.
          </p>
        </div>

        <Breadcrumb>
          <BreadcrumbList className="text-xs">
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

      {/* Slim Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2 shadow-2xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {filterChips.map((chip) => {
            const active = activeFilter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                onClick={() => setActiveFilter(chip.key)}
                style={
                  active
                    ? {
                        borderColor: "var(--primary)",
                        backgroundColor: "var(--pastel-lavender)",
                        color: "var(--primary)",
                      }
                    : undefined
                }
                className={cn(
                  "inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-[11px] font-medium transition-colors",
                  !active &&
                    "border-border bg-background text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                {chip.dotHex ? (
                  <span
                    aria-hidden
                    style={{
                      width: "7px",
                      height: "7px",
                      borderRadius: "9999px",
                      backgroundColor: chip.dotHex,
                      flexShrink: 0,
                    }}
                  />
                ) : null}
                <span>{chip.label}</span>
                <span className="rounded bg-muted px-1 py-0.5 font-mono text-[10px] font-semibold leading-none tabular-nums text-foreground">
                  {chip.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="relative w-44">
            <SearchIcon className="pointer-events-none absolute top-1.5 left-2 size-3.5 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search asset, user..."
              className="h-7 pl-7 pr-6 text-xs"
            />
            {searchQuery ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery("")}
                className="absolute top-1.5 right-1.5 text-muted-foreground hover:text-foreground"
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
            className="h-7 w-32 font-mono text-[11px]"
          />

          <Button
            size="xs"
            className="h-7 px-2.5 text-xs"
            onClick={() => {
              setNewDate(jumpDate || todayIso);
              setAddOpen(true);
            }}
          >
            <PlusIcon className="size-3.5" data-icon="inline-start" />
            Add Event
          </Button>
        </div>
      </div>

      {/* Compact Interactive Calendar Card */}
      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 border-b border-border px-3.5 py-2">
          <div className="flex items-center gap-1.5">
            <div className="inline-flex overflow-hidden rounded-md border border-border bg-background">
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => handleNavigate(-1)}
                aria-label="Previous period"
                className="h-7 w-7 rounded-none border-r border-border"
              >
                <ChevronLeftIcon className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => handleNavigate(1)}
                aria-label="Next period"
                className="h-7 w-7 rounded-none"
              >
                <ChevronRightIcon className="size-3.5" />
              </Button>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="xs"
              className="h-7 px-2.5 text-xs"
              onClick={() => {
                const now = new Date();
                setCursorDate(now);
                setJumpDate(toIsoDate(now));
              }}
            >
              Today
            </Button>
          </div>

          <h2 className="text-sm font-semibold tracking-tight text-foreground sm:text-base">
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
            <TabsList className="h-7">
              <TabsTrigger value="month" className="px-2.5 text-xs">
                Month
              </TabsTrigger>
              <TabsTrigger value="week" className="px-2.5 text-xs">
                Week
              </TabsTrigger>
              <TabsTrigger value="day" className="px-2.5 text-xs">
                Day
              </TabsTrigger>
              <TabsTrigger value="list" className="px-2.5 text-xs">
                List
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </CardHeader>

        <CardContent className="p-0">
          {viewMode === "month" ? (
            <div>
              {/* Weekday Header Row */}
              <div className="grid grid-cols-7 border-b border-border bg-muted/40">
                {WEEKDAYS.map((day) => (
                  <div
                    key={day}
                    className="border-r border-border px-2 py-1.5 text-center text-[10px] font-semibold tracking-wider text-muted-foreground last:border-r-0"
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* 42-Day Compact Grid */}
              <div
                className="grid grid-cols-7"
                style={{ gridAutoRows: "minmax(86px, auto)" }}
              >
                {monthGridDays.map((dayDate, idx) => {
                  const dateIso = toIsoDate(dayDate);
                  const isCurrentMonth =
                    dayDate.getMonth() === cursorDate.getMonth();
                  const isToday = dateIso === todayIso;
                  const isWeekend = idx % 7 === 0 || idx % 7 === 6;
                  const dayEvents = eventsByDate.get(dateIso) ?? [];
                  const maxInline = dayEvents.length > 3 ? 2 : 3;
                  const overflowCount = Math.max(0, dayEvents.length - maxInline);
                  const isLastCol = idx % 7 === 6;

                  return (
                    <div
                      key={dateIso}
                      style={{
                        minHeight: "86px",
                        backgroundColor: isToday
                          ? "var(--pastel-lavender)"
                          : !isCurrentMonth || isWeekend
                            ? "var(--muted)"
                            : "var(--card)",
                        opacity: !isCurrentMonth && !isToday ? 0.58 : 1,
                        borderRight: isLastCol
                          ? "none"
                          : "1px solid var(--border)",
                        borderBottom: "1px solid var(--border)",
                        boxShadow: isToday
                          ? "inset 0 0 0 1.5px var(--primary)"
                          : undefined,
                      }}
                      className="group flex flex-col gap-0.5 p-1"
                    >
                      <div className="flex items-center justify-between px-0.5">
                        <button
                          type="button"
                          onClick={() => {
                            setCursorDate(dayDate);
                            setViewMode("day");
                          }}
                          style={
                            isToday
                              ? {
                                  backgroundColor: "var(--primary)",
                                  color: "var(--primary-foreground)",
                                }
                              : undefined
                          }
                          className={cn(
                            "inline-flex size-5 items-center justify-center rounded-full text-[11px] font-medium tabular-nums transition-colors hover:bg-muted",
                            isToday && "font-semibold",
                          )}
                        >
                          {dayDate.getDate()}
                        </button>

                        <button
                          type="button"
                          title={`Schedule event on ${dateIso}`}
                          aria-label={`Add event on ${dateIso}`}
                          onClick={() => {
                            setNewDate(dateIso);
                            setAddOpen(true);
                          }}
                          className="inline-flex size-4 items-center justify-center rounded text-muted-foreground opacity-0 transition-opacity hover:bg-muted hover:text-foreground group-hover:opacity-100"
                        >
                          <PlusIcon className="size-3" />
                        </button>
                      </div>

                      <div className="flex flex-col gap-0.5">
                        {dayEvents.slice(0, maxInline).map((ev) => {
                          const colors = PILL_HEX[ev.variant];
                          return (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={() => setSelectedEvent(ev)}
                              style={{
                                backgroundColor: colors.bg,
                                color: colors.fg,
                                borderColor: colors.border,
                                borderLeftWidth: "3px",
                                borderLeftColor: colors.dot,
                              }}
                              className="w-full truncate rounded-[4px] border px-1.5 py-0.5 text-left text-[10px] font-medium leading-tight transition-opacity hover:opacity-85"
                              title={ev.pillTitle}
                            >
                              {ev.pillTitle}
                            </button>
                          );
                        })}

                        {overflowCount > 0 ? (
                          <button
                            type="button"
                            onClick={() => setDayOverflowIso(dateIso)}
                            style={{ color: "var(--primary)" }}
                            className="px-1 text-left text-[10px] font-semibold hover:underline"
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
                    style={{
                      minHeight: "340px",
                      backgroundColor: isToday
                        ? "var(--pastel-lavender)"
                        : undefined,
                    }}
                    className="flex flex-col gap-2 p-2.5"
                  >
                    <div className="flex items-center justify-between border-b border-border pb-1.5">
                      <span className="text-xs font-semibold text-muted-foreground">
                        {WEEKDAYS[dayDate.getDay()]}
                      </span>
                      <span
                        style={
                          isToday
                            ? {
                                backgroundColor: "var(--primary)",
                                color: "var(--primary-foreground)",
                              }
                            : undefined
                        }
                        className="inline-flex size-6 items-center justify-center rounded-full font-mono text-xs font-semibold"
                      >
                        {dayDate.getDate()}
                      </span>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      {dayEvents.length === 0 ? (
                        <span className="py-6 text-center text-xs text-muted-foreground">
                          No events
                        </span>
                      ) : (
                        dayEvents.map((ev) => {
                          const colors = PILL_HEX[ev.variant];
                          return (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={() => setSelectedEvent(ev)}
                              style={{
                                backgroundColor: colors.bg,
                                color: colors.fg,
                                borderColor: colors.border,
                                borderLeftWidth: "3px",
                                borderLeftColor: colors.dot,
                              }}
                              className="flex flex-col gap-0.5 rounded-md border p-1.5 text-left text-[11px] transition-opacity hover:opacity-85"
                            >
                              <span className="line-clamp-2 font-medium">
                                {ev.pillTitle}
                              </span>
                              <span className="truncate text-[10px] opacity-85">
                                {ev.categoryLabel}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}

          {viewMode === "day" ? (
            <div className="flex flex-col gap-2.5 p-5">
              {(eventsByDate.get(toIsoDate(cursorDate)) ?? []).length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-2 py-14 text-center text-sm text-muted-foreground">
                  <CalendarIcon className="size-8 opacity-40" />
                  <p>
                    No scheduled asset, ticket, or renewal events on{" "}
                    {toIsoDate(cursorDate)}.
                  </p>
                </div>
              ) : (
                (eventsByDate.get(toIsoDate(cursorDate)) ?? []).map((ev) => {
                  const colors = PILL_HEX[ev.variant];
                  return (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setSelectedEvent(ev)}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/20 p-3.5 text-left transition-colors hover:bg-muted/40"
                    >
                      <div className="flex min-w-0 flex-col gap-1">
                        <div className="flex items-center gap-2">
                          <span
                            style={{
                              backgroundColor: colors.bg,
                              color: colors.fg,
                            }}
                            className="rounded-md px-2 py-0.5 text-[11px] font-semibold"
                          >
                            {ev.categoryLabel}
                          </span>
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
                  );
                })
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
                listEvents.map((ev) => {
                  const colors = PILL_HEX[ev.variant];
                  return (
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
                        <span
                          style={{
                            backgroundColor: colors.bg,
                            color: colors.fg,
                          }}
                          className="rounded-md px-2 py-0.5 text-[11px] font-semibold"
                        >
                          {ev.categoryLabel}
                        </span>
                        <span className="text-sm font-medium text-foreground">
                          {ev.pillTitle}
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {ev.entityCode} · {ev.badgeText}
                      </span>
                    </button>
                  );
                })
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
              (ev) => {
                const colors = PILL_HEX[ev.variant];
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => {
                      setDayOverflowIso(null);
                      setSelectedEvent(ev);
                    }}
                    style={{
                      backgroundColor: colors.bg,
                      color: colors.fg,
                      borderColor: colors.border,
                      borderLeftWidth: "3px",
                      borderLeftColor: colors.dot,
                    }}
                    className="w-full rounded-lg border px-3 py-2 text-left text-xs font-medium transition-opacity hover:opacity-85"
                  >
                    <div>{ev.pillTitle}</div>
                    <div className="text-[11px] opacity-85">{ev.subtitle}</div>
                  </button>
                );
              },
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
                  <span
                    style={{
                      backgroundColor: PILL_HEX[selectedEvent.variant].bg,
                      color: PILL_HEX[selectedEvent.variant].fg,
                    }}
                    className="rounded-md px-2 py-0.5 text-[11px] font-semibold"
                  >
                    {selectedEvent.categoryLabel}
                  </span>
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
                        <SelectItem value="emerald">
                          Emerald (Maintenance)
                        </SelectItem>
                        <SelectItem value="blue">
                          Blue (Rollout / Handover)
                        </SelectItem>
                        <SelectItem value="amber">Orange (Deadline)</SelectItem>
                        <SelectItem value="rose">
                          Red (Critical Window)
                        </SelectItem>
                        <SelectItem value="purple">
                          Purple (Audit / Review)
                        </SelectItem>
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
