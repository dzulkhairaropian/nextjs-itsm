"use client";

import { EmptyResourceState } from "@/components/ds/empty-resource-state";
import { useTenantHref } from "@/components/tenant-context";
import { useTickets } from "@/modules/itsm/ticket-store";
import { TicketDetailView } from "./ticket-detail-view";

export function TicketDetailRouteShell({ ticketId }: { ticketId: string }) {
  const tenantHref = useTenantHref();
  const tickets = useTickets();
  const ticket = tickets.find(
    (t) =>
      t.id === ticketId ||
      t.ticketCode.toLowerCase() === ticketId.toLowerCase(),
  );

  if (!ticket) {
    return (
      <EmptyResourceState
        title="Service ticket not found"
        id={ticketId}
        storeLabel="service desk queue"
        backHref={tenantHref("/tickets")}
        backLabel="Back to Tickets Queue"
        icon="life-buoy"
      />
    );
  }

  return <TicketDetailView ticket={ticket} />;
}
