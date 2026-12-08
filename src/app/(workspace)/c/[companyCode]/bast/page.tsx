import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { BastLedgerView } from "@/modules/bast/components/bast-ledger-view";

export const metadata: Metadata = {
  title: "Handover Notes | ITSM & ITAM Platform",
  description:
    "Manage official equipment handover notes, digital signatures, and atomic rollbacks.",
};

export default function BastPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <BastLedgerView />
    </Suspense>
  );
}
