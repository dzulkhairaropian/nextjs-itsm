import "server-only";

import { randomUUID } from "node:crypto";
import { and, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { z } from "zod";
import { assertPermission, canPermission } from "@/core/auth/ability";
import type { AuthenticatedActor } from "@/core/auth/session";
import { domainEventBus } from "@/core/event-bus";
import { type ActorContext, assertAllowedEntity, withDbContext } from "@/core/scope";
import { sendhandoverNotificationEmail } from "@/lib/mailer";
import { getServerEnv } from "@/lib/env";
import { isS3Configured, uploadBufferToS3 } from "@/lib/s3";
import { recordAuditEvent } from "@/modules/audit/audit.service";
import {
  handoverDocuments,
  handoverItems,
  custodyTransactions,
} from "@/modules/HANDOVER/schema";
import {
  type handoverSignatureStroke,
  validatehandoverSignaturePayload,
} from "@/modules/HANDOVER/validation";
import { consumables } from "@/modules/consumables/schema";
import { users } from "@/modules/iam/schema";
import { assets } from "@/modules/itam/schema";
import { statusLabels } from "@/modules/master/schema";
import { generateNextCodes } from "@/modules/numbering/numbering.service";
import { departments, entities } from "@/modules/org/schema";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const issuehandoverSchema = z.object({
  entityId: z.string().uuid(),
  docTypeCode: z.enum(["HO", "LN", "RT", "TRF"]),
  receivedById: z.string().uuid(),
  departmentId: z.string().uuid().optional(),
  notes: z.string().max(2000).optional(),
  assetIds: z.array(z.string().uuid()).default([]),
  consumableItems: z
    .array(
      z.object({
        consumableId: z.string().uuid(),
        quantity: z.coerce.number().int().min(1),
      }),
    )
    .default([]),
  notifyByEmail: z.boolean().default(false),
});

export type IssuehandoverInput = z.infer<typeof issuehandoverSchema>;

export const signOrRejecthandoverSchema = z.object({
  handoverId: z.string().uuid(),
  decision: z.enum(["signed", "rejected", "void"]),
  reason: z.string().trim().max(1000).optional(),
  signature: z
    .object({
      strokes: z
        .array(
          z.array(
            z.object({
              x: z.number(),
              y: z.number(),
            }),
          ),
        )
        .default([]),
      pngDataUrl: z.string().nullable().optional(),
    })
    .optional(),
});

export type SignOrRejecthandoverInput = z.infer<typeof signOrRejecthandoverSchema>;

export async function issuehandoverInDb(
  actor: AuthenticatedActor,
  activePath: string,
  rawInput: IssuehandoverInput,
) {
  const input = issuehandoverSchema.parse(rawInput);
  if (input.assetIds.length === 0 && input.consumableItems.length === 0) {
    throw new Error("At least one asset or consumable item is required to issue a handover.");
  }

  assertAllowedEntity(actor, input.entityId);

  const txResult = await withDbContext(actor, activePath, async (tx) => {
    const [entityRow] = await tx
      .select()
      .from(entities)
      .where(eq(entities.id, input.entityId))
      .limit(1);
    if (!entityRow) {
      throw new Error("Target entity not found or outside RLS scope.");
    }

    if (
      !canPermission(actor.ability, "handover:issue", entityRow.code) &&
      !canPermission(actor.ability, "handover:write", entityRow.code)
    ) {
      assertPermission(actor.ability, "handover:issue", entityRow.code);
    }

    const [recipient] = await tx
      .select()
      .from(users)
      .where(eq(users.id, input.receivedById))
      .limit(1);
    if (!recipient || recipient.entityId !== entityRow.id) {
      throw new Error(
        "Same-Entity Invariant violation: recipient must belong to the same entity.",
      );
    }

    const [rtdStatus, deployedStatus] = await Promise.all([
      tx
        .select()
        .from(statusLabels)
        .where(eq(statusLabels.isDeployable, true))
        .limit(1)
        .then((rows) => rows[0]),
      tx
        .select()
        .from(statusLabels)
        .where(eq(statusLabels.isDeployed, true))
        .limit(1)
        .then((rows) => rows[0]),
    ]);

    if (!rtdStatus || !deployedStatus) {
      throw new Error("Deployable (RTD) and DEPLOYED status labels must be configured.");
    }

    const lockedAssets =
      input.assetIds.length > 0
        ? await tx
            .select()
            .from(assets)
            .where(
              and(inArray(assets.id, input.assetIds), isNull(assets.deletedAt)),
            )
            .for("update")
        : [];

    if (lockedAssets.length !== input.assetIds.length) {
      throw new Error("One or more selected assets were not found or deleted.");
    }

    for (const assetRow of lockedAssets) {
      if (assetRow.entityId !== entityRow.id) {
        throw new Error(
          `Same-Entity Invariant violation: asset ${assetRow.assetTag} belongs to another entity.`,
        );
      }
      if (input.docTypeCode === "HO" || input.docTypeCode === "LN") {
        if (assetRow.statusId !== rtdStatus.id || assetRow.assignedId !== null) {
          throw new Error(
            `Asset ${assetRow.assetTag} must be Ready to Deploy and unassigned.`,
          );
        }
      } else if (input.docTypeCode === "RT") {
        if (assetRow.statusId !== deployedStatus.id) {
          throw new Error(`Asset ${assetRow.assetTag} is not currently deployed for return.`);
        }
      }
    }

    const lockedConsumables =
      input.consumableItems.length > 0
        ? await tx
            .select()
            .from(consumables)
            .where(
              and(
                inArray(
                  consumables.id,
                  input.consumableItems.map((c) => c.consumableId),
                ),
                isNull(consumables.deletedAt),
              ),
            )
            .for("update")
        : [];

    const consumableMap = new Map(lockedConsumables.map((c) => [c.id, c]));
    for (const item of input.consumableItems) {
      const con = consumableMap.get(item.consumableId);
      if (!con) {
        throw new Error(`Consumable ${item.consumableId} not found.`);
      }
      if (con.entityId !== entityRow.id) {
        throw new Error(
          `Same-Entity Invariant violation: consumable ${con.code} belongs to another entity.`,
        );
      }
      if (input.docTypeCode !== "RT" && item.quantity > con.qtyAvailable) {
        throw new Error(
          `Insufficient stock for ${con.name}: ${con.qtyAvailable} ${con.unit} available.`,
        );
      }
    }

    const [handoverNumber] = await generateNextCodes(tx, "handover_number", {
      entityCode: entityRow.code,
      handoverTypeCode: input.docTypeCode,
    });

    const recipientName = [recipient.firstName, recipient.lastName]
      .filter(Boolean)
      .join(" ");

    const [handoverDoc] = await tx
      .insert(handoverDocuments)
      .values({
        entityId: entityRow.id,
        handoverNumber,
        handoverTypeCode: input.docTypeCode,
        statusCode: "PENDING_SIG",
        issuedById: actor.userId,
        receivedById: recipient.id,
        receivedByName: recipientName,
        departmentId: input.departmentId ?? recipient.departmentId,
        verificationToken: randomUUID().slice(0, 16).toUpperCase(),
        notes: input.notes ?? null,
      })
      .returning();

    const itemRowsToInsert: Array<typeof handoverItems.$inferInsert> = [];

    for (const assetRow of lockedAssets) {
      itemRowsToInsert.push({
        handoverId: handoverDoc.id,
        itemType: "asset",
        assetId: assetRow.id,
        itemCode: assetRow.assetTag,
        itemName: assetRow.name ?? assetRow.assetTag,
        quantity: 1,
        unit: "unit",
      });

      if (input.docTypeCode === "RT") {
        await tx
          .update(assets)
          .set({
            statusId: rtdStatus.id,
            assignedType: null,
            assignedId: null,
            lastCheckinAt: new Date(),
            updatedAt: new Date(),
          })
          .where(eq(assets.id, assetRow.id));
      } else {
        await tx
          .update(assets)
          .set({
            statusId: deployedStatus.id,
            assignedType: "user",
            assignedId: recipient.id,
            departmentId: input.departmentId ?? recipient.departmentId,
            updatedAt: new Date(),
          })
          .where(eq(assets.id, assetRow.id));
      }

      await tx.insert(custodyTransactions).values({
        entityId: entityRow.id,
        resourceType: "asset",
        assetId: assetRow.id,
        handoverId: handoverDoc.id,
        eventType:
          input.docTypeCode === "RT"
            ? "Return"
            : input.docTypeCode === "LN"
              ? "Loan"
              : input.docTypeCode === "TRF"
                ? "Transfer"
                : "Handover",
        qtyDelta: input.docTypeCode === "RT" ? 1 : -1,
        actorName: actor.name,
        targetName: recipientName,
        notes: input.notes ?? `${handoverNumber} issued`,
      });
    }

    for (const reqItem of input.consumableItems) {
      const con = consumableMap.get(reqItem.consumableId)!;
      itemRowsToInsert.push({
        handoverId: handoverDoc.id,
        itemType: "consumable",
        consumableId: con.id,
        itemCode: con.code,
        itemName: con.name,
        quantity: reqItem.quantity,
        unit: con.unit,
      });

      const qtyDelta =
        input.docTypeCode === "RT" ? reqItem.quantity : -reqItem.quantity;

      await tx
        .update(consumables)
        .set({
          qtyAvailable: sql`${consumables.qtyAvailable} + ${qtyDelta}`,
        })
        .where(eq(consumables.id, con.id));

      await tx.insert(custodyTransactions).values({
        entityId: entityRow.id,
        resourceType: "consumable",
        consumableId: con.id,
        handoverId: handoverDoc.id,
        eventType: input.docTypeCode === "RT" ? "Return" : "Consume",
        qtyDelta,
        actorName: actor.name,
        targetName: recipientName,
        notes: input.notes ?? `${handoverNumber} consumable movement`,
      });
    }

    await tx.insert(handoverItems).values(itemRowsToInsert);

    await recordAuditEvent(tx, {
      entityId: entityRow.id,
      actorUserId: actor.userId,
      actionType: "handover.issued",
      itemType: "handover",
      itemId: handoverDoc.id,
      targetType: "user",
      targetId: recipient.id,
      diffMeta: {
        handoverNumber: handoverDoc.handoverNumber,
        docTypeCode: handoverDoc.handoverTypeCode,
        itemCount: itemRowsToInsert.length,
      },
    });

    return {
      handoverDoc,
      entityName: entityRow.name,
      entityCode: entityRow.code,
      recipientEmail: recipient.email,
      recipientName,
    };
  });

  await domainEventBus.emit("handover.issued", {
    entityId: txResult.handoverDoc.entityId,
    handoverId: txResult.handoverDoc.id,
    handoverNumber: txResult.handoverDoc.handoverNumber,
    receivedById: txResult.handoverDoc.receivedById ?? input.receivedById,
  });

  if (input.notifyByEmail && txResult.recipientEmail) {
    const appUrl = getServerEnv().NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
    await sendhandoverNotificationEmail({
      to: txResult.recipientEmail,
      recipientName: txResult.recipientName,
      handoverNumber: txResult.handoverDoc.handoverNumber,
      entityName: txResult.entityName,
      verificationUrl: `${appUrl}/verify/HANDOVER/${txResult.handoverDoc.verificationToken}`,
      pdfDownloadUrl: `${appUrl}/api/pdf/HANDOVER/${txResult.handoverDoc.id}`,
    });
  }

  return txResult.handoverDoc;
}

export async function signOrRejecthandoverInDb(
  actor: AuthenticatedActor,
  activePath: string,
  rawInput: SignOrRejecthandoverInput,
) {
  const input = signOrRejecthandoverSchema.parse(rawInput);

  if (input.decision === "signed") {
    const check = validatehandoverSignaturePayload({
      strokes: (input.signature?.strokes ?? []) as handoverSignatureStroke[],
      pngDataUrl: input.signature?.pngDataUrl ?? null,
    });
    if (!check.ok) {
      throw new Error(check.error ?? "Invalid signature payload.");
    }
  }

  const txResult = await withDbContext(actor, activePath, async (tx) => {
    const [handoverDoc] = await tx
      .select()
      .from(handoverDocuments)
      .where(eq(handoverDocuments.id, input.handoverId))
      .for("update");
    if (!handoverDoc) {
      throw new Error("handover document not found or outside RLS scope.");
    }

    const [entityRow] = await tx
      .select()
      .from(entities)
      .where(eq(entities.id, handoverDoc.entityId))
      .limit(1);
    if (!entityRow) throw new Error("Entity not found.");

    // SEC-02: Anti-replay & anti-double-rollback status check
    if (handoverDoc.statusCode !== "PENDING_SIG") {
      throw new Error(
        `handover ${handoverDoc.handoverNumber} is already ${handoverDoc.statusCode} and cannot transition again.`,
      );
    }

    const isRecipient = handoverDoc.receivedById === actor.userId;
    const isAdminWitness =
      canPermission(actor.ability, "handover:issue", entityRow.code) ||
      canPermission(actor.ability, "handover:write", entityRow.code);
    if (!isRecipient && !isAdminWitness) {
      throw new Error("Only the designated recipient or an IT witness may transition this handover note.");
    }
    if (input.decision === "void" && !isAdminWitness) {
      throw new Error("Only authorized IT staff may void a pending handover note.");
    }

    if (input.decision === "signed") {
      let s3ObjectKey: string | null = null;
      const pngDataUrl = input.signature?.pngDataUrl;
      if (pngDataUrl && isS3Configured()) {
        const base64Body = pngDataUrl.replace(/^data:image\/png;base64,/, "");
        const buffer = Buffer.from(base64Body, "base64");
        const upload = await uploadBufferToS3({
          key: `HANDOVER/${entityRow.code}/${handoverDoc.handoverNumber}/signature-${Date.now()}.png`,
          body: buffer,
          contentType: "image/png",
          metadata: {
            handoverId: handoverDoc.id,
            handoverNumber: handoverDoc.handoverNumber,
            signerId: actor.userId,
          },
        });
        s3ObjectKey = upload.key;
      }

      const [updatedDoc] = await tx
        .update(handoverDocuments)
        .set({
          statusCode: "SIGNED",
          signedAt: new Date(),
          signaturePayload: {
            strokes: input.signature?.strokes ?? [],
            pngDataUrl: input.signature?.pngDataUrl ?? null,
            s3Key: s3ObjectKey,
            signedByUserId: actor.userId,
            signedByName: actor.name,
            signedAt: new Date().toISOString(),
          },
        })
        .where(eq(handoverDocuments.id, handoverDoc.id))
        .returning();

      await recordAuditEvent(tx, {
        entityId: entityRow.id,
        actorUserId: actor.userId,
        actionType: "handover.signed",
        itemType: "handover",
        itemId: handoverDoc.id,
        diffMeta: { handoverNumber: handoverDoc.handoverNumber, s3Key: s3ObjectKey },
      });

      return { updatedDoc, decision: "signed" as const };
    }

    // Decision === "rejected": Roll back linked assets & consumables atomically
    const items = await tx
      .select()
      .from(handoverItems)
      .where(eq(handoverItems.handoverId, handoverDoc.id));

    const [rtdStatus, deployedStatus] = await Promise.all([
      tx
        .select()
        .from(statusLabels)
        .where(eq(statusLabels.isDeployable, true))
        .limit(1)
        .then((rows) => rows[0]),
      tx
        .select()
        .from(statusLabels)
        .where(eq(statusLabels.isDeployed, true))
        .limit(1)
        .then((rows) => rows[0]),
    ]);

    for (const item of items) {
      if (item.itemType === "asset" && item.assetId && rtdStatus && deployedStatus) {
        if (handoverDoc.handoverTypeCode === "RT") {
          await tx
            .update(assets)
            .set({
              statusId: deployedStatus.id,
              assignedType: handoverDoc.receivedById ? "user" : null,
              assignedId: handoverDoc.receivedById,
              updatedAt: new Date(),
            })
            .where(eq(assets.id, item.assetId));
        } else {
          await tx
            .update(assets)
            .set({
              statusId: rtdStatus.id,
              assignedType: null,
              assignedId: null,
              updatedAt: new Date(),
            })
            .where(eq(assets.id, item.assetId));
        }

        await tx.insert(custodyTransactions).values({
          entityId: entityRow.id,
          resourceType: "asset",
          assetId: item.assetId,
          handoverId: handoverDoc.id,
          eventType: "Correction",
          qtyDelta: handoverDoc.handoverTypeCode === "RT" ? -1 : 1,
          actorName: actor.name,
          targetName: handoverDoc.receivedByName,
          notes: `Rollback due to handover rejection: ${input.reason ?? "Rejected"}`,
        });
      }

      if (item.itemType === "consumable" && item.consumableId) {
        const rollbackDelta =
          handoverDoc.handoverTypeCode === "RT" ? -item.quantity : item.quantity;

        await tx
          .update(consumables)
          .set({
            qtyAvailable: sql`${consumables.qtyAvailable} + ${rollbackDelta}`,
          })
          .where(eq(consumables.id, item.consumableId));

        await tx.insert(custodyTransactions).values({
          entityId: entityRow.id,
          resourceType: "consumable",
          consumableId: item.consumableId,
          handoverId: handoverDoc.id,
          eventType: "Correction",
          qtyDelta: rollbackDelta,
          actorName: actor.name,
          targetName: handoverDoc.receivedByName,
          notes: `Consumable stock rollback due to rejection (${handoverDoc.handoverNumber})`,
        });
      }
    }

    const isVoid = input.decision === "void";
    const [updatedDoc] = await tx
      .update(handoverDocuments)
      .set({
        statusCode: isVoid ? "VOID" : "REJECTED",
        rejectedReason:
          input.reason?.trim() ||
          (isVoid ? "Voided by IT Admin" : "Rejected by recipient"),
      })
      .where(eq(handoverDocuments.id, handoverDoc.id))
      .returning();

    await recordAuditEvent(tx, {
      entityId: entityRow.id,
      actorUserId: actor.userId,
      actionType: isVoid ? "handover.voided" : "handover.rejected",
      itemType: "handover",
      itemId: handoverDoc.id,
      diffMeta: {
        handoverNumber: handoverDoc.handoverNumber,
        reason: updatedDoc.rejectedReason,
        rolledBackItemCount: items.length,
      },
    });

    return { updatedDoc, decision: input.decision };
  });

  if (txResult.decision === "signed") {
    await domainEventBus.emit("handover.signed", {
      entityId: txResult.updatedDoc.entityId,
      handoverId: txResult.updatedDoc.id,
      handoverNumber: txResult.updatedDoc.handoverNumber,
    });
  } else {
    await domainEventBus.emit("handover.rejected", {
      entityId: txResult.updatedDoc.entityId,
      handoverId: txResult.updatedDoc.id,
      handoverNumber: txResult.updatedDoc.handoverNumber,
      reason: txResult.updatedDoc.rejectedReason ?? "Rejected",
    });
  }

  return txResult.updatedDoc;
}

export async function gethandoverPdfDataFromDb(
  actor: ActorContext,
  activePath: string,
  handoverIdOrToken: string,
) {
  return withDbContext(actor, activePath, async (tx) => {
    const [doc] = await tx
      .select()
      .from(handoverDocuments)
      .where(
        or(
          UUID_REGEX.test(handoverIdOrToken)
            ? eq(handoverDocuments.id, handoverIdOrToken)
            : eq(handoverDocuments.verificationToken, handoverIdOrToken),
          eq(handoverDocuments.handoverNumber, handoverIdOrToken),
        ),
      )
      .limit(1);

    if (!doc) return null;

    const [entityRow, deptRow, issuerRow, itemRows] = await Promise.all([
      tx.select().from(entities).where(eq(entities.id, doc.entityId)).limit(1).then((r) => r[0]),
      doc.departmentId
        ? tx.select().from(departments).where(eq(departments.id, doc.departmentId)).limit(1).then((r) => r[0])
        : Promise.resolve(undefined),
      doc.issuedById
        ? tx.select().from(users).where(eq(users.id, doc.issuedById)).limit(1).then((r) => r[0])
        : Promise.resolve(undefined),
      tx.select().from(handoverItems).where(eq(handoverItems.handoverId, doc.id)),
    ]);

    return {
      doc,
      entityName: entityRow?.name ?? "Group A",
      entityCode: entityRow?.code ?? "GRPA",
      entityAddress: entityRow?.address ?? "",
      departmentName: deptRow?.name ?? "-",
      issuerName: issuerRow
        ? [issuerRow.firstName, issuerRow.lastName].filter(Boolean).join(" ")
        : "IT Administrator",
      items: itemRows,
    };
  });
}
