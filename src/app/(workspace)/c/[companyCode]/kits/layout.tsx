import { Suspense } from "react";
import { ConsumableDbHydrator } from "@/modules/consumables/components/consumable-db-hydrator";
import { loadWorkspaceConsumablesForCurrentActor } from "@/modules/consumables/queries";
import { ItamDbHydrator } from "@/modules/itam/components/itam-db-hydrator";
import { loadWorkspaceAssetsForCurrentActor } from "@/modules/itam/queries";
import { RequestDbHydrator } from "@/modules/requests/components/request-db-hydrator";
import { loadWorkspaceKitsForCurrentActor } from "@/modules/requests/queries";

async function KitsDbLoader({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  const { companyCode } = await params;
  const [kits, assets, consumables] = await Promise.all([
    loadWorkspaceKitsForCurrentActor(companyCode),
    loadWorkspaceAssetsForCurrentActor(companyCode),
    loadWorkspaceConsumablesForCurrentActor(companyCode),
  ]);

  return (
    <>
      <RequestDbHydrator kits={kits} />
      <ItamDbHydrator assets={assets} />
      <ConsumableDbHydrator items={consumables} />
      {children}
    </>
  );
}

export default function KitsDbLayout({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={children}>
      <KitsDbLoader params={params}>{children}</KitsDbLoader>
    </Suspense>
  );
}
