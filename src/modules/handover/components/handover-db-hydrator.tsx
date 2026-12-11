"use client";

import { useEffect } from "react";
import { hydratehandoversFromServer } from "@/modules/handover/handover-store";
import type { handoverDocumentRecord } from "@/modules/handover/mock-handover";

export function HandoverDbHydrator({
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
