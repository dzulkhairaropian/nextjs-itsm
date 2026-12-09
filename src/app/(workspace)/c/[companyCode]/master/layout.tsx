import { Suspense } from "react";
import { IamDbHydrator } from "@/modules/iam/components/iam-db-hydrator";
import { loadIamDatasetForCurrentActor } from "@/modules/iam/queries";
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
  const [dataset, iamDataset] = await Promise.all([
    loadMasterDatasetForCurrentActor(companyCode),
    loadIamDatasetForCurrentActor(companyCode),
  ]);

  return (
    <>
      <MasterDbHydrator dataset={dataset} />
      <IamDbHydrator dataset={iamDataset} />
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
