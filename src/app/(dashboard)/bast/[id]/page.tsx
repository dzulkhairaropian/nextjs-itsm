import { Suspense } from "react";
import { redirect } from "next/navigation";

async function LegacyBastIdRedirectInner({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactNode> {
  const { id } = await params;
  redirect(`/c/DB/bast/${id}`);
}

export default function LegacyBastIdRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <LegacyBastIdRedirectInner params={params} />
    </Suspense>
  );
}
