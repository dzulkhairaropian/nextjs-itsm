"use client";

import { useEffect } from "react";
import { hydrateBastsFromServer } from "@/modules/bast/bast-store";
import type { BastDocumentRecord } from "@/modules/bast/mock-bast";

export function BastDbHydrator({
  basts,
}: {
  basts: BastDocumentRecord[] | null;
}) {
  useEffect(() => {
    if (basts !== null) {
      hydrateBastsFromServer(basts);
    }
  }, [basts]);

  return null;
}
