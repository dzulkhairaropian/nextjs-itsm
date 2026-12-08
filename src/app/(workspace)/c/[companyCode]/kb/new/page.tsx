import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { KbArticleForm } from "@/modules/kb/components/kb-article-form";

export const metadata: Metadata = {
  title: "New KB Article | ITSM & ITAM Platform",
  description: "Publish a new Knowledge Base guide or internal IT SOP.",
};

export default function NewKbArticlePage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <KbArticleForm mode="create" />
    </Suspense>
  );
}
