import type { Metadata } from "next";

import { ConsumablesMovementsView } from "@/modules/consumables/components/consumables-movements-view";

export const metadata: Metadata = {
  title: "Stock Movements | ITSM & ITAM Platform",
  description:
    "Audit consumable restocks, handover issuance deductions, and stock opname adjustments.",
};

export default function ConsumablesMovementsPage() {
  return <ConsumablesMovementsView />;
}
