"use client";

import { useSyncExternalStore } from "react";
import {
  deriveCategoryCode,
  INITIAL_MASTER_DATASET,
  type MasterDataset,
} from "./mock-master";

export const MASTER_STORAGE_KEY = "itsm_master_data_v1";

const EMPTY_LISTENERS = new Set<() => void>();
let cachedDataset: MasterDataset = INITIAL_MASTER_DATASET;
let hasHydrated = false;

function readFromStorage(): MasterDataset {
  if (typeof window === "undefined") {
    return INITIAL_MASTER_DATASET;
  }
  try {
    const raw = window.localStorage.getItem(MASTER_STORAGE_KEY);
    if (!raw) {
      cachedDataset = INITIAL_MASTER_DATASET;
      return cachedDataset;
    }
    const parsed = JSON.parse(raw) as Partial<MasterDataset>;
    cachedDataset = {
      entities: parsed.entities ?? INITIAL_MASTER_DATASET.entities,
      locations: parsed.locations ?? INITIAL_MASTER_DATASET.locations,
      departments: parsed.departments ?? INITIAL_MASTER_DATASET.departments,
      positions: parsed.positions ?? INITIAL_MASTER_DATASET.positions,
      assetDefinitions:
        parsed.assetDefinitions ?? INITIAL_MASTER_DATASET.assetDefinitions,
      productModels:
        parsed.productModels ?? INITIAL_MASTER_DATASET.productModels,
      categories: (
        parsed.categories ?? INITIAL_MASTER_DATASET.categories
      ).map((cat) => ({
        ...cat,
        code: cat.code || deriveCategoryCode(cat.name),
      })),
      brands: parsed.brands ?? INITIAL_MASTER_DATASET.brands,
      vendors: parsed.vendors ?? INITIAL_MASTER_DATASET.vendors,
      statusLabels: parsed.statusLabels ?? INITIAL_MASTER_DATASET.statusLabels,
      priorities: parsed.priorities ?? INITIAL_MASTER_DATASET.priorities,
      numberingRules:
        parsed.numberingRules ?? INITIAL_MASTER_DATASET.numberingRules,
      depreciationRules:
        parsed.depreciationRules ?? INITIAL_MASTER_DATASET.depreciationRules,
      customFieldsets:
        parsed.customFieldsets ?? INITIAL_MASTER_DATASET.customFieldsets,
    };
    return cachedDataset;
  } catch {
    cachedDataset = INITIAL_MASTER_DATASET;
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
  return INITIAL_MASTER_DATASET;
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
  writeToStorage(INITIAL_MASTER_DATASET);
}

export function formatNumberingPreview(
  pattern: string,
  params: {
    entityCode: string;
    productCode: string;
    deptCode: string;
    catCode: string;
    bastTypeCode: string;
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
    .replaceAll("{BAST_TYPE_CODE}", safe(params.bastTypeCode))
    .replaceAll("{YYMMDD}", "261207")
    .replaceAll("{YYMM}", "2612")
    .replace(/\{SEQ:(\d+)\}/g, (_, digits) =>
      String(Math.max(1, params.nextSeq)).padStart(Number(digits), "0"),
    );
}
