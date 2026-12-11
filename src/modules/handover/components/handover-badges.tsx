"use client";

import { ToneBadge } from "@/components/ds/tone-badge";
import {
  handover_DOC_TYPE_META,
  type handoverDocTypeCode,
  type handoverStatusCode,
  type handoverStatusDef,
} from "@/modules/HANDOVER/mock-handover";

const STATUS_ICON_MAP: Record<handoverStatusCode, string> = {
  DRAFT: "file-edit",
  PENDING_SIG: "clock",
  SIGNED: "check-circle-2",
  REJECTED: "x-circle",
  VOID: "archive",
};

const DOC_TYPE_ICON_MAP: Record<handoverDocTypeCode, string> = {
  HO: "user-check",
  LN: "calendar-clock",
  RT: "arrow-left-right",
  TR: "truck",
};

export function handoverStatusBadge({ status }: { status: handoverStatusDef }) {
  return (
    <ToneBadge
      label={status.label}
      tone={status.tone}
      icon={STATUS_ICON_MAP[status.code]}
    />
  );
}

export function handoverTypeBadge({ docType }: { docType: handoverDocTypeCode }) {
  const meta = handover_DOC_TYPE_META[docType];
  return (
    <ToneBadge
      label={meta.label}
      tone={meta.tone}
      icon={DOC_TYPE_ICON_MAP[docType]}
    />
  );
}
