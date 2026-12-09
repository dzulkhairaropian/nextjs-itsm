import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { ComponentDetailRouteShell } from "@/modules/components/component-route-shells";

export const metadata: Metadata = {
  title: "Component Detail | ITSM & ITAM Platform",
  description:
    "Inspect spare component stock and parent asset installation history.",
};

async function ComponentDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ComponentDetailRouteShell id={id} />;
}

export default function ComponentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <ComponentDetailLoader params={params} />
    </Suspense>
  );
}
