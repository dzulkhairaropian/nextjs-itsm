"use client";

import { useSyncExternalStore } from "react";

import {
  downloadFormulaSafeCsv,
  downloadFormulaSafeXlsx,
} from "@/lib/export-tabular";
import { toSafehandoverFilename } from "@/modules/handover/handover-document-export";
import {
  handover_DOC_TYPE_META,
  handover_STATUS_MAP,
  type handoverDocTypeCode,
  type handoverDocumentItem,
  type handoverDocumentRecord,
  type handoverSignaturePayload,
  type SignatureStroke,
} from "@/modules/handover/mock-handover";
import {
  ASSET_STATUS_MAP,
  type AssetRecord,
} from "@/modules/itam/mock-assets";
import {
  checkinAssetInStore,
  checkoutAssetInStore,
  getFormattedTimestamp,
  getTodayIsoDate,
  ITAM_STORAGE_KEY,
} from "@/modules/itam/asset-store";
import {
  CONSUMABLES_STORAGE_KEY,
  issueConsumableInStore,
  restockConsumableInStore,
} from "@/modules/consumables/consumable-store";
import type { ConsumableRecord } from "@/modules/consumables/mock-consumables";

import { validatehandoverSignaturePayload } from "@/modules/handover/validation";

export const handover_STORAGE_KEY = "itsm_handover_docs_v2";

const listeners = new Set<() => void>();
let cachedRawJson: string | null = null;
let cachedDocs: handoverDocumentRecord[] = [];

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function readSnapshot(): handoverDocumentRecord[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(handover_STORAGE_KEY);
    if (raw === cachedRawJson) {
      return cachedDocs;
    }
    if (!raw) {
      cachedRawJson = null;
      cachedDocs = [];
      return cachedDocs;
    }
    const parsed = JSON.parse(raw) as handoverDocumentRecord[];
    if (Array.isArray(parsed)) {
      cachedRawJson = raw;
      cachedDocs = parsed;
      return cachedDocs;
    }
  } catch {
    // Ignore storage corruption and fall back to empty dataset.
  }
  cachedRawJson = null;
  cachedDocs = [];
  return cachedDocs;
}

function writeSnapshot(next: handoverDocumentRecord[]) {
  cachedDocs = next;
  if (typeof window !== "undefined") {
    try {
      const serialized = JSON.stringify(next);
      window.localStorage.setItem(handover_STORAGE_KEY, serialized);
      cachedRawJson = serialized;
    } catch {
      cachedRawJson = null;
    }
  }
  notifyListeners();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === handover_STORAGE_KEY) {
      cachedRawJson = null;
      notifyListeners();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

const EMPTY_SERVER_SNAPSHOT: handoverDocumentRecord[] = [];

function getServerSnapshot(): handoverDocumentRecord[] {
  return EMPTY_SERVER_SNAPSHOT;
}

export function usehandoverDocuments(): handoverDocumentRecord[] {
  return useSyncExternalStore(subscribe, readSnapshot, getServerSnapshot);
}

export function hydratehandoversFromServer(serverDocs: handoverDocumentRecord[]) {
  const nextJson = JSON.stringify(serverDocs);
  if (cachedRawJson === nextJson) {
    return;
  }
  writeSnapshot(serverDocs);
}

export function getNexthandoverDocNumber(
  docs: handoverDocumentRecord[],
  entityCode: "DB" | "ABC" | "DEF",
  docType: handoverDocTypeCode,
): string {
  const yymm = getTodayIsoDate().replaceAll("-", "").slice(2, 6);
  const prefix = `HANDOVER/${entityCode}/${docType}/${yymm}/`;
  let maxSeq = 0;
  for (const doc of docs) {
    if (doc.handoverNumber.startsWith(prefix)) {
      const tail = Number.parseInt(doc.handoverNumber.slice(prefix.length), 10);
      if (Number.isFinite(tail) && tail > maxSeq) maxSeq = tail;
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(4, "0")}`;
}

/**
 * SEC-04 signature validation: rejects SVG / malformed payloads and enforces
 * JSON stroke arrays or base64 PNG <= 200 KB.
 */
export function validateSignaturePayload(input: {
  strokes: SignatureStroke[];
  pngDataUrl?: string | null;
}): { ok: boolean; error?: string } {
  return validatehandoverSignaturePayload(input);
}

export interface IssuehandoverInput {
  entityCode: "DB" | "ABC" | "DEF";
  entityName: string;
  docType: handoverDocTypeCode;
  departmentCode: string;
  departmentName: string;
  locationName: string;
  issuedByName: string;
  issuedByEmail: string;
  receivedByName: string;
  receivedByEmail: string;
  receivedByEmpNo: string;
  receivedByEntityCode: string;
  supervisorName?: string | null;
  expectedReturnDate?: string | null;
  notes: string;
  assetSelections: Array<{ assetId: string }>;
  consumableSelections: Array<{ consumableId: string; qty: number }>;
  inPersonSignature?: {
    strokes: SignatureStroke[];
    pngDataUrl: string | null;
  } | null;
}

export function validateSameEntityInvariant(input: {
  entityCode: "DB" | "ABC" | "DEF";
  receivedByEntityCode: string;
  assets: AssetRecord[];
  consumables: Array<{ record: ConsumableRecord; qty: number }>;
  docType: handoverDocTypeCode;
}): { ok: boolean; error?: string } {
  if (
    input.receivedByEntityCode !== input.entityCode &&
    input.receivedByEntityCode !== "GRPA"
  ) {
    return {
      ok: false,
      error: `Same-Entity Invariant violated: recipient belongs to ${input.receivedByEntityCode}, not ${input.entityCode}.`,
    };
  }

  if (input.assets.length === 0 && input.consumables.length === 0) {
    return {
      ok: false,
      error: "Select at least one IT Asset or Consumable item for this handover.",
    };
  }

  for (const asset of input.assets) {
    if (asset.entityCode !== input.entityCode) {
      return {
        ok: false,
        error: `Same-Entity Invariant violated: asset ${asset.assetTag} belongs to ${asset.entityCode}.`,
      };
    }
    if (input.docType === "HO" || input.docType === "LN") {
      if (!asset.status.isDeployable || asset.assignedUser !== null) {
        return {
          ok: false,
          error: `Asset ${asset.assetTag} is currently ${asset.status.label} and not deployable.`,
        };
      }
    } else if (input.docType === "RT") {
      if (!asset.status.isDeployed) {
        return {
          ok: false,
          error: `Asset ${asset.assetTag} is not currently deployed for return.`,
        };
      }
    }
  }

  for (const { record, qty } of input.consumables) {
    if (record.entityCode !== input.entityCode) {
      return {
        ok: false,
        error: `Same-Entity Invariant violated: consumable ${record.sku} belongs to ${record.entityCode}.`,
      };
    }
    if (qty <= 0) {
      return {
        ok: false,
        error: `Consumable ${record.sku} quantity must be at least 1.`,
      };
    }
    if (input.docType !== "RT" && qty > record.qtyAvailable) {
      return {
        ok: false,
        error: `Insufficient stock for ${record.name}: ${record.qtyAvailable} ${record.unit} available.`,
      };
    }
  }

  return { ok: true };
}

function readAssetsFromStorage(): AssetRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ITAM_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AssetRecord[]) : [];
  } catch {
    return [];
  }
}

function readConsumablesFromStorage(): ConsumableRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CONSUMABLES_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ConsumableRecord[]) : [];
  } catch {
    return [];
  }
}

export function issueUnifiedhandoverInStore(
  input: IssuehandoverInput,
  liveAssets: AssetRecord[],
  liveConsumables: ConsumableRecord[],
): { ok: true; doc: handoverDocumentRecord } | { ok: false; error: string } {
  const selectedAssets: AssetRecord[] = [];
  for (const sel of input.assetSelections) {
    const found = liveAssets.find((a) => a.id === sel.assetId);
    if (!found) {
      return { ok: false, error: `Selected asset (${sel.assetId}) was not found.` };
    }
    if (!selectedAssets.some((a) => a.id === found.id)) {
      selectedAssets.push(found);
    }
  }

  const selectedConsumables: Array<{ record: ConsumableRecord; qty: number }> = [];
  for (const sel of input.consumableSelections) {
    const found = liveConsumables.find((c) => c.id === sel.consumableId);
    if (!found) {
      return { ok: false, error: `Selected consumable (${sel.consumableId}) was not found.` };
    }
    selectedConsumables.push({
      record: found,
      qty: Math.max(1, Math.round(sel.qty)),
    });
  }

  const invariantCheck = validateSameEntityInvariant({
    entityCode: input.entityCode,
    receivedByEntityCode: input.receivedByEntityCode,
    assets: selectedAssets,
    consumables: selectedConsumables,
    docType: input.docType,
  });
  if (!invariantCheck.ok) {
    return { ok: false, error: invariantCheck.error ?? "Validation failed." };
  }

  if (input.inPersonSignature) {
    const sigCheck = validateSignaturePayload(input.inPersonSignature);
    if (!sigCheck.ok) {
      return { ok: false, error: sigCheck.error ?? "Invalid signature payload." };
    }
  }

  const currentDocs = readSnapshot();
  const handoverNumber = getNexthandoverDocNumber(
    currentDocs,
    input.entityCode,
    input.docType,
  );
  const verificationToken = toSafehandoverFilename(handoverNumber);
  const today = getTodayIsoDate();
  const timestamp = getFormattedTimestamp();

  const bundledSummary = selectedConsumables
    .map(({ record, qty }) => `${record.name} × ${qty} ${record.unit}`)
    .join(", ");

  // Apply transactional stock & custody mutations
  if (input.docType === "RT") {
    for (const asset of selectedAssets) {
      checkinAssetInStore(asset.id, {
        returnLocation: input.locationName,
        nextStatusCode: "RTD",
        notes: input.notes || `Returned via ${handoverNumber}`,
        returnDepartmentCode: input.departmentCode,
        returnDepartmentName: input.departmentName,
        checkinDate: today,
        handoverNumber,
      });
    }
    for (const { record, qty } of selectedConsumables) {
      restockConsumableInStore(record.id, {
        quantity: qty,
        referenceNo: handoverNumber,
        source: `${input.receivedByName} (${input.departmentCode})`,
        notes: `Returned via ${handoverNumber}`,
      });
    }
  } else {
    for (const { record, qty } of selectedConsumables) {
      const res = issueConsumableInStore(record.id, {
        quantity: qty,
        recipient: `${input.receivedByName} (${input.departmentCode})`,
        referenceNo: handoverNumber,
        notes: input.notes || `Issued in unified handover ${handoverNumber}`,
      });
      if (!res.ok) {
        return { ok: false, error: res.error ?? "Consumable stock deduction failed." };
      }
    }

    for (const asset of selectedAssets) {
      checkoutAssetInStore(asset.id, {
        assignedUser: input.receivedByName,
        assignedEmail: input.receivedByEmail,
        departmentCode: input.departmentCode,
        departmentName: input.departmentName,
        locationName: input.locationName,
        handoverNumber,
        notes: input.notes,
        supervisorName: input.supervisorName,
        checkoutDate: today,
        expectedReturnDate:
          input.docType === "LN" ? input.expectedReturnDate : null,
        bundledSummary: bundledSummary || null,
      });
    }
  }

  const items: handoverDocumentItem[] = [
    ...selectedAssets.map((a, idx) => ({
      id: `bi-a-${Date.now()}-${idx}`,
      itemKind: "asset" as const,
      sourceId: a.id,
      primaryCode: a.assetTag,
      secondaryCode: a.deviceName,
      name: `${a.brand} ${a.productName}`,
      serialOrUnit: a.serialNumber,
      qty: 1,
      unitLabel: "1 Unit",
    })),
    ...selectedConsumables.map(({ record, qty }, idx) => ({
      id: `bi-c-${Date.now()}-${idx}`,
      itemKind: "consumable" as const,
      sourceId: record.id,
      primaryCode: record.sku,
      secondaryCode: record.itemCode,
      name: record.name,
      serialOrUnit: record.unit,
      qty,
      unitLabel: `${qty} ${record.unit}`,
    })),
  ];

  const isImmediateSign = Boolean(input.inPersonSignature);
  const newDoc: handoverDocumentRecord = {
    id: verificationToken.toLowerCase(),
    handoverNumber,
    verificationToken,
    docType: input.docType,
    status: isImmediateSign
      ? handover_STATUS_MAP.SIGNED
      : handover_STATUS_MAP.PENDING_SIG,
    entityCode: input.entityCode,
    entityName: input.entityName,
    departmentCode: input.departmentCode,
    departmentName: input.departmentName,
    locationName: input.locationName,
    issuedByName: input.issuedByName,
    issuedByEmail: input.issuedByEmail,
    receivedByName: input.receivedByName,
    receivedByEmail: input.receivedByEmail,
    receivedByEmpNo: input.receivedByEmpNo,
    supervisorName: input.supervisorName?.trim() || null,
    issuedAt: today,
    expectedReturnDate:
      input.docType === "LN" ? input.expectedReturnDate?.trim() || null : null,
    signedAt: isImmediateSign ? timestamp : null,
    rejectedAt: null,
    voidedAt: null,
    rolledBackAt: null,
    rejectionReason: null,
    signature: input.inPersonSignature
      ? {
          strokes: input.inPersonSignature.strokes,
          pngDataUrl: input.inPersonSignature.pngDataUrl,
          signedAt: timestamp,
          signerName: input.receivedByName,
          signerEmail: input.receivedByEmail,
        }
      : null,
    notes: input.notes.trim() || `${handover_DOC_TYPE_META[input.docType].label} handover document.`,
    items,
  };

  writeSnapshot([newDoc, ...currentDocs]);
  return { ok: true, doc: newDoc };
}

/**
 * Pure state-transition & anti-double-rollback handler (testable in Node & used by store).
 */
export function transitionhandoverDecision(
  docs: handoverDocumentRecord[],
  handoverId: string,
  decision: "signed" | "rejected" | "void",
  payload: {
    actorEmail: string;
    actorName: string;
    isAdminWitness?: boolean;
    signature?: {
      strokes: SignatureStroke[];
      pngDataUrl?: string | null;
    };
    reason?: string;
    timestamp: string;
  },
):
  | {
      ok: true;
      nextDocs: handoverDocumentRecord[];
      updatedDoc: handoverDocumentRecord;
      shouldRollbackItems: boolean;
    }
  | { ok: false; error: string } {
  const target = docs.find(
    (d) => d.id === handoverId || d.verificationToken === handoverId,
  );
  if (!target) {
    return { ok: false, error: "handover document not found." };
  }

  // SEC-02 anti-replay & anti-double-rollback guard
  if (!target.status.isPendingSignature && !(decision === "void" && target.status.isDraft)) {
    return {
      ok: false,
      error: `handover ${target.handoverNumber} is already ${target.status.label} and cannot transition again.`,
    };
  }

  const isRecipient =
    target.receivedByEmail.toLowerCase() === payload.actorEmail.toLowerCase();
  if (decision !== "void" && !isRecipient && !payload.isAdminWitness) {
    return {
      ok: false,
      error: `Only ${target.receivedByName} (${target.receivedByEmail}) or an authorized IT witness can complete this handover.`,
    };
  }

  if (decision === "signed") {
    if (!payload.signature) {
      return { ok: false, error: "Digital signature payload is required." };
    }
    const sigCheck = validateSignaturePayload(payload.signature);
    if (!sigCheck.ok) {
      return { ok: false, error: sigCheck.error ?? "Invalid signature." };
    }

    const signatureRecord: handoverSignaturePayload = {
      strokes: payload.signature.strokes,
      pngDataUrl: payload.signature.pngDataUrl ?? null,
      signedAt: payload.timestamp,
      signerName: payload.actorName,
      signerEmail: payload.actorEmail,
    };

    const updatedDoc: handoverDocumentRecord = {
      ...target,
      status: handover_STATUS_MAP.SIGNED,
      signedAt: payload.timestamp,
      signature: signatureRecord,
    };

    return {
      ok: true,
      nextDocs: docs.map((d) => (d.id === target.id ? updatedDoc : d)),
      updatedDoc,
      shouldRollbackItems: false,
    };
  }

  // Rejection or Void rollback guard: never roll back twice if rolledBackAt is already set
  const shouldRollbackItems =
    target.rolledBackAt === null && target.status.isPendingSignature;

  const nextStatus =
    decision === "rejected" ? handover_STATUS_MAP.REJECTED : handover_STATUS_MAP.VOID;
  const updatedDoc: handoverDocumentRecord = {
    ...target,
    status: nextStatus,
    rejectedAt: decision === "rejected" ? payload.timestamp : target.rejectedAt,
    voidedAt: decision === "void" ? payload.timestamp : target.voidedAt,
    rolledBackAt: shouldRollbackItems ? payload.timestamp : target.rolledBackAt,
    rejectionReason: payload.reason?.trim() || null,
  };

  return {
    ok: true,
    nextDocs: docs.map((d) => (d.id === target.id ? updatedDoc : d)),
    updatedDoc,
    shouldRollbackItems,
  };
}

function rollbackItemsInConnectedStores(doc: handoverDocumentRecord): void {
  if (doc.docType === "RT") {
    return;
  }
  const assets = readAssetsFromStorage();
  const consumables = readConsumablesFromStorage();

  for (const item of doc.items) {
    if (item.itemKind === "asset") {
      const existing = assets.find((a) => a.id === item.sourceId);
      if (existing && existing.status.isDeployed) {
        checkinAssetInStore(existing.id, {
          returnLocation: doc.locationName,
          nextStatusCode: "RTD",
          notes: `Rollback from ${doc.status.label} ${doc.handoverNumber}`,
          handoverNumber: doc.handoverNumber,
        });
      }
    } else if (item.itemKind === "consumable") {
      const existing = consumables.find((c) => c.id === item.sourceId);
      if (existing) {
        restockConsumableInStore(existing.id, {
          quantity: item.qty,
          referenceNo: doc.handoverNumber,
          source: `Rollback (${doc.status.label})`,
          notes: `Restored ${item.qty} ${existing.unit} after ${doc.handoverNumber} was ${doc.status.label.toLowerCase()}.`,
        });
      }
    }
  }
}

export function signOrRejecthandoverInStore(
  handoverId: string,
  decision: "signed" | "rejected",
  input: {
    actorEmail: string;
    actorName: string;
    isAdminWitness?: boolean;
    signature?: {
      strokes: SignatureStroke[];
      pngDataUrl?: string | null;
    };
    reason?: string;
  },
): { ok: true; doc: handoverDocumentRecord } | { ok: false; error: string } {
  const currentDocs = readSnapshot();
  const result = transitionhandoverDecision(currentDocs, handoverId, decision, {
    ...input,
    timestamp: getFormattedTimestamp(),
  });
  if (!result.ok) {
    return result;
  }

  writeSnapshot(result.nextDocs);
  if (result.shouldRollbackItems) {
    rollbackItemsInConnectedStores(result.updatedDoc);
  }
  return { ok: true, doc: result.updatedDoc };
}

export function voidhandoverInStore(
  handoverId: string,
  input: { actorEmail: string; actorName: string; reason: string },
): { ok: true; doc: handoverDocumentRecord } | { ok: false; error: string } {
  const currentDocs = readSnapshot();
  const result = transitionhandoverDecision(currentDocs, handoverId, "void", {
    actorEmail: input.actorEmail,
    actorName: input.actorName,
    isAdminWitness: true,
    reason: input.reason,
    timestamp: getFormattedTimestamp(),
  });
  if (!result.ok) {
    return result;
  }
  writeSnapshot(result.nextDocs);
  if (result.shouldRollbackItems) {
    rollbackItemsInConnectedStores(result.updatedDoc);
  }
  return { ok: true, doc: result.updatedDoc };
}

export function resethandoverStore(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(handover_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  }
  cachedRawJson = null;
  cachedDocs = [];
  notifyListeners();
}

export function getPublichandoverVerificationSummary(
  docs: handoverDocumentRecord[],
  token: string,
) {
  const normalized = token.trim().toLowerCase();
  const doc = docs.find(
    (d) =>
      d.verificationToken.toLowerCase() === normalized ||
      d.id.toLowerCase() === normalized,
  );
  if (!doc) return null;

  return {
    handoverNumber: doc.handoverNumber,
    entityCode: doc.entityCode,
    entityName: doc.entityName,
    docTypeLabel: handover_DOC_TYPE_META[doc.docType].label,
    status: doc.status,
    issuedAt: doc.issuedAt,
    signedAt: doc.signedAt,
    itemCount: doc.items.reduce((sum, item) => sum + item.qty, 0),
    // SEC-02 data-minimized: only masked initials, never email/phone/address
    recipientInitials: doc.receivedByName
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => `${part[0]?.toUpperCase() ?? ""}***`)
      .join(" "),
  };
}

export function exporthandoversToCsv(docs: handoverDocumentRecord[]): void {
  downloadFormulaSafeCsv(
    `handover-documents-${getTodayIsoDate()}.csv`,
    [
      "handover Number",
      "Type",
      "Status",
      "Entity Code",
      "Entity Name",
      "Dept Code",
      "Recipient",
      "Emp No",
      "Items Count",
      "Issued Date",
      "Signed At",
      "Verification Token",
    ],
    docs.map((d) => [
      d.handoverNumber,
      handover_DOC_TYPE_META[d.docType].label,
      d.status.label,
      d.entityCode,
      d.entityName,
      d.departmentCode,
      d.receivedByName,
      d.receivedByEmpNo,
      d.items.length,
      d.issuedAt,
      d.signedAt ?? "-",
      d.verificationToken,
    ]),
  );
}

export async function exporthandoversToXlsx(
  docs: handoverDocumentRecord[],
): Promise<void> {
  await downloadFormulaSafeXlsx(`handover-documents-${getTodayIsoDate()}.xlsx`, {
    sheetName: "handover Documents",
    columns: [
      { header: "handover Number", isTextCode: true },
      { header: "Type" },
      { header: "Status" },
      { header: "Entity Code", isTextCode: true },
      { header: "Entity Name" },
      { header: "Dept Code", isTextCode: true },
      { header: "Recipient" },
      { header: "Emp No", isTextCode: true },
      { header: "Items Count", numFmt: "#,##0" },
      { header: "Issued Date", isTextCode: true },
      { header: "Signed At", isTextCode: true },
      { header: "Verification Token", isTextCode: true },
    ],
    rows: docs.map((d) => [
      d.handoverNumber,
      handover_DOC_TYPE_META[d.docType].label,
      d.status.label,
      d.entityCode,
      d.entityName,
      d.departmentCode,
      d.receivedByName,
      d.receivedByEmpNo,
      d.items.length,
      d.issuedAt,
      d.signedAt ?? "-",
      d.verificationToken,
    ]),
  });
}

// Keep ASSET_STATUS_MAP referenced for type completeness if needed
export { ASSET_STATUS_MAP };
