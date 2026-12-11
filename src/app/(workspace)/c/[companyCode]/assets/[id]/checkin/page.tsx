import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { AssetCheckinRouteShell } from "@/modules/itam/components/asset-route-shells";

export const metadata: Metadata = {
  title: "Asset Check-in | ITSM & ITAM Platform",
  description:
    "Inspect returning hardware, update storage condition, and issue a Return Handover Note.",
};

async function AssetCheckinLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AssetCheckinRouteShell id={id} />;
}

export default function AssetCheckinPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-lg" />}>
      <AssetCheckinLoader params={params} />
    </Suspense>
  );
}
