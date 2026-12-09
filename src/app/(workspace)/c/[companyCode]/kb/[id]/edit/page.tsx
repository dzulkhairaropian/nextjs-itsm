import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { KbEditRouteShell } from "@/modules/kb/components/kb-article-detail-view";

export const metadata: Metadata = {
  title: "Edit KB Article | ITSM & ITAM Platform",
  description: "Update Knowledge Base article steps, visibility, or category.",
};

async function KbEditLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <KbEditRouteShell articleId={id} />;
}

export default function EditKbArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <KbEditLoader params={params} />
    </Suspense>
  );
}
