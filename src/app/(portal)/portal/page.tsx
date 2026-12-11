import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { WorkspaceAllDbLoader } from "@/components/layout/workspace-all-db-loader";
import { PortalDashboardView } from "@/components/portal/portal-dashboard-view";
import { Skeleton } from "@/components/ui/skeleton";
import { actorToSessionProfile, getCurrentActor } from "@/core/auth/session";

export const instant = false;

export const metadata: Metadata = {
  title: "Employee Portal | ITSM & ITAM Platform",
  description:
    "Self-service employee portal for assigned assets, digital handover signatures, and IT tickets.",
};

function PortalContentSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-12 w-72 rounded-lg" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Skeleton className="h-28 w-full rounded-lg" />
        <Skeleton className="h-28 w-full rounded-lg" />
        <Skeleton className="h-28 w-full rounded-lg" />
        <Skeleton className="h-28 w-full rounded-lg" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-44 w-full rounded-lg" />
        <Skeleton className="h-44 w-full rounded-lg" />
      </div>
    </div>
  );
}

async function PortalContent() {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }
  const session = actorToSessionProfile(actor);

  return (
    <WorkspaceAllDbLoader companyCode={session.entityCode}>
      <PortalDashboardView session={session} />
    </WorkspaceAllDbLoader>
  );
}

export default function PortalPage() {
  return (
    <Suspense fallback={<PortalContentSkeleton />}>
      <PortalContent />
    </Suspense>
  );
}
