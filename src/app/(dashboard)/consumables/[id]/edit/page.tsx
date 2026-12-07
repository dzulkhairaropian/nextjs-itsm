import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { ConsumableEditRouteShell } from "@/modules/consumables/components/consumable-route-shells";
import { MOCK_CONSUMABLES } from "@/modules/consumables/mock-consumables";

export const metadata: Metadata = {
  title: "Edit Consumable | ITSM & ITAM Platform",
  description:
    "Update consumable SKU metadata, rack location, minimum threshold, and cost.",
};

export function generateStaticParams() {
  return MOCK_CONSUMABLES.map((item) => ({ id: item.id }));
}

async function ConsumableEditLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ConsumableEditRouteShell id={id} />;
}

export default function EditConsumablePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <ConsumableEditLoader params={params} />
    </Suspense>
  );
}
