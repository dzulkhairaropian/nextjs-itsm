"use client";

import { useEffect } from "react";
import { hydrateKbArticlesFromServer } from "@/modules/kb/kb-store";
import type { KbArticleRecord } from "@/modules/kb/mock-kb";

export function KbDbHydrator({
  articles,
}: {
  articles: KbArticleRecord[] | null;
}) {
  useEffect(() => {
    if (articles !== null) {
      hydrateKbArticlesFromServer(articles);
    }
  }, [articles]);

  return null;
}
