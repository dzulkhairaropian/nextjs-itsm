import type { Metadata } from "next";
import { Suspense } from "react";
import { ServiceDeskModuleDashboard } from "@/components/dashboard/module-dashboards";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Service Desk & Handovers Dashboard | ITSM & ITAM Platform",
};

export default function CompanyServiceDeskDashboardPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-lg" />}>
      <ServiceDeskModuleDashboard />
    </Suspense>
  );
}
