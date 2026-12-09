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
import { assertAllowedEntity, withDbContext } from "@/core/scope";
import type { DbTransaction } from "@/db";
import { recordAuditEvent } from "@/modules/audit/audit.service";
import { componentInstallations, components } from "@/modules/components/schema";
import { assets } from "@/modules/itam/schema";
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
    .where(and(eq(categories.categoryType, "component"), ilike(categories.name, categoryName)))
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

const componentPayloadSchema = z.object({
  entityCode: z.string().trim().min(1),
  partCode: z.string().trim().optional(),
  serialOrBatch: z.string().trim().default("-"),
  name: z.string().trim().min(2).max(180),
  category: z.string().trim().min(1),
  manufacturer: z.string().trim().min(1),
  locationName: z.string().trim().min(1),
  qtyTotal: z.number().int().min(0).default(1),
  minAmt: z.number().int().min(0).default(0),
  purchaseCostIdr: z.number().nonnegative().default(0),
  purchaseDate: z.string().optional(),
  notes: z.string().nullable().optional(),
});

export async function createComponentFromUiAction(
  input: z.infer<typeof componentPayloadSchema>,
): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true; id: string; partCode: string }
  | { ok: false; error: string }
> {
  try {
    const parsed = componentPayloadSchema.parse(input);
    const ctx = await resolveWorkspaceWriteContext(parsed.entityCode);
    if (!ctx) return { ok: true, persisted: false };

    const result = await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const entityRow = await resolveEntityRow(tx, parsed.entityCode);
      assertAllowedEntity(ctx.actor, entityRow.id);
      assertPermission(ctx.actor.ability, "components:write", entityRow.code);

      const { categoryId, manufacturerId, locationId } =
        await resolveMasterLookupIds(
          tx,
          entityRow.id,
          entityRow.path,
          parsed.category,
          parsed.manufacturer,
          parsed.locationName,
        );

      let partCode = parsed.partCode?.trim();
      if (!partCode) {
        const prefix = `${entityRow.code}-CMP-${parsed.category.slice(0, 3).toUpperCase()}-`;
        const existing = await tx
          .select({ partCode: components.partCode })
          .from(components)
          .where(like(components.partCode, `${prefix}%`));
        let maxSeq = 0;
        for (const r of existing) {
          const n = Number.parseInt(r.partCode.slice(prefix.length), 10);
          if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
        }
        partCode = `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
      }

      const [created] = await tx
        .insert(components)
        .values({
          entityId: entityRow.id,
          categoryId,
          manufacturerId,
          locationId,
          partCode,
          name: parsed.name,
          serial: parsed.serialOrBatch,
          qtyTotal: parsed.qtyTotal,
          minAmt: parsed.minAmt,
          purchaseCost: parsed.purchaseCostIdr.toFixed(2),
          purchaseDate: parsed.purchaseDate || new Date().toISOString().slice(0, 10),
          notes: parsed.notes ?? null,
        })
        .returning({ id: components.id, partCode: components.partCode });

      await recordAuditEvent(tx, {
        entityId: entityRow.id,
        actorUserId: ctx.actor.userId,
        actionType: "component.created",
        itemType: "component",
        itemId: created.id,
        diffMeta: { partCode: created.partCode, name: parsed.name },
      });

      return created;
    });

    revalidatePath("/c/[companyCode]/components", "layout");
    return {
      ok: true,
      persisted: true,
      id: result.id,
      partCode: result.partCode,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to save component.",
    };
  }
}

export async function updateComponentFromUiAction(input: {
  id: string;
  patch: z.infer<typeof componentPayloadSchema>;
}): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true }
  | { ok: false; error: string }
> {
  try {
    const parsed = componentPayloadSchema.parse(input.patch);
    const ctx = await resolveWorkspaceWriteContext(parsed.entityCode);
    if (!ctx || !UUID_REGEX.test(input.id)) return { ok: true, persisted: false };

    await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const [row] = await tx
        .select()
        .from(components)
        .where(and(eq(components.id, input.id), isNull(components.deletedAt)))
        .for("update");
      if (!row) throw new Error("Component not found.");

      const entityRow = await resolveEntityRow(tx, parsed.entityCode);
      assertAllowedEntity(ctx.actor, entityRow.id);
      assertPermission(ctx.actor.ability, "components:write", entityRow.code);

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
        .update(components)
        .set({
          categoryId,
          manufacturerId,
          locationId,
          partCode: parsed.partCode || row.partCode,
          serial: parsed.serialOrBatch,
          name: parsed.name,
          qtyTotal: parsed.qtyTotal,
          minAmt: parsed.minAmt,
          purchaseCost: parsed.purchaseCostIdr.toFixed(2),
          purchaseDate: parsed.purchaseDate || row.purchaseDate,
          notes: parsed.notes ?? null,
        })
        .where(eq(components.id, row.id));
    });

    revalidatePath("/c/[companyCode]/components", "layout");
    return { ok: true, persisted: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to update component.",
    };
  }
}

export async function deleteComponentFromUiAction(input: {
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
      const [row] = await tx
        .select()
        .from(components)
        .where(and(eq(components.id, input.id), isNull(components.deletedAt)))
        .for("update");
      if (!row) throw new Error("Component not found.");

      assertAllowedEntity(ctx.actor, row.entityId);
      assertPermission(ctx.actor.ability, "components:write");

      await tx
        .update(components)
        .set({ deletedAt: new Date() })
        .where(eq(components.id, row.id));
    });

    revalidatePath("/c/[companyCode]/components", "layout");
    return { ok: true, persisted: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to delete component.",
    };
  }
}

export async function addComponentStockFromUiAction(input: {
  id: string;
  addQty: number;
}): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true; qtyTotal: number }
  | { ok: false; error: string }
> {
  try {
    const ctx = await resolveWorkspaceWriteContext();
    if (!ctx || !UUID_REGEX.test(input.id)) return { ok: true, persisted: false };
    const safeAdd = Math.max(1, Math.round(input.addQty));

    const nextTotal = await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const [row] = await tx
        .select()
        .from(components)
        .where(and(eq(components.id, input.id), isNull(components.deletedAt)))
        .for("update");
      if (!row) throw new Error("Component not found.");

      assertAllowedEntity(ctx.actor, row.entityId);
      assertPermission(ctx.actor.ability, "components:write");

      const updated = row.qtyTotal + safeAdd;
      await tx
        .update(components)
        .set({ qtyTotal: updated })
        .where(eq(components.id, row.id));

      return updated;
    });

    revalidatePath("/c/[companyCode]/components", "layout");
    return { ok: true, persisted: true, qtyTotal: nextTotal };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to add component stock.",
    };
  }
}

export async function installComponentFromUiAction(input: {
  componentId: string;
  assetTagOrId: string;
  quantity: number;
  notes?: string;
}): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true }
  | { ok: false; error: string }
> {
  try {
    const ctx = await resolveWorkspaceWriteContext();
    if (!ctx || !UUID_REGEX.test(input.componentId)) {
      return { ok: true, persisted: false };
    }
    const qty = Math.max(1, Math.round(input.quantity));

    await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const [comp] = await tx
        .select()
        .from(components)
        .where(and(eq(components.id, input.componentId), isNull(components.deletedAt)))
        .for("update");
      if (!comp) throw new Error("Component not found.");

      assertAllowedEntity(ctx.actor, comp.entityId);
      assertPermission(ctx.actor.ability, "components:write");

      const activeInst = await tx
        .select({ quantity: componentInstallations.quantity })
        .from(componentInstallations)
        .where(
          and(
            eq(componentInstallations.componentId, comp.id),
            isNull(componentInstallations.detachedAt),
          ),
        );
      const installedSum = activeInst.reduce((s, r) => s + r.quantity, 0);
      const remaining = Math.max(0, comp.qtyTotal - installedSum);
      if (qty > remaining) {
        throw new Error(`Only ${remaining} spare unit(s) remaining in storage.`);
      }

      const [assetRow] = await tx
        .select()
        .from(assets)
        .where(
          and(
            UUID_REGEX.test(input.assetTagOrId)
              ? eq(assets.id, input.assetTagOrId)
              : eq(assets.assetTag, input.assetTagOrId),
            isNull(assets.deletedAt),
          ),
        )
        .limit(1);
      if (!assetRow) throw new Error("Target host asset not found in PostgreSQL.");

      await tx.insert(componentInstallations).values({
        componentId: comp.id,
        assetId: assetRow.id,
        quantity: qty,
        installedBy: ctx.actor.name,
        installedAt: new Date().toISOString().slice(0, 10),
        notes:
          input.notes?.trim() ||
          `Installed ${qty}x ${comp.name} into ${assetRow.assetTag}.`,
      });
    });

    revalidatePath("/c/[companyCode]/components", "layout");
    return { ok: true, persisted: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to install component.",
    };
  }
}

export async function detachComponentInstallationFromUiAction(input: {
  componentId: string;
  installationId: string;
}): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true }
  | { ok: false; error: string }
> {
  try {
    const ctx = await resolveWorkspaceWriteContext();
    if (!ctx || !UUID_REGEX.test(input.installationId)) {
      return { ok: true, persisted: false };
    }

    await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const [inst] = await tx
        .select()
        .from(componentInstallations)
        .where(eq(componentInstallations.id, input.installationId))
        .for("update");
      if (!inst) throw new Error("Installation record not found.");

      assertPermission(ctx.actor.ability, "components:write");

      await tx
        .update(componentInstallations)
        .set({ detachedAt: new Date().toISOString().slice(0, 10) })
        .where(eq(componentInstallations.id, inst.id));
    });

    revalidatePath("/c/[companyCode]/components", "layout");
    return { ok: true, persisted: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to detach component.",
    };
  }
}
