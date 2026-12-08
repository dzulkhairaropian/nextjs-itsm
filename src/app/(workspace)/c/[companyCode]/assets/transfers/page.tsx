import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { AssetTransfersView } from "@/modules/itam/components/asset-transfers-view";

export const metadata: Metadata = {
  title: "Asset Transfers | ITSM & ITAM Platform",
  description:
    "Manage inter-location, department, and inter-entity hardware relocations.",
};

export default function AssetTransfersPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <AssetTransfersView />
    </Suspense>
  );
}
