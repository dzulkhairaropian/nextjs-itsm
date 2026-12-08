import { Suspense } from "react";
import { redirect } from "next/navigation";

import { DEFAULT_COMPANY_CODE, normalizeCompanyCode } from "@/lib/design-system";

async function SettingsRedirectInner({
  params,
}: {
  params: Promise<{ companyCode: string }>;
}): Promise<React.ReactNode> {
  const { companyCode } = await params;
  const normalized = normalizeCompanyCode(companyCode) ?? DEFAULT_COMPANY_CODE;
  redirect(`/c/${normalized}/settings/appearance`);
}

export default function CompanySettingsIndexPage({
  params,
}: {
  params: Promise<{ companyCode: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <SettingsRedirectInner params={params} />
    </Suspense>
  );
}
