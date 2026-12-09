import { Suspense } from "react";
import { ConsumableDbHydrator } from "@/modules/consumables/components/consumable-db-hydrator";
import { loadWorkspaceConsumablesForCurrentActor } from "@/modules/consumables/queries";
import { ItamDbHydrator } from "@/modules/itam/components/itam-db-hydrator";
import { loadWorkspaceAssetsForCurrentActor } from "@/modules/itam/queries";
import { StockCountDbHydrator } from "@/modules/stock-counts/components/stock-count-db-hydrator";
import { loadWorkspaceStockCountsForCurrentActor } from "@/modules/stock-counts/queries";

async function StockCountsDbLoader({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  const { companyCode } = await params;
  const [sessions, assets, consumables] = await Promise.all([
    loadWorkspaceStockCountsForCurrentActor(companyCode),
    loadWorkspaceAssetsForCurrentActor(companyCode),
    loadWorkspaceConsumablesForCurrentActor(companyCode),
  ]);

  return (
    <>
      <StockCountDbHydrator sessions={sessions} />
      <ItamDbHydrator assets={assets} />
      <ConsumableDbHydrator items={consumables} />
      {children}
    </>
  );
}

export default function StockCountsDbLayout({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={children}>
      <StockCountsDbLoader params={params}>{children}</StockCountsDbLoader>
    </Suspense>
  );
}
