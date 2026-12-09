"use client";

import { useSyncExternalStore } from "react";

import {
  downloadFormulaSafeCsv,
  downloadFormulaSafeXlsx,
} from "@/lib/export-tabular";
import { getTodayIsoDate } from "@/modules/itam/asset-store";
import {
  type ConsumableCategory,
  type ConsumableMovementRecord,
  type ConsumableRecord,
  type ConsumableUnit,
  MOCK_CONSUMABLES,
} from "./mock-consumables";

export const CONSUMABLES_STORAGE_KEY = "itsm_consumables_v1";

const listeners = new Set<() => void>();
let cachedRawJson: string | null = null;
let cachedConsumables: ConsumableRecord[] = MOCK_CONSUMABLES;

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function readSnapshot(): ConsumableRecord[] {
  if (typeof window === "undefined") {
    return MOCK_CONSUMABLES;
  }
  try {
    const raw = window.localStorage.getItem(CONSUMABLES_STORAGE_KEY);
    if (raw === cachedRawJson) {
      return cachedConsumables;
    }
    cachedRawJson = raw;
    if (!raw) {
      cachedConsumables = MOCK_CONSUMABLES;
      return cachedConsumables;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      cachedConsumables = parsed as ConsumableRecord[];
      return cachedConsumables;
    }
    return MOCK_CONSUMABLES;
  } catch {
    return MOCK_CONSUMABLES;
  }
}

function writeSnapshot(next: ConsumableRecord[]) {
  cachedConsumables = next;
  if (typeof window !== "undefined") {
    const serialized = JSON.stringify(next);
    cachedRawJson = serialized;
    try {
      window.localStorage.setItem(CONSUMABLES_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota errors.
    }
  }
  notifyListeners();
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  function handleStorage(event: StorageEvent) {
    if (event.key === CONSUMABLES_STORAGE_KEY) {
      cachedRawJson = null;
      callback();
    }
  }
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    listeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function getServerSnapshot(): ConsumableRecord[] {
  return MOCK_CONSUMABLES;
}

export function useConsumables(): ConsumableRecord[] {
  return useSyncExternalStore(subscribe, readSnapshot, getServerSnapshot);
}

export function hydrateConsumablesFromServer(
  serverItems: ConsumableRecord[],
): void {
  const nextJson = JSON.stringify(serverItems);
  if (cachedRawJson === nextJson) return;
  writeSnapshot(serverItems);
}

export function useConsumableById(id: string): ConsumableRecord | undefined {
  const items = useConsumables();
  return items.find((item) => item.id === id);
}

export function toConsumableSlug(sku: string): string {
  return sku
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function getCategorySkuPrefix(category: ConsumableCategory): string {
  switch (category) {
    case "Peripherals":
      return "MOU";
    case "Cables & Adapters":
      return "CAB";
    case "Printing & Toner":
      return "TON";
    case "Storage & Media":
      return "STO";
    case "Networking":
      return "NET";
  }
}

export function getNextConsumableSku(
  items: ConsumableRecord[],
  entityCode: string,
  categoryCode: string,
): string {
  const prefix = `${entityCode}-CON-${categoryCode}-`;
  let maxSeq = 0;
  for (const item of items) {
    if (item.sku.startsWith(prefix)) {
      const seq = Number.parseInt(item.sku.slice(prefix.length), 10);
      if (Number.isFinite(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
}

export function getNextConsumableBastNumber(
  items: ConsumableRecord[],
  entityCode: string,
): string {
  const yymm = getTodayIsoDate().replaceAll("-", "").slice(2, 6);
  const prefix = `BAST/${entityCode}/CON/${yymm}/`;
  let maxSeq = 0;
  for (const item of items) {
    for (const mov of item.movements) {
      if (mov.referenceNo && mov.referenceNo.startsWith(prefix)) {
        const seq = Number.parseInt(mov.referenceNo.slice(prefix.length), 10);
        if (Number.isFinite(seq) && seq > maxSeq) {
          maxSeq = seq;
        }
      }
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(4, "0")}`;
}

export function createConsumableInStore(record: ConsumableRecord): void {
  const current = readSnapshot();
  writeSnapshot([record, ...current]);
}

export function updateConsumableInStore(
  id: string,
  patch: {
    sku: string;
    itemCode: string;
    name: string;
    category: ConsumableCategory;
    manufacturer: string;
    entityCode: ConsumableRecord["entityCode"];
    entityName: string;
    locationName: string;
    unit: ConsumableUnit;
    minAmt: number;
    unitCostIdr: number;
    requestable: boolean;
    notes: string | null;
  },
): void {
  const current = readSnapshot();
  writeSnapshot(
    current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
  );
}

export function deleteConsumableInStore(id: string): void {
  const current = readSnapshot();
  writeSnapshot(current.filter((item) => item.id !== id));
}

export function restockConsumableInStore(
  id: string,
  input: {
    quantity: number;
    referenceNo: string;
    source: string;
    notes: string;
  },
): void {
  const current = readSnapshot();
  const today = getTodayIsoDate();
  const qtyAdd = Math.max(1, Math.round(input.quantity));

  writeSnapshot(
    current.map((item) => {
      if (item.id !== id) return item;
      const nextBalance = item.qtyAvailable + qtyAdd;
      const movement: ConsumableMovementRecord = {
        id: `mov-${Date.now()}`,
        type: "Restock",
        qtyDelta: qtyAdd,
        balanceAfter: nextBalance,
        referenceNo: input.referenceNo.trim() || `PO-${item.entityCode}-${today.replaceAll("-", "").slice(2, 6)}`,
        actor: "Admin Demo",
        recipientOrSource: input.source.trim() || "Approved Procurement Vendor",
        date: today,
        notes: input.notes.trim() || `Restocked +${qtyAdd} ${item.unit}.`,
      };
      return {
        ...item,
        qtyAvailable: nextBalance,
        lastRestockedAt: today,
        movements: [movement, ...item.movements],
      };
    }),
  );
}

export function issueConsumableInStore(
  id: string,
  input: {
    quantity: number;
    recipient: string;
    referenceNo: string;
    notes: string;
  },
): { ok: boolean; error?: string } {
  const current = readSnapshot();
  const target = current.find((item) => item.id === id);
  if (!target) {
    return { ok: false, error: "Consumable SKU not found." };
  }
  const qtyOut = Math.max(1, Math.round(input.quantity));
  if (qtyOut > target.qtyAvailable) {
    return {
      ok: false,
      error: `Insufficient stock (${target.qtyAvailable} ${target.unit} available).`,
    };
  }

  const today = getTodayIsoDate();
  writeSnapshot(
    current.map((item) => {
      if (item.id !== id) return item;
      const nextBalance = Math.max(0, item.qtyAvailable - qtyOut);
      const movement: ConsumableMovementRecord = {
        id: `mov-${Date.now()}`,
        type: "Issue / BAST",
        qtyDelta: -qtyOut,
        balanceAfter: nextBalance,
        referenceNo:
          input.referenceNo.trim() ||
          getNextConsumableBastNumber(current, item.entityCode),
        actor: "Admin Demo",
        recipientOrSource: input.recipient.trim() || "Employee Handover",
        date: today,
        notes:
          input.notes.trim() ||
          `Issued ${qtyOut} ${item.unit} via consumable BAST.`,
      };
      return {
        ...item,
        qtyAvailable: nextBalance,
        movements: [movement, ...item.movements],
      };
    }),
  );
  return { ok: true };
}

export function adjustConsumableStockInStore(
  id: string,
  input: {
    newQty: number;
    reason: string;
  },
): void {
  const current = readSnapshot();
  const today = getTodayIsoDate();
  const clamped = Math.max(0, Math.round(input.newQty));

  writeSnapshot(
    current.map((item) => {
      if (item.id !== id) return item;
      const delta = clamped - item.qtyAvailable;
      if (delta === 0) return item;
      const movement: ConsumableMovementRecord = {
        id: `mov-${Date.now()}`,
        type: "Adjustment",
        qtyDelta: delta,
        balanceAfter: clamped,
        referenceNo: `ADJ/${item.entityCode}/${today.replaceAll("-", "").slice(2, 8)}`,
        actor: "Admin Demo",
        recipientOrSource: item.locationName,
        date: today,
        notes:
          input.reason.trim() ||
          `Stock opname count adjustment (${delta > 0 ? `+${delta}` : delta} ${item.unit}).`,
      };
      return {
        ...item,
        qtyAvailable: clamped,
        movements: [movement, ...item.movements],
      };
    }),
  );
}

export function resetConsumablesStore(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(CONSUMABLES_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  }
  cachedRawJson = null;
  cachedConsumables = MOCK_CONSUMABLES;
  notifyListeners();
}

export function exportConsumablesToCsv(items: ConsumableRecord[]): void {
  downloadFormulaSafeCsv(
    `consumables-stock-${getTodayIsoDate()}.csv`,
    [
      "SKU",
      "Item Code",
      "Name",
      "Category",
      "Manufacturer",
      "Entity Code",
      "Entity",
      "Location",
      "Qty Available",
      "Min Alert",
      "Unit",
      "Unit Cost (IDR)",
      "Stock Value (IDR)",
      "Requestable",
      "Last Restocked",
    ],
    items.map((c) => [
      c.sku,
      c.itemCode,
      c.name,
      c.category,
      c.manufacturer,
      c.entityCode,
      c.entityName,
      c.locationName,
      c.qtyAvailable,
      c.minAmt,
      c.unit,
      c.unitCostIdr,
      c.qtyAvailable * c.unitCostIdr,
      c.requestable ? "Yes" : "No",
      c.lastRestockedAt,
    ]),
  );
}

export async function exportConsumablesToXlsx(
  items: ConsumableRecord[],
): Promise<void> {
  await downloadFormulaSafeXlsx(
    `consumables-stock-${getTodayIsoDate()}.xlsx`,
    {
      sheetName: "Consumables",
      columns: [
        { header: "SKU", isTextCode: true },
        { header: "Item Code", isTextCode: true },
        { header: "Name" },
        { header: "Category" },
        { header: "Manufacturer" },
        { header: "Entity Code", isTextCode: true },
        { header: "Entity" },
        { header: "Location" },
        { header: "Qty Available", numFmt: "#,##0" },
        { header: "Min Alert", numFmt: "#,##0" },
        { header: "Unit" },
        { header: "Unit Cost (IDR)", numFmt: "#,##0" },
        { header: "Stock Value (IDR)", numFmt: "#,##0" },
        { header: "Requestable" },
        { header: "Last Restocked", isTextCode: true },
      ],
      rows: items.map((c) => [
        c.sku,
        c.itemCode,
        c.name,
        c.category,
        c.manufacturer,
        c.entityCode,
        c.entityName,
        c.locationName,
        c.qtyAvailable,
        c.minAmt,
        c.unit,
        c.unitCostIdr,
        c.qtyAvailable * c.unitCostIdr,
        c.requestable ? "Yes" : "No",
        c.lastRestockedAt,
      ]),
    },
  );
}
