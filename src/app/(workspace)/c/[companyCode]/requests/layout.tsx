import { Suspense } from "react";
import { ConsumableDbHydrator } from "@/modules/consumables/components/consumable-db-hydrator";
import { loadWorkspaceConsumablesForCurrentActor } from "@/modules/consumables/queries";
import { RequestDbHydrator } from "@/modules/requests/components/request-db-hydrator";
import {
  loadWorkspaceKitsForCurrentActor,
  loadWorkspaceRequestsForCurrentActor,
} from "@/modules/requests/queries";

async function RequestsDbLoader({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  const { companyCode } = await params;
  const [requests, kits, consumables] = await Promise.all([
    loadWorkspaceRequestsForCurrentActor(companyCode),
    loadWorkspaceKitsForCurrentActor(companyCode),
    loadWorkspaceConsumablesForCurrentActor(companyCode),
  ]);

  return (
    <>
      <RequestDbHydrator requests={requests} kits={kits} />
      <ConsumableDbHydrator items={consumables} />
      {children}
    </>
  );
}

export default function RequestsDbLayout({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={children}>
      <RequestsDbLoader params={params}>{children}</RequestsDbLoader>
    </Suspense>
  );
}
