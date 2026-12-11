import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { handoverLedgerView } from "@/modules/handover/components/handover-ledger-view";

export const metadata: Metadata = {
  title: "Handover Notes | ITSM & ITAM Platform",
  description:
    "Manage official equipment handover notes, digital signatures, and atomic rollbacks.",
};

export default function handoverPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <handoverLedgerView />
    </Suspense>
  );
}
