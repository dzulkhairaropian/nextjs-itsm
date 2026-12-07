import type { Metadata } from "next";

import { ConsumablesLowStockView } from "@/modules/consumables/components/consumables-low-stock-view";

export const metadata: Metadata = {
  title: "Low-Stock Alerts | ITSM & ITAM Platform",
  description:
    "Monitor consumables below minimum stock thresholds and plan vendor replenishment.",
};

export default function ConsumablesLowStockPage() {
  return <ConsumablesLowStockView />;
}
