import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { AssetCheckoutRouteShell } from "@/modules/itam/components/asset-route-shells";
import { MOCK_ASSETS } from "@/modules/itam/mock-assets";

export const metadata: Metadata = {
  title: "Asset Checkout | ITSM & ITAM Platform",
  description:
    "Assign an IT hardware asset to an employee holder, set return dates, and issue an Equipment Handover Note.",
};

export function generateStaticParams() {
  return MOCK_ASSETS.map((asset) => ({ id: asset.id }));
}

async function AssetCheckoutLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AssetCheckoutRouteShell id={id} />;
}

export default function AssetCheckoutPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <AssetCheckoutLoader params={params} />
    </Suspense>
  );
}
