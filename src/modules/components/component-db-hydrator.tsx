"use client";

import { useEffect } from "react";
import { hydrateComponentsFromServer } from "@/modules/components/component-store";
import type { ComponentRecord } from "@/modules/components/mock-components";

export function ComponentDbHydrator({
  items,
}: {
  items: ComponentRecord[] | null;
}) {
  useEffect(() => {
    if (items !== null) {
      hydrateComponentsFromServer(items);
    }
  }, [items]);

  return null;
}
