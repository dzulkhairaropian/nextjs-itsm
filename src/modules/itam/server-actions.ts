"use server";

import { randomUUID } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertPermission } from "@/core/auth/ability";
import { requireActor } from "@/core/auth/session";
import { domainEventBus } from "@/core/event-bus";
import { assertAllowedEntity, withDbContext } from "@/core/scope";
import { recordAuditEvent } from "@/modules/audit/audit.service";
import { handoverDocuments, handoverItems, custodyTransactions } from "@/modules/HANDOVER/schema";
import { users } from "@/modules/iam/schema";
import { assets } from "@/modules/itam/schema";
import { assetDefinitions, assetModels, statusLabels } from "@/modules/master/schema";
import { generateNextCodes } from "@/modules/numbering/numbering.service";
import { departments, entities, locations } from "@/modules/org/schema";

const createAssetSchema = z.object({
  entityId: z.string().uuid(),
  modelId: z.string().uuid(),
  departmentId: z.string().uuid().optional(),
  locationId: z.string().uuid().optional(),
  serial: z.string().trim().min(1).max(200),
  purchaseCost: z.string().optional(),
  notes: z.string().optional(),
  quantity: z.coerce.number().int().min(1).max(100).default(1),
});

export async function createAssetsInDbAction(
  input: z.infer<typeof createAssetSchema>,
) {
  const actor = await requireActor();
  const parsed = createAssetSchema.parse(input);
  assertAllowedEntity(actor, parsed.entityId);

  const activePath =
    actor.allowedPaths.find((p) => p === "grpa") ?? actor.allowedPaths[0];
  if (!activePath) {
    throw new Error("No active entity path authorized for actor.");
  }

  const created = await withDbContext(actor, activePath, async (tx) => {
    const [entityRow] = await tx
      .select()
      .from(entities)
      .where(eq(entities.id, parsed.entityId))
      .limit(1);
    if (!entityRow) throw new Error("Target entity not found or outside RLS scope.");

    assertPermission(actor.ability, "assets:write", entityRow.code);

    const [modelRow] = await tx
      .select()
      .from(assetModels)
      .where(eq(assetModels.id, parsed.modelId))
      .limit(1);
    if (!modelRow) throw new Error("Asset model not found.");

    const [rtdStatus] = await tx
      .select()
      .from(statusLabels)
      .where(eq(statusLabels.isDeployable, true))
      .limit(1);
    if (!rtdStatus) throw new Error("No deployable (RTD) status configured.");

    const [defRow] = await tx
      .select()
      .from(assetDefinitions)
      .where(eq(assetDefinitions.id, modelRow.definitionId))
      .limit(1);

    let deptCode = "IT";
    if (parsed.departmentId) {
      const [deptRow] = await tx
        .select({ code: departments.code })
        .from(departments)
        .where(eq(departments.id, parsed.departmentId))
        .limit(1);
      if (deptRow) deptCode = deptRow.code;
    }

    const assetTags = await generateNextCodes(
      tx,
      "asset_tag",
      { entityCode: entityRow.code, productCode: modelRow.productCode },
      parsed.quantity,
    );
    const deviceNames = await generateNextCodes(
      tx,
      "device_name",
      {
        entityCode: entityRow.code,
        productCode: modelRow.productCode,
        deptCode,
      },
      parsed.quantity,
    );

    const rowsToInsert = assetTags.map((tag, index) => ({
      entityId: entityRow.id,
      definitionId: defRow?.id ?? modelRow.definitionId,
      modelId: modelRow.id,
      statusId: rtdStatus.id,
      departmentId: parsed.departmentId ?? null,
      locationId: parsed.locationId ?? null,
      rtdLocationId: parsed.locationId ?? null,
      assetTag: tag,
      deviceName: deviceNames[index] ?? null,
      name: modelRow.name,
      serial:
        parsed.quantity === 1
          ? parsed.serial
          : `${parsed.serial}-${String(index + 1).padStart(2, "0")}`,
      purchaseCost: parsed.purchaseCost ?? "0.00",
      notes: parsed.notes ?? null,
    }));

    const inserted = await tx
      .insert(assets)
      .values(rowsToInsert)
      .returning({ id: assets.id, assetTag: assets.assetTag });

    for (const row of inserted) {
      await recordAuditEvent(tx, {
        entityId: entityRow.id,
        actorUserId: actor.userId,
        actionType: "asset.created",
        itemType: "asset",
        itemId: row.id,
        diffMeta: { assetTag: row.assetTag },
      });
    }

    return inserted;
  });

  revalidatePath("/c/[companyCode]/assets", "layout");
  return { ok: true, created };
}

const checkoutAssetSchema = z.object({
  assetId: z.string().uuid(),
  recipientUserId: z.string().uuid(),
  departmentId: z.string().uuid().optional(),
  locationId: z.string().uuid().optional(),
  notes: z.string().optional(),
});

export async function checkoutAssetInDbAction(
  input: z.infer<typeof checkoutAssetSchema>,
) {
  const actor = await requireActor();
  const parsed = checkoutAssetSchema.parse(input);
  const activePath =
    actor.allowedPaths.find((p) => p === "grpa") ?? actor.allowedPaths[0];
  if (!activePath) {
    throw new Error("No active entity path authorized for actor.");
  }

  const result = await withDbContext(actor, activePath, async (tx) => {
    const [assetRow] = await tx
      .select()
      .from(assets)
      .where(and(eq(assets.id, parsed.assetId), isNull(assets.deletedAt)))
      .for("update");
    if (!assetRow) throw new Error("Asset not found or outside RLS scope.");

    const [entityRow] = await tx
      .select()
      .from(entities)
      .where(eq(entities.id, assetRow.entityId))
      .limit(1);
    if (!entityRow) throw new Error("Entity not found.");

    assertPermission(actor.ability, "assets:checkout", entityRow.code);

    const [currentStatus] = await tx
      .select()
      .from(statusLabels)
      .where(eq(statusLabels.id, assetRow.statusId))
      .limit(1);
    if (!currentStatus?.isDeployable || assetRow.assignedId) {
      throw new Error("Asset must be Ready to Deploy (unassigned) for checkout.");
    }

    const [deployedStatus] = await tx
      .select()
      .from(statusLabels)
      .where(eq(statusLabels.isDeployed, true))
      .limit(1);
    if (!deployedStatus) throw new Error("No DEPLOYED status configured.");

    const [recipient] = await tx
      .select()
      .from(users)
      .where(eq(users.id, parsed.recipientUserId))
      .limit(1);
    if (!recipient || recipient.entityId !== assetRow.entityId) {
      throw new Error(
        "Same-Entity Invariant violation: recipient must belong to the same entity.",
      );
    }

    const [handoverNumber] = await generateNextCodes(tx, "handover_number", {
      entityCode: entityRow.code,
      handoverTypeCode: "HO",
    });

    const recipientName = [recipient.firstName, recipient.lastName]
      .filter(Boolean)
      .join(" ");

    const [handoverDoc] = await tx
      .insert(handoverDocuments)
      .values({
        entityId: entityRow.id,
        handoverNumber,
        handoverTypeCode: "HO",
        statusCode: "PENDING_SIG",
        issuedById: actor.userId,
        receivedById: recipient.id,
        receivedByName: recipientName,
        departmentId: parsed.departmentId ?? recipient.departmentId,
        verificationToken: randomUUID().slice(0, 16).toUpperCase(),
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
        departmentId: parsed.departmentId ?? recipient.departmentId,
        locationId: parsed.locationId ?? assetRow.locationId,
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
      actorName: actor.name,
      targetName: recipientName,
      notes: parsed.notes ?? "Checked out via handover",
    });

    await recordAuditEvent(tx, {
      entityId: entityRow.id,
      actorUserId: actor.userId,
      actionType: "asset.checked_out",
      itemType: "asset",
      itemId: assetRow.id,
      targetType: "user",
      targetId: recipient.id,
      diffMeta: { handoverNumber: handoverDoc.handoverNumber },
    });

    return {
      assetId: assetRow.id,
      assetTag: assetRow.assetTag,
      entityId: entityRow.id,
      handoverId: handoverDoc.id,
      handoverNumber: handoverDoc.handoverNumber,
      recipientUserId: recipient.id,
    };
  });

  await domainEventBus.emit("asset.checked_out", {
    entityId: result.entityId,
    assetId: result.assetId,
    assetTag: result.assetTag,
    recipientUserId: result.recipientUserId,
    handoverId: result.handoverId,
  });

  revalidatePath("/c/[companyCode]/assets", "layout");
  revalidatePath("/c/[companyCode]/handover", "layout");
  return { ok: true, ...result };
}

const checkinAssetSchema = z.object({
  assetId: z.string().uuid(),
  returnLocationId: z.string().uuid().optional(),
  notes: z.string().optional(),
});

export async function checkinAssetInDbAction(
  input: z.infer<typeof checkinAssetSchema>,
) {
  const actor = await requireActor();
  const parsed = checkinAssetSchema.parse(input);
  const activePath =
    actor.allowedPaths.find((p) => p === "grpa") ?? actor.allowedPaths[0];
  if (!activePath) {
    throw new Error("No active entity path authorized for actor.");
  }

  const result = await withDbContext(actor, activePath, async (tx) => {
    const [assetRow] = await tx
      .select()
      .from(assets)
      .where(and(eq(assets.id, parsed.assetId), isNull(assets.deletedAt)))
      .for("update");
    if (!assetRow) throw new Error("Asset not found or outside RLS scope.");

    const [entityRow] = await tx
      .select()
      .from(entities)
      .where(eq(entities.id, assetRow.entityId))
      .limit(1);
    if (!entityRow) throw new Error("Entity not found.");

    assertPermission(actor.ability, "assets:checkin", entityRow.code);

    const [rtdStatus] = await tx
      .select()
      .from(statusLabels)
      .where(eq(statusLabels.isDeployable, true))
      .limit(1);
    if (!rtdStatus) throw new Error("No Ready to Deploy status configured.");

    let targetLocationName = "IT Storage";
    if (parsed.returnLocationId) {
      const [loc] = await tx
        .select({ name: locations.name })
        .from(locations)
        .where(eq(locations.id, parsed.returnLocationId))
        .limit(1);
      if (loc) targetLocationName = loc.name;
    }

    await tx
      .update(assets)
      .set({
        statusId: rtdStatus.id,
        assignedType: null,
        assignedId: null,
        locationId: parsed.returnLocationId ?? assetRow.rtdLocationId ?? assetRow.locationId,
        lastCheckinAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(assets.id, assetRow.id));

    await tx.insert(custodyTransactions).values({
      entityId: entityRow.id,
      resourceType: "asset",
      assetId: assetRow.id,
      eventType: "Return",
      qtyDelta: 1,
      actorName: actor.name,
      targetName: targetLocationName,
      notes: parsed.notes ?? "Returned to storage",
    });

    await recordAuditEvent(tx, {
      entityId: entityRow.id,
      actorUserId: actor.userId,
      actionType: "asset.checked_in",
      itemType: "asset",
      itemId: assetRow.id,
      diffMeta: { targetLocationName },
    });

    return {
      entityId: entityRow.id,
      assetId: assetRow.id,
      assetTag: assetRow.assetTag,
    };
  });

  await domainEventBus.emit("asset.checked_in", result);
  revalidatePath("/c/[companyCode]/assets", "layout");
  return { ok: true, ...result };
}
