import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { StockCountDetailView } from "@/modules/stock-counts/components/stock-count-detail-view";

export const metadata: Metadata = {
  title: "Stock Opname Session | ITSM & ITAM Platform",
  description: "Scan QR/Barcodes and verify physical inventory counts.",
};

async function StockCountLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <StockCountDetailView sessionId={id} />;
}

export default function StockCountDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-lg" />}>
      <StockCountLoader params={params} />
    </Suspense>
  );
}
