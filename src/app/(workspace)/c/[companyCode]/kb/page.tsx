import { Suspense } from "react";
import type { Metadata } from "next";

import { Skeleton } from "@/components/ui/skeleton";
import { KbArticlesView } from "@/modules/kb/components/kb-articles-view";

export const metadata: Metadata = {
  title: "Knowledge Base | ITSM & ITAM Platform",
  description: "Self-service guides, troubleshooting articles, and internal IT runbooks.",
};

export default function KbPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <KbArticlesView />
    </Suspense>
  );
}
