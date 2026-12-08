import { redirect } from "next/navigation";

export default function LegacyRouteRedirect() {
  redirect("/c/DB/consumables/movements");
}
