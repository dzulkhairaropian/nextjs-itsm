"use client";

import {
  AssetFleetHeroCard,
  AssetStatusDonutCard,
  ComponentAllocationDonutCard,
  ConsumableCheckoutsTable,
  DepartmentDonutCard,
  InstalledComponentsTable,
  LifecycleAgeBarCard,
  TopVendorsBarCard,
} from "@/components/dashboard/assets-fleet-panels";
import { KpiMetricCard } from "@/components/ds/module-section-header";
import { MOCK_COMPONENTS } from "@/modules/components/mock-components";
import { MOCK_CONSUMABLES } from "@/modules/consumables/mock-consumables";
import { computeAssetDepreciation } from "@/modules/itam/finance-utils";
import { MOCK_ASSETS, getAssetAgeYears } from "@/modules/itam/mock-assets";

export default function PreviewChartsPage() {
  const assets = MOCK_ASSETS;
  const components = MOCK_COMPONENTS;
  const consumables = MOCK_CONSUMABLES;

  const deployed = assets.filter((a) => a.status.isDeployed).length;
  const ready = assets.filter((a) => a.status.isDeployable).length;
  const service = assets.filter((a) => a.status.isInRepair).length;
  const attention = assets.filter(
    (a) => a.status.isBroken || a.status.isTerminal,
  ).length;
  const deploymentRate = Math.round((deployed / assets.length) * 100);
  const bookValue = assets.reduce(
    (sum, a) =>
      sum +
      (a.status.code === "DISPOSED"
        ? 0
        : computeAssetDepreciation(a).bookValueIdr),
    0,
  );

  const deptMap = new Map<string, number>();
  for (const a of assets) {
    deptMap.set(a.departmentName, (deptMap.get(a.departmentName) ?? 0) + 1);
  }
  const departmentBreakdown = Array.from(deptMap.entries())
    .map(([department, units]) => ({ department, units }))
    .sort((a, b) => b.units - a.units);

  const ageBuckets = [
    { bracket: "< 1 Year", units: 0 },
    { bracket: "1-2 Years", units: 0 },
    { bracket: "2-3 Years", units: 0 },
    { bracket: "3-4 Years", units: 0 },
    { bracket: "4+ Years", units: 0 },
  ];
  for (const a of assets) {
    const age = getAssetAgeYears(a.purchaseDate);
    const idx = age < 1 ? 0 : age < 2 ? 1 : age < 3 ? 2 : age < 4 ? 3 : 4;
    ageBuckets[idx].units += 1;
  }

  const vendorMap = new Map<string, number>();
  for (const a of assets) {
    vendorMap.set(a.brand, (vendorMap.get(a.brand) ?? 0) + 1);
  }
  const vendorBreakdown = Array.from(vendorMap.entries())
    .map(([vendor, units]) => ({ vendor, units }))
    .sort((a, b) => b.units - a.units);

  let installedUnits = 0;
  let readyUnits = 0;
  for (const c of components) {
    const installed = c.installations.reduce(
      (s, i) => s + i.quantity,
      0,
    );
    installedUnits += installed;
    readyUnits += Math.max(0, c.qtyTotal - installed);
  }

  return (
    <div className="flex min-h-dvh flex-col gap-5 bg-background p-6">
      <div className="grid gap-5 lg:grid-cols-12">
        <AssetFleetHeroCard
          className="lg:col-span-8"
          totalAssets={assets.length}
          totalBookValueIdr={bookValue}
          deployed={deployed}
          ready={ready}
          service={service}
          attention={attention}
          deploymentRate={deploymentRate}
        />
        <div className="flex flex-col gap-3.5 lg:col-span-4">
          <KpiMetricCard
            tone="mint"
            label="Ready to Deploy"
            value={ready}
            hint="Available for immediate allocation"
            icon={null}
          />
          <KpiMetricCard
            tone="lavender"
            label="Active Loans"
            value={1}
            hint="All loans on schedule"
            icon={null}
          />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <AssetStatusDonutCard assets={assets} />
        <DepartmentDonutCard departmentBreakdown={departmentBreakdown} />
        <ComponentAllocationDonutCard
          readyUnits={readyUnits}
          installedUnits={installedUnits}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <LifecycleAgeBarCard ageBuckets={ageBuckets} />
        <TopVendorsBarCard vendorBreakdown={vendorBreakdown} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <InstalledComponentsTable components={components} />
        <ConsumableCheckoutsTable consumables={consumables} />
      </div>
    </div>
  );
}
