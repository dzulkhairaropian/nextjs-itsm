"use server";

import { randomUUID } from "node:crypto";
import { and, eq, ilike, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertPermission } from "@/core/auth/ability";
import { isAuthBackendConfigured } from "@/core/auth/auth";
import { getCurrentActor } from "@/core/auth/session";
import { domainEventBus } from "@/core/event-bus";
import { assertAllowedEntity, withDbContext } from "@/core/scope";
import { isGroupScopeCode } from "@/lib/design-system";
import { recordAuditEvent } from "@/modules/audit/audit.service";
import { handoverDocuments, handoverItems, custodyTransactions } from "@/modules/handover/schema";
import { users } from "@/modules/iam/schema";
import { assets } from "@/modules/itam/schema";
import { createAutoAssetTicketInTx } from "@/modules/itsm/auto-ticket.service";
import { assetDefinitions, assetModels, statusLabels } from "@/modules/master/schema";
import { generateNextCodes } from "@/modules/numbering/numbering.service";
import { departments, entities, locations } from "@/modules/org/schema";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function resolveBetterAuthContext(scopeCode?: string) {
  if (!isAuthBackendConfigured()) return null;
  const actor = await getCurrentActor();
  if (!actor || actor.authSource !== "better-auth") {
    return null;
  }

  const candidatePath = scopeCode
    ? isGroupScopeCode(scopeCode)
      ? "grpa"
      : `grpa.${scopeCode.trim().toLowerCase()}`
    : undefined;

  const activePath =
    (candidatePath &&
    actor.allowedPaths.some(
      (allowed) =>
        candidatePath === allowed || candidatePath.startsWith(`${allowed}.`),
    )
      ? candidatePath
      : actor.allowedPaths.find((p) => p === "grpa")) ?? actor.allowedPaths[0];

  if (!activePath) {
    throw new Error("No active entity path authorized for actor.");
  }

  return { actor, activePath };
}

const createFromUiSchema = z.object({
  entityCode: z.string().trim().min(1),
  productCode: z.string().trim().min(1),
  modelId: z.string().trim().optional(),
  productName: z.string().trim().optional(),
  departmentCode: z.string().trim().optional(),
  locationName: z.string().trim().optional(),
  statusCode: z.string().trim().default("RTD"),
  purchaseDate: z.string().optional(),
  purchaseCostIdr: z.number().nonnegative().optional(),
  warrantyMonths: z.number().int().nonnegative().optional(),
  specs: z
    .object({
      processor: z.string().optional(),
      memory: z.string().optional(),
      storage: z.string().optional(),
      os: z.string().optional(),
    })
    .optional(),
  items: z
    .array(
      z.object({
        serialNumber: z.string().trim().min(1),
        notes: z.string().nullable().optional(),
      }),
    )
    .min(1)
    .max(100),
});

export async function createAssetsFromUiAction(
  input: z.infer<typeof createFromUiSchema>,
): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true; assetTags: string[]; assetIds: string[] }
  | { ok: false; error: string }
> {
  try {
    const parsed = createFromUiSchema.parse(input);
    const ctx = await resolveBetterAuthContext(parsed.entityCode);
    if (!ctx) return { ok: true, persisted: false };

    const result = await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const [entityRow] = await tx
        .select()
        .from(entities)
        .where(eq(entities.code, parsed.entityCode.toUpperCase()))
        .limit(1);
      if (!entityRow) {
        throw new Error(`Entity ${parsed.entityCode} not found or outside scope.`);
      }

      assertAllowedEntity(ctx.actor, entityRow.id);
      assertPermission(ctx.actor.ability, "assets:write", entityRow.code);

      let [modelRow] =
        parsed.modelId && UUID_REGEX.test(parsed.modelId)
          ? await tx
              .select()
              .from(assetModels)
              .where(eq(assetModels.id, parsed.modelId))
              .limit(1)
          : [];
      if (!modelRow && parsed.productName) {
        [modelRow] = await tx
          .select()
          .from(assetModels)
          .where(ilike(assetModels.name, parsed.productName))
          .limit(1);
      }
      if (!modelRow) {
        [modelRow] = await tx
          .select()
          .from(assetModels)
          .where(eq(assetModels.productCode, parsed.productCode.toUpperCase()))
          .limit(1);
      }
      if (!modelRow) {
        [modelRow] = await tx.select().from(assetModels).limit(1);
      }
      if (!modelRow) throw new Error("No asset model configured in database.");

      const [defRow] = await tx
        .select()
        .from(assetDefinitions)
        .where(eq(assetDefinitions.id, modelRow.definitionId))
        .limit(1);
      if (!defRow) throw new Error("Asset definition missing.");

      let [statusRow] = await tx
        .select()
        .from(statusLabels)
        .where(eq(statusLabels.code, parsed.statusCode.toUpperCase()))
        .limit(1);
      if (!statusRow) {
        [statusRow] = await tx
          .select()
          .from(statusLabels)
          .where(eq(statusLabels.isDeployable, true))
          .limit(1);
      }
      if (!statusRow) throw new Error("No valid status label configured.");

      let deptId: string | null = null;
      let deptCode = "IT";
      if (parsed.departmentCode) {
        const [deptRow] = await tx
          .select()
          .from(departments)
          .where(
            and(
              eq(departments.entityId, entityRow.id),
              eq(departments.code, parsed.departmentCode.toUpperCase()),
            ),
          )
          .limit(1);
        if (deptRow) {
          deptId = deptRow.id;
          deptCode = deptRow.code;
        }
      }

      let locationId: string | null = null;
      if (parsed.locationName) {
        const [locRow] = await tx
          .select({ id: locations.id })
          .from(locations)
          .where(ilike(locations.name, parsed.locationName))
          .limit(1);
        if (locRow) locationId = locRow.id;
      }

      const qty = parsed.items.length;
      const assetTags = await generateNextCodes(
        tx,
        "asset_tag",
        { entityCode: entityRow.code, productCode: modelRow.productCode },
        qty,
      );
      const deviceNames = await generateNextCodes(
        tx,
        "device_name",
        { entityCode: entityRow.code, productCode: modelRow.productCode, deptCode },
        qty,
      );

      const insertedRows = await tx
        .insert(assets)
        .values(
          parsed.items.map((item, idx) => ({
            entityId: entityRow.id,
            definitionId: defRow.id,
            modelId: modelRow.id,
            statusId: statusRow.id,
            departmentId: deptId,
            locationId,
            rtdLocationId: locationId,
            assetTag: assetTags[idx],
            deviceName: deviceNames[idx],
            name: modelRow.name,
            serial: item.serialNumber,
            purchaseDate: parsed.purchaseDate ?? new Date().toISOString().slice(0, 10),
            purchaseCost:
              parsed.purchaseCostIdr !== undefined
                ? parsed.purchaseCostIdr.toFixed(2)
                : null,
            warrantyMonths: parsed.warrantyMonths ?? 36,
            notes: item.notes ?? null,
            customValues: parsed.specs ? { specs: parsed.specs } : {},
          })),
        )
        .returning({ id: assets.id, assetTag: assets.assetTag });

      for (const row of insertedRows) {
        await recordAuditEvent(tx, {
          entityId: entityRow.id,
          actorUserId: ctx.actor.userId,
          actionType: "asset.created",
          itemType: "asset",
          itemId: row.id,
          diffMeta: { assetTag: row.assetTag, model: modelRow.name },
        });
      }

      return {
        entityId: entityRow.id,
        assetIds: insertedRows.map((r) => r.id),
        assetTags: insertedRows.map((r) => r.assetTag),
      };
    });

    await domainEventBus.emit("asset.created", {
      entityId: result.entityId,
      assetIds: result.assetIds,
      assetTags: result.assetTags,
      count: result.assetIds.length,
    });

    revalidatePath("/c/[companyCode]/assets", "layout");
    return {
      ok: true,
      persisted: true,
      assetIds: result.assetIds,
      assetTags: result.assetTags,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to save asset to PostgreSQL.",
    };
  }
}

const checkoutFromUiSchema = z.object({
  assetIdOrTag: z.string().trim().min(1),
  recipientEmail: z.string().trim().optional(),
  recipientName: z.string().trim().min(1),
  departmentCode: z.string().trim().optional(),
  locationName: z.string().trim().optional(),
  expectedReturnDate: z.string().trim().optional(),
  notes: z.string().optional(),
});

export async function checkoutAssetFromUiAction(
  input: z.infer<typeof checkoutFromUiSchema>,
): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true; handoverNumber: string; handoverId: string }
  | { ok: false; error: string }
> {
  try {
    const parsed = checkoutFromUiSchema.parse(input);
    const ctx = await resolveBetterAuthContext();
    if (!ctx) return { ok: true, persisted: false };

    const result = await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const [assetRow] = await tx
        .select()
        .from(assets)
        .where(
          and(
            UUID_REGEX.test(parsed.assetIdOrTag)
              ? eq(assets.id, parsed.assetIdOrTag)
              : eq(assets.assetTag, parsed.assetIdOrTag),
            isNull(assets.deletedAt),
          ),
        )
        .for("update");
      if (!assetRow) {
        throw new Error("Asset record not found in PostgreSQL.");
      }

      const [entityRow] = await tx
        .select()
        .from(entities)
        .where(eq(entities.id, assetRow.entityId))
        .limit(1);
      if (!entityRow) throw new Error("Entity not found.");

      assertPermission(ctx.actor.ability, "assets:checkout", entityRow.code);

      const [deployedStatus] = await tx
        .select()
        .from(statusLabels)
        .where(eq(statusLabels.isDeployed, true))
        .limit(1);
      if (!deployedStatus) throw new Error("No DEPLOYED status configured.");

      const entityUsers = await tx
        .select()
        .from(users)
        .where(and(eq(users.entityId, entityRow.id), eq(users.isActive, true)));

      const emailLower = parsed.recipientEmail?.trim().toLowerCase();
      const nameLower = parsed.recipientName.trim().toLowerCase();
      const recipient =
        entityUsers.find((u) => emailLower && u.email.toLowerCase() === emailLower) ??
        entityUsers.find((u) => {
          const full = [u.firstName, u.lastName].filter(Boolean).join(" ").toLowerCase();
          return full === nameLower;
        });

      if (!recipient) {
        throw new Error(
          `Same-Entity Invariant: recipient "${parsed.recipientName}" is not registered under ${entityRow.code} IAM directory.`,
        );
      }

      let deptId = recipient.departmentId;
      if (parsed.departmentCode) {
        const [deptRow] = await tx
          .select({ id: departments.id })
          .from(departments)
          .where(
            and(
              eq(departments.entityId, entityRow.id),
              eq(departments.code, parsed.departmentCode.toUpperCase()),
            ),
          )
          .limit(1);
        if (deptRow) deptId = deptRow.id;
      }

      let locId = assetRow.locationId;
      if (parsed.locationName) {
        const [locRow] = await tx
          .select({ id: locations.id })
          .from(locations)
          .where(ilike(locations.name, parsed.locationName))
          .limit(1);
        if (locRow) locId = locRow.id;
      }

      const [handoverNumber] = await generateNextCodes(tx, "handover_number", {
        entityCode: entityRow.code,
        handoverTypeCode: "HO",
      });

      const recipientFullName = [recipient.firstName, recipient.lastName]
        .filter(Boolean)
        .join(" ");

      const [handoverDoc] = await tx
        .insert(handoverDocuments)
        .values({
          entityId: entityRow.id,
          handoverNumber,
          handoverTypeCode: parsed.expectedReturnDate ? "LN" : "HO",
          statusCode: "PENDING_SIG",
          issuedById: ctx.actor.userId,
          receivedById: recipient.id,
          receivedByName: recipientFullName,
          departmentId: deptId,
          verificationToken: randomUUID().slice(0, 16).toUpperCase(),
          expectedReturnDate: parsed.expectedReturnDate || null,
          notes: parsed.notes ?? "Standard asset handover",
        })
        .returning({ id: handoverDocuments.id, handoverNumber: handoverDocuments.handoverNumber });

      await tx.insert(handoverItems).values({
        handoverId: handoverDoc.id,
        itemType: "asset",
        assetId: assetRow.id,
        itemCode: assetRow.assetTag,
        itemName: assetRow.name ?? assetRow.assetTag,
        quantity: 1,
        unit: "unit",
      });

      await tx
        .update(assets)
        .set({
          statusId: deployedStatus.id,
          assignedType: "user",
          assignedId: recipient.id,
          departmentId: deptId,
          locationId: locId,
          updatedAt: new Date(),
        })
        .where(eq(assets.id, assetRow.id));

      await tx.insert(custodyTransactions).values({
        entityId: entityRow.id,
        resourceType: "asset",
        assetId: assetRow.id,
        handoverId: handoverDoc.id,
        eventType: "Handover",
        qtyDelta: -1,
        actorName: ctx.actor.name,
        targetName: recipientFullName,
        notes: parsed.notes ?? "Checked out via handover",
      });

      await createAutoAssetTicketInTx(tx, {
        kind: "checkout",
        entityId: entityRow.id,
        entityCode: entityRow.code,
        assetId: assetRow.id,
        assetTag: assetRow.assetTag,
        assetName: assetRow.name ?? assetRow.assetTag,
        handoverId: handoverDoc.id,
        actorUserId: ctx.actor.userId,
        actorName: ctx.actor.name,
        targetUserId: recipient.id,
        targetUserName: recipientFullName,
        notes: parsed.notes ?? null,
      });

      await recordAuditEvent(tx, {
        entityId: entityRow.id,
        actorUserId: ctx.actor.userId,
        actionType: "asset.checked_out",
        itemType: "asset",
        itemId: assetRow.id,
        targetType: "user",
        targetId: recipient.id,
        diffMeta: { handoverNumber: handoverDoc.handoverNumber },
      });

      return {
        entityId: entityRow.id,
        assetId: assetRow.id,
        assetTag: assetRow.assetTag,
        recipientUserId: recipient.id,
        handoverId: handoverDoc.id,
        handoverNumber: handoverDoc.handoverNumber,
      };
    });

    await domainEventBus.emit("asset.checked_out", result);
    revalidatePath("/c/[companyCode]/assets", "layout");
    revalidatePath("/c/[companyCode]/handover", "layout");
    return {
      ok: true,
      persisted: true,
      handoverId: result.handoverId,
      handoverNumber: result.handoverNumber,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to check out asset in PostgreSQL.",
    };
  }
}

const checkinFromUiSchema = z.object({
  assetIdOrTag: z.string().trim().min(1),
  returnLocationName: z.string().trim().optional(),
  nextStatusCode: z.string().trim().default("RTD"),
  notes: z.string().optional(),
});

export async function checkinAssetFromUiAction(
  input: z.infer<typeof checkinFromUiSchema>,
): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true }
  | { ok: false; error: string }
> {
  try {
    const parsed = checkinFromUiSchema.parse(input);
    const ctx = await resolveBetterAuthContext();
    if (!ctx) return { ok: true, persisted: false };

    const result = await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const [assetRow] = await tx
        .select()
        .from(assets)
        .where(
          and(
            UUID_REGEX.test(parsed.assetIdOrTag)
              ? eq(assets.id, parsed.assetIdOrTag)
              : eq(assets.assetTag, parsed.assetIdOrTag),
            isNull(assets.deletedAt),
          ),
        )
        .for("update");
      if (!assetRow) {
        throw new Error("Asset record not found in PostgreSQL.");
      }

      const [entityRow] = await tx
        .select()
        .from(entities)
        .where(eq(entities.id, assetRow.entityId))
        .limit(1);
      if (!entityRow) throw new Error("Entity not found.");

      assertPermission(ctx.actor.ability, "assets:checkin", entityRow.code);

      let [targetStatus] = await tx
        .select()
        .from(statusLabels)
        .where(eq(statusLabels.code, parsed.nextStatusCode.toUpperCase()))
        .limit(1);
      if (!targetStatus) {
        [targetStatus] = await tx
          .select()
          .from(statusLabels)
          .where(eq(statusLabels.isDeployable, true))
          .limit(1);
      }
      if (!targetStatus) throw new Error("No target status configured.");

      let previousHolderName: string | null = null;
      if (assetRow.assignedId) {
        const [prevUser] = await tx
          .select({ firstName: users.firstName, lastName: users.lastName })
          .from(users)
          .where(eq(users.id, assetRow.assignedId))
          .limit(1);
        if (prevUser) {
          previousHolderName =
            [prevUser.firstName, prevUser.lastName].filter(Boolean).join(" ") ||
            null;
        }
      }

      let returnLocationId = assetRow.rtdLocationId ?? assetRow.locationId;
      const targetLocationName = parsed.returnLocationName || "IT Storage";
      if (parsed.returnLocationName) {
        const [locRow] = await tx
          .select({ id: locations.id })
          .from(locations)
          .where(ilike(locations.name, parsed.returnLocationName))
          .limit(1);
        if (locRow) returnLocationId = locRow.id;
      }

      await tx
        .update(assets)
        .set({
          statusId: targetStatus.id,
          assignedType: null,
          assignedId: null,
          locationId: returnLocationId,
          lastCheckinAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(assets.id, assetRow.id));

      const custodyTarget = previousHolderName
        ? `${targetLocationName} (from ${previousHolderName})`
        : targetLocationName;

      await tx.insert(custodyTransactions).values({
        entityId: entityRow.id,
        resourceType: "asset",
        assetId: assetRow.id,
        eventType: "Return",
        qtyDelta: 1,
        actorName: ctx.actor.name,
        targetName: custodyTarget,
        notes: parsed.notes ?? "Returned to storage",
      });

      await createAutoAssetTicketInTx(tx, {
        kind: "checkin",
        entityId: entityRow.id,
        entityCode: entityRow.code,
        assetId: assetRow.id,
        assetTag: assetRow.assetTag,
        assetName: assetRow.name ?? assetRow.assetTag,
        actorUserId: ctx.actor.userId,
        actorName: ctx.actor.name,
        targetUserId: assetRow.assignedId,
        targetUserName: previousHolderName ?? ctx.actor.name,
        notes: parsed.notes ?? null,
      });

      await recordAuditEvent(tx, {
        entityId: entityRow.id,
        actorUserId: ctx.actor.userId,
        actionType: "asset.checked_in",
        itemType: "asset",
        itemId: assetRow.id,
        diffMeta: {
          targetLocationName,
          previousHolderName,
          statusCode: targetStatus.code,
        },
      });

      return {
        entityId: entityRow.id,
        assetId: assetRow.id,
        assetTag: assetRow.assetTag,
      };
    });

    await domainEventBus.emit("asset.checked_in", result);
    revalidatePath("/c/[companyCode]/assets", "layout");
    revalidatePath("/c/[companyCode]/tickets", "layout");
    return { ok: true, persisted: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to check in asset in PostgreSQL.",
    };
  }
}

export async function deleteAssetFromUiAction(input: {
  assetIdOrTag: string;
}): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true }
  | { ok: false; error: string }
> {
  try {
    const assetIdOrTag = input.assetIdOrTag.trim();
    if (!assetIdOrTag) return { ok: false, error: "Asset identifier required." };

    const ctx = await resolveBetterAuthContext();
    if (!ctx) return { ok: true, persisted: false };

    await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const [assetRow] = await tx
        .select()
        .from(assets)
        .where(
          and(
            UUID_REGEX.test(assetIdOrTag)
              ? eq(assets.id, assetIdOrTag)
              : eq(assets.assetTag, assetIdOrTag),
            isNull(assets.deletedAt),
          ),
        )
        .for("update");
      if (!assetRow) throw new Error("Asset record not found in PostgreSQL.");

      const [entityRow] = await tx
        .select()
        .from(entities)
        .where(eq(entities.id, assetRow.entityId))
        .limit(1);
      if (!entityRow) throw new Error("Entity not found.");

      assertPermission(ctx.actor.ability, "assets:write", entityRow.code);

      await tx
        .update(assets)
        .set({ deletedAt: new Date(), updatedAt: new Date() })
        .where(eq(assets.id, assetRow.id));

      await recordAuditEvent(tx, {
        entityId: entityRow.id,
        actorUserId: ctx.actor.userId,
        actionType: "asset.deleted",
        itemType: "asset",
        itemId: assetRow.id,
        diffMeta: { assetTag: assetRow.assetTag },
      });
    });

    revalidatePath("/c/[companyCode]/assets", "layout");
    return { ok: true, persisted: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to delete asset from PostgreSQL.",
    };
  }
}

const createMaintenanceSchema = z.object({
  assetIdOrTag: z.string().trim().min(1),
  type: z.string().trim().min(1),
  vendor: z.string().trim().min(1),
  costIdr: z.number().nonnegative().default(0),
  date: z.string().optional(),
  summary: z.string().trim().min(1),
  setInRepair: z.boolean().default(false),
});

export async function createMaintenanceLogFromUiAction(
  input: z.infer<typeof createMaintenanceSchema>,
): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true; ticketCode?: string }
  | { ok: false; error: string }
> {
  try {
    const parsed = createMaintenanceSchema.parse(input);
    const ctx = await resolveBetterAuthContext();
    if (!ctx) return { ok: true, persisted: false };

    const result = await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const [assetRow] = await tx
        .select()
        .from(assets)
        .where(
          and(
            UUID_REGEX.test(parsed.assetIdOrTag)
              ? eq(assets.id, parsed.assetIdOrTag)
              : eq(assets.assetTag, parsed.assetIdOrTag),
            isNull(assets.deletedAt),
          ),
        )
        .for("update");
      if (!assetRow) throw new Error("Asset record not found in PostgreSQL.");

      const [entityRow] = await tx
        .select()
        .from(entities)
        .where(eq(entities.id, assetRow.entityId))
        .limit(1);
      if (!entityRow) throw new Error("Entity not found.");

      assertAllowedEntity(ctx.actor, entityRow.id);
      assertPermission(ctx.actor.ability, "assets:write", entityRow.code);

      if (parsed.setInRepair) {
        const [repairStatus] = await tx
          .select({ id: statusLabels.id })
          .from(statusLabels)
          .where(eq(statusLabels.code, "REPAIR"))
          .limit(1);
        if (repairStatus) {
          await tx
            .update(assets)
            .set({ statusId: repairStatus.id, updatedAt: new Date() })
            .where(eq(assets.id, assetRow.id));
        }
      }

      const payload = JSON.stringify({
        type: parsed.type,
        vendor: parsed.vendor,
        costIdr: parsed.costIdr,
        date: parsed.date || new Date().toISOString().slice(0, 10),
        summary: parsed.summary,
      });

      await tx.insert(custodyTransactions).values({
        entityId: entityRow.id,
        resourceType: "asset",
        assetId: assetRow.id,
        eventType: "Maintenance",
        qtyDelta: 0,
        actorName: ctx.actor.name,
        targetName: parsed.vendor,
        notes: payload,
      });

      const autoTicket = await createAutoAssetTicketInTx(tx, {
        kind: "maintenance",
        entityId: entityRow.id,
        entityCode: entityRow.code,
        assetId: assetRow.id,
        assetTag: assetRow.assetTag,
        assetName: assetRow.name ?? assetRow.assetTag,
        actorUserId: ctx.actor.userId,
        actorName: ctx.actor.name,
        targetUserName: parsed.vendor,
        notes: `${parsed.type}: ${parsed.summary}`,
      });

      await recordAuditEvent(tx, {
        entityId: entityRow.id,
        actorUserId: ctx.actor.userId,
        actionType: "asset.maintenance_logged",
        itemType: "asset",
        itemId: assetRow.id,
        diffMeta: {
          type: parsed.type,
          vendor: parsed.vendor,
          costIdr: parsed.costIdr,
          setInRepair: parsed.setInRepair,
          ticketCode: autoTicket.ticketCode,
        },
      });

      return { ticketCode: autoTicket.ticketCode };
    });

    revalidatePath("/c/[companyCode]/assets", "layout");
    revalidatePath("/c/[companyCode]/tickets", "layout");
    return { ok: true, persisted: true, ticketCode: result.ticketCode };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to log maintenance in PostgreSQL.",
    };
  }
}
