import { Suspense } from "react";
import { MasterDbHydrator } from "@/modules/master/components/master-db-hydrator";
import { loadMasterDatasetForCurrentActor } from "@/modules/master/queries";

async function MasterDbLoader({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  const { companyCode } = await params;
  const dataset = await loadMasterDatasetForCurrentActor(companyCode);

  return (
    <>
      <MasterDbHydrator dataset={dataset} />
      {children}
    </>
  );
}

export default function MasterDbLayout({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={children}>
      <MasterDbLoader params={params}>{children}</MasterDbLoader>
    </Suspense>
  );
}
