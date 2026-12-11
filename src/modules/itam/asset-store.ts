"use client";

import { useSyncExternalStore } from "react";

import {
  downloadFormulaSafeCsv,
  downloadFormulaSafeXlsx,
} from "@/lib/export-tabular";
import {
  ASSET_STATUS_MAP,
  type AssetAuditRecord,
  type AssetCustodyRecord,
  type AssetMaintenanceRecord,
  type AssetRecord,
  type AssetStatusDef,
  getPreviousAssetHolder,
} from "@/modules/itam/mock-assets";

export const ITAM_STORAGE_KEY = "itsm_itam_assets_v2";

const listeners = new Set<() => void>();
const EMPTY_ASSETS: AssetRecord[] = [];
let cachedRawJson: string | null = null;
let cachedAssets: AssetRecord[] = [];

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function readSnapshot(): AssetRecord[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(ITAM_STORAGE_KEY);
    if (raw === cachedRawJson) {
      return cachedAssets;
    }
    cachedRawJson = raw;
    if (!raw) {
      cachedAssets = [];
      return cachedAssets;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      cachedAssets = parsed as AssetRecord[];
      return cachedAssets;
    }
    return [];
  } catch {
    return [];
  }
}

function writeSnapshot(next: AssetRecord[]) {
  cachedAssets = next;
  if (typeof window !== "undefined") {
    const serialized = JSON.stringify(next);
    cachedRawJson = serialized;
    try {
      window.localStorage.setItem(ITAM_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota errors in restricted browsers.
    }
  }
  notifyListeners();
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  function handleStorage(event: StorageEvent) {
    if (event.key === ITAM_STORAGE_KEY) {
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

function getServerSnapshot(): AssetRecord[] {
  return EMPTY_ASSETS;
}

export function useAssets(): AssetRecord[] {
  return useSyncExternalStore(subscribe, readSnapshot, getServerSnapshot);
}

export function useAssetById(id: string): AssetRecord | undefined {
  const assets = useAssets();
  return assets.find((item) => item.id === id);
}

export function toAssetIdSlug(assetTag: string): string {
  return assetTag
    .trim()
    .toLowerCase()
    .replaceAll("/", "-")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function getTodayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getFormattedTimestamp(): string {
  const now = new Date();
  const date = now.toISOString().slice(0, 10);
  const time = now.toTimeString().slice(0, 5);
  return `${date} ${time}`;
}

export function getNextTagSequence(
  assets: AssetRecord[],
  entityCode: string,
  productCode: string,
  dateStamp: string,
): number {
  const prefix = `${entityCode}/${productCode}/${dateStamp}/`;
  let maxSeq = 0;
  for (const item of assets) {
    if (item.assetTag.startsWith(prefix)) {
      const suffix = Number.parseInt(item.assetTag.slice(prefix.length), 10);
      if (Number.isFinite(suffix) && suffix > maxSeq) {
        maxSeq = suffix;
      }
    }
  }
  return maxSeq + 1;
}

export function getNextDeviceSequence(
  assets: AssetRecord[],
  entityCode: string,
  productCode: string,
  deptCode: string,
): number {
  const prefix = `${entityCode}${productCode}${deptCode}-`;
  let maxSeq = 0;
  for (const item of assets) {
    if (item.deviceName.startsWith(prefix)) {
      const suffix = Number.parseInt(item.deviceName.slice(prefix.length), 10);
      if (Number.isFinite(suffix) && suffix > maxSeq) {
        maxSeq = suffix;
      }
    }
  }
  return maxSeq + 1;
}

export function getNexthandoverNumber(
  assets: AssetRecord[],
  entityCode: string,
  typeCode: "HO" | "RT",
): string {
  const yymm = getTodayIsoDate().replaceAll("-", "").slice(2, 6);
  const prefix = `HANDOVER/${entityCode}/${typeCode}/${yymm}/`;
  let maxSeq = 0;
  for (const asset of assets) {
    for (const event of asset.custodyHistory) {
      if (event.handoverNumber && event.handoverNumber.startsWith(prefix)) {
        const seq = Number.parseInt(
          event.handoverNumber.slice(prefix.length),
          10,
        );
        if (Number.isFinite(seq) && seq > maxSeq) {
          maxSeq = seq;
        }
      }
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(4, "0")}`;
}

export function createAssetsInStore(newAssets: AssetRecord[]): void {
  const current = readSnapshot();
  writeSnapshot([...newAssets, ...current]);
}

export function hydrateAssetsFromServer(records: AssetRecord[]): void {
  const nextJson = JSON.stringify(records);
  if (nextJson === cachedRawJson) return;
  writeSnapshot(records);
}

export type AssetEditPatch = {
  entityCode: AssetRecord["entityCode"];
  entityName: string;
  productCode: string;
  productName: string;
  brand: string;
  category: AssetRecord["category"];
  statusCode: AssetStatusDef["code"];
  serialNumber: string;
  assetTag: string;
  deviceName: string;
  departmentCode: string;
  departmentName: string;
  locationName: string;
  notes: string | null;
  purchaseDate: string;
  purchaseCostIdr: number;
  warrantyUntil: string;
  specs: AssetRecord["specs"];
};

export function updateAssetInStore(id: string, patch: AssetEditPatch): void {
  const current = readSnapshot();
  const nextStatus = ASSET_STATUS_MAP[patch.statusCode] ?? ASSET_STATUS_MAP.RTD;
  const auditEntry: AssetAuditRecord = {
    id: `AUD-${Date.now()}`,
    action: "Asset record updated",
    actor: "Admin Demo",
    timestamp: getFormattedTimestamp(),
    detail: `Updated metadata, placement (${patch.locationName}), and hardware specifications.`,
  };

  writeSnapshot(
    current.map((asset) => {
      if (asset.id !== id) return asset;
      return {
        ...asset,
        entityCode: patch.entityCode,
        entityName: patch.entityName,
        productCode: patch.productCode,
        productName: patch.productName,
        brand: patch.brand,
        category: patch.category,
        status: nextStatus,
        serialNumber: patch.serialNumber,
        assetTag: patch.assetTag,
        deviceName: patch.deviceName,
        departmentCode: patch.departmentCode,
        departmentName: patch.departmentName,
        locationName: patch.locationName,
        notes: patch.notes,
        purchaseDate: patch.purchaseDate,
        purchaseCostIdr: patch.purchaseCostIdr,
        warrantyUntil: patch.warrantyUntil,
        specs: patch.specs,
        auditTrail: [auditEntry, ...asset.auditTrail],
      };
    }),
  );
}

export function deleteAssetInStore(id: string): void {
  const current = readSnapshot();
  writeSnapshot(current.filter((asset) => asset.id !== id));
}

export function checkoutAssetInStore(
  id: string,
  input: {
    assignedUser: string;
    assignedEmail: string;
    departmentCode: string;
    departmentName: string;
    locationName: string;
    handoverNumber: string;
    notes: string;
    nextDeviceName?: string | null;
    supervisorName?: string | null;
    checkoutDate?: string;
    expectedReturnDate?: string | null;
    bundledSummary?: string | null;
  },
): void {
  const current = readSnapshot();
  const today = input.checkoutDate?.trim() || getTodayIsoDate();
  const timestamp = getFormattedTimestamp();
  const isTemporaryLoan = Boolean(input.expectedReturnDate?.trim());
  const nextStatus = isTemporaryLoan
    ? ASSET_STATUS_MAP.LOANER
    : ASSET_STATUS_MAP.DEPLOYED;

  const extraMeta: string[] = [];
  if (input.supervisorName?.trim()) {
    extraMeta.push(`Supervisor: ${input.supervisorName.trim()}`);
  }
  if (input.expectedReturnDate?.trim()) {
    extraMeta.push(`Expected return: ${input.expectedReturnDate.trim()}`);
  }
  if (input.bundledSummary?.trim()) {
    extraMeta.push(`Bundled supplies: ${input.bundledSummary.trim()}`);
  }
  const baseNotes =
    input.notes.trim() || "Handed over via handover checkout flow.";
  const combinedNotes = extraMeta.length
    ? `${baseNotes} (${extraMeta.join(" · ")})`
    : baseNotes;

  writeSnapshot(
    current.map((asset) => {
      if (asset.id !== id) return asset;
      const custodyEvent: AssetCustodyRecord = {
        id: `CUS-${Date.now()}`,
        eventType: "Handover",
        handoverNumber: input.handoverNumber,
        actor: "Admin Demo",
        target: `${input.assignedUser} (${input.departmentCode})`,
        date: today,
        notes: combinedNotes,
      };
      const auditEvent: AssetAuditRecord = {
        id: `AUD-${Date.now()}`,
        action: isTemporaryLoan
          ? "Temporary loan & handover issued"
          : "Checkout & handover issued",
        actor: "Admin Demo",
        timestamp,
        detail: `Assigned to ${input.assignedUser} at ${input.locationName} (${input.handoverNumber}).`,
      };
      return {
        ...asset,
        status: nextStatus,
        deviceName: input.nextDeviceName?.trim() || asset.deviceName,
        assignedUser: input.assignedUser,
        assignedEmail: input.assignedEmail,
        departmentCode: input.departmentCode,
        departmentName: input.departmentName,
        locationName: input.locationName,
        custodyHistory: [custodyEvent, ...asset.custodyHistory],
        auditTrail: [auditEvent, ...asset.auditTrail],
      };
    }),
  );
}

export function checkinAssetInStore(
  id: string,
  input: {
    returnLocation: string;
    nextStatusCode: "RTD" | "REPAIR" | "BROKEN";
    notes: string;
    returnDepartmentCode?: string;
    returnDepartmentName?: string;
    checkinDate?: string;
    handoverNumber?: string;
    maintenanceTicket?: {
      type: string;
      vendor: string;
      costIdr: number;
      summary: string;
    } | null;
  },
): string {
  const current = readSnapshot();
  const today = input.checkinDate?.trim() || getTodayIsoDate();
  const timestamp = getFormattedTimestamp();
  const nextStatus = ASSET_STATUS_MAP[input.nextStatusCode];
  let issuedhandover = "";

  writeSnapshot(
    current.map((asset) => {
      if (asset.id !== id) return asset;
      const previousHolder = asset.assignedUser ?? "Previous Holder";
      const handoverNumber =
        input.handoverNumber?.trim() ||
        getNexthandoverNumber(current, asset.entityCode, "RT");
      issuedhandover = handoverNumber;

      const custodyEvent: AssetCustodyRecord = {
        id: `CUS-${Date.now()}`,
        eventType: "Return",
        handoverNumber,
        actor: "Admin Demo",
        target: `${input.returnLocation} (from ${previousHolder})`,
        date: today,
        notes:
          input.notes.trim() ||
          `Returned to ${input.returnLocation} (${nextStatus.label}).`,
      };
      const auditEvent: AssetAuditRecord = {
        id: `AUD-${Date.now()}`,
        action: "Asset checked in",
        actor: "Admin Demo",
        timestamp,
        detail: `Returned by ${previousHolder} to ${input.returnLocation} (${handoverNumber}); status set to ${nextStatus.label}.`,
      };
      const nextMaint = input.maintenanceTicket
        ? [
            {
              id: `MNT-${Date.now()}`,
              type: input.maintenanceTicket.type,
              vendor: input.maintenanceTicket.vendor,
              costIdr: input.maintenanceTicket.costIdr,
              date: today,
              summary: input.maintenanceTicket.summary,
            },
            ...asset.maintenanceHistory,
          ]
        : asset.maintenanceHistory;

      return {
        ...asset,
        status: nextStatus,
        assignedUser: null,
        assignedEmail: null,
        departmentCode: input.returnDepartmentCode || asset.departmentCode,
        departmentName: input.returnDepartmentName || asset.departmentName,
        locationName: input.returnLocation,
        custodyHistory: [custodyEvent, ...asset.custodyHistory],
        maintenanceHistory: nextMaint,
        auditTrail: [auditEvent, ...asset.auditTrail],
      };
    }),
  );

  return issuedhandover;
}

export function addMaintenanceLogInStore(
  id: string,
  input: {
    type: string;
    vendor: string;
    costIdr: number;
    date: string;
    summary: string;
    setInRepair: boolean;
  },
): void {
  const current = readSnapshot();
  const timestamp = getFormattedTimestamp();

  writeSnapshot(
    current.map((asset) => {
      if (asset.id !== id) return asset;
      const maintRecord: AssetMaintenanceRecord = {
        id: `MNT-${Date.now()}`,
        type: input.type,
        vendor: input.vendor,
        costIdr: input.costIdr,
        date: input.date,
        summary: input.summary,
      };
      const auditEvent: AssetAuditRecord = {
        id: `AUD-${Date.now()}`,
        action: "Maintenance logged",
        actor: "Admin Demo",
        timestamp,
        detail: `${input.type} via ${input.vendor} (${input.costIdr.toLocaleString("id-ID")} IDR).`,
      };
      return {
        ...asset,
        status: input.setInRepair ? ASSET_STATUS_MAP.REPAIR : asset.status,
        maintenanceHistory: [maintRecord, ...asset.maintenanceHistory],
        auditTrail: [auditEvent, ...asset.auditTrail],
      };
    }),
  );
}

export function markAssetAuditedInStore(id: string, notes?: string): void {
  const current = readSnapshot();
  const today = getTodayIsoDate();
  const timestamp = getFormattedTimestamp();

  writeSnapshot(
    current.map((asset) => {
      if (asset.id !== id) return asset;
      const custodyEvent: AssetCustodyRecord = {
        id: `CUS-${Date.now()}`,
        eventType: "Audit",
        handoverNumber: null,
        actor: "Admin Demo",
        target: asset.locationName,
        date: today,
        notes:
          notes?.trim() || "Physical QR verification completed without discrepancy.",
      };
      const auditEvent: AssetAuditRecord = {
        id: `AUD-${Date.now()}`,
        action: "Physical audit verified",
        actor: "Admin Demo",
        timestamp,
        detail: `Asset confirmed at ${asset.locationName} on ${today}.`,
      };
      return {
        ...asset,
        lastAuditAt: today,
        custodyHistory: [custodyEvent, ...asset.custodyHistory],
        auditTrail: [auditEvent, ...asset.auditTrail],
      };
    }),
  );
}

export function retireAssetInStore(id: string, reason?: string): void {
  const current = readSnapshot();
  const today = getTodayIsoDate();
  const timestamp = getFormattedTimestamp();

  writeSnapshot(
    current.map((asset) => {
      if (asset.id !== id) return asset;
      const previousHolder = asset.assignedUser;
      const nextCustody: AssetCustodyRecord[] = previousHolder
        ? [
            {
              id: `CUS-${Date.now()}`,
              eventType: "Return",
              handoverNumber: null,
              actor: "Admin Demo",
              target: `${asset.locationName} (from ${previousHolder})`,
              date: today,
              notes:
                reason?.trim() ||
                "Decommissioned from previous holder into retirement storage.",
            },
            ...asset.custodyHistory,
          ]
        : asset.custodyHistory;
      const auditEvent: AssetAuditRecord = {
        id: `AUD-${Date.now()}`,
        action: "Asset marked retired",
        actor: "Admin Demo",
        timestamp,
        detail:
          reason?.trim() ||
          `Scheduled end-of-life retirement from Replacements Planner.`,
      };
      return {
        ...asset,
        status: ASSET_STATUS_MAP.DISPOSED,
        assignedUser: null,
        assignedEmail: null,
        custodyHistory: nextCustody,
        auditTrail: [auditEvent, ...asset.auditTrail],
      };
    }),
  );
}

export type TransferScope = "Location Move" | "Department Reallocation" | "Inter-Entity Transfer";
export type TransferStatus = "In Transit" | "Pending Approval" | "Completed" | "Cancelled";

export type AssetTransferRecord = {
  id: string;
  transferNumber: string;
  assetId: string;
  assetTag: string;
  assetModel: string;
  scope: TransferScope;
  fromEntityCode: AssetRecord["entityCode"];
  fromDepartmentCode: string;
  fromLocation: string;
  toEntityCode: AssetRecord["entityCode"];
  toEntityName: string;
  toDepartmentCode: string;
  toDepartmentName: string;
  toLocation: string;
  carrierOrPic: string;
  reason: string;
  requestedBy: string;
  requestedAt: string;
  completedAt: string | null;
  status: TransferStatus;
  estimatedValueIdr: number;
};

export const ITAM_TRANSFERS_STORAGE_KEY = "itsm_itam_transfers_v2";

const INITIAL_TRANSFERS: AssetTransferRecord[] = [
  {
    id: "trf-1",
    transferNumber: "TRF/DB/2612/0012",
    assetId: "db-nb-240209-008",
    assetTag: "DB/NB/240209/008",
    assetModel: "Lenovo ThinkPad E14 Gen 5",
    scope: "Location Move",
    fromEntityCode: "DB",
    fromDepartmentCode: "IT",
    fromLocation: "Jakarta HQ - Floor 2",
    toEntityCode: "DB",
    toEntityName: "PT Daya Buana",
    toDepartmentCode: "IT",
    toDepartmentName: "Information Technology",
    toLocation: "IT Storage Room A",
    carrierOrPic: "Internal IT Courier (Hendra)",
    reason: "Staged back into central Jakarta IT storage prior to onboarding.",
    requestedBy: "Admin Demo",
    requestedAt: "2026-12-06",
    completedAt: "2026-12-06",
    status: "Completed",
    estimatedValueIdr: 15900000,
  },
  {
    id: "trf-2",
    transferNumber: "TRF/DB/2612/0013",
    assetId: "db-nb-220401-004",
    assetTag: "DB/NB/220401/004",
    assetModel: "Dell Latitude 5420",
    scope: "Department Reallocation",
    fromEntityCode: "DB",
    fromDepartmentCode: "TS",
    fromLocation: "Jakarta HQ - Floor 2",
    toEntityCode: "DB",
    toEntityName: "PT Daya Buana",
    toDepartmentCode: "FAT",
    toDepartmentName: "Finance, Accounting & Tax",
    toLocation: "Jakarta HQ - Floor 4",
    carrierOrPic: "IT Service Desk",
    reason: "Reallocate post-repair standby unit to Finance quarterly close pool.",
    requestedBy: "Rafi Pratama",
    requestedAt: "2026-12-07",
    completedAt: null,
    status: "In Transit",
    estimatedValueIdr: 16400000,
  },
  {
    id: "trf-3",
    transferNumber: "TRF/ABC/2612/0004",
    assetId: "abc-mon-261202-001",
    assetTag: "ABC/MON/261202/001",
    assetModel: "Dell P2422H 24-inch IPS",
    scope: "Inter-Entity Transfer",
    fromEntityCode: "ABC",
    fromDepartmentCode: "SLS",
    fromLocation: "PT ABC - Floor 7",
    toEntityCode: "DB",
    toEntityName: "PT Daya Buana",
    toDepartmentCode: "IT",
    toDepartmentName: "Information Technology",
    toLocation: "Surabaya Plant - Server Desk",
    carrierOrPic: "JNE Trucking (AWB-994120)",
    reason: "Spare dual-monitor setup requested by Surabaya control desk.",
    requestedBy: "Nadia Putri",
    requestedAt: "2026-12-07",
    completedAt: null,
    status: "Pending Approval",
    estimatedValueIdr: 3250000,
  },
];

const transferListeners = new Set<() => void>();
let cachedTransfersRaw: string | null = null;
let cachedTransfers: AssetTransferRecord[] = INITIAL_TRANSFERS;

function notifyTransferListeners() {
  for (const listener of transferListeners) {
    listener();
  }
}

function readTransferSnapshot(): AssetTransferRecord[] {
  if (typeof window === "undefined") {
    return INITIAL_TRANSFERS;
  }
  try {
    const raw = window.localStorage.getItem(ITAM_TRANSFERS_STORAGE_KEY);
    if (raw === cachedTransfersRaw) {
      return cachedTransfers;
    }
    cachedTransfersRaw = raw;
    if (!raw) {
      cachedTransfers = INITIAL_TRANSFERS;
      return cachedTransfers;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      cachedTransfers = parsed as AssetTransferRecord[];
      return cachedTransfers;
    }
    return INITIAL_TRANSFERS;
  } catch {
    return INITIAL_TRANSFERS;
  }
}

function writeTransferSnapshot(next: AssetTransferRecord[]) {
  cachedTransfers = next;
  if (typeof window !== "undefined") {
    const serialized = JSON.stringify(next);
    cachedTransfersRaw = serialized;
    try {
      window.localStorage.setItem(ITAM_TRANSFERS_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage quota errors.
    }
  }
  notifyTransferListeners();
}

function subscribeTransfers(callback: () => void): () => void {
  transferListeners.add(callback);
  function handleStorage(event: StorageEvent) {
    if (event.key === ITAM_TRANSFERS_STORAGE_KEY) {
      cachedTransfersRaw = null;
      callback();
    }
  }
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    transferListeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function getTransferServerSnapshot(): AssetTransferRecord[] {
  return INITIAL_TRANSFERS;
}

export function useTransfers(): AssetTransferRecord[] {
  return useSyncExternalStore(
    subscribeTransfers,
    readTransferSnapshot,
    getTransferServerSnapshot,
  );
}

function applyAssetTransferMutation(transfer: AssetTransferRecord) {
  const current = readSnapshot();
  const today = getTodayIsoDate();
  const timestamp = getFormattedTimestamp();

  writeSnapshot(
    current.map((asset) => {
      if (asset.id !== transfer.assetId) return asset;
      const custodyEvent: AssetCustodyRecord = {
        id: `CUS-${Date.now()}`,
        eventType: "Transfer",
        handoverNumber: transfer.transferNumber,
        actor: "Admin Demo",
        target: `${transfer.toEntityCode} · ${transfer.toDepartmentCode} · ${transfer.toLocation}`,
        date: today,
        notes: `${transfer.scope}: ${transfer.reason} (Carrier: ${transfer.carrierOrPic})`,
      };
      const auditEvent: AssetAuditRecord = {
        id: `AUD-${Date.now()}`,
        action: "Asset transferred",
        actor: "Admin Demo",
        timestamp,
        detail: `${transfer.transferNumber} moved unit from ${transfer.fromLocation} to ${transfer.toLocation} (${transfer.toEntityName}).`,
      };
      return {
        ...asset,
        entityCode: transfer.toEntityCode,
        entityName: transfer.toEntityName,
        departmentCode: transfer.toDepartmentCode,
        departmentName: transfer.toDepartmentName,
        locationName: transfer.toLocation,
        custodyHistory: [custodyEvent, ...asset.custodyHistory],
        auditTrail: [auditEvent, ...asset.auditTrail],
      };
    }),
  );
}

export function createTransferInStore(input: {
  asset: AssetRecord;
  scope: TransferScope;
  toEntityCode: AssetRecord["entityCode"];
  toEntityName: string;
  toDepartmentCode: string;
  toDepartmentName: string;
  toLocation: string;
  carrierOrPic: string;
  reason: string;
  completeImmediately: boolean;
}): AssetTransferRecord {
  const existing = readTransferSnapshot();
  const today = getTodayIsoDate();
  const yymm = today.replaceAll("-", "").slice(2, 6);
  const seq = String(existing.length + 14).padStart(4, "0");
  const transferNumber = `TRF/${input.asset.entityCode}/${yymm}/${seq}`;

  const record: AssetTransferRecord = {
    id: `trf-${Date.now()}`,
    transferNumber,
    assetId: input.asset.id,
    assetTag: input.asset.assetTag,
    assetModel: `${input.asset.brand} ${input.asset.productName}`,
    scope: input.scope,
    fromEntityCode: input.asset.entityCode,
    fromDepartmentCode: input.asset.departmentCode,
    fromLocation: input.asset.locationName,
    toEntityCode: input.toEntityCode,
    toEntityName: input.toEntityName,
    toDepartmentCode: input.toDepartmentCode,
    toDepartmentName: input.toDepartmentName,
    toLocation: input.toLocation,
    carrierOrPic: input.carrierOrPic.trim() || "Internal IT Courier",
    reason: input.reason.trim() || "Operational placement transfer.",
    requestedBy: "Admin Demo",
    requestedAt: today,
    completedAt: input.completeImmediately ? today : null,
    status: input.completeImmediately ? "Completed" : "In Transit",
    estimatedValueIdr: input.asset.purchaseCostIdr,
  };

  writeTransferSnapshot([record, ...existing]);
  if (input.completeImmediately) {
    applyAssetTransferMutation(record);
  }
  return record;
}

export function completeTransferInStore(transferId: string): void {
  const existing = readTransferSnapshot();
  const today = getTodayIsoDate();
  let matched: AssetTransferRecord | null = null;

  const updated = existing.map((t) => {
    if (t.id !== transferId || t.status === "Completed") return t;
    matched = { ...t, status: "Completed", completedAt: today };
    return matched;
  });

  writeTransferSnapshot(updated);
  if (matched) {
    applyAssetTransferMutation(matched);
  }
}

export function cancelTransferInStore(transferId: string): void {
  const existing = readTransferSnapshot();
  writeTransferSnapshot(
    existing.map((t) =>
      t.id === transferId ? { ...t, status: "Cancelled" } : t,
    ),
  );
}

export function resetTransfersStore(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(ITAM_TRANSFERS_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  }
  cachedTransfersRaw = null;
  cachedTransfers = INITIAL_TRANSFERS;
  notifyTransferListeners();
}

export function resetAssetsStore(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(ITAM_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  }
  cachedRawJson = null;
  cachedAssets = [];
  notifyListeners();
}

export { downloadFormulaSafeCsv, downloadFormulaSafeXlsx };

export function exportAssetsToCsv(assets: AssetRecord[]): void {
  const headers = [
    "Asset Tag",
    "Device Name",
    "Serial Number",
    "Entity Code",
    "Product Code",
    "Dept Code",
    "Company",
    "Brand",
    "Product Model",
    "Category",
    "Status",
    "Assigned Holder",
    "Previously Used By",
    "Department",
    "Location",
    "Remarks / Notes",
    "Purchase Date",
    "Purchase Cost (IDR)",
    "Warranty Until",
    "Last Audit",
  ];
  const rows = assets.map((a) => [
    a.assetTag,
    a.deviceName,
    a.serialNumber,
    a.entityCode,
    a.productCode,
    a.departmentCode,
    a.entityName,
    a.brand,
    a.productName,
    a.category,
    a.status.label,
    a.assignedUser ?? "Unassigned",
    getPreviousAssetHolder(a)?.name ?? "-",
    a.departmentName,
    a.locationName,
    a.notes ?? "",
    a.purchaseDate,
    a.purchaseCostIdr,
    a.warrantyUntil,
    a.lastAuditAt,
  ]);
  downloadFormulaSafeCsv(`it-assets-export-${getTodayIsoDate()}.csv`, headers, rows);
}

export async function exportAssetsToXlsx(assets: AssetRecord[]): Promise<void> {
  await downloadFormulaSafeXlsx(`it-assets-export-${getTodayIsoDate()}.xlsx`, {
    sheetName: "IT Assets",
    columns: [
      { header: "Asset Tag", isTextCode: true },
      { header: "Device Name", isTextCode: true },
      { header: "Serial Number", isTextCode: true },
      { header: "Entity Code", isTextCode: true },
      { header: "Product Code", isTextCode: true },
      { header: "Dept Code", isTextCode: true },
      { header: "Company" },
      { header: "Brand" },
      { header: "Product Model" },
      { header: "Category" },
      { header: "Status" },
      { header: "Assigned Holder" },
      { header: "Previously Used By" },
      { header: "Department" },
      { header: "Location" },
      { header: "Remarks / Notes" },
      { header: "Purchase Date", isTextCode: true },
      { header: "Purchase Cost (IDR)", numFmt: "#,##0" },
      { header: "Warranty Until", isTextCode: true },
      { header: "Last Audit", isTextCode: true },
    ],
    rows: assets.map((a) => [
      a.assetTag,
      a.deviceName,
      a.serialNumber,
      a.entityCode,
      a.productCode,
      a.departmentCode,
      a.entityName,
      a.brand,
      a.productName,
      a.category,
      a.status.label,
      a.assignedUser ?? "Unassigned",
      getPreviousAssetHolder(a)?.name ?? "-",
      a.departmentName,
      a.locationName,
      a.notes ?? "",
      a.purchaseDate,
      a.purchaseCostIdr,
      a.warrantyUntil,
      a.lastAuditAt,
    ]),
  });
}
