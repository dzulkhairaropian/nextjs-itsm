import type { Metadata } from "next";

import { ConsumablesInventoryView } from "@/modules/consumables/components/consumables-inventory-view";

export const metadata: Metadata = {
  title: "Consumables | ITSM & ITAM Platform",
  description:
    "Manage IT consumable SKUs, warehouse balances, minimum stock alerts, and rack QR labels.",
};

export default function ConsumablesPage() {
  return <ConsumablesInventoryView />;
}
