import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { ComponentsInventoryView } from "@/modules/components/components-inventory-view";

export const metadata: Metadata = {
  title: "Components | ITSM & ITAM Platform",
  description:
    "Manage modular internal hardware parts, spare inventory, and asset installations.",
};

export default function ComponentsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <ComponentsInventoryView />
    </Suspense>
  );
}
