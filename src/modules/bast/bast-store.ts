"use client";

import { useSyncExternalStore } from "react";

import {
  downloadFormulaSafeCsv,
  downloadFormulaSafeXlsx,
} from "@/lib/export-tabular";
import { toSafeBastFilename } from "@/modules/bast/bast-document-export";
import {
  BAST_DOC_TYPE_META,
  BAST_STATUS_MAP,
  type BastDocTypeCode,
  type BastDocumentItem,
  type BastDocumentRecord,
  type BastSignaturePayload,
  MOCK_BAST_DOCUMENTS,
  type SignatureStroke,
} from "@/modules/bast/mock-bast";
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

export const BAST_STORAGE_KEY = "itsm_bast_docs_v1";

const MAX_SIGNATURE_PNG_BYTES = 200 * 1024; // 200 KB cap per SEC-04

const listeners = new Set<() => void>();
let cachedRawJson: string | null = null;
let cachedDocs: BastDocumentRecord[] = MOCK_BAST_DOCUMENTS;

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function readSnapshot(): BastDocumentRecord[] {
  if (typeof window === "undefined") {
    return MOCK_BAST_DOCUMENTS;
  }
  try {
    const raw = window.localStorage.getItem(BAST_STORAGE_KEY);
    if (raw === cachedRawJson) {
      return cachedDocs;
    }
    if (!raw) {
      cachedRawJson = null;
      cachedDocs = MOCK_BAST_DOCUMENTS;
      return cachedDocs;
    }
    const parsed = JSON.parse(raw) as BastDocumentRecord[];
    if (Array.isArray(parsed)) {
      cachedRawJson = raw;
      cachedDocs = parsed;
      return cachedDocs;
    }
  } catch {
    // Ignore storage corruption and fall back to mock data.
  }
  cachedRawJson = null;
  cachedDocs = MOCK_BAST_DOCUMENTS;
  return cachedDocs;
}

function writeSnapshot(next: BastDocumentRecord[]) {
  cachedDocs = next;
  if (typeof window !== "undefined") {
    try {
      const serialized = JSON.stringify(next);
      window.localStorage.setItem(BAST_STORAGE_KEY, serialized);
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
    if (event.key === BAST_STORAGE_KEY) {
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

function getServerSnapshot(): BastDocumentRecord[] {
  return MOCK_BAST_DOCUMENTS;
}

export function useBastDocuments(): BastDocumentRecord[] {
  return useSyncExternalStore(subscribe, readSnapshot, getServerSnapshot);
}

export function getNextBastDocNumber(
  docs: BastDocumentRecord[],
  entityCode: "DB" | "ABC" | "DEF",
  docType: BastDocTypeCode,
): string {
  const yymm = getTodayIsoDate().replaceAll("-", "").slice(2, 6);
  const prefix = `BAST/${entityCode}/${docType}/${yymm}/`;
  let maxSeq = 0;
  for (const doc of docs) {
    if (doc.bastNumber.startsWith(prefix)) {
      const tail = Number.parseInt(doc.bastNumber.slice(prefix.length), 10);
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
  const hasStrokes =
    Array.isArray(input.strokes) &&
    input.strokes.some((stroke) => Array.isArray(stroke) && stroke.length >= 2);

  if (!hasStrokes && !input.pngDataUrl) {
    return { ok: false, error: "Please draw a signature before submitting." };
  }

  if (input.pngDataUrl) {
    const trimmed = input.pngDataUrl.trim();
    if (
      trimmed.toLowerCase().includes("image/svg") ||
      trimmed.toLowerCase().includes("<svg")
    ) {
      return {
        ok: false,
        error: "SVG signatures are blocked for security (SEC-04). Use PNG or stroke coordinates.",
      };
    }
    if (!trimmed.startsWith("data:image/png;base64,")) {
      return {
        ok: false,
        error: "Signature image must be a valid PNG data URL.",
      };
    }
    const b64Part = trimmed.slice("data:image/png;base64,".length);
    const approxBytes = Math.ceil((b64Part.length * 3) / 4);
    if (approxBytes > MAX_SIGNATURE_PNG_BYTES) {
      return {
        ok: false,
        error: "Signature PNG exceeds the 200 KB maximum payload size.",
      };
    }
  }

  return { ok: true };
}

export interface IssueBastInput {
  entityCode: "DB" | "ABC" | "DEF";
  entityName: string;
  docType: BastDocTypeCode;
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
  docType: BastDocTypeCode;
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
      error: "Select at least one IT Asset or Consumable item for this BAST.",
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

export function issueUnifiedBastInStore(
  input: IssueBastInput,
  liveAssets: AssetRecord[],
  liveConsumables: ConsumableRecord[],
): { ok: true; doc: BastDocumentRecord } | { ok: false; error: string } {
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
  const bastNumber = getNextBastDocNumber(
    currentDocs,
    input.entityCode,
    input.docType,
  );
  const verificationToken = toSafeBastFilename(bastNumber);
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
        notes: input.notes || `Returned via ${bastNumber}`,
        returnDepartmentCode: input.departmentCode,
        returnDepartmentName: input.departmentName,
        checkinDate: today,
        bastNumber,
      });
    }
    for (const { record, qty } of selectedConsumables) {
      restockConsumableInStore(record.id, {
        quantity: qty,
        referenceNo: bastNumber,
        source: `${input.receivedByName} (${input.departmentCode})`,
        notes: `Returned via ${bastNumber}`,
      });
    }
  } else {
    for (const { record, qty } of selectedConsumables) {
      const res = issueConsumableInStore(record.id, {
        quantity: qty,
        recipient: `${input.receivedByName} (${input.departmentCode})`,
        referenceNo: bastNumber,
        notes: input.notes || `Issued in unified BAST ${bastNumber}`,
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
        bastNumber,
        notes: input.notes,
        supervisorName: input.supervisorName,
        checkoutDate: today,
        expectedReturnDate:
          input.docType === "LN" ? input.expectedReturnDate : null,
        bundledSummary: bundledSummary || null,
      });
    }
  }

  const items: BastDocumentItem[] = [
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
  const newDoc: BastDocumentRecord = {
    id: verificationToken.toLowerCase(),
    bastNumber,
    verificationToken,
    docType: input.docType,
    status: isImmediateSign
      ? BAST_STATUS_MAP.SIGNED
      : BAST_STATUS_MAP.PENDING_SIG,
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
    notes: input.notes.trim() || `${BAST_DOC_TYPE_META[input.docType].label} handover document.`,
    items,
  };

  writeSnapshot([newDoc, ...currentDocs]);
  return { ok: true, doc: newDoc };
}

/**
 * Pure state-transition & anti-double-rollback handler (testable in Node & used by store).
 */
export function transitionBastDecision(
  docs: BastDocumentRecord[],
  bastId: string,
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
      nextDocs: BastDocumentRecord[];
      updatedDoc: BastDocumentRecord;
      shouldRollbackItems: boolean;
    }
  | { ok: false; error: string } {
  const target = docs.find(
    (d) => d.id === bastId || d.verificationToken === bastId,
  );
  if (!target) {
    return { ok: false, error: "BAST document not found." };
  }

  // SEC-02 anti-replay & anti-double-rollback guard
  if (!target.status.isPendingSignature && !(decision === "void" && target.status.isDraft)) {
    return {
      ok: false,
      error: `BAST ${target.bastNumber} is already ${target.status.label} and cannot transition again.`,
    };
  }

  const isRecipient =
    target.receivedByEmail.toLowerCase() === payload.actorEmail.toLowerCase();
  if (decision !== "void" && !isRecipient && !payload.isAdminWitness) {
    return {
      ok: false,
      error: `Only ${target.receivedByName} (${target.receivedByEmail}) or an authorized IT witness can complete this BAST.`,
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

    const signatureRecord: BastSignaturePayload = {
      strokes: payload.signature.strokes,
      pngDataUrl: payload.signature.pngDataUrl ?? null,
      signedAt: payload.timestamp,
      signerName: payload.actorName,
      signerEmail: payload.actorEmail,
    };

    const updatedDoc: BastDocumentRecord = {
      ...target,
      status: BAST_STATUS_MAP.SIGNED,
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
    decision === "rejected" ? BAST_STATUS_MAP.REJECTED : BAST_STATUS_MAP.VOID;
  const updatedDoc: BastDocumentRecord = {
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

function rollbackItemsInConnectedStores(doc: BastDocumentRecord): void {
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
          notes: `Rollback from ${doc.status.label} ${doc.bastNumber}`,
          bastNumber: doc.bastNumber,
        });
      }
    } else if (item.itemKind === "consumable") {
      const existing = consumables.find((c) => c.id === item.sourceId);
      if (existing) {
        restockConsumableInStore(existing.id, {
          quantity: item.qty,
          referenceNo: doc.bastNumber,
          source: `Rollback (${doc.status.label})`,
          notes: `Restored ${item.qty} ${existing.unit} after ${doc.bastNumber} was ${doc.status.label.toLowerCase()}.`,
        });
      }
    }
  }
}

export function signOrRejectBastInStore(
  bastId: string,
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
): { ok: true; doc: BastDocumentRecord } | { ok: false; error: string } {
  const currentDocs = readSnapshot();
  const result = transitionBastDecision(currentDocs, bastId, decision, {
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

export function voidBastInStore(
  bastId: string,
  input: { actorEmail: string; actorName: string; reason: string },
): { ok: true; doc: BastDocumentRecord } | { ok: false; error: string } {
  const currentDocs = readSnapshot();
  const result = transitionBastDecision(currentDocs, bastId, "void", {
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

export function resetBastStore(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(BAST_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  }
  cachedRawJson = null;
  cachedDocs = MOCK_BAST_DOCUMENTS;
  notifyListeners();
}

export function getPublicBastVerificationSummary(
  docs: BastDocumentRecord[],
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
    bastNumber: doc.bastNumber,
    entityCode: doc.entityCode,
    entityName: doc.entityName,
    docTypeLabel: BAST_DOC_TYPE_META[doc.docType].label,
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

export function exportBastsToCsv(docs: BastDocumentRecord[]): void {
  downloadFormulaSafeCsv(
    `bast-documents-${getTodayIsoDate()}.csv`,
    [
      "BAST Number",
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
      d.bastNumber,
      BAST_DOC_TYPE_META[d.docType].label,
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

export async function exportBastsToXlsx(
  docs: BastDocumentRecord[],
): Promise<void> {
  await downloadFormulaSafeXlsx(`bast-documents-${getTodayIsoDate()}.xlsx`, {
    sheetName: "BAST Documents",
    columns: [
      { header: "BAST Number", isTextCode: true },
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
      d.bastNumber,
      BAST_DOC_TYPE_META[d.docType].label,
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
