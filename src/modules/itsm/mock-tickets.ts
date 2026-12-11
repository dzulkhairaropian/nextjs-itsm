import type { StatusTone } from "@/lib/design-system";

export type TicketStatusCode =
  | "NEW"
  | "IN_PROGRESS"
  | "PENDING"
  | "RESOLVED"
  | "CLOSED";

export interface TicketStatusDef {
  code: TicketStatusCode;
  label: string;
  icon: string;
  tone: StatusTone;
  isInitial: boolean;
  isPaused: boolean;
  isResolved: boolean;
  isClosed: boolean;
  isTerminal: boolean;
}

export const TICKET_STATUS_MAP: Record<TicketStatusCode, TicketStatusDef> = {
  NEW: {
    code: "NEW",
    label: "New",
    icon: "sparkles",
    tone: "sky",
    isInitial: true,
    isPaused: false,
    isResolved: false,
    isClosed: false,
    isTerminal: false,
  },
  IN_PROGRESS: {
    code: "IN_PROGRESS",
    label: "In Progress",
    icon: "wrench",
    tone: "purple",
    isInitial: false,
    isPaused: false,
    isResolved: false,
    isClosed: false,
    isTerminal: false,
  },
  PENDING: {
    code: "PENDING",
    label: "Pending User",
    icon: "pause-circle",
    tone: "amber",
    isInitial: false,
    isPaused: true,
    isResolved: false,
    isClosed: false,
    isTerminal: false,
  },
  RESOLVED: {
    code: "RESOLVED",
    label: "Resolved",
    icon: "check-circle-2",
    tone: "emerald",
    isInitial: false,
    isPaused: false,
    isResolved: true,
    isClosed: false,
    isTerminal: false,
  },
  CLOSED: {
    code: "CLOSED",
    label: "Closed",
    icon: "lock",
    tone: "stone",
    isInitial: false,
    isPaused: false,
    isResolved: true,
    isClosed: true,
    isTerminal: true,
  },
};

export type TicketPriorityCode = "P1_CRIT" | "P2_HIGH" | "P3_MED" | "P4_LOW";

export interface TicketPriorityDef {
  code: TicketPriorityCode;
  name: string;
  icon: string;
  tone: StatusTone;
  ttoMinutes: number;
  ttrMinutes: number;
}

export const TICKET_PRIORITY_MAP: Record<
  TicketPriorityCode,
  TicketPriorityDef
> = {
  P1_CRIT: {
    code: "P1_CRIT",
    name: "Critical",
    icon: "flame",
    tone: "rose",
    ttoMinutes: 15,
    ttrMinutes: 240,
  },
  P2_HIGH: {
    code: "P2_HIGH",
    name: "High",
    icon: "arrow-up",
    tone: "amber",
    ttoMinutes: 30,
    ttrMinutes: 480,
  },
  P3_MED: {
    code: "P3_MED",
    name: "Medium",
    icon: "minus",
    tone: "sky",
    ttoMinutes: 60,
    ttrMinutes: 1440,
  },
  P4_LOW: {
    code: "P4_LOW",
    name: "Low",
    icon: "arrow-down",
    tone: "stone",
    ttoMinutes: 120,
    ttrMinutes: 2880,
  },
};

export type TicketTypeCode = "INCIDENT" | "SERVICE_REQUEST" | "CHANGE";

export const TICKET_TYPE_META: Record<
  TicketTypeCode,
  { code: TicketTypeCode; label: string; tone: StatusTone }
> = {
  INCIDENT: { code: "INCIDENT", label: "Incident", tone: "rose" },
  SERVICE_REQUEST: {
    code: "SERVICE_REQUEST",
    label: "Service Request",
    tone: "sky",
  },
  CHANGE: { code: "CHANGE", label: "Standard Change", tone: "purple" },
};

export const TICKET_CATEGORIES = [
  "Hardware & Peripherals",
  "Onboarding / Offboarding",
  "Software & Licensing",
  "Network & VPN",
  "Account & Access",
] as const;

export interface TicketActivityRecord {
  id: string;
  authorName: string;
  authorEmail: string;
  authorRole: "Technician" | "Requester" | "System";
  /**
   * SEC-07: Private internal technician notes are excluded from employee portal
   * and public audit summaries.
   */
  isPrivate: boolean;
  kind: "comment" | "status_change" | "handover_linked";
  body: string;
  createdAt: string;
}

export interface ServiceTicketRecord {
  id: string;
  ticketCode: string;
  subject: string;
  description: string;
  ticketType: TicketTypeCode;
  category: string;
  status: TicketStatusDef;
  priority: TicketPriorityDef;
  entityCode: "DB" | "ABC" | "DEF";
  entityName: string;
  departmentCode: string;
  departmentName: string;
  requesterName: string;
  requesterEmail: string;
  requesterEmpNo: string;
  assigneeName: string | null;
  assigneeEmail: string | null;
  linkedAssetId: string | null;
  linkedAssetTag: string | null;
  linkedAssetName: string | null;
  linkedhandoverId: string | null;
  linkedhandoverNumber: string | null;
  createdAtIso: string;
  firstResponseAtIso: string | null;
  resolvedAtIso: string | null;
  closedAtIso: string | null;
  slaPausedAtIso: string | null;
  totalPausedMinutes: number;
  activities: TicketActivityRecord[];
}

export interface TicketSlaSnapshot {
  ttoTargetMinutes: number;
  ttrTargetMinutes: number;
  ttoElapsedMinutes: number;
  ttrElapsedMinutes: number;
  ttoBreached: boolean;
  ttrBreached: boolean;
  ttrRemainingMinutes: number;
  slaState: "Paused" | "Breached" | "At Risk" | "On Track" | "Met";
  slaTone: StatusTone;
}

/**
 * Pure SLA calculator that pauses elapsed resolution time while a ticket sits
 * in a `status.isPaused` state (`PENDING`).
 */
export function computeTicketSla(
  ticket: ServiceTicketRecord,
  nowMs: number = Date.now(),
): TicketSlaSnapshot {
  const createdMs = Date.parse(ticket.createdAtIso);
  const effectiveNowMs = Number.isFinite(createdMs)
    ? Math.max(nowMs, createdMs)
    : nowMs;

  const ttoEndMs = ticket.firstResponseAtIso
    ? Date.parse(ticket.firstResponseAtIso)
    : effectiveNowMs;
  const ttoElapsedMinutes = Math.max(
    0,
    Math.round((ttoEndMs - createdMs) / 60_000),
  );
  const ttoBreached =
    !ticket.firstResponseAtIso && ttoElapsedMinutes > ticket.priority.ttoMinutes
      ? true
      : ttoElapsedMinutes > ticket.priority.ttoMinutes;

  const endMs = ticket.resolvedAtIso
    ? Date.parse(ticket.resolvedAtIso)
    : effectiveNowMs;
  const grossMinutes = Math.max(0, Math.round((endMs - createdMs) / 60_000));

  let activePauseMinutes = 0;
  if (ticket.status.isPaused && ticket.slaPausedAtIso && !ticket.resolvedAtIso) {
    const pauseStartMs = Date.parse(ticket.slaPausedAtIso);
    if (Number.isFinite(pauseStartMs)) {
      activePauseMinutes = Math.max(
        0,
        Math.round((effectiveNowMs - pauseStartMs) / 60_000),
      );
    }
  }

  const ttrElapsedMinutes = Math.max(
    0,
    grossMinutes - ticket.totalPausedMinutes - activePauseMinutes,
  );
  const ttrRemainingMinutes = ticket.priority.ttrMinutes - ttrElapsedMinutes;
  const ttrBreached = ttrRemainingMinutes < 0;

  let slaState: TicketSlaSnapshot["slaState"] = "On Track";
  let slaTone: StatusTone = "emerald";

  if (ticket.status.isResolved || ticket.status.isClosed) {
    slaState = ttrBreached || ttoBreached ? "Breached" : "Met";
    slaTone = slaState === "Met" ? "emerald" : "rose";
  } else if (ticket.status.isPaused) {
    slaState = "Paused";
    slaTone = "amber";
  } else if (ttrBreached || ttoBreached) {
    slaState = "Breached";
    slaTone = "rose";
  } else if (ttrRemainingMinutes <= Math.max(30, ticket.priority.ttrMinutes * 0.2)) {
    slaState = "At Risk";
    slaTone = "amber";
  }

  return {
    ttoTargetMinutes: ticket.priority.ttoMinutes,
    ttrTargetMinutes: ticket.priority.ttrMinutes,
    ttoElapsedMinutes,
    ttrElapsedMinutes,
    ttoBreached,
    ttrBreached,
    ttrRemainingMinutes,
    slaState,
    slaTone,
  };
}

export function formatDurationMinutes(minutes: number): string {
  const abs = Math.abs(Math.round(minutes));
  const sign = minutes < 0 ? "-" : "";
  if (abs < 60) return `${sign}${abs}m`;
  const hrs = Math.floor(abs / 60);
  const mins = abs % 60;
  if (hrs >= 24) {
    const days = Math.floor(hrs / 24);
    const remH = hrs % 24;
    return remH > 0 ? `${sign}${days}d ${remH}h` : `${sign}${days}d`;
  }
  return mins > 0 ? `${sign}${hrs}h ${mins}m` : `${sign}${hrs}h`;
}

export const MOCK_SERVICE_TICKETS: ServiceTicketRecord[] = [
  {
    id: "tkt-db-2612-0001",
    ticketCode: "TKT/DB/2612/0001",
    subject: "Onboarding Kit (FAT Dept)",
    description:
      "Provision corporate laptop, wireless mouse, and carrying sleeve for Finance & Tax new joiner Dina Kusuma, plus Microsoft 365 E3 seat.",
    ticketType: "SERVICE_REQUEST",
    category: "Onboarding / Offboarding",
    status: TICKET_STATUS_MAP.IN_PROGRESS,
    priority: TICKET_PRIORITY_MAP.P3_MED,
    entityCode: "DB",
    entityName: "PT Daya Buana",
    departmentCode: "FAT",
    departmentName: "Finance & Tax",
    requesterName: "Dina Kusuma",
    requesterEmail: "dina.kusuma@pt-db.local",
    requesterEmpNo: "EMP-DB-014",
    assigneeName: "Rafi Pratama",
    assigneeEmail: "rafi.pratama@pt-db.local",
    linkedAssetId: "db-nb-261207-007",
    linkedAssetTag: "DB/NB/261207/007",
    linkedAssetName: "Lenovo ThinkPad L14 Gen 4",
    linkedhandoverId: "handover-db-ho-2612-0001",
    linkedhandoverNumber: "HANDOVER/DB/HO/2612/0001",
    createdAtIso: "2026-12-07T02:00:00.000Z",
    firstResponseAtIso: "2026-12-07T02:18:00.000Z",
    resolvedAtIso: null,
    closedAtIso: null,
    slaPausedAtIso: null,
    totalPausedMinutes: 0,
    activities: [
      {
        id: "act-102",
        authorName: "Rafi Pratama",
        authorEmail: "rafi.pratama@pt-db.local",
        authorRole: "Technician",
        isPrivate: false,
        kind: "handover_linked",
        body: "Issued unified HANDOVER/DB/HO/2612/0001 (ThinkPad L14 + Wireless Mouse + Backpack). Waiting for employee digital signature.",
        createdAt: "2026-12-07 09:30",
      },
      {
        id: "act-101",
        authorName: "Rafi Pratama",
        authorEmail: "rafi.pratama@pt-db.local",
        authorRole: "Technician",
        isPrivate: true,
        kind: "comment",
        body: "Internal note: Enrolled Intune autopilot profile and verified BitLocker escrow key before handover.",
        createdAt: "2026-12-07 09:15",
      },
    ],
  },
  {
    id: "tkt-db-2612-0002",
    ticketCode: "TKT/DB/2612/0002",
    subject: "Intermittent Wi-Fi & docking USB-C drop on Nitro V15",
    description:
      "USB-C display output flickers when connected to conference room dock at Floor 2.",
    ticketType: "INCIDENT",
    category: "Hardware & Peripherals",
    status: TICKET_STATUS_MAP.PENDING,
    priority: TICKET_PRIORITY_MAP.P2_HIGH,
    entityCode: "DB",
    entityName: "PT Daya Buana",
    departmentCode: "TS",
    departmentName: "Technical Support",
    requesterName: "Bramasta",
    requesterEmail: "bramasta@pt-db.local",
    requesterEmpNo: "EMP-DB-021",
    assigneeName: "Rafi Pratama",
    assigneeEmail: "rafi.pratama@pt-db.local",
    linkedAssetId: "db-nb-240209-008",
    linkedAssetTag: "DB/NB/240209/008",
    linkedAssetName: "Acer Nitro V15",
    linkedhandoverId: null,
    linkedhandoverNumber: null,
    createdAtIso: "2026-12-07T04:00:00.000Z",
    firstResponseAtIso: "2026-12-07T04:12:00.000Z",
    resolvedAtIso: null,
    closedAtIso: null,
    slaPausedAtIso: "2026-12-07T05:00:00.000Z",
    totalPausedMinutes: 0,
    activities: [
      {
        id: "act-201",
        authorName: "Rafi Pratama",
        authorEmail: "rafi.pratama@pt-db.local",
        authorRole: "Technician",
        isPrivate: false,
        kind: "status_change",
        body: "Requested user to confirm whether flicker persists with the spare 100W USB-C cable. SLA clock paused while waiting for user.",
        createdAt: "2026-12-07 12:00",
      },
    ],
  },
  {
    id: "tkt-abc-2612-0001",
    ticketCode: "TKT/ABC/2612/0001",
    subject: "Core ERP SSO certificate renewal alert",
    description:
      "Production ERP SAML signing certificate expires within 48 hours at PT ABC Surabaya.",
    ticketType: "INCIDENT",
    category: "Account & Access",
    status: TICKET_STATUS_MAP.NEW,
    priority: TICKET_PRIORITY_MAP.P1_CRIT,
    entityCode: "ABC",
    entityName: "PT ABC",
    departmentCode: "IT",
    departmentName: "Information Technology",
    requesterName: "Nadia Permata",
    requesterEmail: "nadia@pt-abc.local",
    requesterEmpNo: "EMP-ABC-009",
    assigneeName: "Alex Pratama",
    assigneeEmail: "admin@group-a.local",
    linkedAssetId: "abc-nb-261102-003",
    linkedAssetTag: "ABC/NB/261102/003",
    linkedAssetName: "Dell Latitude 5440",
    linkedhandoverId: null,
    linkedhandoverNumber: null,
    createdAtIso: "2026-12-07T18:30:00.000Z",
    firstResponseAtIso: null,
    resolvedAtIso: null,
    closedAtIso: null,
    slaPausedAtIso: null,
    totalPausedMinutes: 0,
    activities: [
      {
        id: "act-301",
        authorName: "System SLA Engine",
        authorEmail: "system@group-a.local",
        authorRole: "System",
        isPrivate: true,
        kind: "comment",
        body: "Critical P1 SLA started: 15m TTO / 4h TTR.",
        createdAt: "2026-12-08 01:30",
      },
    ],
  },
  {
    id: "tkt-def-2612-0001",
    ticketCode: "TKT/DEF/2612/0001",
    subject: "Adobe Creative Cloud license seat reassignment",
    description:
      "Reclaim inactive Adobe CC seat and allocate to Marketing coordinator.",
    ticketType: "SERVICE_REQUEST",
    category: "Software & Licensing",
    status: TICKET_STATUS_MAP.RESOLVED,
    priority: TICKET_PRIORITY_MAP.P4_LOW,
    entityCode: "DEF",
    entityName: "PT DEF",
    departmentCode: "OPS",
    departmentName: "Operations",
    requesterName: "Rizky Mahendra",
    requesterEmail: "rizky@pt-def.local",
    requesterEmpNo: "EMP-DEF-004",
    assigneeName: "Alex Pratama",
    assigneeEmail: "admin@group-a.local",
    linkedAssetId: null,
    linkedAssetTag: null,
    linkedAssetName: null,
    linkedhandoverId: null,
    linkedhandoverNumber: null,
    createdAtIso: "2026-12-05T03:00:00.000Z",
    firstResponseAtIso: "2026-12-05T03:45:00.000Z",
    resolvedAtIso: "2026-12-05T06:20:00.000Z",
    closedAtIso: null,
    slaPausedAtIso: null,
    totalPausedMinutes: 0,
    activities: [
      {
        id: "act-401",
        authorName: "Alex Pratama",
        authorEmail: "admin@group-a.local",
        authorRole: "Technician",
        isPrivate: false,
        kind: "status_change",
        body: "Reallocated Adobe CC license seat and confirmed activation.",
        createdAt: "2026-12-05 13:20",
      },
    ],
  },
];
