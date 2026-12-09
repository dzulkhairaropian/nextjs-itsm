import type { AssetRecord } from "@/modules/itam/mock-assets";
import type { ComponentRecord } from "@/modules/components/mock-components";
import type { ConsumableRecord } from "@/modules/consumables/mock-consumables";
import type { LicenseRecord } from "@/modules/licenses/mock-licenses";

export interface AssetDepreciationResult {
  purchaseCostIdr: number;
  bookValueIdr: number;
  accumulatedDepreciationIdr: number;
  depreciationPct: number;
  isFullyDepreciated: boolean;
  monthsElapsed: number;
  usefulLifeMonths: number;
  remainingMonths: number;
}

export function getDefaultUsefulLifeMonths(
  category: AssetRecord["category"],
): number {
  switch (category) {
    case "Notebook":
      return 36;
    case "Desktop":
    case "Monitor":
      return 48;
    case "Printer":
      return 60;
    default:
      return 36;
  }
}

function monthsBetween(startIso: string, refDate: Date): number {
  const start = new Date(startIso);
  if (Number.isNaN(start.getTime())) return 0;
  const years = refDate.getFullYear() - start.getFullYear();
  const months = refDate.getMonth() - start.getMonth();
  const raw = years * 12 + months;
  return Math.max(0, raw);
}

/**
 * Straight-line depreciation calculation mirroring Assetika's book-value logic
 * with a residual salvage floor.
 */
export function computeAssetDepreciation(
  asset: Pick<AssetRecord, "purchaseCostIdr" | "purchaseDate" | "category">,
  options?: {
    usefulLifeMonths?: number;
    salvageValueIdr?: number;
    referenceDate?: Date;
  },
): AssetDepreciationResult {
  const cost = Math.max(0, Number(asset.purchaseCostIdr) || 0);
  const life = Math.max(
    1,
    options?.usefulLifeMonths ?? getDefaultUsefulLifeMonths(asset.category),
  );
  const salvage = Math.min(
    cost,
    Math.max(0, options?.salvageValueIdr ?? (cost > 500_000 ? 500_000 : 0)),
  );
  const refDate = options?.referenceDate ?? new Date();
  const elapsed = monthsBetween(asset.purchaseDate, refDate);
  const clampedElapsed = Math.min(life, elapsed);

  const depreciableBase = Math.max(0, cost - salvage);
  const monthlyDep = depreciableBase / life;
  const accumulated = Math.round(
    Math.min(depreciableBase, monthlyDep * clampedElapsed),
  );
  const bookValue = Math.max(salvage, Math.round(cost - accumulated));
  const pct = cost > 0 ? Math.round((accumulated / cost) * 100) : 0;

  return {
    purchaseCostIdr: cost,
    bookValueIdr: bookValue,
    accumulatedDepreciationIdr: accumulated,
    depreciationPct: pct,
    isFullyDepreciated: elapsed >= life && cost > 0,
    monthsElapsed: elapsed,
    usefulLifeMonths: life,
    remainingMonths: Math.max(0, life - elapsed),
  };
}

export interface FinanceDashboardMetrics {
  totalPurchaseCostIdr: number;
  totalBookValueIdr: number;
  totalAccumulatedDepreciationIdr: number;
  avgAssetCostIdr: number;
  totalMaintenanceCostIdr: number;
  licenseAnnualSpendIdr: number;
  consumablesStockValueIdr: number;
  componentsStockValueIdr: number;
  depreciatedPct: number;
  spendByYear: Array<{
    year: string;
    purchaseCostIdr: number;
    assetCount: number;
  }>;
  costByCategory: Array<{
    category: string;
    purchaseCostIdr: number;
    bookValueIdr: number;
    assetCount: number;
  }>;
  costByDepartment: Array<{
    departmentName: string;
    purchaseCostIdr: number;
    bookValueIdr: number;
    assetCount: number;
  }>;
  highValueAssets: Array<AssetRecord & AssetDepreciationResult>;
  fullyDepreciatedAssets: Array<AssetRecord & AssetDepreciationResult>;
}

export function computeFinanceDashboardMetrics(
  assets: AssetRecord[],
  licenses: LicenseRecord[],
  consumables: ConsumableRecord[],
  components: ComponentRecord[],
  referenceDate?: Date,
): FinanceDashboardMetrics {
  const activeAssets = assets.filter((a) => a.status.code !== "DISPOSED");

  let totalPurchaseCostIdr = 0;
  let totalBookValueIdr = 0;
  let totalAccumulatedDepreciationIdr = 0;
  let totalMaintenanceCostIdr = 0;

  const yearMap = new Map<string, { purchaseCostIdr: number; assetCount: number }>();
  const catMap = new Map<
    string,
    { purchaseCostIdr: number; bookValueIdr: number; assetCount: number }
  >();
  const deptMap = new Map<
    string,
    { purchaseCostIdr: number; bookValueIdr: number; assetCount: number }
  >();

  const enriched: Array<AssetRecord & AssetDepreciationResult> = [];

  for (const a of activeAssets) {
    const dep = computeAssetDepreciation(a, { referenceDate });
    totalPurchaseCostIdr += dep.purchaseCostIdr;
    totalBookValueIdr += dep.bookValueIdr;
    totalAccumulatedDepreciationIdr += dep.accumulatedDepreciationIdr;

    for (const m of a.maintenanceHistory) {
      totalMaintenanceCostIdr += m.costIdr;
    }

    const year = a.purchaseDate.slice(0, 4) || "2026";
    const yEntry = yearMap.get(year) ?? { purchaseCostIdr: 0, assetCount: 0 };
    yEntry.purchaseCostIdr += dep.purchaseCostIdr;
    yEntry.assetCount += 1;
    yearMap.set(year, yEntry);

    const cEntry = catMap.get(a.category) ?? {
      purchaseCostIdr: 0,
      bookValueIdr: 0,
      assetCount: 0,
    };
    cEntry.purchaseCostIdr += dep.purchaseCostIdr;
    cEntry.bookValueIdr += dep.bookValueIdr;
    cEntry.assetCount += 1;
    catMap.set(a.category, cEntry);

    const dName = a.departmentName || a.departmentCode || "Unassigned";
    const dEntry = deptMap.get(dName) ?? {
      purchaseCostIdr: 0,
      bookValueIdr: 0,
      assetCount: 0,
    };
    dEntry.purchaseCostIdr += dep.purchaseCostIdr;
    dEntry.bookValueIdr += dep.bookValueIdr;
    dEntry.assetCount += 1;
    deptMap.set(dName, dEntry);

    enriched.push({ ...a, ...dep });
  }

  const licenseAnnualSpendIdr = licenses.reduce(
    (sum, l) => sum + (Number(l.purchaseCostIdr) || 0),
    0,
  );
  const consumablesStockValueIdr = consumables.reduce(
    (sum, c) => sum + c.qtyAvailable * (Number(c.unitCostIdr) || 0),
    0,
  );
  const componentsStockValueIdr = components.reduce(
    (sum, c) => sum + c.qtyTotal * (Number(c.purchaseCostIdr) || 0),
    0,
  );

  return {
    totalPurchaseCostIdr,
    totalBookValueIdr,
    totalAccumulatedDepreciationIdr,
    avgAssetCostIdr:
      activeAssets.length > 0
        ? Math.round(totalPurchaseCostIdr / activeAssets.length)
        : 0,
    totalMaintenanceCostIdr,
    licenseAnnualSpendIdr,
    consumablesStockValueIdr,
    componentsStockValueIdr,
    depreciatedPct:
      totalPurchaseCostIdr > 0
        ? Math.round(
            (totalAccumulatedDepreciationIdr / totalPurchaseCostIdr) * 100,
          )
        : 0,
    spendByYear: Array.from(yearMap.entries())
      .map(([year, v]) => ({ year, ...v }))
      .sort((a, b) => a.year.localeCompare(b.year)),
    costByCategory: Array.from(catMap.entries())
      .map(([category, v]) => ({ category, ...v }))
      .sort((a, b) => b.purchaseCostIdr - a.purchaseCostIdr),
    costByDepartment: Array.from(deptMap.entries())
      .map(([departmentName, v]) => ({ departmentName, ...v }))
      .sort((a, b) => b.purchaseCostIdr - a.purchaseCostIdr),
    highValueAssets: [...enriched]
      .sort((a, b) => b.purchaseCostIdr - a.purchaseCostIdr)
      .slice(0, 6),
    fullyDepreciatedAssets: enriched.filter((a) => a.isFullyDepreciated),
  };
}
