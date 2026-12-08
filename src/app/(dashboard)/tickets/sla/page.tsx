import { redirect } from "next/navigation";

export default function LegacyTicketSlaRedirect() {
  redirect("/c/DB/tickets/sla");
}
