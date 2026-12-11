"use client";

import { useSyncExternalStore } from "react";
import {
  deriveCategoryCode,
  EMPTY_MASTER_DATASET,
  type MasterDataset,
} from "./mock-master";

export const MASTER_STORAGE_KEY = "itsm_master_data_v2";

const EMPTY_LISTENERS = new Set<() => void>();
let cachedDataset: MasterDataset = EMPTY_MASTER_DATASET;
let hasHydrated = false;

function readFromStorage(): MasterDataset {
  if (typeof window === "undefined") {
    return EMPTY_MASTER_DATASET;
  }
  try {
    const raw = window.localStorage.getItem(MASTER_STORAGE_KEY);
    if (!raw) {
      cachedDataset = EMPTY_MASTER_DATASET;
      return cachedDataset;
    }
    const parsed = JSON.parse(raw) as Partial<MasterDataset>;
    cachedDataset = {
      entities: parsed.entities ?? EMPTY_MASTER_DATASET.entities,
      locations: parsed.locations ?? EMPTY_MASTER_DATASET.locations,
      departments: parsed.departments ?? EMPTY_MASTER_DATASET.departments,
      positions: parsed.positions ?? EMPTY_MASTER_DATASET.positions,
      assetDefinitions:
        parsed.assetDefinitions ?? EMPTY_MASTER_DATASET.assetDefinitions,
      productModels:
        parsed.productModels ?? EMPTY_MASTER_DATASET.productModels,
      categories: (
        parsed.categories ?? EMPTY_MASTER_DATASET.categories
      ).map((cat) => ({
        ...cat,
        code: cat.code || deriveCategoryCode(cat.name),
      })),
      brands: parsed.brands ?? EMPTY_MASTER_DATASET.brands,
      vendors: parsed.vendors ?? EMPTY_MASTER_DATASET.vendors,
      statusLabels: parsed.statusLabels ?? EMPTY_MASTER_DATASET.statusLabels,
      priorities: parsed.priorities ?? EMPTY_MASTER_DATASET.priorities,
      numberingRules:
        parsed.numberingRules ?? EMPTY_MASTER_DATASET.numberingRules,
      depreciationRules:
        parsed.depreciationRules ?? EMPTY_MASTER_DATASET.depreciationRules,
      customFieldsets:
        parsed.customFieldsets ?? EMPTY_MASTER_DATASET.customFieldsets,
    };
    return cachedDataset;
  } catch {
    cachedDataset = EMPTY_MASTER_DATASET;
    return cachedDataset;
  }
}

function writeToStorage(next: MasterDataset) {
  cachedDataset = next;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(MASTER_STORAGE_KEY, JSON.stringify(next));
  }
  EMPTY_LISTENERS.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  EMPTY_LISTENERS.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === MASTER_STORAGE_KEY) {
      hasHydrated = false;
      cachedDataset = readFromStorage();
      EMPTY_LISTENERS.forEach((cb) => cb());
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    EMPTY_LISTENERS.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function getSnapshot(): MasterDataset {
  if (!hasHydrated && typeof window !== "undefined") {
    hasHydrated = true;
    cachedDataset = readFromStorage();
  }
  return cachedDataset;
}

function getServerSnapshot(): MasterDataset {
  return EMPTY_MASTER_DATASET;
}

export function useMasterDataset(): MasterDataset {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function hydrateMasterFromServer(serverDataset: MasterDataset) {
  const nextJson = JSON.stringify(serverDataset);
  if (hasHydrated && JSON.stringify(cachedDataset) === nextJson) {
    return;
  }
  hasHydrated = true;
  writeToStorage(serverDataset);
}

export function updateMasterCollection<K extends keyof MasterDataset>(
  key: K,
  updater: (current: MasterDataset[K]) => MasterDataset[K],
) {
  const current = getSnapshot();
  writeToStorage({
    ...current,
    [key]: updater(current[key]),
  });
}

export function resetMasterStore() {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(MASTER_STORAGE_KEY);
  }
  hasHydrated = true;
  writeToStorage(EMPTY_MASTER_DATASET);
}

export function formatNumberingPreview(
  pattern: string,
  params: {
    entityCode: string;
    productCode: string;
    deptCode: string;
    catCode: string;
    handoverTypeCode: string;
    nextSeq: number;
  },
): string {
  const safe = (v: string) =>
    v
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "") || "XX";

  return pattern
    .replaceAll("{ENTITY_CODE}", safe(params.entityCode))
    .replaceAll("{PRODUCT_CODE}", safe(params.productCode))
    .replaceAll("{DEPT_CODE}", safe(params.deptCode))
    .replaceAll("{CAT}", safe(params.catCode))
    .replaceAll("{handover_TYPE_CODE}", safe(params.handoverTypeCode))
    .replaceAll("{YYMMDD}", "261207")
    .replaceAll("{YYMM}", "2612")
    .replace(/\{SEQ:(\d+)\}/g, (_, digits) =>
      String(Math.max(1, params.nextSeq)).padStart(Number(digits), "0"),
    );
}
