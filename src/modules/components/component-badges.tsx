"use client";

import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  CpuIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  COMPONENT_HEALTH_META,
  type ComponentRecord,
  type ComponentStockHealth,
  getComponentHealth,
} from "@/modules/components/mock-components";

const HEALTH_CLASS_MAP: Record<ComponentStockHealth, string> = {
  available:
    "border-(--status-emerald-border) bg-(--status-emerald-bg) text-(--status-emerald-fg)",
  low: "border-(--status-amber-border) bg-(--status-amber-bg) text-(--status-amber-fg)",
  depleted:
    "border-(--status-rose-border) bg-(--status-rose-bg) text-(--status-rose-fg)",
};

function HealthIcon({ health }: { health: ComponentStockHealth }) {
  if (health === "available") return <CheckCircle2Icon data-icon="inline-start" />;
  if (health === "low") return <AlertTriangleIcon data-icon="inline-start" />;
  return <CpuIcon data-icon="inline-start" />;
}

export function ComponentHealthBadge({ item }: { item: ComponentRecord }) {
  const health = getComponentHealth(item);
  return (
    <Badge
      variant="outline"
      className={cn("gap-1.5", HEALTH_CLASS_MAP[health])}
    >
      <HealthIcon health={health} />
      {COMPONENT_HEALTH_META[health].label}
    </Badge>
  );
}
