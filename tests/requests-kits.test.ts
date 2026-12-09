import { describe, expect, it } from "vitest";
import { parseCsvImportText } from "@/modules/operations/import-parser";
import {
  MOCK_ASSET_KITS,
  MOCK_ASSET_REQUESTS,
} from "@/modules/requests/mock-requests";

describe("Requests, Asset Kits & Bulk Import Parser", () => {
  it("provides preconfigured onboarding kit templates with bundle items", () => {
    expect(MOCK_ASSET_KITS.length).toBeGreaterThanOrEqual(2);
    expect(MOCK_ASSET_KITS[0].items.length).toBeGreaterThanOrEqual(2);
    expect(MOCK_ASSET_REQUESTS.length).toBeGreaterThanOrEqual(2);
  });

  it("parses and validates asset CSV rows with entity normalization", () => {
    const csv = [
      "entityCode,productCode,productName,category,brand,serialNumber,departmentCode,locationName,purchaseDate,purchaseCostIdr",
      "DB,NB,ThinkPad L14 Gen 4,Notebook,Lenovo,SN-TEST-01,IT,Warehouse A,2026-12-01,16000000",
      "ABC,NB,,Notebook,Dell,,SLS,Warehouse B,2026-12-01,10000000",
    ].join("\n");

    const rows = parseCsvImportText(csv, "assets");
    expect(rows).toHaveLength(2);
    expect(rows[0].valid).toBe(true);
    expect(rows[0].assetPayload?.entityCode).toBe("DB");
    expect(rows[0].assetPayload?.purchaseCostIdr).toBe(16_000_000);
    expect(rows[1].valid).toBe(false);
    expect(rows[1].error).toContain("Missing serialNumber");
  });

  it("parses consumable CSV rows cleanly", () => {
    const csv = [
      "entityCode,itemCode,name,category,manufacturer,locationName,unit,qtyAvailable,minAmt,unitCostIdr",
      "DEF,TON-HP-85A,HP 85A Toner Cartridge,Printing & Toner,HP,DEF Storage,box,6,2,850000",
    ].join("\n");

    const rows = parseCsvImportText(csv, "consumables");
    expect(rows).toHaveLength(1);
    expect(rows[0].valid).toBe(true);
    expect(rows[0].consumablePayload?.entityCode).toBe("DEF");
    expect(rows[0].consumablePayload?.category).toBe("Printing & Toner");
  });
});
