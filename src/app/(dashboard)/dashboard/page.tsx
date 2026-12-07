import { Suspense } from "react";
import type { Metadata } from "next";
import { InfoIcon } from "lucide-react";

import { DashboardOverview } from "@/components/dashboard/dashboard-overview";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { getDemoSession } from "@/modules/iam/demo-session";

export const metadata: Metadata = {
  title: "IT Fleet Operations | ITSM & ITAM Platform",
  description:
    "Admin Console overview for hardware deployment, lifecycle, and service operations.",
};

async function DashboardOverviewSection() {
  const session = await getDemoSession();
  const userEmail = session?.email ?? "admin@group-a.local";

  return (
    <>
      <Alert>
        <InfoIcon />
        <AlertTitle>Demo Admin Preview Session</AlertTitle>
        <AlertDescription>
          You are viewing the Admin Console in demo mode with sample Group A
          metrics. Database persistence, PostgreSQL RLS, and live CRUD modules
          will be wired in upcoming Phase 0–3 tasks.
        </AlertDescription>
      </Alert>

      <DashboardOverview userEmail={userEmail} />
    </>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <DashboardOverviewSection />
    </Suspense>
  );
}
