import type { Metadata } from "next";

import { TicketSlaView } from "@/modules/itsm/components/ticket-sla-view";

export const metadata: Metadata = {
  title: "SLA Monitor | ITSM & ITAM Platform",
  description: "Track TTO and TTR compliance across active Service Tickets.",
};

export default function TicketSlaPage() {
  return <TicketSlaView />;
}
