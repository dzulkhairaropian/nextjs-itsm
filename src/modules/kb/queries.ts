import "server-only";

import { desc } from "drizzle-orm";
import { unstable_rethrow } from "next/navigation";
import { resolveWorkspaceQueryContext } from "@/core/auth/action-context";
import { withDbContext } from "@/core/scope";
import {
  type KbArticleRecord,
  type KbAudience,
  type KbCategory,
} from "@/modules/kb/mock-kb";
import { kbArticles } from "@/modules/kb/schema";
import { entities } from "@/modules/org/schema";

const VALID_CATEGORIES = new Set<KbCategory>([
  "Hardware & Laptops",
  "Network & VPN",
  "Software & Licensing",
  "Security & Access",
  "Handover & handover",
]);

function mapCategory(raw: string): KbCategory {
  if (VALID_CATEGORIES.has(raw as KbCategory)) return raw as KbCategory;
  return "Hardware & Laptops";
}

function mapAudience(raw: string): KbAudience {
  return raw === "internal_it" ? "internal_it" : "public_portal";
}

function mapEntityCode(raw: string | undefined): KbArticleRecord["entityCode"] {
  const upper = (raw ?? "GRPA").toUpperCase();
  if (upper === "DB" || upper === "ABC" || upper === "DEF") return upper;
  return "GRPA";
}

/**
 * Load scoped Knowledge Base articles from PostgreSQL when Better Auth is
 * active. Returns `null` in Demo Mode.
 */
export async function loadWorkspaceKbArticlesForCurrentActor(
  companyCode?: string,
): Promise<KbArticleRecord[] | null> {
  const ctx = await resolveWorkspaceQueryContext(companyCode);
  if (!ctx) return null;

  try {
    return await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const rows = await tx
        .select()
        .from(kbArticles)
        .orderBy(desc(kbArticles.isPinned), desc(kbArticles.updatedAt));
      const entityRows = await tx.select().from(entities);
      const entityById = new Map(entityRows.map((e) => [e.id, e]));

      return rows.map((row) => ({
        id: row.id,
        code: row.code,
        title: row.title,
        category: mapCategory(row.category),
        audience: mapAudience(row.audience),
        entityCode: mapEntityCode(entityById.get(row.entityId)?.code),
        summary: row.summary,
        steps: Array.isArray(row.steps) ? row.steps : [],
        tags: Array.isArray(row.tags) ? row.tags : [],
        helpfulCount: row.helpfulCount,
        views: row.views,
        updatedAt: row.updatedAt.toISOString().slice(0, 10),
        authorName: row.authorName,
        isPinned: row.isPinned,
        isPublished: row.isPublished,
      }));
    });
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}
