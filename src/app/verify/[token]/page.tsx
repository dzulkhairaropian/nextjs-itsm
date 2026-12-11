import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { handoverVerifyView } from "@/modules/handover/components/handover-verify-view";
import { getPublichandoverVerificationFromDb } from "@/modules/handover/queries";

export const metadata: Metadata = {
  title: "Verify Handover Note | ITSM & ITAM Platform",
  description: "Public data-minimized handover note authenticity verification.",
};

async function VerifyLoader({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const serverSummary = await getPublichandoverVerificationFromDb(token);
  return <handoverVerifyView token={token} serverSummary={serverSummary} />;
}

export default function VerifyhandoverPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="mx-auto my-12 h-80 max-w-xl rounded-xl" />}>
      <VerifyLoader params={params} />
    </Suspense>
  );
}
