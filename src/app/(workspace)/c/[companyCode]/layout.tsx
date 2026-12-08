import { Suspense } from "react";
import { redirect } from "next/navigation";

import { WorkspaceShellGuard } from "@/components/layout/workspace-shell-guard";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DEFAULT_COMPANY_CODE,
  isGroupScopeCode,
  normalizeCompanyCode,
  TENANT_ENTITIES,
} from "@/lib/design-system";

export const instant = false;

export function generateStaticParams() {
  return TENANT_ENTITIES.map((entity) => ({ companyCode: entity.code }));
}

async function CompanyLayoutLoader({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  const { companyCode } = await params;

  if (isGroupScopeCode(companyCode)) {
    redirect("/g/dashboard");
  }

  const normalized = normalizeCompanyCode(companyCode);
  if (!normalized) {
    redirect(`/c/${DEFAULT_COMPANY_CODE}/dashboard`);
  }

  return (
    <WorkspaceShellGuard scopeCode={normalized}>{children}</WorkspaceShellGuard>
  );
}

export default function CompanyWorkspaceLayout({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-screen w-full" />}>
      <CompanyLayoutLoader params={params}>{children}</CompanyLayoutLoader>
    </Suspense>
  );
}
