import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { BastNewWizard } from "@/modules/bast/components/bast-new-wizard";

export const metadata: Metadata = {
  title: "New Handover Note | ITSM & ITAM Platform",
  description:
    "Issue an official handover note bundling multiple IT Assets and Consumables.",
};

export default function BastNewPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <BastNewWizard />
    </Suspense>
  );
}
