import type { Metadata } from "next";

import { AssetTransactionsView } from "@/modules/itam/components/asset-transactions-view";

export const metadata: Metadata = {
  title: "Asset Transactions | ITSM & ITAM Platform",
  description:
    "Unified REA ledger for asset checkouts, check-ins, BAST handovers, transfers, audits, and servicing.",
};

export default function AssetTransactionsPage() {
  return <AssetTransactionsView />;
}
