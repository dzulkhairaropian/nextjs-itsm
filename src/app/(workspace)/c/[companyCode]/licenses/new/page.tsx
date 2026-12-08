import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { LicenseForm } from "@/modules/licenses/license-form";

export const metadata = {
  title: "Add License Pool | Diastika ITSM",
  description: "Register a new software license pool and seat allocation ledger.",
};

export default function NewLicensePage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <LicenseForm mode="create" />
    </Suspense>
  );
}
