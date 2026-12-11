"use server";

import { and, eq, ilike, isNull, like } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertPermission } from "@/core/auth/ability";
import {
  resolveEntityRow,
  resolveWorkspaceWriteContext,
  UUID_REGEX,
} from "@/core/auth/action-context";
import { domainEventBus } from "@/core/event-bus";
import { assertAllowedEntity, withDbContext } from "@/core/scope";
import type { DbTransaction } from "@/db";
import { recordAuditEvent } from "@/modules/audit/audit.service";
import { custodyTransactions } from "@/modules/HANDOVER/schema";
import { consumables } from "@/modules/consumables/schema";
import { categories, manufacturers } from "@/modules/master/schema";
import { locations } from "@/modules/org/schema";

async function resolveMasterLookupIds(
  tx: DbTransaction,
  entityId: string,
  entityPath: string,
  categoryName: string,
  manufacturerName: string,
  locationName: string,
) {
  const [catRow] = await tx
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.categoryType, "consumable"), ilike(categories.name, categoryName)))
    .limit(1);

  let [mfgRow] = await tx
    .select({ id: manufacturers.id })
    .from(manufacturers)
    .where(ilike(manufacturers.name, manufacturerName))
    .limit(1);

  if (!mfgRow && manufacturerName.trim()) {
    [mfgRow] = await tx
      .insert(manufacturers)
      .values({ name: manufacturerName.trim() })
      .returning({ id: manufacturers.id });
  }

  let [locRow] = await tx
    .select({ id: locations.id })
    .from(locations)
    .where(ilike(locations.name, locationName))
    .limit(1);

  if (!locRow && locationName.trim()) {
    const slug =
      locationName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "") || "storage";
    [locRow] = await tx
      .insert(locations)
      .values({
        entityId,
        name: locationName.trim(),
        path: `${entityPath}.${slug}`,
      })
      .returning({ id: locations.id });
  }

  return {
    categoryId: catRow?.id ?? null,
    manufacturerId: mfgRow?.id ?? null,
    locationId: locRow?.id ?? null,
  };
}

const consumablePayloadSchema = z.object({
  entityCode: z.string().trim().min(1),
  sku: z.string().trim().optional(),
  itemCode: z.string().trim().min(1),
  name: z.string().trim().min(2).max(180),
  category: z.string().trim().min(1),
  manufacturer: z.string().trim().min(1),
  locationName: z.string().trim().min(1),
  unit: z.enum(["pcs", "box", "pack", "rim", "roll"]).default("pcs"),
  qtyAvailable: z.number().int().min(0).default(0),
  minAmt: z.number().int().min(0).default(0),
  unitCostIdr: z.number().nonnegative().default(0),
  requestable: z.boolean().default(true),
  notes: z.string().nullable().optional(),
});

export async function createConsumableFromUiAction(
  input: z.infer<typeof consumablePayloadSchema>,
): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true; id: string; sku: string }
  | { ok: false; error: string }
> {
  try {
    const parsed = consumablePayloadSchema.parse(input);
    const ctx = await resolveWorkspaceWriteContext(parsed.entityCode);
    if (!ctx) return { ok: true, persisted: false };

    const result = await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const entityRow = await resolveEntityRow(tx, parsed.entityCode);
      assertAllowedEntity(ctx.actor, entityRow.id);
      assertPermission(ctx.actor.ability, "consumables:write", entityRow.code);

      const { categoryId, manufacturerId, locationId } =
        await resolveMasterLookupIds(
          tx,
          entityRow.id,
          entityRow.path,
          parsed.category,
          parsed.manufacturer,
          parsed.locationName,
        );

      let sku = parsed.sku?.trim();
      if (!sku) {
        const prefix = `${entityRow.code}-CON-${parsed.category.slice(0, 3).toUpperCase()}-`;
        const existing = await tx
          .select({ code: consumables.code })
          .from(consumables)
          .where(like(consumables.code, `${prefix}%`));
        let maxSeq = 0;
        for (const r of existing) {
          const n = Number.parseInt(r.code.slice(prefix.length), 10);
          if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
        }
        sku = `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
      }

      const [created] = await tx
        .insert(consumables)
        .values({
          entityId: entityRow.id,
          categoryId,
          manufacturerId,
          locationId,
          code: sku,
          itemNo: parsed.itemCode,
          name: parsed.name,
          unit: parsed.unit,
          qtyAvailable: parsed.qtyAvailable,
          minAmt: parsed.minAmt,
          purchaseCost: parsed.unitCostIdr.toFixed(2),
          requestable: parsed.requestable,
          notes: parsed.notes ?? null,
        })
        .returning({ id: consumables.id, code: consumables.code });

      if (parsed.qtyAvailable > 0) {
        await tx.insert(custodyTransactions).values({
          entityId: entityRow.id,
          resourceType: "consumable",
          consumableId: created.id,
          eventType: "Restock",
          qtyDelta: parsed.qtyAvailable,
          actorName: ctx.actor.name,
          targetName: parsed.locationName,
          notes: "Initial stock balance registered.",
        });
      }

      await recordAuditEvent(tx, {
        entityId: entityRow.id,
        actorUserId: ctx.actor.userId,
        actionType: "consumable.created",
        itemType: "consumable",
        itemId: created.id,
        diffMeta: { sku: created.code, name: parsed.name },
      });

      return created;
    });

    revalidatePath("/c/[companyCode]/consumables", "layout");
    return { ok: true, persisted: true, id: result.id, sku: result.code };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to save consumable.",
    };
  }
}

export async function updateConsumableFromUiAction(input: {
  id: string;
  patch: z.infer<typeof consumablePayloadSchema>;
}): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true }
  | { ok: false; error: string }
> {
  try {
    const parsed = consumablePayloadSchema.parse(input.patch);
    const ctx = await resolveWorkspaceWriteContext(parsed.entityCode);
    if (!ctx) return { ok: true, persisted: false };
    if (!UUID_REGEX.test(input.id)) return { ok: true, persisted: false };

    await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const [row] = await tx
        .select()
        .from(consumables)
        .where(and(eq(consumables.id, input.id), isNull(consumables.deletedAt)))
        .for("update");
      if (!row) throw new Error("Consumable not found.");

      const entityRow = await resolveEntityRow(tx, parsed.entityCode);
      assertAllowedEntity(ctx.actor, entityRow.id);
      assertPermission(ctx.actor.ability, "consumables:write", entityRow.code);

      const { categoryId, manufacturerId, locationId } =
        await resolveMasterLookupIds(
          tx,
          entityRow.id,
          entityRow.path,
          parsed.category,
          parsed.manufacturer,
          parsed.locationName,
        );

      await tx
        .update(consumables)
        .set({
          categoryId,
          manufacturerId,
          locationId,
          code: parsed.sku || row.code,
          itemNo: parsed.itemCode,
          name: parsed.name,
          unit: parsed.unit,
          minAmt: parsed.minAmt,
          purchaseCost: parsed.unitCostIdr.toFixed(2),
          requestable: parsed.requestable,
          notes: parsed.notes ?? null,
        })
        .where(eq(consumables.id, row.id));
    });

    revalidatePath("/c/[companyCode]/consumables", "layout");
    return { ok: true, persisted: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to update consumable.",
    };
  }
}

export async function deleteConsumableFromUiAction(input: {
  id: string;
}): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true }
  | { ok: false; error: string }
> {
  try {
    const ctx = await resolveWorkspaceWriteContext();
    if (!ctx || !UUID_REGEX.test(input.id)) {
      return { ok: true, persisted: false };
    }

    await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const [row] = await tx
        .select()
        .from(consumables)
        .where(and(eq(consumables.id, input.id), isNull(consumables.deletedAt)))
        .for("update");
      if (!row) throw new Error("Consumable not found.");

      assertAllowedEntity(ctx.actor, row.entityId);
      assertPermission(ctx.actor.ability, "consumables:write");

      await tx
        .update(consumables)
        .set({ deletedAt: new Date() })
        .where(eq(consumables.id, row.id));
    });

    revalidatePath("/c/[companyCode]/consumables", "layout");
    return { ok: true, persisted: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to delete consumable.",
    };
  }
}

export async function restockConsumableFromUiAction(input: {
  id: string;
  quantity: number;
  referenceNo?: string;
  source?: string;
  notes?: string;
}): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true; qtyAvailable: number }
  | { ok: false; error: string }
> {
  try {
    const ctx = await resolveWorkspaceWriteContext();
    if (!ctx || !UUID_REGEX.test(input.id)) return { ok: true, persisted: false };
    const qtyAdd = Math.max(1, Math.round(input.quantity));

    const result = await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const [row] = await tx
        .select()
        .from(consumables)
        .where(and(eq(consumables.id, input.id), isNull(consumables.deletedAt)))
        .for("update");
      if (!row) throw new Error("Consumable SKU not found.");

      assertAllowedEntity(ctx.actor, row.entityId);
      assertPermission(ctx.actor.ability, "consumables:write");

      const nextQty = row.qtyAvailable + qtyAdd;
      await tx
        .update(consumables)
        .set({ qtyAvailable: nextQty })
        .where(eq(consumables.id, row.id));

      await tx.insert(custodyTransactions).values({
        entityId: row.entityId,
        resourceType: "consumable",
        consumableId: row.id,
        eventType: "Restock",
        qtyDelta: qtyAdd,
        actorName: ctx.actor.name,
        targetName: input.source?.trim() || "Approved Procurement Vendor",
        notes:
          input.notes?.trim() ||
          `Restocked +${qtyAdd} ${row.unit} (Ref: ${input.referenceNo?.trim() || "PO"})`,
      });

      return nextQty;
    });

    revalidatePath("/c/[companyCode]/consumables", "layout");
    return { ok: true, persisted: true, qtyAvailable: result };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to restock consumable.",
    };
  }
}

export async function issueConsumableFromUiAction(input: {
  id: string;
  quantity: number;
  recipient: string;
  referenceNo?: string;
  notes?: string;
}): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true; qtyAvailable: number }
  | { ok: false; error: string }
> {
  try {
    const ctx = await resolveWorkspaceWriteContext();
    if (!ctx || !UUID_REGEX.test(input.id)) return { ok: true, persisted: false };
    const qtyOut = Math.max(1, Math.round(input.quantity));

    const result = await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const [row] = await tx
        .select()
        .from(consumables)
        .where(and(eq(consumables.id, input.id), isNull(consumables.deletedAt)))
        .for("update");
      if (!row) throw new Error("Consumable SKU not found.");
      if (qtyOut > row.qtyAvailable) {
        throw new Error(
          `Insufficient stock (${row.qtyAvailable} ${row.unit} available).`,
        );
      }

      assertAllowedEntity(ctx.actor, row.entityId);
      assertPermission(ctx.actor.ability, "consumables:write");

      const nextQty = Math.max(0, row.qtyAvailable - qtyOut);
      await tx
        .update(consumables)
        .set({ qtyAvailable: nextQty })
        .where(eq(consumables.id, row.id));

      await tx.insert(custodyTransactions).values({
        entityId: row.entityId,
        resourceType: "consumable",
        consumableId: row.id,
        eventType: "Issue / handover",
        qtyDelta: -qtyOut,
        actorName: ctx.actor.name,
        targetName: input.recipient.trim() || "Employee Handover",
        notes:
          input.notes?.trim() ||
          `Issued ${qtyOut} ${row.unit} (${input.referenceNo?.trim() || "Direct Issue"})`,
      });

      return {
        entityId: row.entityId,
        consumableId: row.id,
        sku: row.code,
        nextQty,
        minAmt: row.minAmt,
      };
    });

    if (result.nextQty <= result.minAmt) {
      await domainEventBus.emit("consumable.low_stock", {
        entityId: result.entityId,
        consumableId: result.consumableId,
        code: result.sku,
        qtyRemaining: result.nextQty,
        minAmt: result.minAmt,
      });
    }

    revalidatePath("/c/[companyCode]/consumables", "layout");
    return { ok: true, persisted: true, qtyAvailable: result.nextQty };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to issue consumable.",
    };
  }
}

export async function adjustConsumableStockFromUiAction(input: {
  id: string;
  newQty: number;
  reason?: string;
}): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true; qtyAvailable: number }
  | { ok: false; error: string }
> {
  try {
    const ctx = await resolveWorkspaceWriteContext();
    if (!ctx || !UUID_REGEX.test(input.id)) return { ok: true, persisted: false };
    const clamped = Math.max(0, Math.round(input.newQty));

    const result = await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const [row] = await tx
        .select()
        .from(consumables)
        .where(and(eq(consumables.id, input.id), isNull(consumables.deletedAt)))
        .for("update");
      if (!row) throw new Error("Consumable SKU not found.");

      assertAllowedEntity(ctx.actor, row.entityId);
      assertPermission(ctx.actor.ability, "consumables:write");

      const delta = clamped - row.qtyAvailable;
      if (delta !== 0) {
        await tx
          .update(consumables)
          .set({ qtyAvailable: clamped })
          .where(eq(consumables.id, row.id));

        await tx.insert(custodyTransactions).values({
          entityId: row.entityId,
          resourceType: "consumable",
          consumableId: row.id,
          eventType: "Adjustment",
          qtyDelta: delta,
          actorName: ctx.actor.name,
          targetName: "Stock Opname Adjustment",
          notes: input.reason?.trim() || `Adjusted balance to ${clamped} ${row.unit}.`,
        });
      }

      return clamped;
    });

    revalidatePath("/c/[companyCode]/consumables", "layout");
    return { ok: true, persisted: true, qtyAvailable: result };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to adjust consumable stock.",
    };
  }
}
