import { Suspense } from "react";
import { BastDbHydrator } from "@/modules/bast/components/bast-db-hydrator";
import { loadWorkspaceBastsForCurrentActor } from "@/modules/bast/queries";
import { ItamDbHydrator } from "@/modules/itam/components/itam-db-hydrator";
import { loadWorkspaceAssetsForCurrentActor } from "@/modules/itam/queries";

async function CompanyDashboardDbLoader({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  const { companyCode } = await params;
  const [dbAssets, dbBasts] = await Promise.all([
    loadWorkspaceAssetsForCurrentActor(companyCode),
    loadWorkspaceBastsForCurrentActor(companyCode),
  ]);

  return (
    <>
      <ItamDbHydrator assets={dbAssets} />
      <BastDbHydrator basts={dbBasts} />
      {children}
    </>
  );
}

export default function CompanyDashboardLayout({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={children}>
      <CompanyDashboardDbLoader params={params}>
        {children}
      </CompanyDashboardDbLoader>
    </Suspense>
  );
}
