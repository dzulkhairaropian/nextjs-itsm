import { redirect } from "next/navigation";

export default function LegacyStockCountsNewRedirect() {
  redirect("/c/DB/stock-counts/new");
}
