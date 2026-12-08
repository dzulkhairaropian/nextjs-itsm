import { Suspense } from "react";
import { redirect } from "next/navigation";

async function LegacyStockCountIdInner({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<React.ReactNode> {
  const { id } = await params;
  redirect(`/c/DB/stock-counts/${id}`);
}

export default function LegacyStockCountIdRedirect({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <LegacyStockCountIdInner params={params} />
    </Suspense>
  );
}
