"use server";

import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertPermission } from "@/core/auth/ability";
import {
  resolveWorkspaceWriteContext,
  UUID_REGEX,
} from "@/core/auth/action-context";
import { withDbContext } from "@/core/scope";
import { recordAuditEvent } from "@/modules/audit/audit.service";
import { kbArticles } from "@/modules/kb/schema";
import { entities } from "@/modules/org/schema";

const kbPayloadSchema = z.object({
  title: z.string().trim().min(3).max(220),
  category: z.string().trim().min(1).max(100),
  audience: z.enum(["public_portal", "internal_it"]).default("public_portal"),
  entityCode: z.string().trim().default("GRPA"),
  summary: z.string().trim().min(5),
  steps: z.array(z.string().trim()).default([]),
  tags: z.array(z.string().trim()).default([]),
  isPinned: z.boolean().default(false),
  isPublished: z.boolean().default(true),
});

export async function createKbArticleFromUiAction(
  input: z.infer<typeof kbPayloadSchema>,
): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true; id: string; code: string }
  | { ok: false; error: string }
> {
  try {
    const parsed = kbPayloadSchema.parse(input);
    const ctx = await resolveWorkspaceWriteContext(parsed.entityCode);
    if (!ctx) return { ok: true, persisted: false };

    const result = await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      assertPermission(ctx.actor.ability, "tickets:write");

      const targetCode = parsed.entityCode.trim().toUpperCase();
      const [entityRow] = await tx
        .select()
        .from(entities)
        .where(eq(entities.code, targetCode))
        .limit(1);
      const fallbackEntity =
        entityRow ??
        (await tx.select().from(entities).limit(1))[0];
      if (!fallbackEntity) throw new Error("No authorized entity found.");

      const existing = await tx.select({ code: kbArticles.code }).from(kbArticles);
      let maxSeq = 0;
      for (const row of existing) {
        const parts = row.code.split("-");
        const tail = Number.parseInt(parts[parts.length - 1] ?? "0", 10);
        if (Number.isFinite(tail) && tail > maxSeq) maxSeq = tail;
      }
      const catTag = parsed.category
        .replace(/[^A-Za-z]/g, "")
        .slice(0, 3)
        .toUpperCase() || "GEN";
      const code = `KB-${catTag}-${String(maxSeq + 1).padStart(3, "0")}`;

      const [created] = await tx
        .insert(kbArticles)
        .values({
          entityId: fallbackEntity.id,
          code,
          title: parsed.title,
          category: parsed.category,
          audience: parsed.audience,
          summary: parsed.summary,
          steps: parsed.steps.filter((s) => s.length > 0),
          tags: parsed.tags.filter((t) => t.length > 0),
          authorName: ctx.actor.name,
          isPinned: parsed.isPinned,
          isPublished: parsed.isPublished,
        })
        .returning({ id: kbArticles.id, code: kbArticles.code });

      await recordAuditEvent(tx, {
        entityId: fallbackEntity.id,
        actorUserId: ctx.actor.userId,
        actionType: "kb.created",
        itemType: "kb_article",
        itemId: created.id,
        diffMeta: { code: created.code },
      });

      return created;
    });

    revalidatePath("/c/[companyCode]/kb", "layout");
    revalidatePath("/portal");
    return { ok: true, persisted: true, id: result.id, code: result.code };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to publish KB article.",
    };
  }
}

export async function updateKbArticleFromUiAction(input: {
  id: string;
  patch: z.infer<typeof kbPayloadSchema>;
}): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true }
  | { ok: false; error: string }
> {
  try {
    const parsed = kbPayloadSchema.parse(input.patch);
    const ctx = await resolveWorkspaceWriteContext(parsed.entityCode);
    if (!ctx || !UUID_REGEX.test(input.id)) return { ok: true, persisted: false };

    await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      assertPermission(ctx.actor.ability, "tickets:write");

      await tx
        .update(kbArticles)
        .set({
          title: parsed.title,
          category: parsed.category,
          audience: parsed.audience,
          summary: parsed.summary,
          steps: parsed.steps.filter((s) => s.length > 0),
          tags: parsed.tags.filter((t) => t.length > 0),
          isPinned: parsed.isPinned,
          isPublished: parsed.isPublished,
          updatedAt: new Date(),
        })
        .where(eq(kbArticles.id, input.id));
    });

    revalidatePath("/c/[companyCode]/kb", "layout");
    revalidatePath("/portal");
    return { ok: true, persisted: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to update KB article.",
    };
  }
}

export async function markKbArticleHelpfulFromUiAction(input: {
  id: string;
}): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true }
  | { ok: false; error: string }
> {
  try {
    const ctx = await resolveWorkspaceWriteContext();
    if (!ctx || !UUID_REGEX.test(input.id)) return { ok: true, persisted: false };

    await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      await tx
        .update(kbArticles)
        .set({ helpfulCount: sql`${kbArticles.helpfulCount} + 1` })
        .where(eq(kbArticles.id, input.id));
    });

    revalidatePath("/c/[companyCode]/kb", "layout");
    revalidatePath("/portal");
    return { ok: true, persisted: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to record feedback.",
    };
  }
}

export async function deleteKbArticleFromUiAction(input: {
  id: string;
}): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true }
  | { ok: false; error: string }
> {
  try {
    const ctx = await resolveWorkspaceWriteContext();
    if (!ctx || !UUID_REGEX.test(input.id)) return { ok: true, persisted: false };

    await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      assertPermission(ctx.actor.ability, "tickets:write");
      await tx.delete(kbArticles).where(eq(kbArticles.id, input.id));
    });

    revalidatePath("/c/[companyCode]/kb", "layout");
    revalidatePath("/portal");
    return { ok: true, persisted: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to delete KB article.",
    };
  }
}
