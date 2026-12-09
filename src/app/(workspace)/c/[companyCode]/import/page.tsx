import type { Metadata } from "next";
import { Suspense } from "react";
import { WorkspaceAllDbLoader } from "@/components/layout/workspace-all-db-loader";
import { Skeleton } from "@/components/ui/skeleton";
import { BulkImportView } from "@/modules/operations/components/bulk-import-view";

export const metadata: Metadata = {
  title: "Bulk CSV & Excel Import | ITSM & ITAM Platform",
};

async function ImportDbWrapper({
  params,
}: {
  params: Promise<{ companyCode: string }>;
}) {
  const { companyCode } = await params;
  return (
    <WorkspaceAllDbLoader companyCode={companyCode}>
      <BulkImportView />
    </WorkspaceAllDbLoader>
  );
}

export default function BulkImportPage({
  params,
}: {
  params: Promise<{ companyCode: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <ImportDbWrapper params={params} />
    </Suspense>
  );
}
