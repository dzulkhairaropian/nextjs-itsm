"use client";

import { useSyncExternalStore } from "react";
import { getTodayIsoDate } from "@/modules/itam/asset-store";
import {
  type AssetKitRecord,
  type AssetRequestRecord,
  MOCK_ASSET_KITS,
  MOCK_ASSET_REQUESTS,
  type RequestStatusCode,
  type RequestType,
} from "@/modules/requests/mock-requests";
import type { KitItemTemplate } from "@/modules/requests/schema";

const REQUESTS_KEY = "itsm_asset_requests_v1";
const KITS_KEY = "itsm_asset_kits_v1";

const reqListeners = new Set<() => void>();
const kitListeners = new Set<() => void>();

let cachedReqJson: string | null = null;
let cachedRequests: AssetRequestRecord[] = MOCK_ASSET_REQUESTS;

let cachedKitJson: string | null = null;
let cachedKits: AssetKitRecord[] = MOCK_ASSET_KITS;

function notifyReq() {
  for (const fn of reqListeners) fn();
}

function notifyKit() {
  for (const fn of kitListeners) fn();
}

function readReqSnapshot(): AssetRequestRecord[] {
  if (typeof window === "undefined") return MOCK_ASSET_REQUESTS;
  try {
    const raw = window.localStorage.getItem(REQUESTS_KEY);
    if (raw === cachedReqJson) return cachedRequests;
    if (!raw) {
      cachedReqJson = null;
      cachedRequests = MOCK_ASSET_REQUESTS;
      return cachedRequests;
    }
    const parsed = JSON.parse(raw) as AssetRequestRecord[];
    if (Array.isArray(parsed)) {
      cachedReqJson = raw;
      cachedRequests = parsed;
      return cachedRequests;
    }
  } catch {
    // Fallback
  }
  return MOCK_ASSET_REQUESTS;
}

function writeReqSnapshot(next: AssetRequestRecord[]) {
  cachedRequests = next;
  if (typeof window !== "undefined") {
    try {
      const json = JSON.stringify(next);
      window.localStorage.setItem(REQUESTS_KEY, json);
      cachedReqJson = json;
    } catch {
      cachedReqJson = null;
    }
  }
  notifyReq();
}

function readKitSnapshot(): AssetKitRecord[] {
  if (typeof window === "undefined") return MOCK_ASSET_KITS;
  try {
    const raw = window.localStorage.getItem(KITS_KEY);
    if (raw === cachedKitJson) return cachedKits;
    if (!raw) {
      cachedKitJson = null;
      cachedKits = MOCK_ASSET_KITS;
      return cachedKits;
    }
    const parsed = JSON.parse(raw) as AssetKitRecord[];
    if (Array.isArray(parsed)) {
      cachedKitJson = raw;
      cachedKits = parsed;
      return cachedKits;
    }
  } catch {
    // Fallback
  }
  return MOCK_ASSET_KITS;
}

function writeKitSnapshot(next: AssetKitRecord[]) {
  cachedKits = next;
  if (typeof window !== "undefined") {
    try {
      const json = JSON.stringify(next);
      window.localStorage.setItem(KITS_KEY, json);
      cachedKitJson = json;
    } catch {
      cachedKitJson = null;
    }
  }
  notifyKit();
}

export function useAssetRequests(): AssetRequestRecord[] {
  return useSyncExternalStore(
    (cb) => {
      reqListeners.add(cb);
      return () => reqListeners.delete(cb);
    },
    readReqSnapshot,
    () => MOCK_ASSET_REQUESTS,
  );
}

export function useAssetKits(): AssetKitRecord[] {
  return useSyncExternalStore(
    (cb) => {
      kitListeners.add(cb);
      return () => kitListeners.delete(cb);
    },
    readKitSnapshot,
    () => MOCK_ASSET_KITS,
  );
}

export function hydrateRequestsFromServer(items: AssetRequestRecord[]): void {
  const nextJson = JSON.stringify(items);
  if (cachedReqJson === nextJson) return;
  writeReqSnapshot(items);
}

export function hydrateKitsFromServer(items: AssetKitRecord[]): void {
  const nextJson = JSON.stringify(items);
  if (cachedKitJson === nextJson) return;
  writeKitSnapshot(items);
}

export function submitRequestInStore(input: {
  requestType: RequestType;
  entityCode: "DB" | "ABC" | "DEF";
  entityName: string;
  requesterName: string;
  requesterEmail: string;
  itemName: string;
  targetCode?: string | null;
  quantity: number;
  reason: string;
}): AssetRequestRecord {
  const current = readReqSnapshot();
  const yymm = getTodayIsoDate().replaceAll("-", "").slice(2, 6);
  const seq = String(current.length + 1).padStart(4, "0");
  const nowStr = new Date().toISOString().slice(0, 16).replace("T", " ");
  const created: AssetRequestRecord = {
    id: `req-${Date.now()}`,
    requestNumber: `REQ/${input.entityCode}/${yymm}/${seq}`,
    requestType: input.requestType,
    entityCode: input.entityCode,
    entityName: input.entityName,
    requesterName: input.requesterName.trim(),
    requesterEmail: input.requesterEmail.trim(),
    itemName: input.itemName.trim(),
    targetCode: input.targetCode ?? null,
    quantity: Math.max(1, Math.round(input.quantity)),
    reason: input.reason.trim(),
    statusCode: "PENDING",
    reviewedByName: null,
    reviewedAt: null,
    reviewNotes: null,
    linkedBastNumber: null,
    createdAt: nowStr,
  };
  writeReqSnapshot([created, ...current]);
  return created;
}

export function reviewRequestInStore(
  id: string,
  input: {
    statusCode: Exclude<RequestStatusCode, "PENDING">;
    reviewedByName: string;
    reviewNotes: string;
    linkedBastNumber?: string | null;
  },
): void {
  const current = readReqSnapshot();
  const nowStr = new Date().toISOString().slice(0, 16).replace("T", " ");
  writeReqSnapshot(
    current.map((req) =>
      req.id === id
        ? {
            ...req,
            statusCode: input.statusCode,
            reviewedByName: input.reviewedByName,
            reviewedAt: nowStr,
            reviewNotes: input.reviewNotes.trim() || null,
            linkedBastNumber:
              input.linkedBastNumber ?? req.linkedBastNumber,
          }
        : req,
    ),
  );
}

export function createKitInStore(input: {
  code: string;
  name: string;
  entityCode: "GRPA" | "DB" | "ABC" | "DEF";
  description: string;
  items: KitItemTemplate[];
}): AssetKitRecord {
  const current = readKitSnapshot();
  const created: AssetKitRecord = {
    id: `kit-${Date.now()}`,
    code: input.code.trim().toUpperCase(),
    name: input.name.trim(),
    entityCode: input.entityCode,
    isRecursive: input.entityCode === "GRPA",
    description: input.description.trim(),
    items: input.items,
    isActive: true,
    createdAt: getTodayIsoDate(),
  };
  writeKitSnapshot([created, ...current]);
  return created;
}

export function toggleKitActiveInStore(id: string): void {
  const current = readKitSnapshot();
  writeKitSnapshot(
    current.map((k) => (k.id === id ? { ...k, isActive: !k.isActive } : k)),
  );
}

export function deleteKitInStore(id: string): void {
  const current = readKitSnapshot();
  writeKitSnapshot(current.filter((k) => k.id !== id));
}
