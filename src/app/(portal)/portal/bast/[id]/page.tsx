import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Skeleton } from "@/components/ui/skeleton";
import { actorToSessionProfile, getCurrentActor } from "@/core/auth/session";
import { handoverPortalSignView } from "@/modules/handover/components/handover-portal-sign-view";

export const instant = false;

export const metadata: Metadata = {
  title: "Sign Handover Note | Employee Portal",
  description: "Review and digitally sign your equipment handover note.",
};

async function PortalhandoverSignLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }
  const session = actorToSessionProfile(actor);
  const { id } = await params;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <handoverPortalSignView handoverId={id} session={session} />
    </div>
  );
}

export default function PortalhandoverSignPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <PortalhandoverSignLoader params={params} />
    </Suspense>
  );
}
