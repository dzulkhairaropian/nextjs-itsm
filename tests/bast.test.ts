import { describe, expect, it } from "vitest";

import {
  getNextBastDocNumber,
  getPublicBastVerificationSummary,
  transitionBastDecision,
  validateSameEntityInvariant,
  validateSignaturePayload,
} from "@/modules/bast/bast-store";
import { MOCK_BAST_DOCUMENTS } from "@/modules/bast/mock-bast";
import { MOCK_CONSUMABLES } from "@/modules/consumables/mock-consumables";
import { ASSET_STATUS_MAP, MOCK_ASSETS } from "@/modules/itam/mock-assets";

describe("BAST Unified Module invariants & security guards", () => {
  it("enforces SEC-03 Same-Entity Invariant across recipient, assets, and consumables", () => {
    const dbRtdAsset = {
      ...MOCK_ASSETS[0],
      id: "db-rtd-test",
      entityCode: "DB" as const,
      status: ASSET_STATUS_MAP.RTD,
      assignedUser: null,
    };
    const abcAsset = {
      ...MOCK_ASSETS[0],
      id: "abc-rtd-test",
      assetTag: "ABC/NB/261207/001",
      entityCode: "ABC" as const,
      status: ASSET_STATUS_MAP.RTD,
      assignedUser: null,
    };
    const dbConsumable = {
      ...MOCK_CONSUMABLES[0],
      entityCode: "DB" as const,
      qtyAvailable: 5,
    };
    const abcConsumable = {
      ...MOCK_CONSUMABLES[0],
      id: "abc-con-1",
      sku: "ABC-CON-001",
      entityCode: "ABC" as const,
      qtyAvailable: 5,
    };

    // Valid same-entity bundle
    expect(
      validateSameEntityInvariant({
        entityCode: "DB",
        receivedByEntityCode: "DB",
        assets: [dbRtdAsset],
        consumables: [{ record: dbConsumable, qty: 2 }],
        docType: "HO",
      }),
    ).toEqual({ ok: true });

    // Cross-entity asset blocked
    const crossAsset = validateSameEntityInvariant({
      entityCode: "DB",
      receivedByEntityCode: "DB",
      assets: [abcAsset],
      consumables: [],
      docType: "HO",
    });
    expect(crossAsset.ok).toBe(false);

    // Cross-entity consumable blocked
    const crossConsumable = validateSameEntityInvariant({
      entityCode: "DB",
      receivedByEntityCode: "DB",
      assets: [],
      consumables: [{ record: abcConsumable, qty: 1 }],
      docType: "HO",
    });
    expect(crossConsumable.ok).toBe(false);

    // Cross-entity recipient blocked
    const crossRecipient = validateSameEntityInvariant({
      entityCode: "DB",
      receivedByEntityCode: "ABC",
      assets: [dbRtdAsset],
      consumables: [],
      docType: "HO",
    });
    expect(crossRecipient.ok).toBe(false);

    // Over-stock consumable blocked
    const overStock = validateSameEntityInvariant({
      entityCode: "DB",
      receivedByEntityCode: "DB",
      assets: [],
      consumables: [{ record: dbConsumable, qty: 99 }],
      docType: "HO",
    });
    expect(overStock.ok).toBe(false);
  });

  it("blocks SVG signature payloads per SEC-04 and accepts valid PNG or strokes", () => {
    expect(
      validateSignaturePayload({
        strokes: [],
        pngDataUrl: "data:image/svg+xml;base64,PHN2Zz4=",
      }).ok,
    ).toBe(false);

    expect(
      validateSignaturePayload({
        strokes: [],
        pngDataUrl: null,
      }).ok,
    ).toBe(false);

    expect(
      validateSignaturePayload({
        strokes: [
          [
            { x: 10, y: 20 },
            { x: 50, y: 40 },
          ],
        ],
        pngDataUrl: "data:image/png;base64,iVBORw0KGgo=",
      }).ok,
    ).toBe(true);
  });

  it("enforces principal verification and SEC-02 anti-double-rollback guard", () => {
    const pendingDoc = MOCK_BAST_DOCUMENTS.find(
      (d) => d.status.isPendingSignature,
    )!;

    // Unauthorized signer blocked
    const wrongSigner = transitionBastDecision(
      MOCK_BAST_DOCUMENTS,
      pendingDoc.id,
      "signed",
      {
        actorEmail: "intruder@pt-db.local",
        actorName: "Intruder",
        signature: {
          strokes: [
            [
              { x: 1, y: 1 },
              { x: 10, y: 10 },
            ],
          ],
        },
        timestamp: "2026-12-08 09:00",
      },
    );
    expect(wrongSigner.ok).toBe(false);

    // First rejection triggers rollback once
    const firstReject = transitionBastDecision(
      MOCK_BAST_DOCUMENTS,
      pendingDoc.id,
      "rejected",
      {
        actorEmail: pendingDoc.receivedByEmail,
        actorName: pendingDoc.receivedByName,
        reason: "Unit screen dead pixel",
        timestamp: "2026-12-08 09:05",
      },
    );
    expect(firstReject.ok).toBe(true);
    if (!firstReject.ok) return;
    expect(firstReject.shouldRollbackItems).toBe(true);
    expect(firstReject.updatedDoc.rolledBackAt).toBe("2026-12-08 09:05");

    // Second rejection/void replay MUST fail to prevent double-restoring stock
    const replayReject = transitionBastDecision(
      firstReject.nextDocs,
      pendingDoc.id,
      "rejected",
      {
        actorEmail: pendingDoc.receivedByEmail,
        actorName: pendingDoc.receivedByName,
        reason: "Replay attempt",
        timestamp: "2026-12-08 09:06",
      },
    );
    expect(replayReject.ok).toBe(false);
  });

  it("exposes data-minimized public verification summary without PII", () => {
    const summary = getPublicBastVerificationSummary(
      MOCK_BAST_DOCUMENTS,
      "BAST-DB-HO-2612-0001",
    );
    expect(summary).not.toBeNull();
    expect(summary?.bastNumber).toBe("BAST/DB/HO/2612/0001");
    expect(summary?.recipientInitials).toBe("D*** K***");
    expect(JSON.stringify(summary)).not.toContain("dina.kusuma@pt-db.local");

    const nextNumber = getNextBastDocNumber(MOCK_BAST_DOCUMENTS, "DB", "HO");
    expect(nextNumber).toMatch(/^BAST\/DB\/HO\/\d{4}\/\d{4}$/);
  });
});
