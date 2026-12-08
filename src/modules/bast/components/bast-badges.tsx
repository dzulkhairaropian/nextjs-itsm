"use client";

import { ToneBadge } from "@/components/ds/tone-badge";
import {
  BAST_DOC_TYPE_META,
  type BastDocTypeCode,
  type BastStatusCode,
  type BastStatusDef,
} from "@/modules/bast/mock-bast";

const STATUS_ICON_MAP: Record<BastStatusCode, string> = {
  DRAFT: "file-edit",
  PENDING_SIG: "clock",
  SIGNED: "check-circle-2",
  REJECTED: "x-circle",
  VOID: "archive",
};

const DOC_TYPE_ICON_MAP: Record<BastDocTypeCode, string> = {
  HO: "user-check",
  LN: "calendar-clock",
  RT: "arrow-left-right",
  TR: "truck",
};

export function BastStatusBadge({ status }: { status: BastStatusDef }) {
  return (
    <ToneBadge
      label={status.label}
      tone={status.tone}
      icon={STATUS_ICON_MAP[status.code]}
    />
  );
}

export function BastTypeBadge({ docType }: { docType: BastDocTypeCode }) {
  const meta = BAST_DOC_TYPE_META[docType];
  return (
    <ToneBadge
      label={meta.label}
      tone={meta.tone}
      icon={DOC_TYPE_ICON_MAP[docType]}
    />
  );
}
