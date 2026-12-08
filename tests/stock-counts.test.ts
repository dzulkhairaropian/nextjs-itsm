import { describe, expect, it } from "vitest";
import {
  getItemDiscrepancyState,
  MOCK_STOCK_COUNTS,
} from "@/modules/stock-counts/mock-stock-counts";
import { computeOpnameSummary } from "@/modules/stock-counts/stock-count-store";

describe("Stock Opname module", () => {
  it("detects matched, pending, shortage, and surplus states accurately", () => {
    expect(
      getItemDiscrepancyState({
        id: "1",
        itemType: "asset",
        code: "DB/NB/1",
        secondaryCode: null,
        name: "ThinkPad",
        locationName: "Storage",
        expectedQty: 1,
        countedQty: 1,
        scannedAt: "2026-12-07 09:00",
        verifiedBy: "Alex",
        notes: null,
      }).state,
    ).toBe("Matched");

    expect(
      getItemDiscrepancyState({
        id: "2",
        itemType: "asset",
        code: "DB/NB/2",
        secondaryCode: null,
        name: "Latitude",
        locationName: "Storage",
        expectedQty: 1,
        countedQty: 0,
        scannedAt: null,
        verifiedBy: null,
        notes: null,
      }).state,
    ).toBe("Pending");

    const shortage = getItemDiscrepancyState({
      id: "3",
      itemType: "consumable",
      code: "DB-CON-1",
      secondaryCode: null,
      name: "Backpack",
      locationName: "Storage",
      expectedQty: 6,
      countedQty: 5,
      scannedAt: "2026-12-07 09:10",
      verifiedBy: "Rafi",
      notes: null,
    });
    expect(shortage.state).toBe("Shortage");
    expect(shortage.variance).toBe(-1);

    const surplus = getItemDiscrepancyState({
      id: "4",
      itemType: "consumable",
      code: "DB-CON-2",
      secondaryCode: null,
      name: "Mouse",
      locationName: "Storage",
      expectedQty: 3,
      countedQty: 4,
      scannedAt: "2026-12-07 09:15",
      verifiedBy: "Rafi",
      notes: null,
    });
    expect(surplus.state).toBe("Surplus");
    expect(surplus.variance).toBe(1);
  });

  it("computes completion and discrepancy counters for seeded sessions", () => {
    const active = MOCK_STOCK_COUNTS[0];
    const summary = computeOpnameSummary(active);
    expect(summary.totalItems).toBe(4);
    expect(summary.verifiedCount).toBe(3);
    expect(summary.pendingCount).toBe(1);
    expect(summary.discrepancyCount).toBe(1);
    expect(summary.completionPct).toBe(75);
  });
});
