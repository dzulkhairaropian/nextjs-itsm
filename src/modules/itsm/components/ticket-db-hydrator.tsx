"use client";

import { useEffect } from "react";
import type { ServiceTicketRecord } from "@/modules/itsm/mock-tickets";
import { hydrateTicketsFromServer } from "@/modules/itsm/ticket-store";

export function TicketDbHydrator({
  tickets,
}: {
  tickets: ServiceTicketRecord[] | null;
}) {
  useEffect(() => {
    if (tickets !== null) {
      hydrateTicketsFromServer(tickets);
    }
  }, [tickets]);

  return null;
}
