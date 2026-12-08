import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { LicenseDetailRouteShell } from "@/modules/licenses/license-route-shells";
import { MOCK_LICENSES } from "@/modules/licenses/mock-licenses";

export const metadata = {
  title: "License Details | Diastika ITSM",
  description: "License pool specifications, key visibility, and seat allocations.",
};

export function generateStaticParams() {
  return MOCK_LICENSES.map((item) => ({ id: item.id }));
}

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
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <LicenseDetailLoader params={params} />
    </Suspense>
  );
}
