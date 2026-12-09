import { Suspense } from "react";
import { ItamDbHydrator } from "@/modules/itam/components/itam-db-hydrator";
import { loadWorkspaceAssetsForCurrentActor } from "@/modules/itam/queries";
import { LicenseDbHydrator } from "@/modules/licenses/license-db-hydrator";
import { loadWorkspaceLicensesForCurrentActor } from "@/modules/licenses/queries";

async function LicensesDbLoader({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  const { companyCode } = await params;
  const [items, assets] = await Promise.all([
    loadWorkspaceLicensesForCurrentActor(companyCode),
    loadWorkspaceAssetsForCurrentActor(companyCode),
  ]);

  return (
    <>
      <LicenseDbHydrator items={items} />
      <ItamDbHydrator assets={assets} />
      {children}
    </>
  );
}

export default function LicensesDbLayout({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={children}>
      <LicensesDbLoader params={params}>{children}</LicensesDbLoader>
    </Suspense>
  );
}
