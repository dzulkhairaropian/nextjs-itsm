import { Suspense } from "react";
import { ItamDbHydrator } from "@/modules/itam/components/itam-db-hydrator";
import { loadWorkspaceAssetsForCurrentActor } from "@/modules/itam/queries";

async function AssetsDbLoader({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  const { companyCode } = await params;
  const dbAssets = await loadWorkspaceAssetsForCurrentActor(companyCode);

  return (
    <>
      <ItamDbHydrator assets={dbAssets} />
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
