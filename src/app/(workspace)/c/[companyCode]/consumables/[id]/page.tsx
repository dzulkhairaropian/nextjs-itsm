import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { ConsumableDetailRouteShell } from "@/modules/consumables/components/consumable-route-shells";
import { MOCK_CONSUMABLES } from "@/modules/consumables/mock-consumables";

export const metadata: Metadata = {
  title: "Consumable Detail | ITSM & ITAM Platform",
  description:
    "Inspect consumable stock balance, rack location, and in/out handover movement history.",
};

export function generateStaticParams() {
  return MOCK_CONSUMABLES.map((item) => ({ id: item.id }));
}

async function ConsumableDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ConsumableDetailRouteShell id={id} />;
}

export default function ConsumableDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <ConsumableDetailLoader params={params} />
    </Suspense>
  );
}
