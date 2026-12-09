import { describe, expect, it } from "vitest";
import { MOCK_COMPONENTS } from "@/modules/components/mock-components";
import { MOCK_CONSUMABLES } from "@/modules/consumables/mock-consumables";
import {
  computeAssetDepreciation,
  computeFinanceDashboardMetrics,
} from "@/modules/itam/finance-utils";
import { MOCK_ASSETS } from "@/modules/itam/mock-assets";
import { MOCK_LICENSES } from "@/modules/licenses/mock-licenses";

describe("Financial Dashboard & Straight-Line Depreciation", () => {
  it("computes straight-line book value with salvage floor for a 36-month notebook", () => {
    const dep = computeAssetDepreciation(
      {
        purchaseCostIdr: 18_500_000,
        purchaseDate: "2025-01-01",
        category: "Notebook",
      },
      { referenceDate: new Date("2026-07-01T00:00:00Z") },
    );

    expect(dep.usefulLifeMonths).toBe(36);
    expect(dep.monthsElapsed).toBe(18);
    expect(dep.accumulatedDepreciationIdr).toBe(9_000_000);
    expect(dep.bookValueIdr).toBe(9_500_000);
    expect(dep.isFullyDepreciated).toBe(false);
  });

  it("caps depreciation at salvage value when elapsed >= useful life", () => {
    const dep = computeAssetDepreciation(
      {
        purchaseCostIdr: 12_500_000,
        purchaseDate: "2020-01-01",
        category: "Notebook",
      },
      { referenceDate: new Date("2026-12-01T00:00:00Z") },
    );

    expect(dep.isFullyDepreciated).toBe(true);
    expect(dep.bookValueIdr).toBe(500_000);
    expect(dep.remainingMonths).toBe(0);
  });

  it("aggregates portfolio purchase cost, book value, and category totals", () => {
    const metrics = computeFinanceDashboardMetrics(
      MOCK_ASSETS,
      MOCK_LICENSES,
      MOCK_CONSUMABLES,
      MOCK_COMPONENTS,
      new Date("2026-12-09T00:00:00Z"),
    );

    expect(metrics.totalPurchaseCostIdr).toBeGreaterThan(0);
    expect(metrics.totalBookValueIdr).toBeLessThanOrEqual(
      metrics.totalPurchaseCostIdr,
    );
    expect(metrics.costByCategory.length).toBeGreaterThan(0);
    expect(metrics.highValueAssets.length).toBeGreaterThan(0);
  });
});
