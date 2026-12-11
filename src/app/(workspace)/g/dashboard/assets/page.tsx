import type { Metadata } from "next";
import { Suspense } from "react";
import { AssetsModuleDashboard } from "@/components/dashboard/module-dashboards";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Group IT Assets Dashboard | ITSM & ITAM Platform",
};

export default function GroupAssetsDashboardPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-lg" />}>
      <AssetsModuleDashboard />
    </Suspense>
  );
}
