import { Suspense } from "react";
import { redirect } from "next/navigation";

async function LegacyIdRedirectInner({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactNode> {
  const { id } = await params;
  redirect(`/c/DB/licenses/${id}/edit`);
}

export default function LegacyIdRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <LegacyIdRedirectInner params={params} />
    </Suspense>
  );
}
