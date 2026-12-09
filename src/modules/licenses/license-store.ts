"use client";

import { useSyncExternalStore } from "react";

import {
  downloadFormulaSafeCsv,
  downloadFormulaSafeXlsx,
} from "@/lib/export-tabular";
import { getTodayIsoDate } from "@/modules/itam/asset-store";
import {
  getAllocatedSeatsCount,
  getAvailableSeatsCount,
  getLicenseExpirationState,
  type LicenseCategory,
  type LicenseRecord,
  type LicenseSeatRecord,
  maskProductKey,
  MOCK_LICENSES,
} from "./mock-licenses";

export const LICENSES_STORAGE_KEY = "itsm_licenses_v1";

const listeners = new Set<() => void>();
let cachedRawJson: string | null = null;
let cachedLicenses: LicenseRecord[] = MOCK_LICENSES;

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function readSnapshot(): LicenseRecord[] {
  if (typeof window === "undefined") {
    return MOCK_LICENSES;
  }
  try {
    const raw = window.localStorage.getItem(LICENSES_STORAGE_KEY);
    if (raw === cachedRawJson) {
      return cachedLicenses;
    }
    cachedRawJson = raw;
    if (!raw) {
      cachedLicenses = MOCK_LICENSES;
      return cachedLicenses;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      cachedLicenses = parsed as LicenseRecord[];
      return cachedLicenses;
    }
    return MOCK_LICENSES;
  } catch {
    return MOCK_LICENSES;
  }
}

function writeSnapshot(next: LicenseRecord[]) {
  cachedLicenses = next;
  if (typeof window !== "undefined") {
    const serialized = JSON.stringify(next);
    cachedRawJson = serialized;
    try {
      window.localStorage.setItem(LICENSES_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota errors.
    }
  }
  notifyListeners();
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  function handleStorage(event: StorageEvent) {
    if (event.key === LICENSES_STORAGE_KEY) {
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

function getServerSnapshot(): LicenseRecord[] {
  return MOCK_LICENSES;
}

export function useLicenses(): LicenseRecord[] {
  return useSyncExternalStore(subscribe, readSnapshot, getServerSnapshot);
}

export function hydrateLicensesFromServer(
  serverItems: LicenseRecord[],
): void {
  const nextJson = JSON.stringify(serverItems);
  if (cachedRawJson === nextJson) return;
  writeSnapshot(serverItems);
}

export function useLicenseById(id: string): LicenseRecord | undefined {
  const items = useLicenses();
  return items.find((item) => item.id === id);
}

export function toLicenseSlug(code: string): string {
  return code
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function getLicenseCategoryCode(category: LicenseCategory): string {
  switch (category) {
    case "Productivity Suite":
      return "PRD";
    case "Operating System":
      return "OS";
    case "Design & CAD":
      return "CAD";
    case "Developer Tools":
      return "DEV";
    case "Security & Endpoint":
      return "SEC";
  }
}

export function getNextLicenseCode(
  items: LicenseRecord[],
  entityCode: string,
  catCode: string,
): string {
  const prefix = `${entityCode}-LIC-${catCode}-`;
  let maxSeq = 0;
  for (const item of items) {
    if (item.licenseCode.startsWith(prefix)) {
      const seq = Number.parseInt(item.licenseCode.slice(prefix.length), 10);
      if (Number.isFinite(seq) && seq > maxSeq) {
        maxSeq = seq;
      }
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
}

function resizeSeatArray(
  licenseId: string,
  existing: LicenseSeatRecord[],
  nextTotal: number,
): LicenseSeatRecord[] {
  const safeTotal = Math.max(1, nextTotal);
  const out: LicenseSeatRecord[] = [];
  for (let i = 0; i < safeTotal; i++) {
    const old = existing[i];
    if (old) {
      out.push({ ...old, seatNumber: i + 1 });
    } else {
      out.push({
        id: `${licenseId}-seat-${i + 1}`,
        seatNumber: i + 1,
        assignedType: null,
        assignedTargetId: null,
        assignedName: null,
        assignedMeta: null,
        assignedAt: null,
        notes: null,
      });
    }
  }
  return out;
}

export function createLicenseInStore(record: LicenseRecord): void {
  const current = readSnapshot();
  writeSnapshot([record, ...current]);
}

export function updateLicenseInStore(
  id: string,
  patch: {
    licenseCode: string;
    name: string;
    category: LicenseCategory;
    manufacturer: string;
    supplier: string;
    entityCode: LicenseRecord["entityCode"];
    entityName: string;
    productKey: string;
    totalSeats: number;
    licensedToName: string;
    licensedToEmail: string;
    purchaseDate: string;
    expirationDate: string | null;
    purchaseCostIdr: number;
    maintained: boolean;
    reassignable: boolean;
    notes: string | null;
  },
): void {
  const current = readSnapshot();
  writeSnapshot(
    current.map((item) =>
      item.id === id
        ? {
            ...item,
            ...patch,
            seats: resizeSeatArray(item.id, item.seats, patch.totalSeats),
          }
        : item,
    ),
  );
}

export function deleteLicenseInStore(id: string): void {
  const current = readSnapshot();
  writeSnapshot(current.filter((item) => item.id !== id));
}

export function allocateLicenseSeatInStore(
  licenseId: string,
  input: {
    seatId?: string;
    assignedType: "user" | "asset";
    assignedTargetId: string;
    assignedName: string;
    assignedMeta: string;
    notes: string;
  },
): { ok: boolean; error?: string } {
  const current = readSnapshot();
  const target = current.find((l) => l.id === licenseId);
  if (!target) {
    return { ok: false, error: "License pool not found." };
  }

  const openSeat = input.seatId
    ? target.seats.find((s) => s.id === input.seatId && s.assignedType === null)
    : target.seats.find((s) => s.assignedType === null);

  if (!openSeat) {
    return {
      ok: false,
      error: "No available seats remaining in this license pool.",
    };
  }

  const today = getTodayIsoDate();
  writeSnapshot(
    current.map((lic) => {
      if (lic.id !== licenseId) return lic;
      return {
        ...lic,
        seats: lic.seats.map((s) =>
          s.id === openSeat.id
            ? {
                ...s,
                assignedType: input.assignedType,
                assignedTargetId: input.assignedTargetId,
                assignedName: input.assignedName.trim(),
                assignedMeta: input.assignedMeta.trim(),
                assignedAt: today,
                notes:
                  input.notes.trim() ||
                  `Seat #${s.seatNumber} allocated to ${input.assignedName.trim()}.`,
              }
            : s,
        ),
      };
    }),
  );
  return { ok: true };
}

export function revokeLicenseSeatInStore(
  licenseId: string,
  seatId: string,
): { ok: boolean; error?: string } {
  const current = readSnapshot();
  const target = current.find((l) => l.id === licenseId);
  if (!target) {
    return { ok: false, error: "License pool not found." };
  }
  if (!target.reassignable) {
    return {
      ok: false,
      error: "This license is non-reassignable (OEM/hardware bound).",
    };
  }

  const today = getTodayIsoDate();
  writeSnapshot(
    current.map((lic) => {
      if (lic.id !== licenseId) return lic;
      return {
        ...lic,
        seats: lic.seats.map((s) =>
          s.id === seatId
            ? {
                ...s,
                previousAssigneeName: s.assignedName ?? s.previousAssigneeName ?? null,
                previousAssignedMeta: s.assignedMeta ?? s.previousAssignedMeta ?? null,
                previousAssignedAt: s.assignedAt ?? s.previousAssignedAt ?? null,
                assignedType: null,
                assignedTargetId: null,
                assignedName: null,
                assignedMeta: null,
                assignedAt: null,
                notes: s.assignedName
                  ? `Released from ${s.assignedName} on ${today}.`
                  : s.notes,
              }
            : s,
        ),
      };
    }),
  );
  return { ok: true };
}

export function renewLicenseOneYearInStore(licenseId: string): void {
  const current = readSnapshot();
  writeSnapshot(
    current.map((lic) => {
      if (lic.id !== licenseId) return lic;
      const base = lic.expirationDate ? new Date(lic.expirationDate) : new Date("2026-12-07");
      const next = new Date(
        Math.max(base.getTime(), new Date("2026-12-07").getTime()),
      );
      next.setFullYear(next.getFullYear() + 1);
      return {
        ...lic,
        expirationDate: next.toISOString().slice(0, 10),
        maintained: true,
      };
    }),
  );
}

export function resetLicensesStore(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(LICENSES_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  }
  cachedRawJson = null;
  cachedLicenses = MOCK_LICENSES;
  notifyListeners();
}

export function exportLicensesToCsv(
  items: LicenseRecord[],
  includeKeys = false,
): void {
  downloadFormulaSafeCsv(
    `licenses-seats-${getTodayIsoDate()}.csv`,
    [
      "License Code",
      "Software Name",
      "Category",
      "Entity Code",
      "Entity",
      "Total Seats",
      "Allocated Seats",
      "Available Seats",
      "Expiration Date",
      "Status",
      "Product Key",
      "Cost (IDR)",
    ],
    items.map((l) => [
      l.licenseCode,
      l.name,
      l.category,
      l.entityCode,
      l.entityName,
      l.totalSeats,
      getAllocatedSeatsCount(l),
      getAvailableSeatsCount(l),
      l.expirationDate ?? "Perpetual",
      getLicenseExpirationState(l.expirationDate),
      includeKeys ? l.productKey : maskProductKey(l.productKey),
      l.purchaseCostIdr,
    ]),
  );
}

export async function exportLicensesToXlsx(
  items: LicenseRecord[],
  includeKeys = false,
): Promise<void> {
  await downloadFormulaSafeXlsx(`licenses-seats-${getTodayIsoDate()}.xlsx`, {
    sheetName: "Licenses & Seats",
    columns: [
      { header: "License Code", isTextCode: true },
      { header: "Software Name" },
      { header: "Category" },
      { header: "Entity Code", isTextCode: true },
      { header: "Entity" },
      { header: "Total Seats", numFmt: "#,##0" },
      { header: "Allocated Seats", numFmt: "#,##0" },
      { header: "Available Seats", numFmt: "#,##0" },
      { header: "Expiration Date", isTextCode: true },
      { header: "Status" },
      { header: "Product Key", isTextCode: true },
      { header: "Cost (IDR)", numFmt: "#,##0" },
    ],
    rows: items.map((l) => [
      l.licenseCode,
      l.name,
      l.category,
      l.entityCode,
      l.entityName,
      l.totalSeats,
      getAllocatedSeatsCount(l),
      getAvailableSeatsCount(l),
      l.expirationDate ?? "Perpetual",
      getLicenseExpirationState(l.expirationDate),
      includeKeys ? l.productKey : maskProductKey(l.productKey),
      l.purchaseCostIdr,
    ]),
  });
}
