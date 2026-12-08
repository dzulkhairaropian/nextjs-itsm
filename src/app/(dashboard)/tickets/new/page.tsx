import { redirect } from "next/navigation";

export default function LegacyTicketNewRedirect() {
  redirect("/c/DB/tickets/new");
}
