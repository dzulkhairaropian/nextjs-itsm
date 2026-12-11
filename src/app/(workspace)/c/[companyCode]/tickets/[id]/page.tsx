import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { TicketDetailRouteShell } from "@/modules/itsm/components/ticket-route-shells";

export const metadata: Metadata = {
  title: "Ticket Detail | ITSM & ITAM Platform",
  description: "Inspect SLA timers, public/internal notes, and linked Handover Note.",
};

async function TicketDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <TicketDetailRouteShell ticketId={id} />;
}

export default function TicketDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-lg" />}>
      <TicketDetailLoader params={params} />
    </Suspense>
  );
}
