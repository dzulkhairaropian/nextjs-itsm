import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { KbArticleDetailView } from "@/modules/kb/components/kb-article-detail-view";
import { MOCK_KB_ARTICLES } from "@/modules/kb/mock-kb";

export const metadata: Metadata = {
  title: "Knowledge Base Article | ITSM & ITAM Platform",
  description: "Read step-by-step IT resolution procedures and portal guidance.",
};

export function generateStaticParams() {
  return MOCK_KB_ARTICLES.map((a) => ({ id: a.id }));
}

async function KbDetailLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <KbArticleDetailView articleId={id} />;
}

export default function KbArticleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <KbDetailLoader params={params} />
    </Suspense>
  );
}
