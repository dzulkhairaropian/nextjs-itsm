import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { AssetCheckinRouteShell } from "@/modules/itam/components/asset-route-shells";
import { MOCK_ASSETS } from "@/modules/itam/mock-assets";

export const metadata: Metadata = {
  title: "Asset Check-in | ITSM & ITAM Platform",
  description:
    "Inspect returning hardware, update storage condition, and issue a Return Handover Note.",
};

export function generateStaticParams() {
  return MOCK_ASSETS.map((asset) => ({ id: asset.id }));
}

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
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <AssetCheckinLoader params={params} />
    </Suspense>
  );
}
