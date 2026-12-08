import { Suspense } from "react";
import { BastDbHydrator } from "@/modules/bast/components/bast-db-hydrator";
import { loadWorkspaceBastsForCurrentActor } from "@/modules/bast/queries";
import { ItamDbHydrator } from "@/modules/itam/components/itam-db-hydrator";
import { loadWorkspaceAssetsForCurrentActor } from "@/modules/itam/queries";

async function BastDbLoader({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  const { companyCode } = await params;
  const [dbBasts, dbAssets] = await Promise.all([
    loadWorkspaceBastsForCurrentActor(companyCode),
    loadWorkspaceAssetsForCurrentActor(companyCode),
  ]);

  return (
    <>
      <BastDbHydrator basts={dbBasts} />
      <ItamDbHydrator assets={dbAssets} />
      {children}
    </>
  );
}

export default function BastDbLayout({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={children}>
      <BastDbLoader params={params}>{children}</BastDbLoader>
    </Suspense>
  );
}
