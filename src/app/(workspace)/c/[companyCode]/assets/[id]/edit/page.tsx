import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { AssetEditRouteShell } from "@/modules/itam/components/asset-route-shells";
import { MOCK_ASSETS } from "@/modules/itam/mock-assets";

export const metadata: Metadata = {
  title: "Edit IT Asset | ITSM & ITAM Platform",
  description: "Update hardware asset placement, status, specifications, and procurement details.",
};

export function generateStaticParams() {
  return MOCK_ASSETS.map((asset) => ({ id: asset.id }));
}

async function AssetEditLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AssetEditRouteShell id={id} />;
}

export default function EditAssetPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <AssetEditLoader params={params} />
    </Suspense>
  );
}
