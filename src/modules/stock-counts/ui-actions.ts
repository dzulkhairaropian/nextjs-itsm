"use server";

import { eq, like } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertPermission } from "@/core/auth/ability";
import {
  resolveEntityRow,
  resolveWorkspaceWriteContext,
  UUID_REGEX,
} from "@/core/auth/action-context";
import { assertAllowedEntity, withDbContext } from "@/core/scope";
import { recordAuditEvent } from "@/modules/audit/audit.service";
import { stockCountItems, stockCounts } from "@/modules/stock-counts/schema";

const createCountSchema = z.object({
  title: z.string().trim().min(2).max(200),
  entityCode: z.string().trim().min(1),
  locationName: z.string().trim().min(1),
  scopeType: z.enum(["assets", "consumables", "mixed"]),
  notes: z.string().default(""),
  items: z
    .array(
      z.object({
        itemType: z.enum(["asset", "consumable"]),
        code: z.string().trim().min(1),
        secondaryCode: z.string().nullable().optional(),
        name: z.string().trim().min(1),
        locationName: z.string().trim().min(1),
        expectedQty: z.number().int().min(0),
      }),
    )
    .min(1),
});

export async function createStockCountFromUiAction(
  input: z.infer<typeof createCountSchema>,
): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true; id: string; countNumber: string }
  | { ok: false; error: string }
> {
  try {
    const parsed = createCountSchema.parse(input);
    const ctx = await resolveWorkspaceWriteContext(parsed.entityCode);
    if (!ctx) return { ok: true, persisted: false };

    const result = await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const entityRow = await resolveEntityRow(tx, parsed.entityCode);
      assertAllowedEntity(ctx.actor, entityRow.id);
      assertPermission(ctx.actor.ability, "assets:write", entityRow.code);

      const yymm = new Date().toISOString().slice(2, 7).replace("-", "");
      const prefix = `OPN/${entityRow.code}/${yymm}/`;
      const existing = await tx
        .select({ countNumber: stockCounts.countNumber })
        .from(stockCounts)
        .where(like(stockCounts.countNumber, `${prefix}%`));
      let maxSeq = 0;
      for (const r of existing) {
        const tail = Number.parseInt(r.countNumber.slice(prefix.length), 10);
        if (Number.isFinite(tail) && tail > maxSeq) maxSeq = tail;
      }
      const countNumber = `${prefix}${String(maxSeq + 1).padStart(4, "0")}`;

      const [created] = await tx
        .insert(stockCounts)
        .values({
          entityId: entityRow.id,
          countNumber,
          title: parsed.title,
          locationName: parsed.locationName,
          scopeType: parsed.scopeType,
          statusCode: "IN_PROGRESS",
          auditorName: ctx.actor.name,
          notes: parsed.notes,
        })
        .returning({ id: stockCounts.id, countNumber: stockCounts.countNumber });

      await tx.insert(stockCountItems).values(
        parsed.items.map((item) => ({
          stockCountId: created.id,
          itemType: item.itemType,
          code: item.code,
          secondaryCode: item.secondaryCode ?? null,
          name: item.name,
          locationName: item.locationName,
          expectedQty: item.expectedQty,
          countedQty: 0,
        })),
      );

      await recordAuditEvent(tx, {
        entityId: entityRow.id,
        actorUserId: ctx.actor.userId,
        actionType: "stock_count.created",
        itemType: "stock_count",
        itemId: created.id,
        diffMeta: { countNumber: created.countNumber, itemCount: parsed.items.length },
      });

      return created;
    });

    revalidatePath("/c/[companyCode]/stock-counts", "layout");
    return {
      ok: true,
      persisted: true,
      id: result.id,
      countNumber: result.countNumber,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to start stock count.",
    };
  }
}

export async function scanBarcodeInOpnameFromUiAction(input: {
  sessionId: string;
  rawCode: string;
}): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true; matched: boolean; message: string }
  | { ok: false; error: string }
> {
  try {
    const ctx = await resolveWorkspaceWriteContext();
    if (!ctx || !UUID_REGEX.test(input.sessionId)) {
      return { ok: true, persisted: false };
    }
    const normalized = input.rawCode.trim().toLowerCase();
    if (!normalized) return { ok: false, error: "Code is required." };

    const result = await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const [session] = await tx
        .select()
        .from(stockCounts)
        .where(eq(stockCounts.id, input.sessionId))
        .for("update");
      if (!session) throw new Error("Stock count session not found.");
      if (session.statusCode !== "IN_PROGRESS") {
        throw new Error("Session is locked. Reopen to scan items.");
      }

      assertAllowedEntity(ctx.actor, session.entityId);
      assertPermission(ctx.actor.ability, "assets:write");

      const items = await tx
        .select()
        .from(stockCountItems)
        .where(eq(stockCountItems.stockCountId, session.id));

      const target = items.find(
        (i) =>
          i.code.toLowerCase() === normalized ||
          (i.secondaryCode && i.secondaryCode.toLowerCase() === normalized),
      );
      if (!target) {
        return {
          matched: false,
          message: `Code "${input.rawCode.trim()}" is not in this opname checklist.`,
        };
      }

      const nextQty = target.itemType === "asset" ? 1 : target.countedQty + 1;
      await tx
        .update(stockCountItems)
        .set({
          countedQty: nextQty,
          scannedAt: new Date(),
          verifiedBy: ctx.actor.name,
        })
        .where(eq(stockCountItems.id, target.id));

      return {
        matched: true,
        message: `Verified ${target.code} (${target.name}) — Count: ${nextQty}/${target.expectedQty}`,
      };
    });

    revalidatePath("/c/[companyCode]/stock-counts", "layout");
    return { ok: true, persisted: true, ...result };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to verify opname code.",
    };
  }
}

export async function updateOpnameItemQtyFromUiAction(input: {
  sessionId: string;
  itemId: string;
  countedQty: number;
  notes?: string;
}): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true }
  | { ok: false; error: string }
> {
  try {
    const ctx = await resolveWorkspaceWriteContext();
    if (!ctx || !UUID_REGEX.test(input.itemId)) {
      return { ok: true, persisted: false };
    }

    await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      assertPermission(ctx.actor.ability, "assets:write");
      await tx
        .update(stockCountItems)
        .set({
          countedQty: Math.max(0, Math.round(input.countedQty)),
          scannedAt: new Date(),
          verifiedBy: ctx.actor.name,
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
        })
        .where(eq(stockCountItems.id, input.itemId));
    });

    revalidatePath("/c/[companyCode]/stock-counts", "layout");
    return { ok: true, persisted: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to update opname count.",
    };
  }
}

export async function transitionStockCountStatusFromUiAction(input: {
  sessionId: string;
  statusCode: "IN_PROGRESS" | "COMPLETED";
}): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true }
  | { ok: false; error: string }
> {
  try {
    const ctx = await resolveWorkspaceWriteContext();
    if (!ctx || !UUID_REGEX.test(input.sessionId)) {
      return { ok: true, persisted: false };
    }

    await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      assertPermission(ctx.actor.ability, "assets:write");
      await tx
        .update(stockCounts)
        .set({
          statusCode: input.statusCode,
          completedAt: input.statusCode === "COMPLETED" ? new Date() : null,
        })
        .where(eq(stockCounts.id, input.sessionId));
    });

    revalidatePath("/c/[companyCode]/stock-counts", "layout");
    return { ok: true, persisted: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to update opname status.",
    };
  }
}

export async function deleteStockCountFromUiAction(input: {
  sessionId: string;
}): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true }
  | { ok: false; error: string }
> {
  try {
    const ctx = await resolveWorkspaceWriteContext();
    if (!ctx || !UUID_REGEX.test(input.sessionId)) {
      return { ok: true, persisted: false };
    }

    await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      assertPermission(ctx.actor.ability, "assets:write");
      await tx.delete(stockCounts).where(eq(stockCounts.id, input.sessionId));
    });

    revalidatePath("/c/[companyCode]/stock-counts", "layout");
    return { ok: true, persisted: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to delete stock count.",
    };
  }
}
