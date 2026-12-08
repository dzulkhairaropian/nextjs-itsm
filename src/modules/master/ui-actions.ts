"use server";

import { eq, ilike } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertPermission } from "@/core/auth/ability";
import { isAuthBackendConfigured } from "@/core/auth/auth";
import { getCurrentActor } from "@/core/auth/session";
import { withDbContext } from "@/core/scope";
import { recordAuditEvent } from "@/modules/audit/audit.service";
import { deriveCategoryCode } from "@/modules/master/mock-master";
import {
  assetDefinitions,
  assetModels,
  categories,
  manufacturers,
  suppliers,
} from "@/modules/master/schema";
import { entities } from "@/modules/org/schema";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function resolveMasterWriteContext() {
  if (!isAuthBackendConfigured()) return null;
  const actor = await getCurrentActor();
  if (!actor || actor.authSource !== "better-auth") {
    return null;
  }

  assertPermission(actor.ability, "master:write");

  const activePath =
    actor.allowedPaths.find((p) => p === "grpa") ?? actor.allowedPaths[0];
  if (!activePath) {
    throw new Error("No active entity path authorized for actor.");
  }

  return { actor, activePath };
}

async function resolveDefaultCatalogEntityId(
  tx: Parameters<Parameters<typeof withDbContext>[2]>[0],
  fallbackEntityId: string,
): Promise<string> {
  const [groupRow] = await tx
    .select({ id: entities.id })
    .from(entities)
    .where(eq(entities.code, "GRPA"))
    .limit(1);
  if (groupRow) return groupRow.id;
  const [firstRow] = await tx.select({ id: entities.id }).from(entities).limit(1);
  return firstRow?.id ?? fallbackEntityId;
}

const saveCategorySchema = z.object({
  collection: z.literal("categories"),
  id: z.string().optional(),
  code: z.string().trim().min(1).max(20),
  name: z.string().trim().min(1).max(150),
  categoryType: z.enum(["asset", "consumable", "component", "license", "ticket"]),
  requireAcceptance: z.boolean(),
  checkinEmail: z.boolean().default(false),
});

const saveProductModelSchema = z.object({
  collection: z.literal("productModels"),
  id: z.string().optional(),
  productCode: z.string().trim().min(1).max(20),
  name: z.string().trim().min(1).max(180),
  definitionCode: z.string().trim().min(1).max(20),
  brand: z.string().trim().min(1).max(150),
  category: z.string().trim().min(1).max(150),
  eolMonths: z.number().int().min(1).max(240).default(48),
  requestable: z.boolean().default(true),
});

const saveDefinitionSchema = z.object({
  collection: z.literal("assetDefinitions"),
  id: z.string().optional(),
  code: z.string().trim().min(1).max(20),
  label: z.string().trim().min(1).max(120),
  checkoutable: z.boolean().default(true),
  isActive: z.boolean().default(true),
});

const saveBrandSchema = z.object({
  collection: z.literal("brands"),
  id: z.string().optional(),
  name: z.string().trim().min(1).max(150),
  supportEmail: z.string().trim().max(255).default(""),
  supportUrl: z.string().trim().default(""),
});

const saveVendorSchema = z.object({
  collection: z.literal("vendors"),
  id: z.string().optional(),
  name: z.string().trim().min(1).max(180),
  contactName: z.string().trim().max(150).default(""),
  email: z.string().trim().max(255).default(""),
  phone: z.string().trim().max(50).default("+62-21-5550-1000"),
});

const saveCatalogEntrySchema = z.discriminatedUnion("collection", [
  saveCategorySchema,
  saveProductModelSchema,
  saveDefinitionSchema,
  saveBrandSchema,
  saveVendorSchema,
]);

export type SaveCatalogEntryInput = z.infer<typeof saveCatalogEntrySchema>;

/**
 * Create or update a Master Catalog record in PostgreSQL when Better Auth is active.
 */
export async function saveCatalogEntryFromUiAction(
  input: SaveCatalogEntryInput,
): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true; id: string }
  | { ok: false; error: string }
> {
  try {
    const parsed = saveCatalogEntrySchema.parse(input);
    const ctx = await resolveMasterWriteContext();
    if (!ctx) return { ok: true, persisted: false };

    const resultId = await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const entityId = await resolveDefaultCatalogEntityId(tx, ctx.actor.homeEntityId);
      const isEdit = Boolean(parsed.id && UUID_REGEX.test(parsed.id));
      let recordId: string;

      if (parsed.collection === "categories") {
        const cleanCode = (parsed.code || deriveCategoryCode(parsed.name)).toUpperCase();
        if (isEdit && parsed.id) {
          await tx
            .update(categories)
            .set({
              code: cleanCode,
              name: parsed.name,
              categoryType: parsed.categoryType,
              requireAcceptance: parsed.requireAcceptance,
              checkinEmail: parsed.checkinEmail,
            })
            .where(eq(categories.id, parsed.id));
          recordId = parsed.id;
        } else {
          const [inserted] = await tx
            .insert(categories)
            .values({
              entityId,
              isRecursive: true,
              code: cleanCode,
              name: parsed.name,
              categoryType: parsed.categoryType,
              requireAcceptance: parsed.requireAcceptance,
              checkinEmail: parsed.checkinEmail,
            })
            .returning({ id: categories.id });
          recordId = inserted.id;
        }
      } else if (parsed.collection === "productModels") {
        let [defRow] = await tx
          .select({ id: assetDefinitions.id })
          .from(assetDefinitions)
          .where(eq(assetDefinitions.code, parsed.definitionCode.toUpperCase()))
          .limit(1);
        if (!defRow) {
          [defRow] = await tx
            .select({ id: assetDefinitions.id })
            .from(assetDefinitions)
            .limit(1);
        }
        if (!defRow) {
          throw new Error("No CI / Asset Definition configured in database.");
        }

        let [brandRow] = await tx
          .select({ id: manufacturers.id })
          .from(manufacturers)
          .where(ilike(manufacturers.name, parsed.brand))
          .limit(1);
        if (!brandRow) {
          const [createdBrand] = await tx
            .insert(manufacturers)
            .values({ name: parsed.brand })
            .returning({ id: manufacturers.id });
          brandRow = createdBrand;
        }

        let [catRow] = await tx
          .select({ id: categories.id, code: categories.code })
          .from(categories)
          .where(ilike(categories.name, parsed.category))
          .limit(1);
        if (!catRow) {
          const [createdCat] = await tx
            .insert(categories)
            .values({
              entityId,
              isRecursive: true,
              code: parsed.productCode.toUpperCase(),
              name: parsed.category,
              categoryType: "asset",
            })
            .returning({ id: categories.id, code: categories.code });
          catRow = createdCat;
        }

        const cleanProductCode = parsed.productCode.toUpperCase();
        if (isEdit && parsed.id) {
          await tx
            .update(assetModels)
            .set({
              definitionId: defRow.id,
              manufacturerId: brandRow.id,
              categoryId: catRow.id,
              productCode: cleanProductCode,
              name: parsed.name,
              eolMonths: parsed.eolMonths,
              requestable: parsed.requestable,
            })
            .where(eq(assetModels.id, parsed.id));
          recordId = parsed.id;
        } else {
          const [inserted] = await tx
            .insert(assetModels)
            .values({
              entityId,
              isRecursive: true,
              definitionId: defRow.id,
              manufacturerId: brandRow.id,
              categoryId: catRow.id,
              productCode: cleanProductCode,
              name: parsed.name,
              eolMonths: parsed.eolMonths,
              requestable: parsed.requestable,
            })
            .returning({ id: assetModels.id });
          recordId = inserted.id;
        }
      } else if (parsed.collection === "assetDefinitions") {
        const cleanCode = parsed.code.toUpperCase();
        const systemName = parsed.label.toLowerCase().replace(/[^a-z0-9]+/g, "_");
        if (isEdit && parsed.id) {
          await tx
            .update(assetDefinitions)
            .set({
              code: cleanCode,
              label: parsed.label,
              systemName,
              isActive: parsed.isActive,
              capacities: {
                checkoutable: parsed.checkoutable,
                auditable: true,
                inventory_agent: false,
                itsm_linkable: true,
              },
            })
            .where(eq(assetDefinitions.id, parsed.id));
          recordId = parsed.id;
        } else {
          const [inserted] = await tx
            .insert(assetDefinitions)
            .values({
              code: cleanCode,
              systemName,
              label: parsed.label,
              icon: "cpu",
              isActive: parsed.isActive,
              capacities: {
                checkoutable: parsed.checkoutable,
                auditable: true,
                inventory_agent: false,
                itsm_linkable: true,
              },
            })
            .returning({ id: assetDefinitions.id });
          recordId = inserted.id;
        }
      } else if (parsed.collection === "brands") {
        if (isEdit && parsed.id) {
          await tx
            .update(manufacturers)
            .set({
              name: parsed.name,
              supportEmail: parsed.supportEmail || null,
              supportUrl: parsed.supportUrl || null,
            })
            .where(eq(manufacturers.id, parsed.id));
          recordId = parsed.id;
        } else {
          const [inserted] = await tx
            .insert(manufacturers)
            .values({
              name: parsed.name,
              supportEmail: parsed.supportEmail || null,
              supportUrl: parsed.supportUrl || null,
            })
            .returning({ id: manufacturers.id });
          recordId = inserted.id;
        }
      } else {
        if (isEdit && parsed.id) {
          await tx
            .update(suppliers)
            .set({
              name: parsed.name,
              contactName: parsed.contactName || null,
              email: parsed.email || null,
              phone: parsed.phone || null,
            })
            .where(eq(suppliers.id, parsed.id));
          recordId = parsed.id;
        } else {
          const [inserted] = await tx
            .insert(suppliers)
            .values({
              entityId,
              isRecursive: true,
              name: parsed.name,
              contactName: parsed.contactName || null,
              email: parsed.email || null,
              phone: parsed.phone || null,
            })
            .returning({ id: suppliers.id });
          recordId = inserted.id;
        }
      }

      await recordAuditEvent(tx, {
        entityId,
        actorUserId: ctx.actor.userId,
        actionType: isEdit
          ? `master.${parsed.collection}.updated`
          : `master.${parsed.collection}.created`,
        itemType: parsed.collection,
        itemId: recordId,
      });

      return recordId;
    });

    revalidatePath("/g", "layout");
    revalidatePath("/c", "layout");
    return { ok: true, persisted: true, id: resultId };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to save catalog entry.",
    };
  }
}

const toggleFlagSchema = z.object({
  collection: z.enum(["productModels", "assetDefinitions", "categories"]),
  id: z.string(),
  field: z.enum(["requestable", "isActive", "requireAcceptance", "checkinEmail"]),
  value: z.boolean(),
});

/**
 * Toggle boolean flags on Master Catalog rows in PostgreSQL.
 */
export async function toggleCatalogFlagFromUiAction(
  input: z.infer<typeof toggleFlagSchema>,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const parsed = toggleFlagSchema.parse(input);
    if (!UUID_REGEX.test(parsed.id)) return { ok: true };
    const ctx = await resolveMasterWriteContext();
    if (!ctx) return { ok: true };

    await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      if (parsed.collection === "productModels" && parsed.field === "requestable") {
        await tx
          .update(assetModels)
          .set({ requestable: parsed.value })
          .where(eq(assetModels.id, parsed.id));
      } else if (
        parsed.collection === "assetDefinitions" &&
        parsed.field === "isActive"
      ) {
        await tx
          .update(assetDefinitions)
          .set({ isActive: parsed.value })
          .where(eq(assetDefinitions.id, parsed.id));
      } else if (parsed.collection === "categories") {
        if (parsed.field === "requireAcceptance") {
          await tx
            .update(categories)
            .set({ requireAcceptance: parsed.value })
            .where(eq(categories.id, parsed.id));
        } else if (parsed.field === "checkinEmail") {
          await tx
            .update(categories)
            .set({ checkinEmail: parsed.value })
            .where(eq(categories.id, parsed.id));
        }
      }
    });

    revalidatePath("/g", "layout");
    revalidatePath("/c", "layout");
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to update flag.",
    };
  }
}

const deleteCatalogEntrySchema = z.object({
  collection: z.enum([
    "productModels",
    "assetDefinitions",
    "categories",
    "brands",
    "vendors",
  ]),
  id: z.string(),
});

/**
 * Delete a Master Catalog entry from PostgreSQL.
 */
export async function deleteCatalogEntryFromUiAction(
  input: z.infer<typeof deleteCatalogEntrySchema>,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const parsed = deleteCatalogEntrySchema.parse(input);
    if (!UUID_REGEX.test(parsed.id)) return { ok: true };
    const ctx = await resolveMasterWriteContext();
    if (!ctx) return { ok: true };

    await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      if (parsed.collection === "productModels") {
        await tx.delete(assetModels).where(eq(assetModels.id, parsed.id));
      } else if (parsed.collection === "assetDefinitions") {
        await tx.delete(assetDefinitions).where(eq(assetDefinitions.id, parsed.id));
      } else if (parsed.collection === "categories") {
        await tx.delete(categories).where(eq(categories.id, parsed.id));
      } else if (parsed.collection === "brands") {
        await tx.delete(manufacturers).where(eq(manufacturers.id, parsed.id));
      } else {
        await tx.delete(suppliers).where(eq(suppliers.id, parsed.id));
      }

      await recordAuditEvent(tx, {
        entityId: ctx.actor.homeEntityId,
        actorUserId: ctx.actor.userId,
        actionType: `master.${parsed.collection}.deleted`,
        itemType: parsed.collection,
        itemId: parsed.id,
      });
    });

    revalidatePath("/g", "layout");
    revalidatePath("/c", "layout");
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Cannot delete catalog entry (it may still be referenced by assets).",
    };
  }
}
