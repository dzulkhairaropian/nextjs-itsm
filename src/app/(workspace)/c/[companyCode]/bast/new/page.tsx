import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { handoverNewWizard } from "@/modules/handover/components/handover-new-wizard";

export const metadata: Metadata = {
  title: "New Handover Note | ITSM & ITAM Platform",
  description:
    "Issue an official handover note bundling multiple IT Assets and Consumables.",
};

export default function handoverNewPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-lg" />}>
      <handoverNewWizard />
    </Suspense>
  );
}
