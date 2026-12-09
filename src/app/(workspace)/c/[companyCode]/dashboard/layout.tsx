import { Suspense } from "react";
import { WorkspaceAllDbLoader } from "@/components/layout/workspace-all-db-loader";

async function CompanyDashboardDbWrapper({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  const { companyCode } = await params;
  return (
    <WorkspaceAllDbLoader companyCode={companyCode}>
      {children}
    </WorkspaceAllDbLoader>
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
      <CompanyDashboardDbWrapper params={params}>
        {children}
      </CompanyDashboardDbWrapper>
    </Suspense>
  );
}
