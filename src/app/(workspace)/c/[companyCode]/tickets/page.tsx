import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { TicketsQueueView } from "@/modules/itsm/components/tickets-queue-view";

export const metadata: Metadata = {
  title: "Service Tickets | ITSM & ITAM Platform",
  description:
    "IT Service Desk queue with SLA clock pauses, asset linking, and handover note integration.",
};

export default function TicketsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <TicketsQueueView />
    </Suspense>
  );
}
