import { redirect } from "next/navigation";

export default function LegacyStockCountsRedirect() {
  redirect("/c/DB/stock-counts");
}
