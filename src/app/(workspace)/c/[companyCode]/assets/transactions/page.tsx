import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { AssetTransactionsView } from "@/modules/itam/components/asset-transactions-view";

export const metadata: Metadata = {
  title: "Asset Transactions | ITSM & ITAM Platform",
  description:
    "Unified REA ledger for asset checkouts, check-ins, equipment handovers, transfers, audits, and servicing.",
};

export default function AssetTransactionsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-lg" />}>
      <AssetTransactionsView />
    </Suspense>
  );
}
