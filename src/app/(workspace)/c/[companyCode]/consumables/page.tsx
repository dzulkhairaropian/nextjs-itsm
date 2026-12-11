import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { ConsumablesInventoryView } from "@/modules/consumables/components/consumables-inventory-view";

export const metadata: Metadata = {
  title: "Consumables | ITSM & ITAM Platform",
  description:
    "Manage IT consumable SKUs, warehouse balances, minimum stock alerts, and rack QR labels.",
};

export default function ConsumablesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-lg" />}>
      <ConsumablesInventoryView />
    </Suspense>
  );
}
