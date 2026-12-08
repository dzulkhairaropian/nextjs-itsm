"use client";

import { CodeChip } from "@/components/ds/code-chip";
import { ToneBadge } from "@/components/ds/tone-badge";
import type { AssetStatusDef } from "@/modules/itam/mock-assets";

const STATUS_ICON_MAP: Record<AssetStatusDef["code"], string> = {
  RTD: "check-circle-2",
  DEPLOYED: "user-check",
  REPAIR: "wrench",
  BROKEN: "alert-octagon",
  LOANER: "clock",
  DRAFT: "file-edit",
  FOR_SALE: "tag",
  DISPOSED: "archive",
};

export function WarrantyBadge({
  state,
}: {
  state: "Active" | "Expiring Soon" | "Expired";
}) {
  if (state === "Active") {
    return <ToneBadge label="Active" tone="emerald" icon="shield-check" />;
  }
  if (state === "Expiring Soon") {
    return <ToneBadge label="Expiring Soon" tone="amber" icon="shield-alert" />;
  }
  return <ToneBadge label="Expired" tone="rose" icon="shield-alert" />;
}

export function LifecycleReplaceBadge({ ageYears }: { ageYears: number }) {
  if (ageYears < 4) return null;
  return (
    <ToneBadge
      label={`Replace (${ageYears.toFixed(1)}y)`}
      tone="amber"
      icon="refresh-cw"
    />
  );
}

export function AssetStatusBadge({ status }: { status: AssetStatusDef }) {
  return (
    <ToneBadge
      label={status.label}
      tone={status.tone}
      icon={STATUS_ICON_MAP[status.code] ?? "archive"}
    />
  );
}

export function TicketPriorityBadge({
  priority,
}: {
  priority: "Critical" | "High" | "Medium" | "Low";
}) {
  const config = {
    Critical: { tone: "rose", icon: "flame" },
    High: { tone: "amber", icon: "arrow-up" },
    Medium: { tone: "sky", icon: "minus" },
    Low: { tone: "stone", icon: "arrow-down" },
  } as const;

  const { tone, icon } = config[priority];
  return <ToneBadge label={priority} tone={tone} icon={icon} />;
}

export function CodeTagBadge({
  code,
  copyable = true,
  className,
}: {
  code: string;
  copyable?: boolean;
  className?: string;
}) {
  return <CodeChip code={code} copyable={copyable} className={className} />;
}
