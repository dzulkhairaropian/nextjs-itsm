import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { KitsCatalogView } from "@/modules/requests/components/kits-catalog-view";

export const metadata: Metadata = {
  title: "Onboarding Asset Kits | ITSM & ITAM Platform",
};

export default function KitsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <KitsCatalogView />
    </Suspense>
  );
}
