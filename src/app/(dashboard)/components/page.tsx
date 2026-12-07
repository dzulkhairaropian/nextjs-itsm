import type { Metadata } from "next";

import { ComponentsInventoryView } from "@/modules/components/components-inventory-view";

export const metadata: Metadata = {
  title: "Components | ITSM & ITAM Platform",
  description:
    "Manage modular internal hardware parts, spare inventory, and asset installations.",
};

export default function ComponentsPage() {
  return <ComponentsInventoryView />;
}
