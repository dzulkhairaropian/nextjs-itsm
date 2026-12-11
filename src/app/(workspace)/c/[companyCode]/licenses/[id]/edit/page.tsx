import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { LicenseEditRouteShell } from "@/modules/licenses/license-route-shells";

export const metadata = {
  title: "Edit License Pool | Diastika ITSM",
  description: "Update software license pool metadata, seats, and expiration settings.",
};

async function LicenseEditLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <LicenseEditRouteShell id={id} />;
}

export default function EditLicensePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-lg" />}>
      <LicenseEditLoader params={params} />
    </Suspense>
  );
}
