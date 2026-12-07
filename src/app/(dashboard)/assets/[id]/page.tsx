import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { AssetDetailRouteShell } from "@/modules/itam/components/asset-route-shells";
import { MOCK_ASSETS } from "@/modules/itam/mock-assets";

export const metadata: Metadata = {
  title: "Asset Detail | ITSM & ITAM Platform",
  description: "Detailed IT asset lifecycle, custody, maintenance, and audit trail.",
};

export function generateStaticParams() {
  return MOCK_ASSETS.map((asset) => ({ id: asset.id }));
}

async function AssetDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AssetDetailRouteShell id={id} />;
}

export default function AssetDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <AssetDetailLoader params={params} />
    </Suspense>
  );
}
