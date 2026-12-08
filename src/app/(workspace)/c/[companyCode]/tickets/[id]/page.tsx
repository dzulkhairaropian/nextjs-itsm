import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { TicketDetailRouteShell } from "@/modules/itsm/components/ticket-route-shells";
import { MOCK_SERVICE_TICKETS } from "@/modules/itsm/mock-tickets";

export const metadata: Metadata = {
  title: "Ticket Detail | ITSM & ITAM Platform",
  description: "Inspect SLA timers, public/internal notes, and linked Handover Note.",
};

export function generateStaticParams() {
  return MOCK_SERVICE_TICKETS.map((t) => ({ id: t.id }));
}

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
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <TicketDetailLoader params={params} />
    </Suspense>
  );
}
