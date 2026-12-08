import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { BastVerifyView } from "@/modules/bast/components/bast-verify-view";
import { MOCK_BAST_DOCUMENTS } from "@/modules/bast/mock-bast";

export const metadata: Metadata = {
  title: "Verify BAST Document | ITSM & ITAM Platform",
  description: "Public data-minimized BAST document authenticity verification.",
};

export function generateStaticParams() {
  return MOCK_BAST_DOCUMENTS.map((doc) => ({
    token: doc.verificationToken,
  }));
}

async function VerifyLoader({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <BastVerifyView token={token} />;
}

export default function VerifyBastPage({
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
