"use client";

import { ToneBadge } from "@/components/ds/tone-badge";
import type { StatusTone } from "@/lib/design-system";
import {
  type ConsumableMovementType,
  getStockHealth,
  STOCK_HEALTH_META,
  type StockHealth,
} from "@/modules/consumables/mock-consumables";

const HEALTH_ICON_MAP: Record<StockHealth, string> = {
  healthy: "check-circle-2",
  low: "alert-triangle",
  out: "x-circle",
};

const MOVEMENT_BADGE_META: Record<
  ConsumableMovementType,
  { label: string; tone: StatusTone; icon: string }
> = {
  Restock: { label: "Restock", tone: "emerald", icon: "arrow-up" },
  "Issue / handover": { label: "Handover Issue", tone: "sky", icon: "arrow-down" },
  Adjustment: { label: "Adjustment", tone: "stone", icon: "check-circle-2" },
  Transfer: { label: "Transfer", tone: "purple", icon: "arrow-left-right" },
};

export function ConsumableHealthBadge({
  qtyAvailable,
  minAmt,
}: {
  qtyAvailable: number;
  minAmt: number;
}) {
  const health = getStockHealth(qtyAvailable, minAmt);
  const meta = STOCK_HEALTH_META[health];
  return (
    <ToneBadge
      label={meta.label}
      tone={meta.tone}
      icon={HEALTH_ICON_MAP[health]}
    />
  );
}

export function MovementTypeBadge({ type }: { type: ConsumableMovementType }) {
  const meta = MOVEMENT_BADGE_META[type];
  return <ToneBadge label={meta.label} tone={meta.tone} icon={meta.icon} />;
}
