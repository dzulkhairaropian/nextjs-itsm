import type { Metadata } from "next";
import { Suspense } from "react";
import { FinanceModuleDashboard } from "@/components/dashboard/finance-dashboard";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Financial Dashboard | ITSM & ITAM Platform",
};

export default function CompanyFinanceDashboardPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <FinanceModuleDashboard />
    </Suspense>
  );
}
