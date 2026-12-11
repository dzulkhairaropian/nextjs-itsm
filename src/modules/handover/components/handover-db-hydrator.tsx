"use client";

import { useEffect } from "react";
import { hydratehandoversFromServer } from "@/modules/HANDOVER/handover-store";
import type { handoverDocumentRecord } from "@/modules/HANDOVER/mock-handover";

export function handoverDbHydrator({
  handovers,
}: {
  handovers: handoverDocumentRecord[] | null;
}) {
  useEffect(() => {
    if (handovers !== null) {
      hydratehandoversFromServer(handovers);
    }
  }, [handovers]);

  return null;
}
