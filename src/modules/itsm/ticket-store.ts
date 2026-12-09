"use client";

import { useSyncExternalStore } from "react";

import {
  downloadFormulaSafeCsv,
  downloadFormulaSafeXlsx,
} from "@/lib/export-tabular";
import {
  getFormattedTimestamp,
  getTodayIsoDate,
} from "@/modules/itam/asset-store";
import {
  computeTicketSla,
  MOCK_SERVICE_TICKETS,
  type ServiceTicketRecord,
  TICKET_PRIORITY_MAP,
  TICKET_STATUS_MAP,
  TICKET_TYPE_META,
  type TicketActivityRecord,
  type TicketPriorityCode,
  type TicketStatusCode,
  type TicketTypeCode,
} from "@/modules/itsm/mock-tickets";

export const TICKETS_STORAGE_KEY = "itsm_service_tickets_v1";

const listeners = new Set<() => void>();
let cachedRawJson: string | null = null;
let cachedTickets: ServiceTicketRecord[] = MOCK_SERVICE_TICKETS;

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function readSnapshot(): ServiceTicketRecord[] {
  if (typeof window === "undefined") {
    return MOCK_SERVICE_TICKETS;
  }
  try {
    const raw = window.localStorage.getItem(TICKETS_STORAGE_KEY);
    if (raw === cachedRawJson) {
      return cachedTickets;
    }
    if (!raw) {
      cachedRawJson = null;
      cachedTickets = MOCK_SERVICE_TICKETS;
      return cachedTickets;
    }
    const parsed = JSON.parse(raw) as ServiceTicketRecord[];
    if (Array.isArray(parsed)) {
      cachedRawJson = raw;
      cachedTickets = parsed;
      return cachedTickets;
    }
  } catch {
    // Fall back to default mock dataset on corrupted storage.
  }
  cachedRawJson = null;
  cachedTickets = MOCK_SERVICE_TICKETS;
  return cachedTickets;
}

function writeSnapshot(next: ServiceTicketRecord[]) {
  cachedTickets = next;
  if (typeof window !== "undefined") {
    try {
      const serialized = JSON.stringify(next);
      window.localStorage.setItem(TICKETS_STORAGE_KEY, serialized);
      cachedRawJson = serialized;
    } catch {
      cachedRawJson = null;
    }
  }
  notifyListeners();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === TICKETS_STORAGE_KEY) {
      cachedRawJson = null;
      notifyListeners();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function getServerSnapshot(): ServiceTicketRecord[] {
  return MOCK_SERVICE_TICKETS;
}

export function useTickets(): ServiceTicketRecord[] {
  return useSyncExternalStore(subscribe, readSnapshot, getServerSnapshot);
}

export function hydrateTicketsFromServer(serverTickets: ServiceTicketRecord[]) {
  const nextJson = JSON.stringify(serverTickets);
  if (cachedRawJson === nextJson) return;
  writeSnapshot(serverTickets);
}

export function getNextTicketCode(
  tickets: ServiceTicketRecord[],
  entityCode: "DB" | "ABC" | "DEF",
): string {
  const yymm = getTodayIsoDate().replaceAll("-", "").slice(2, 6);
  const prefix = `TKT/${entityCode}/${yymm}/`;
  let maxSeq = 0;
  for (const t of tickets) {
    if (t.ticketCode.startsWith(prefix)) {
      const tail = Number.parseInt(t.ticketCode.slice(prefix.length), 10);
      if (Number.isFinite(tail) && tail > maxSeq) maxSeq = tail;
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(4, "0")}`;
}

export interface CreateTicketInput {
  subject: string;
  description: string;
  ticketType: TicketTypeCode;
  category: string;
  priorityCode: TicketPriorityCode;
  entityCode: "DB" | "ABC" | "DEF";
  entityName: string;
  departmentCode: string;
  departmentName: string;
  requesterName: string;
  requesterEmail: string;
  requesterEmpNo: string;
  assigneeName?: string | null;
  assigneeEmail?: string | null;
  linkedAssetId?: string | null;
  linkedAssetTag?: string | null;
  linkedAssetName?: string | null;
}

export function createTicketPure(
  tickets: ServiceTicketRecord[],
  input: CreateTicketInput,
  nowIso: string,
  timestampLabel: string,
): { nextTickets: ServiceTicketRecord[]; created: ServiceTicketRecord } {
  const ticketCode = getNextTicketCode(tickets, input.entityCode);
  const id = ticketCode.toLowerCase().replaceAll("/", "-");
  const priority = TICKET_PRIORITY_MAP[input.priorityCode];

  const created: ServiceTicketRecord = {
    id,
    ticketCode,
    subject: input.subject.trim(),
    description: input.description.trim(),
    ticketType: input.ticketType,
    category: input.category,
    status: TICKET_STATUS_MAP.NEW,
    priority,
    entityCode: input.entityCode,
    entityName: input.entityName,
    departmentCode: input.departmentCode,
    departmentName: input.departmentName,
    requesterName: input.requesterName,
    requesterEmail: input.requesterEmail,
    requesterEmpNo: input.requesterEmpNo,
    assigneeName: input.assigneeName?.trim() || null,
    assigneeEmail: input.assigneeEmail?.trim() || null,
    linkedAssetId: input.linkedAssetId ?? null,
    linkedAssetTag: input.linkedAssetTag ?? null,
    linkedAssetName: input.linkedAssetName ?? null,
    linkedBastId: null,
    linkedBastNumber: null,
    createdAtIso: nowIso,
    firstResponseAtIso: null,
    resolvedAtIso: null,
    closedAtIso: null,
    slaPausedAtIso: null,
    totalPausedMinutes: 0,
    activities: [
      {
        id: `act-${Date.now()}`,
        authorName: input.requesterName,
        authorEmail: input.requesterEmail,
        authorRole: "Requester",
        isPrivate: false,
        kind: "comment",
        body: `Ticket opened (${priority.name} SLA: ${priority.ttoMinutes}m TTO / ${priority.ttrMinutes}m TTR).`,
        createdAt: timestampLabel,
      },
    ],
  };

  return {
    nextTickets: [created, ...tickets],
    created,
  };
}

export function createTicketInStore(
  input: CreateTicketInput,
): ServiceTicketRecord {
  const current = readSnapshot();
  const { nextTickets, created } = createTicketPure(
    current,
    input,
    new Date().toISOString(),
    getFormattedTimestamp(),
  );
  writeSnapshot(nextTickets);
  return created;
}

/**
 * Pure status + SLA pause/resume transition handler (unit-tested in Vitest).
 */
export function transitionTicketStatusPure(
  tickets: ServiceTicketRecord[],
  ticketId: string,
  nextStatusCode: TicketStatusCode,
  actor: {
    name: string;
    email: string;
    note?: string;
    nowIso: string;
    timestampLabel: string;
  },
):
  | { ok: true; nextTickets: ServiceTicketRecord[]; updated: ServiceTicketRecord }
  | { ok: false; error: string } {
  const target = tickets.find(
    (t) => t.id === ticketId || t.ticketCode === ticketId,
  );
  if (!target) {
    return { ok: false, error: "Ticket not found." };
  }

  const nextStatus = TICKET_STATUS_MAP[nextStatusCode];
  if (target.status.code === nextStatusCode) {
    return { ok: false, error: `Ticket is already ${nextStatus.label}.` };
  }

  let totalPausedMinutes = target.totalPausedMinutes;
  let slaPausedAtIso = target.slaPausedAtIso;

  // Leaving a paused status -> accumulate paused duration
  if (target.status.isPaused && !nextStatus.isPaused && target.slaPausedAtIso) {
    const startMs = Date.parse(target.slaPausedAtIso);
    const endMs = Date.parse(actor.nowIso);
    if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs) {
      totalPausedMinutes += Math.round((endMs - startMs) / 60_000);
    }
    slaPausedAtIso = null;
  }

  // Entering a paused status -> record pause timestamp
  if (!target.status.isPaused && nextStatus.isPaused) {
    slaPausedAtIso = actor.nowIso;
  }

  const firstResponseAtIso =
    target.firstResponseAtIso ??
    (!nextStatus.isInitial ? actor.nowIso : null);

  const resolvedAtIso =
    nextStatus.isResolved || nextStatus.isClosed
      ? target.resolvedAtIso ?? actor.nowIso
      : null;

  const closedAtIso = nextStatus.isClosed ? actor.nowIso : null;

  const pauseTag = nextStatus.isPaused
    ? " (SLA clock paused)"
    : target.status.isPaused
      ? " (SLA clock resumed)"
      : "";

  const activity: TicketActivityRecord = {
    id: `act-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    authorName: actor.name,
    authorEmail: actor.email,
    authorRole: "Technician",
    isPrivate: false,
    kind: "status_change",
    body:
      actor.note?.trim() ||
      `Status changed from ${target.status.label} to ${nextStatus.label}${pauseTag}.`,
    createdAt: actor.timestampLabel,
  };

  const updated: ServiceTicketRecord = {
    ...target,
    status: nextStatus,
    firstResponseAtIso,
    resolvedAtIso,
    closedAtIso,
    slaPausedAtIso,
    totalPausedMinutes,
    activities: [activity, ...target.activities],
  };

  return {
    ok: true,
    nextTickets: tickets.map((t) => (t.id === target.id ? updated : t)),
    updated,
  };
}

export function transitionTicketStatusInStore(
  ticketId: string,
  nextStatusCode: TicketStatusCode,
  actor: { name: string; email: string; note?: string },
): { ok: true; updated: ServiceTicketRecord } | { ok: false; error: string } {
  const current = readSnapshot();
  const res = transitionTicketStatusPure(current, ticketId, nextStatusCode, {
    ...actor,
    nowIso: new Date().toISOString(),
    timestampLabel: getFormattedTimestamp(),
  });
  if (!res.ok) return res;
  writeSnapshot(res.nextTickets);
  return { ok: true, updated: res.updated };
}

export function addTicketActivityInStore(
  ticketId: string,
  input: {
    authorName: string;
    authorEmail: string;
    authorRole: "Technician" | "Requester";
    isPrivate: boolean;
    body: string;
  },
): { ok: boolean; error?: string } {
  const body = input.body.trim();
  if (!body) {
    return { ok: false, error: "Comment cannot be empty." };
  }
  const current = readSnapshot();
  const target = current.find((t) => t.id === ticketId);
  if (!target) {
    return { ok: false, error: "Ticket not found." };
  }

  const nowIso = new Date().toISOString();
  const activity: TicketActivityRecord = {
    id: `act-${Date.now()}`,
    authorName: input.authorName,
    authorEmail: input.authorEmail,
    authorRole: input.authorRole,
    isPrivate: input.isPrivate,
    kind: "comment",
    body,
    createdAt: getFormattedTimestamp(),
  };

  writeSnapshot(
    current.map((t) =>
      t.id === target.id
        ? {
            ...t,
            firstResponseAtIso:
              t.firstResponseAtIso ??
              (input.authorRole === "Technician" && !input.isPrivate
                ? nowIso
                : null),
            activities: [activity, ...t.activities],
          }
        : t,
    ),
  );
  return { ok: true };
}

export function assignTicketInStore(
  ticketId: string,
  assignee: { name: string | null; email: string | null },
): void {
  const current = readSnapshot();
  const timestamp = getFormattedTimestamp();
  writeSnapshot(
    current.map((t) => {
      if (t.id !== ticketId) return t;
      const activity: TicketActivityRecord = {
        id: `act-${Date.now()}`,
        authorName: "IT Service Desk",
        authorEmail: "admin@group-a.local",
        authorRole: "System",
        isPrivate: true,
        kind: "status_change",
        body: assignee.name
          ? `Assigned ticket to ${assignee.name}.`
          : "Cleared ticket assignee.",
        createdAt: timestamp,
      };
      return {
        ...t,
        assigneeName: assignee.name,
        assigneeEmail: assignee.email,
        activities: [activity, ...t.activities],
      };
    }),
  );
}

export function linkBastToTicketInStore(
  ticketId: string,
  bastId: string,
  bastNumber: string,
): void {
  const current = readSnapshot();
  const nowIso = new Date().toISOString();
  const timestamp = getFormattedTimestamp();
  writeSnapshot(
    current.map((t) => {
      if (t.id !== ticketId) return t;
      const activity: TicketActivityRecord = {
        id: `act-${Date.now()}`,
        authorName: "IT Service Desk",
        authorEmail: "admin@group-a.local",
        authorRole: "Technician",
        isPrivate: false,
        kind: "bast_linked",
        body: `Linked official handover document ${bastNumber} to this ticket.`,
        createdAt: timestamp,
      };
      return {
        ...t,
        linkedBastId: bastId,
        linkedBastNumber: bastNumber,
        firstResponseAtIso: t.firstResponseAtIso ?? nowIso,
        activities: [activity, ...t.activities],
      };
    }),
  );
}

export function resetTicketsStore(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(TICKETS_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  }
  cachedRawJson = null;
  cachedTickets = MOCK_SERVICE_TICKETS;
  notifyListeners();
}

export function exportTicketsToCsv(tickets: ServiceTicketRecord[]): void {
  downloadFormulaSafeCsv(
    `service-tickets-${getTodayIsoDate()}.csv`,
    [
      "Ticket Code",
      "Type",
      "Priority",
      "Status",
      "SLA State",
      "Entity Code",
      "Dept Code",
      "Subject",
      "Category",
      "Requester",
      "Assignee",
      "Linked Asset",
      "Linked BAST",
      "Created At",
    ],
    tickets.map((t) => {
      const sla = computeTicketSla(t);
      return [
        t.ticketCode,
        TICKET_TYPE_META[t.ticketType].label,
        `${t.priority.code} (${t.priority.name})`,
        t.status.label,
        sla.slaState,
        t.entityCode,
        t.departmentCode,
        t.subject,
        t.category,
        t.requesterName,
        t.assigneeName ?? "Unassigned",
        t.linkedAssetTag ?? "-",
        t.linkedBastNumber ?? "-",
        t.createdAtIso.slice(0, 10),
      ];
    }),
  );
}

export async function exportTicketsToXlsx(
  tickets: ServiceTicketRecord[],
): Promise<void> {
  await downloadFormulaSafeXlsx(`service-tickets-${getTodayIsoDate()}.xlsx`, {
    sheetName: "Service Tickets",
    columns: [
      { header: "Ticket Code", isTextCode: true },
      { header: "Type" },
      { header: "Priority", isTextCode: true },
      { header: "Status" },
      { header: "SLA State" },
      { header: "Entity Code", isTextCode: true },
      { header: "Dept Code", isTextCode: true },
      { header: "Subject" },
      { header: "Category" },
      { header: "Requester" },
      { header: "Assignee" },
      { header: "Linked Asset", isTextCode: true },
      { header: "Linked BAST", isTextCode: true },
      { header: "TTR Elapsed (m)", numFmt: "#,##0" },
      { header: "TTR Target (m)", numFmt: "#,##0" },
      { header: "Created At", isTextCode: true },
    ],
    rows: tickets.map((t) => {
      const sla = computeTicketSla(t);
      return [
        t.ticketCode,
        TICKET_TYPE_META[t.ticketType].label,
        t.priority.code,
        t.status.label,
        sla.slaState,
        t.entityCode,
        t.departmentCode,
        t.subject,
        t.category,
        t.requesterName,
        t.assigneeName ?? "Unassigned",
        t.linkedAssetTag ?? "-",
        t.linkedBastNumber ?? "-",
        sla.ttrElapsedMinutes,
        sla.ttrTargetMinutes,
        t.createdAtIso.slice(0, 10),
      ];
    }),
  });
}
