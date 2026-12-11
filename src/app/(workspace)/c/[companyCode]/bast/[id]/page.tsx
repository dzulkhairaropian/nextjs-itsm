import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { handoverDetailRouteShell } from "@/modules/handover/components/handover-route-shells";

export const metadata: Metadata = {
  title: "Handover Note Detail | ITSM & ITAM Platform",
  description:
    "Inspect handover line items, digital signature status, and verification QR code.",
};

async function handoverDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <handoverDetailRouteShell handoverId={id} />;
}

export default function handoverDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <handoverDetailLoader params={params} />
    </Suspense>
  );
}
