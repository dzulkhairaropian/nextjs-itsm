"use client";

import { useEffect } from "react";
import { hydrateConsumablesFromServer } from "@/modules/consumables/consumable-store";
import type { ConsumableRecord } from "@/modules/consumables/mock-consumables";

export function ConsumableDbHydrator({
  items,
}: {
  items: ConsumableRecord[] | null;
}) {
  useEffect(() => {
    if (items !== null) {
      hydrateConsumablesFromServer(items);
    }
  }, [items]);

  return null;
}
