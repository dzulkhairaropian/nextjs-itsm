import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { LicenseDetailRouteShell } from "@/modules/licenses/license-route-shells";

export const metadata = {
  title: "License Details | Diastika ITSM",
  description: "License pool specifications, key visibility, and seat allocations.",
};

async function LicenseDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <LicenseDetailRouteShell id={id} />;
}

export default function LicenseDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-lg" />}>
      <LicenseDetailLoader params={params} />
    </Suspense>
  );
}
