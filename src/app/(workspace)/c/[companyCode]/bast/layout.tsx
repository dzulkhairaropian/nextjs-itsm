import { Suspense } from "react";
import { handoverDbHydrator } from "@/modules/handover/components/handover-db-hydrator";
import { loadWorkspacehandoversForCurrentActor } from "@/modules/handover/queries";
import { ItamDbHydrator } from "@/modules/itam/components/itam-db-hydrator";
import { loadWorkspaceAssetsForCurrentActor } from "@/modules/itam/queries";

async function handoverDbLoader({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  const { companyCode } = await params;
  const [dbhandovers, dbAssets] = await Promise.all([
    loadWorkspacehandoversForCurrentActor(companyCode),
    loadWorkspaceAssetsForCurrentActor(companyCode),
  ]);

  return (
    <>
      <handoverDbHydrator handovers={dbhandovers} />
      <ItamDbHydrator assets={dbAssets} />
      {children}
    </>
  );
}

export default function handoverDbLayout({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={children}>
      <handoverDbLoader params={params}>{children}</handoverDbLoader>
    </Suspense>
  );
}
