import type { Metadata } from "next";
import { Suspense } from "react";
import { InventoryModuleDashboard } from "@/components/dashboard/module-dashboards";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Group Consumables, Parts & Opname Dashboard | ITSM & ITAM Platform",
};

export default function GroupInventoryDashboardPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <InventoryModuleDashboard />
    </Suspense>
  );
}
