import { Suspense } from "react";
import type { Metadata } from "next";
import { InfoIcon } from "lucide-react";

import { DashboardOverview } from "@/components/dashboard/dashboard-overview";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentActor } from "@/core/auth/session";
import { getTenantEntity } from "@/lib/design-system";

export const metadata: Metadata = {
  title: "Company Operations Overview | ITSM & ITAM Platform",
  description:
    "Company-scoped overview across IT Assets, Consumables, Licenses, Handovers, and Service Desk.",
};

async function CompanyDashboardSection({
  params,
}: {
  params: Promise<{ companyCode: string }>;
}) {
  const [{ companyCode }, actor] = await Promise.all([
    params,
    getCurrentActor(),
  ]);
  const entity = getTenantEntity(companyCode);
  const userEmail = actor?.email ?? "admin@group-a.local";

  return (
    <>
      <Alert>
        <InfoIcon />
        <AlertTitle>
          {entity.name} ({entity.code}) Workspace
        </AlertTitle>
        <AlertDescription>
          URL-scoped company view (<code className="font-mono">/c/{entity.code}/dashboard</code>). You
          can bookmark this company URL or open another PT in a separate browser
          tab.
        </AlertDescription>
      </Alert>

      <DashboardOverview userEmail={userEmail} />
    </>
  );
}

export default function CompanyDashboardPage({
  params,
}: {
  params: Promise<{ companyCode: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-lg" />}>
      <CompanyDashboardSection params={params} />
    </Suspense>
  );
}
