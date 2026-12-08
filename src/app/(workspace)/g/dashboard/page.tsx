import { Suspense } from "react";
import type { Metadata } from "next";
import { InfoIcon } from "lucide-react";

import { GroupDashboardView } from "@/components/dashboard/group-dashboard-view";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentActor } from "@/core/auth/session";
import { BastDbHydrator } from "@/modules/bast/components/bast-db-hydrator";
import { loadWorkspaceBastsForCurrentActor } from "@/modules/bast/queries";
import { ItamDbHydrator } from "@/modules/itam/components/itam-db-hydrator";
import { loadWorkspaceAssetsForCurrentActor } from "@/modules/itam/queries";

export const metadata: Metadata = {
  title: "Group Operations | ITSM & ITAM Platform",
  description:
    "Consolidated Group A overview across PT Daya Buana, PT ABC, and PT DEF.",
};

async function GroupDashboardSection() {
  const [actor, dbAssets, dbBasts] = await Promise.all([
    getCurrentActor(),
    loadWorkspaceAssetsForCurrentActor("GRPA"),
    loadWorkspaceBastsForCurrentActor("GRPA"),
  ]);
  const userEmail = actor?.email ?? "admin@group-a.local";

  return (
    <>
      <ItamDbHydrator assets={dbAssets} />
      <BastDbHydrator basts={dbBasts} />
      <Alert>
        <InfoIcon />
        <AlertTitle>Group A Consolidated Workspace (/g/dashboard)</AlertTitle>
        <AlertDescription>
          Viewing live cross-subsidiary metrics for Group A. Select any PT card
          below or use the header switcher (or <kbd className="font-mono">Ctrl+K</kbd>) to
          isolate inventory under{" "}
          <code className="font-mono">/c/[companyCode]/...</code>.
        </AlertDescription>
      </Alert>

      <GroupDashboardView userEmail={userEmail} />
    </>
  );
}

export default function GroupDashboardPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <GroupDashboardSection />
    </Suspense>
  );
}
