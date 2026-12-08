import { Suspense } from "react";
import { ItamDbHydrator } from "@/modules/itam/components/itam-db-hydrator";
import { loadWorkspaceAssetsForCurrentActor } from "@/modules/itam/queries";
import { MasterDbHydrator } from "@/modules/master/components/master-db-hydrator";
import { loadMasterDatasetForCurrentActor } from "@/modules/master/queries";

async function AssetsDbLoader({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  const { companyCode } = await params;
  const [dbAssets, masterDataset] = await Promise.all([
    loadWorkspaceAssetsForCurrentActor(companyCode),
    loadMasterDatasetForCurrentActor(companyCode),
  ]);

  return (
    <>
      <ItamDbHydrator assets={dbAssets} />
      <MasterDbHydrator dataset={masterDataset} />
      {children}
    </>
  );
}

export default function AssetsDbLayout({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={children}>
      <AssetsDbLoader params={params}>{children}</AssetsDbLoader>
    </Suspense>
  );
}
