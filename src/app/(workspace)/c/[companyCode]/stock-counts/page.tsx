import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { StockCountsLedgerView } from "@/modules/stock-counts/components/stock-counts-ledger-view";

export const metadata: Metadata = {
  title: "Stock Opname | ITSM & ITAM Platform",
  description: "Physical QR & Barcode inventory counts and discrepancy reconciliation.",
};

export default function StockCountsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-lg" />}>
      <StockCountsLedgerView />
    </Suspense>
  );
}
