"use client";

import { useSyncExternalStore } from "react";
import {
  getItemDiscrepancyState,
  MOCK_STOCK_COUNTS,
  type StockCountItemRecord,
  type StockCountScopeType,
  type StockCountSessionRecord,
} from "./mock-stock-counts";

export const STOCK_COUNTS_STORAGE_KEY = "itsm_stock_counts_v1";

const LISTENERS = new Set<() => void>();
let cachedCounts: StockCountSessionRecord[] = MOCK_STOCK_COUNTS;
let hydrated = false;

function readStorage(): StockCountSessionRecord[] {
  if (typeof window === "undefined") return MOCK_STOCK_COUNTS;
  try {
    const raw = window.localStorage.getItem(STOCK_COUNTS_STORAGE_KEY);
    if (!raw) {
      cachedCounts = MOCK_STOCK_COUNTS;
      return cachedCounts;
    }
    const parsed = JSON.parse(raw) as StockCountSessionRecord[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      cachedCounts = MOCK_STOCK_COUNTS;
      return cachedCounts;
    }
    cachedCounts = parsed;
    return cachedCounts;
  } catch {
    cachedCounts = MOCK_STOCK_COUNTS;
    return cachedCounts;
  }
}

function writeStorage(next: StockCountSessionRecord[]) {
  cachedCounts = next;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STOCK_COUNTS_STORAGE_KEY, JSON.stringify(next));
  }
  LISTENERS.forEach((l) => l());
}

function subscribe(listener: () => void) {
  LISTENERS.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STOCK_COUNTS_STORAGE_KEY) {
      hydrated = false;
      cachedCounts = readStorage();
      LISTENERS.forEach((cb) => cb());
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    LISTENERS.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function getSnapshot(): StockCountSessionRecord[] {
  if (!hydrated && typeof window !== "undefined") {
    hydrated = true;
    cachedCounts = readStorage();
  }
  return cachedCounts;
}

function getServerSnapshot(): StockCountSessionRecord[] {
  return MOCK_STOCK_COUNTS;
}

export function useStockCounts(): StockCountSessionRecord[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function hydrateStockCountsFromServer(
  serverItems: StockCountSessionRecord[],
): void {
  if (hydrated && JSON.stringify(cachedCounts) === JSON.stringify(serverItems)) {
    return;
  }
  hydrated = true;
  writeStorage(serverItems);
}

export function computeOpnameSummary(session: StockCountSessionRecord): {
  totalItems: number;
  verifiedCount: number;
  matchedCount: number;
  discrepancyCount: number;
  pendingCount: number;
  completionPct: number;
} {
  const totalItems = session.items.length;
  let verifiedCount = 0;
  let matchedCount = 0;
  let discrepancyCount = 0;
  let pendingCount = 0;

  for (const item of session.items) {
    const check = getItemDiscrepancyState(item);
    if (check.state === "Pending") {
      pendingCount += 1;
    } else {
      verifiedCount += 1;
      if (check.state === "Matched") {
        matchedCount += 1;
      } else {
        discrepancyCount += 1;
      }
    }
  }

  const completionPct =
    totalItems > 0 ? Math.round((verifiedCount / totalItems) * 100) : 0;

  return {
    totalItems,
    verifiedCount,
    matchedCount,
    discrepancyCount,
    pendingCount,
    completionPct,
  };
}

export function createStockCountSessionInStore(input: {
  title: string;
  entityCode: "DB" | "ABC" | "DEF";
  locationName: string;
  scopeType: StockCountScopeType;
  auditorName: string;
  notes: string;
  items: StockCountItemRecord[];
}): StockCountSessionRecord {
  const current = getSnapshot();
  const seq = String(current.length + 1).padStart(4, "0");
  const nowStr = new Date().toISOString().slice(0, 16).replace("T", " ");
  const created: StockCountSessionRecord = {
    id: `opn-${Date.now()}`,
    countNumber: `OPN/${input.entityCode}/2612/${seq}`,
    title: input.title.trim(),
    entityCode: input.entityCode,
    locationName: input.locationName,
    scopeType: input.scopeType,
    statusCode: "IN_PROGRESS",
    auditorName: input.auditorName,
    startedAt: nowStr,
    completedAt: null,
    notes: input.notes.trim(),
    items: input.items,
  };
  writeStorage([created, ...current]);
  return created;
}

export function scanBarcodeInOpnameStore(
  sessionId: string,
  rawCode: string,
  actorName: string,
): { matched: boolean; item?: StockCountItemRecord; message: string } {
  const normalized = rawCode.trim().toLowerCase();
  if (!normalized) {
    return { matched: false, message: "Enter or scan an Asset Tag, Serial, or SKU." };
  }

  const current = getSnapshot();
  const session = current.find((s) => s.id === sessionId);
  if (!session) {
    return { matched: false, message: "Stock count session not found." };
  }
  if (session.statusCode !== "IN_PROGRESS") {
    return { matched: false, message: "Session is locked. Reopen to scan items." };
  }

  const targetItem = session.items.find(
    (item) =>
      item.code.toLowerCase() === normalized ||
      (item.secondaryCode && item.secondaryCode.toLowerCase() === normalized),
  );

  if (!targetItem) {
    return {
      matched: false,
      message: `Code "${rawCode.trim()}" is not in this opname checklist.`,
    };
  }

  const nowStr = new Date().toISOString().slice(0, 16).replace("T", " ");
  const nextQty =
    targetItem.itemType === "asset" ? 1 : targetItem.countedQty + 1;

  let updatedItem: StockCountItemRecord | undefined;
  writeStorage(
    current.map((s) => {
      if (s.id !== sessionId) return s;
      return {
        ...s,
        items: s.items.map((item) => {
          if (item.id !== targetItem.id) return item;
          updatedItem = {
            ...item,
            countedQty: nextQty,
            scannedAt: nowStr,
            verifiedBy: actorName,
          };
          return updatedItem;
        }),
      };
    }),
  );

  return {
    matched: true,
    item: updatedItem,
    message: `Verified ${targetItem.code} (${targetItem.name}) — Count: ${nextQty}/${targetItem.expectedQty}`,
  };
}

export function updateOpnameItemQtyInStore(
  sessionId: string,
  itemId: string,
  countedQty: number,
  actorName: string,
  notes?: string,
) {
  const current = getSnapshot();
  const nowStr = new Date().toISOString().slice(0, 16).replace("T", " ");
  writeStorage(
    current.map((s) => {
      if (s.id !== sessionId || s.statusCode !== "IN_PROGRESS") return s;
      return {
        ...s,
        items: s.items.map((item) => {
          if (item.id !== itemId) return item;
          return {
            ...item,
            countedQty: Math.max(0, countedQty),
            scannedAt: nowStr,
            verifiedBy: actorName,
            notes: notes !== undefined ? notes : item.notes,
          };
        }),
      };
    }),
  );
}

export function completeStockCountInStore(sessionId: string) {
  const current = getSnapshot();
  const nowStr = new Date().toISOString().slice(0, 16).replace("T", " ");
  writeStorage(
    current.map((s) =>
      s.id === sessionId
        ? { ...s, statusCode: "COMPLETED", completedAt: nowStr }
        : s,
    ),
  );
}

export function reopenStockCountInStore(sessionId: string) {
  const current = getSnapshot();
  writeStorage(
    current.map((s) =>
      s.id === sessionId
        ? { ...s, statusCode: "IN_PROGRESS", completedAt: null }
        : s,
    ),
  );
}

export function deleteStockCountInStore(sessionId: string) {
  const current = getSnapshot();
  writeStorage(current.filter((s) => s.id !== sessionId));
}

export function resetStockCountsStore() {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STOCK_COUNTS_STORAGE_KEY);
  }
  hydrated = true;
  writeStorage(MOCK_STOCK_COUNTS);
}
