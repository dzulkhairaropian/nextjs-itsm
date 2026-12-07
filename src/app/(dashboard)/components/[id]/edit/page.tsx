import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { ComponentEditRouteShell } from "@/modules/components/component-route-shells";
import { MOCK_COMPONENTS } from "@/modules/components/mock-components";

export const metadata: Metadata = {
  title: "Edit Component | ITSM & ITAM Platform",
  description:
    "Update hardware component details, pool quantity, and storage placement.",
};

export function generateStaticParams() {
  return MOCK_COMPONENTS.map((item) => ({ id: item.id }));
}

async function ComponentEditLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ComponentEditRouteShell id={id} />;
}

export default function EditComponentPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <ComponentEditLoader params={params} />
    </Suspense>
  );
}
