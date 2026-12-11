import { Suspense } from "react";
import { redirect } from "next/navigation";

async function LegacyhandoverIdRedirectInner({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactNode> {
  const { id } = await params;
  redirect(`/c/DB/handover/${id}`);
}

export default function LegacyhandoverIdRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <LegacyhandoverIdRedirectInner params={params} />
    </Suspense>
  );
}
