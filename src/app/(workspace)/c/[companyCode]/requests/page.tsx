import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { RequestsQueueView } from "@/modules/requests/components/requests-queue-view";

export const metadata: Metadata = {
  title: "Asset Requests & Approvals | ITSM & ITAM Platform",
};

export default function RequestsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-lg" />}>
      <RequestsQueueView />
    </Suspense>
  );
}
