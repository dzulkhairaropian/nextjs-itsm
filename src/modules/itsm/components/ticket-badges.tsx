"use client";

import { ToneBadge } from "@/components/ds/tone-badge";
import {
  formatDurationMinutes,
  TICKET_TYPE_META,
  type TicketPriorityDef,
  type TicketSlaSnapshot,
  type TicketStatusDef,
  type TicketTypeCode,
} from "@/modules/itsm/mock-tickets";

export function TicketStatusBadge({ status }: { status: TicketStatusDef }) {
  return (
    <ToneBadge
      label={status.label}
      tone={status.tone}
      icon={status.icon}
    />
  );
}

export function TicketPriorityBadge({
  priority,
}: {
  priority: TicketPriorityDef;
}) {
  return (
    <ToneBadge
      label={priority.name}
      tone={priority.tone}
      icon={priority.icon}
    />
  );
}

const TYPE_ICON_MAP: Record<TicketTypeCode, string> = {
  INCIDENT: "alert-triangle",
  SERVICE_REQUEST: "life-buoy",
  CHANGE: "refresh-cw",
};

export function TicketTypeBadge({
  ticketType,
}: {
  ticketType: TicketTypeCode;
}) {
  const meta = TICKET_TYPE_META[ticketType];
  return (
    <ToneBadge
      label={meta.label}
      tone={meta.tone}
      icon={TYPE_ICON_MAP[ticketType]}
    />
  );
}

const SLA_ICON_MAP: Record<TicketSlaSnapshot["slaState"], string> = {
  Paused: "pause-circle",
  Breached: "alert-octagon",
  "At Risk": "clock",
  "On Track": "clock",
  Met: "check-circle-2",
};

export function SlaHealthBadge({ sla }: { sla: TicketSlaSnapshot }) {
  const suffix =
    sla.slaState === "Paused"
      ? " (Clock Paused)"
      : sla.slaState === "Met"
        ? ` (${formatDurationMinutes(sla.ttrElapsedMinutes)})`
        : sla.ttrRemainingMinutes < 0
          ? ` (${formatDurationMinutes(sla.ttrRemainingMinutes)})`
          : ` (${formatDurationMinutes(sla.ttrRemainingMinutes)} left)`;

  return (
    <ToneBadge
      label={`${sla.slaState}${suffix}`}
      tone={sla.slaTone}
      icon={SLA_ICON_MAP[sla.slaState]}
    />
  );
}
