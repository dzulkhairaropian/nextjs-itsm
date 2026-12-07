"use client";

import {
  AlertTriangleIcon,
  ArrowDownRightIcon,
  ArrowLeftRightIcon,
  ArrowUpRightIcon,
  CheckCircle2Icon,
  ClipboardCheckIcon,
  XCircleIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  type ConsumableMovementType,
  getStockHealth,
  STOCK_HEALTH_META,
  type StockHealth,
} from "@/modules/consumables/mock-consumables";

const HEALTH_CLASS_MAP: Record<StockHealth, string> = {
  healthy:
    "border-(--status-emerald-border) bg-(--status-emerald-bg) text-(--status-emerald-fg)",
  low: "border-(--status-amber-border) bg-(--status-amber-bg) text-(--status-amber-fg)",
  out: "border-(--status-rose-border) bg-(--status-rose-bg) text-(--status-rose-fg)",
};

function HealthPrefixIcon({ health }: { health: StockHealth }) {
  if (health === "healthy") return <CheckCircle2Icon data-icon="inline-start" />;
  if (health === "low") return <AlertTriangleIcon data-icon="inline-start" />;
  return <XCircleIcon data-icon="inline-start" />;
}

export function ConsumableHealthBadge({
  qtyAvailable,
  minAmt,
}: {
  qtyAvailable: number;
  minAmt: number;
}) {
  const health = getStockHealth(qtyAvailable, minAmt);
  return (
    <Badge
      variant="outline"
      className={cn("gap-1.5", HEALTH_CLASS_MAP[health])}
    >
      <HealthPrefixIcon health={health} />
      {STOCK_HEALTH_META[health].label}
    </Badge>
  );
}

const MOVEMENT_CLASS_MAP: Record<ConsumableMovementType, string> = {
  Restock:
    "border-(--status-emerald-border) bg-(--status-emerald-bg) text-(--status-emerald-fg)",
  "Issue / BAST":
    "border-(--status-sky-border) bg-(--status-sky-bg) text-(--status-sky-fg)",
  Adjustment:
    "border-(--status-stone-border) bg-(--status-stone-bg) text-(--status-stone-fg)",
  Transfer:
    "border-(--status-purple-border) bg-(--status-purple-bg) text-(--status-purple-fg)",
};

function MovementPrefixIcon({ type }: { type: ConsumableMovementType }) {
  switch (type) {
    case "Restock":
      return <ArrowUpRightIcon data-icon="inline-start" />;
    case "Issue / BAST":
      return <ArrowDownRightIcon data-icon="inline-start" />;
    case "Adjustment":
      return <ClipboardCheckIcon data-icon="inline-start" />;
    case "Transfer":
      return <ArrowLeftRightIcon data-icon="inline-start" />;
  }
}

export function MovementTypeBadge({ type }: { type: ConsumableMovementType }) {
  return (
    <Badge
      variant="outline"
      className={cn("gap-1.5", MOVEMENT_CLASS_MAP[type])}
    >
      <MovementPrefixIcon type={type} />
      {type}
    </Badge>
  );
}
