"use client";

import { useSyncExternalStore } from "react";

import {
  downloadFormulaSafeCsv,
  downloadFormulaSafeXlsx,
} from "@/lib/export-tabular";
import { getTodayIsoDate } from "@/modules/itam/asset-store";
import type { AssetRecord } from "@/modules/itam/mock-assets";
import {
  type ComponentCategory,
  type ComponentInstallationRecord,
  type ComponentRecord,
  getComponentInstalledQty,
  getComponentRemainingQty,
  MOCK_COMPONENTS,
} from "./mock-components";

export const COMPONENTS_STORAGE_KEY = "itsm_components_v1";

const listeners = new Set<() => void>();
let cachedRawJson: string | null = null;
let cachedComponents: ComponentRecord[] = MOCK_COMPONENTS;

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function readSnapshot(): ComponentRecord[] {
  if (typeof window === "undefined") {
    return MOCK_COMPONENTS;
  }
  try {
    const raw = window.localStorage.getItem(COMPONENTS_STORAGE_KEY);
    if (raw === cachedRawJson) {
      return cachedComponents;
    }
    cachedRawJson = raw;
    if (!raw) {
      cachedComponents = MOCK_COMPONENTS;
      return cachedComponents;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      cachedComponents = parsed as ComponentRecord[];
      return cachedComponents;
    }
    return MOCK_COMPONENTS;
  } catch {
    return MOCK_COMPONENTS;
  }
}

function writeSnapshot(next: ComponentRecord[]) {
  cachedComponents = next;
  if (typeof window !== "undefined") {
    const serialized = JSON.stringify(next);
    cachedRawJson = serialized;
    try {
      window.localStorage.setItem(COMPONENTS_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota errors.
    }
  }
  notifyListeners();
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  function handleStorage(event: StorageEvent) {
    if (event.key === COMPONENTS_STORAGE_KEY) {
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

function getServerSnapshot(): ComponentRecord[] {
  return MOCK_COMPONENTS;
}

export function useComponents(): ComponentRecord[] {
  return useSyncExternalStore(subscribe, readSnapshot, getServerSnapshot);
}

export function hydrateComponentsFromServer(
  serverItems: ComponentRecord[],
): void {
  const nextJson = JSON.stringify(serverItems);
  if (cachedRawJson === nextJson) return;
  writeSnapshot(serverItems);
}

export function useComponentById(id: string): ComponentRecord | undefined {
  const items = useComponents();
  return items.find((item) => item.id === id);
}

export function toComponentSlug(code: string): string {
  return code
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function getComponentCategoryCode(category: ComponentCategory): string {
  switch (category) {
    case "Memory (RAM)":
      return "RAM";
    case "Storage (SSD/NVMe)":
      return "SSD";
    case "Battery & Power":
      return "BAT";
    case "Input & Display":
      return "KEY";
    case "Networking & Card":
      return "NIC";
  }
}

export function getNextComponentPartCode(
  items: ComponentRecord[],
  entityCode: string,
  catCode: string,
): string {
  const prefix = `${entityCode}-CMP-${catCode}-`;
  let maxSeq = 0;
  for (const item of items) {
    if (item.partCode.startsWith(prefix)) {
      const seq = Number.parseInt(item.partCode.slice(prefix.length), 10);
      if (Number.isFinite(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
}

export function createComponentInStore(record: ComponentRecord): void {
  const current = readSnapshot();
  writeSnapshot([record, ...current]);
}

export function updateComponentInStore(
  id: string,
  patch: {
    partCode: string;
    serialOrBatch: string;
    name: string;
    category: ComponentCategory;
    manufacturer: string;
    entityCode: ComponentRecord["entityCode"];
    entityName: string;
    locationName: string;
    qtyTotal: number;
    minAmt: number;
    purchaseCostIdr: number;
    purchaseDate: string;
    notes: string | null;
  },
): void {
  const current = readSnapshot();
  writeSnapshot(
    current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
  );
}

export function deleteComponentInStore(id: string): void {
  const current = readSnapshot();
  writeSnapshot(current.filter((item) => item.id !== id));
}

export function addComponentStockInStore(id: string, addQty: number): void {
  const current = readSnapshot();
  const safeAdd = Math.max(1, Math.round(addQty));
  writeSnapshot(
    current.map((item) =>
      item.id === id ? { ...item, qtyTotal: item.qtyTotal + safeAdd } : item,
    ),
  );
}

export function installComponentIntoAssetInStore(
  componentId: string,
  input: {
    asset: AssetRecord;
    quantity: number;
    notes: string;
  },
): { ok: boolean; error?: string } {
  const current = readSnapshot();
  const target = current.find((c) => c.id === componentId);
  if (!target) {
    return { ok: false, error: "Component record not found." };
  }
  const remaining = getComponentRemainingQty(target);
  const qty = Math.max(1, Math.round(input.quantity));
  if (qty > remaining) {
    return {
      ok: false,
      error: `Only ${remaining} spare unit(s) remaining in storage.`,
    };
  }

  const installation: ComponentInstallationRecord = {
    id: `inst-${Date.now()}`,
    assetId: input.asset.id,
    assetTag: input.asset.assetTag,
    deviceName: input.asset.deviceName,
    assetModel: `${input.asset.brand} ${input.asset.productName}`,
    quantity: qty,
    installedBy: "Admin Demo",
    installedAt: getTodayIsoDate(),
    notes:
      input.notes.trim() ||
      `Installed ${qty}x ${target.name} into ${input.asset.assetTag}.`,
  };

  writeSnapshot(
    current.map((item) =>
      item.id === componentId
        ? { ...item, installations: [installation, ...item.installations] }
        : item,
    ),
  );
  return { ok: true };
}

export function detachComponentInstallationInStore(
  componentId: string,
  installationId: string,
): void {
  const current = readSnapshot();
  const today = getTodayIsoDate();
  writeSnapshot(
    current.map((item) => {
      if (item.id !== componentId) return item;
      const targetInst = item.installations.find(
        (inst) => inst.id === installationId,
      );
      return {
        ...item,
        installations: item.installations.filter(
          (inst) => inst.id !== installationId,
        ),
        detachmentHistory: targetInst
          ? [
              { ...targetInst, detachedAt: today },
              ...(item.detachmentHistory ?? []),
            ]
          : item.detachmentHistory,
      };
    }),
  );
}

export function resetComponentsStore(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(COMPONENTS_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  }
  cachedRawJson = null;
  cachedComponents = MOCK_COMPONENTS;
  notifyListeners();
}

export function exportComponentsToCsv(items: ComponentRecord[]): void {
  downloadFormulaSafeCsv(
    `components-inventory-${getTodayIsoDate()}.csv`,
    [
      "Part Code",
      "Serial / Batch",
      "Component Name",
      "Category",
      "Manufacturer",
      "Entity Code",
      "Entity",
      "Location",
      "Total Qty",
      "Installed Qty",
      "Remaining Qty",
      "Min Alert",
      "Unit Cost (IDR)",
    ],
    items.map((c) => [
      c.partCode,
      c.serialOrBatch,
      c.name,
      c.category,
      c.manufacturer,
      c.entityCode,
      c.entityName,
      c.locationName,
      c.qtyTotal,
      getComponentInstalledQty(c),
      getComponentRemainingQty(c),
      c.minAmt,
      c.purchaseCostIdr,
    ]),
  );
}

export async function exportComponentsToXlsx(
  items: ComponentRecord[],
): Promise<void> {
  await downloadFormulaSafeXlsx(
    `components-inventory-${getTodayIsoDate()}.xlsx`,
    {
      sheetName: "Components",
      columns: [
        { header: "Part Code", isTextCode: true },
        { header: "Serial / Batch", isTextCode: true },
        { header: "Component Name" },
        { header: "Category" },
        { header: "Manufacturer" },
        { header: "Entity Code", isTextCode: true },
        { header: "Entity" },
        { header: "Location" },
        { header: "Total Qty", numFmt: "#,##0" },
        { header: "Installed Qty", numFmt: "#,##0" },
        { header: "Remaining Qty", numFmt: "#,##0" },
        { header: "Min Alert", numFmt: "#,##0" },
        { header: "Unit Cost (IDR)", numFmt: "#,##0" },
      ],
      rows: items.map((c) => [
        c.partCode,
        c.serialOrBatch,
        c.name,
        c.category,
        c.manufacturer,
        c.entityCode,
        c.entityName,
        c.locationName,
        c.qtyTotal,
        getComponentInstalledQty(c),
        getComponentRemainingQty(c),
        c.minAmt,
        c.purchaseCostIdr,
      ]),
    },
  );
}
