import { Suspense } from "react";
import { ComponentDbHydrator } from "@/modules/components/component-db-hydrator";
import { loadWorkspaceComponentsForCurrentActor } from "@/modules/components/queries";
import { ItamDbHydrator } from "@/modules/itam/components/itam-db-hydrator";
import { loadWorkspaceAssetsForCurrentActor } from "@/modules/itam/queries";

async function ComponentsDbLoader({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  const { companyCode } = await params;
  const [items, assets] = await Promise.all([
    loadWorkspaceComponentsForCurrentActor(companyCode),
    loadWorkspaceAssetsForCurrentActor(companyCode),
  ]);

  return (
    <>
      <ComponentDbHydrator items={items} />
      <ItamDbHydrator assets={assets} />
      {children}
    </>
  );
}

export default function ComponentsDbLayout({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={children}>
      <ComponentsDbLoader params={params}>{children}</ComponentsDbLoader>
    </Suspense>
  );
}
