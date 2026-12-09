import { Suspense } from "react";
import { ConsumableDbHydrator } from "@/modules/consumables/components/consumable-db-hydrator";
import { loadWorkspaceConsumablesForCurrentActor } from "@/modules/consumables/queries";

async function ConsumablesDbLoader({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  const { companyCode } = await params;
  const items = await loadWorkspaceConsumablesForCurrentActor(companyCode);

  return (
    <>
      <ConsumableDbHydrator items={items} />
      {children}
    </>
  );
}

export default function ConsumablesDbLayout({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={children}>
      <ConsumablesDbLoader params={params}>{children}</ConsumablesDbLoader>
    </Suspense>
  );
}
