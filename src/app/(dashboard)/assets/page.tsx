import type { Metadata } from "next";

import { AssetsDataTable } from "@/modules/itam/components/assets-data-table";

export const metadata: Metadata = {
  title: "IT Assets | ITSM & ITAM Platform",
  description:
    "Hardware asset registry with atomic tags, status lifecycle, and QR labels.",
};

export default function AssetsPage() {
  return <AssetsDataTable />;
}
