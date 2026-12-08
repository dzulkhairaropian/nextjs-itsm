import type { Metadata } from "next";

import { TicketCreateForm } from "@/modules/itsm/components/ticket-create-form";

export const metadata: Metadata = {
  title: "New Ticket | ITSM & ITAM Platform",
  description: "Log a new IT Incident or Service Request.",
};

export default function TicketNewPage() {
  return <TicketCreateForm />;
}
