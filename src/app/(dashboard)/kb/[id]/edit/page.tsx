import { Suspense } from "react";
import { redirect } from "next/navigation";

async function LegacyKbEditInner({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactNode> {
  const { id } = await params;
  redirect(`/c/DB/kb/${id}/edit`);
}

export default function LegacyKbEditRedirect({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <LegacyKbEditInner params={params} />
    </Suspense>
  );
}
