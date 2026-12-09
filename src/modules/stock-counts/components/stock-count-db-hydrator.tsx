"use client";

import { useEffect } from "react";
import type { StockCountSessionRecord } from "@/modules/stock-counts/mock-stock-counts";
import { hydrateStockCountsFromServer } from "@/modules/stock-counts/stock-count-store";

export function StockCountDbHydrator({
  sessions,
}: {
  sessions: StockCountSessionRecord[] | null;
}) {
  useEffect(() => {
    if (sessions !== null) {
      hydrateStockCountsFromServer(sessions);
    }
  }, [sessions]);

  return null;
}
