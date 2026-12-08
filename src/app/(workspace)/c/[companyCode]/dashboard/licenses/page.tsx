import type { Metadata } from "next";
import { Suspense } from "react";
import { LicensesModuleDashboard } from "@/components/dashboard/module-dashboards";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Licenses & Seats Dashboard | ITSM & ITAM Platform",
};

export default function CompanyLicensesDashboardPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <LicensesModuleDashboard />
    </Suspense>
  );
}
