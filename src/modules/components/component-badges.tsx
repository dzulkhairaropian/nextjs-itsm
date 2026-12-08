"use client";

import { ToneBadge } from "@/components/ds/tone-badge";
import {
  COMPONENT_HEALTH_META,
  type ComponentRecord,
  type ComponentStockHealth,
  getComponentHealth,
} from "@/modules/components/mock-components";

const HEALTH_ICON_MAP: Record<ComponentStockHealth, string> = {
  available: "check-circle-2",
  low: "alert-triangle",
  depleted: "cpu",
};

export function ComponentHealthBadge({ item }: { item: ComponentRecord }) {
  const health = getComponentHealth(item);
  const meta = COMPONENT_HEALTH_META[health];
  return (
    <ToneBadge
      label={meta.label}
      tone={meta.tone}
      icon={HEALTH_ICON_MAP[health]}
    />
  );
}
