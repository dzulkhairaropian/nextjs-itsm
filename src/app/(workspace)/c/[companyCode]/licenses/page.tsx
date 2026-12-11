import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { LicensesPoolsView } from "@/modules/licenses/licenses-pools-view";

export const metadata = {
  title: "Licenses & Seats | Diastika ITSM",
  description: "Software license pools, masked product keys, and seat allocations.",
};

export default function LicensesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-lg" />}>
      <LicensesPoolsView />
    </Suspense>
  );
}
