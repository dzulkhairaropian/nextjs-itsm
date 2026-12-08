import { Suspense } from "react";
import type { Metadata } from "next";
import { InfoIcon } from "lucide-react";

import { DashboardOverview } from "@/components/dashboard/dashboard-overview";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentActor } from "@/core/auth/session";
import { getTenantEntity } from "@/lib/design-system";
import { BastDbHydrator } from "@/modules/bast/components/bast-db-hydrator";
import { loadWorkspaceBastsForCurrentActor } from "@/modules/bast/queries";
import { ItamDbHydrator } from "@/modules/itam/components/itam-db-hydrator";
import { loadWorkspaceAssetsForCurrentActor } from "@/modules/itam/queries";

export const metadata: Metadata = {
  title: "Company Operations Command Center | ITSM & ITAM Platform",
  description:
    "Unified company-scoped dashboard across IT Assets, Consumables, Components, Licenses, Handover Notes, and Service Desk.",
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
  const [dbAssets, dbBasts] = await Promise.all([
    loadWorkspaceAssetsForCurrentActor(companyCode),
    loadWorkspaceBastsForCurrentActor(companyCode),
  ]);
  const entity = getTenantEntity(companyCode);
  const userEmail = actor?.email ?? "admin@group-a.local";

  return (
    <>
      <ItamDbHydrator assets={dbAssets} />
      <BastDbHydrator basts={dbBasts} />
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
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <CompanyDashboardSection params={params} />
    </Suspense>
  );
}
