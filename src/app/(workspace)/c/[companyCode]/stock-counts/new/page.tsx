import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { StockCountNewForm } from "@/modules/stock-counts/components/stock-count-new-form";

export const metadata: Metadata = {
  title: "New Stock Opname | ITSM & ITAM Platform",
  description: "Snapshot assets and consumables to begin a physical QR stock audit.",
};

export default function NewStockCountPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-lg" />}>
      <StockCountNewForm />
    </Suspense>
  );
}
