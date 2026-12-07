import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { AssetCreateForm } from "@/modules/itam/components/asset-create-form";

export const metadata: Metadata = {
  title: "Add IT Asset | ITSM & ITAM Platform",
  description:
    "Register single or bulk IT hardware assets with live atomic Asset Tag and Device Name preview.",
};

export default function NewAssetPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <AssetCreateForm />
    </Suspense>
  );
}
