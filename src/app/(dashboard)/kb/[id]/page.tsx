import { Suspense } from "react";
import { redirect } from "next/navigation";

async function LegacyKbIdInner({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactNode> {
  const { id } = await params;
  redirect(`/c/DB/kb/${id}`);
}

export default function LegacyKbIdRedirect({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <LegacyKbIdInner params={params} />
    </Suspense>
  );
}
