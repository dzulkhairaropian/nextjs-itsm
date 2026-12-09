import type { Metadata } from "next";
import { Suspense } from "react";
import { WorkspaceAllDbLoader } from "@/components/layout/workspace-all-db-loader";
import { Skeleton } from "@/components/ui/skeleton";
import { OperationsCalendarView } from "@/modules/operations/components/operations-calendar-view";

export const metadata: Metadata = {
  title: "Operations Calendar | ITSM & ITAM Platform",
};

async function CalendarDbWrapper({
  params,
}: {
  params: Promise<{ companyCode: string }>;
}) {
  const { companyCode } = await params;
  return (
    <WorkspaceAllDbLoader companyCode={companyCode}>
      <OperationsCalendarView />
    </WorkspaceAllDbLoader>
  );
}

export default function OperationsCalendarPage({
  params,
}: {
  params: Promise<{ companyCode: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <CalendarDbWrapper params={params} />
    </Suspense>
  );
}
