import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { ConsumableForm } from "@/modules/consumables/components/consumable-form";

export const metadata: Metadata = {
  title: "Add Consumable | ITSM & ITAM Platform",
  description:
    "Register a new IT consumable SKU with atomic SKU preview and minimum stock alerts.",
};

export default function NewConsumablePage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <ConsumableForm />
    </Suspense>
  );
}
