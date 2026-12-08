import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Skeleton } from "@/components/ui/skeleton";
import { actorToSessionProfile, getCurrentActor } from "@/core/auth/session";
import { BastPortalSignView } from "@/modules/bast/components/bast-portal-sign-view";
import { MOCK_BAST_DOCUMENTS } from "@/modules/bast/mock-bast";

export const instant = false;

export const metadata: Metadata = {
  title: "Sign Handover Note | Employee Portal",
  description: "Review and digitally sign your equipment handover note.",
};

export function generateStaticParams() {
  return MOCK_BAST_DOCUMENTS.map((doc) => ({ id: doc.id }));
}

async function PortalBastSignLoader({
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
      <BastPortalSignView bastId={id} session={session} />
    </div>
  );
}

export default function PortalBastSignPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <PortalBastSignLoader params={params} />
    </Suspense>
  );
}
