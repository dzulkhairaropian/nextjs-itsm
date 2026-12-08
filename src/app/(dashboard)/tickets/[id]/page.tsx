import { Suspense } from "react";
import { redirect } from "next/navigation";

async function LegacyTicketIdRedirectInner({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactNode> {
  const { id } = await params;
  redirect(`/c/DB/tickets/${id}`);
}

export default function LegacyTicketIdRedirectPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <LegacyTicketIdRedirectInner params={params} />
    </Suspense>
  );
}
