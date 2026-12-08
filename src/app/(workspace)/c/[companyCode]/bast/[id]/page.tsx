import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { BastDetailRouteShell } from "@/modules/bast/components/bast-route-shells";
import { MOCK_BAST_DOCUMENTS } from "@/modules/bast/mock-bast";

export const metadata: Metadata = {
  title: "Handover Note Detail | ITSM & ITAM Platform",
  description:
    "Inspect handover line items, digital signature status, and verification QR code.",
};

export function generateStaticParams() {
  return MOCK_BAST_DOCUMENTS.map((doc) => ({ id: doc.id }));
}

async function BastDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <BastDetailRouteShell bastId={id} />;
}

export default function BastDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <BastDetailLoader params={params} />
    </Suspense>
  );
}
