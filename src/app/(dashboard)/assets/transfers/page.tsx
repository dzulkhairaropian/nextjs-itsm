import type { Metadata } from "next";

import { AssetTransfersView } from "@/modules/itam/components/asset-transfers-view";

export const metadata: Metadata = {
  title: "Asset Transfers | ITSM & ITAM Platform",
  description:
    "Manage inter-location, department, and inter-entity hardware relocations.",
};

export default function AssetTransfersPage() {
  return <AssetTransfersView />;
}
