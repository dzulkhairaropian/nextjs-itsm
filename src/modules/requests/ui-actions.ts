"use server";

import { randomUUID } from "node:crypto";
import { and, eq, inArray, isNull, like } from "drizzle-orm";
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
import { handoverDocuments, handoverItems, custodyTransactions } from "@/modules/HANDOVER/schema";
import { consumables } from "@/modules/consumables/schema";
import { users } from "@/modules/iam/schema";
import { assets } from "@/modules/itam/schema";
import { createAutoAssetTicketInTx } from "@/modules/itsm/auto-ticket.service";
import { statusLabels } from "@/modules/master/schema";
import { generateNextCodes } from "@/modules/numbering/numbering.service";
import { assetKits, assetRequests } from "@/modules/requests/schema";

const submitRequestSchema = z.object({
  entityCode: z.string().trim().min(1),
  requestType: z.enum(["asset", "consumable", "kit"]),
  itemName: z.string().trim().min(2).max(200),
  consumableId: z.string().optional().nullable(),
  quantity: z.number().int().min(1).max(100).default(1),
  reason: z.string().trim().min(4),
});

export async function submitRequestFromUiAction(
  input: z.infer<typeof submitRequestSchema>,
): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true; id: string; requestNumber: string }
  | { ok: false; error: string }
> {
  try {
    const parsed = submitRequestSchema.parse(input);
    const ctx = await resolveWorkspaceWriteContext(parsed.entityCode);
    if (!ctx) return { ok: true, persisted: false };

    const result = await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const entityRow = await resolveEntityRow(tx, parsed.entityCode);
      assertAllowedEntity(ctx.actor, entityRow.id);

      const yymm = new Date().toISOString().slice(2, 7).replace("-", "");
      const prefix = `REQ/${entityRow.code}/${yymm}/`;
      const existing = await tx
        .select({ requestNumber: assetRequests.requestNumber })
        .from(assetRequests)
        .where(like(assetRequests.requestNumber, `${prefix}%`));
      let maxSeq = 0;
      for (const r of existing) {
        const tail = Number.parseInt(r.requestNumber.slice(prefix.length), 10);
        if (Number.isFinite(tail) && tail > maxSeq) maxSeq = tail;
      }
      const requestNumber = `${prefix}${String(maxSeq + 1).padStart(4, "0")}`;

      const validConsumableId =
        parsed.consumableId && UUID_REGEX.test(parsed.consumableId)
          ? parsed.consumableId
          : null;

      const [created] = await tx
        .insert(assetRequests)
        .values({
          entityId: entityRow.id,
          requestNumber,
          requestType: parsed.requestType,
          requesterId: ctx.actor.userId,
          requesterName: ctx.actor.name,
          requesterEmail: ctx.actor.email,
          consumableId: validConsumableId,
          itemName: parsed.itemName,
          quantity: parsed.quantity,
          reason: parsed.reason,
          statusCode: "PENDING",
        })
        .returning({
          id: assetRequests.id,
          requestNumber: assetRequests.requestNumber,
        });

      await recordAuditEvent(tx, {
        entityId: entityRow.id,
        actorUserId: ctx.actor.userId,
        actionType: "request.submitted",
        itemType: "asset_request",
        itemId: created.id,
        diffMeta: { requestNumber: created.requestNumber, itemName: parsed.itemName },
      });

      return created;
    });

    revalidatePath("/c/[companyCode]/requests", "layout");
    revalidatePath("/portal");
    return {
      ok: true,
      persisted: true,
      id: result.id,
      requestNumber: result.requestNumber,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to submit request.",
    };
  }
}

export async function reviewRequestFromUiAction(input: {
  id: string;
  statusCode: "APPROVED" | "FULFILLED" | "REJECTED";
  reviewNotes?: string;
}): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true; linkedhandoverNumber?: string | null }
  | { ok: false; error: string }
> {
  try {
    const ctx = await resolveWorkspaceWriteContext();
    if (!ctx || !UUID_REGEX.test(input.id)) return { ok: true, persisted: false };

    const result = await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const [reqRow] = await tx
        .select()
        .from(assetRequests)
        .where(eq(assetRequests.id, input.id))
        .for("update");
      if (!reqRow) throw new Error("Request not found.");

      assertAllowedEntity(ctx.actor, reqRow.entityId);
      assertPermission(ctx.actor.ability, "assets:write");

      await tx
        .update(assetRequests)
        .set({
          statusCode: input.statusCode,
          reviewedByName: ctx.actor.name,
          reviewedAt: new Date(),
          reviewNotes: input.reviewNotes?.trim() || null,
        })
        .where(eq(assetRequests.id, reqRow.id));

      await recordAuditEvent(tx, {
        entityId: reqRow.entityId,
        actorUserId: ctx.actor.userId,
        actionType: `request.${input.statusCode.toLowerCase()}`,
        itemType: "asset_request",
        itemId: reqRow.id,
        diffMeta: { requestNumber: reqRow.requestNumber },
      });

      return { linkedhandoverNumber: null };
    });

    revalidatePath("/c/[companyCode]/requests", "layout");
    revalidatePath("/portal");
    return { ok: true, persisted: true, ...result };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to review request.",
    };
  }
}

const createKitSchema = z.object({
  entityCode: z.string().trim().min(1),
  code: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(180),
  description: z.string().default(""),
  items: z
    .array(
      z.object({
        itemType: z.enum(["asset_model", "consumable", "license"]),
        code: z.string().trim().min(1),
        name: z.string().trim().min(1),
        quantity: z.number().int().min(1),
      }),
    )
    .min(1),
});

export async function createKitFromUiAction(
  input: z.infer<typeof createKitSchema>,
): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true; id: string; code: string }
  | { ok: false; error: string }
> {
  try {
    const parsed = createKitSchema.parse(input);
    const ctx = await resolveWorkspaceWriteContext(parsed.entityCode);
    if (!ctx) return { ok: true, persisted: false };

    const result = await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const entityRow = await resolveEntityRow(tx, parsed.entityCode);
      assertPermission(ctx.actor.ability, "assets:write");

      const [created] = await tx
        .insert(assetKits)
        .values({
          entityId: entityRow.id,
          isRecursive: parsed.entityCode.toUpperCase() === "GRPA",
          code: parsed.code.toUpperCase(),
          name: parsed.name,
          description: parsed.description,
          items: parsed.items,
          isActive: true,
        })
        .returning({ id: assetKits.id, code: assetKits.code });

      return created;
    });

    revalidatePath("/c/[companyCode]/kits", "layout");
    return { ok: true, persisted: true, id: result.id, code: result.code };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to create kit.",
    };
  }
}

export async function toggleKitActiveFromUiAction(input: {
  id: string;
  isActive: boolean;
}): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true }
  | { ok: false; error: string }
> {
  try {
    const ctx = await resolveWorkspaceWriteContext();
    if (!ctx || !UUID_REGEX.test(input.id)) return { ok: true, persisted: false };

    await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      assertPermission(ctx.actor.ability, "assets:write");
      await tx
        .update(assetKits)
        .set({ isActive: input.isActive })
        .where(eq(assetKits.id, input.id));
    });

    revalidatePath("/c/[companyCode]/kits", "layout");
    return { ok: true, persisted: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to toggle kit.",
    };
  }
}

/**
 * Bulk checkout a Kit bundle in one transaction:
 * deploys selected RTD assets + deducts selected consumables + generates a
 * unified handover handover document + creates an onboarding Service Desk ticket.
 */
export async function checkoutKitFromUiAction(input: {
  entityCode: string;
  kitName: string;
  recipientEmail: string;
  recipientName: string;
  assetTags: string[];
  consumableSkus: Array<{ sku: string; qty: number }>;
  notes?: string;
}): Promise<
  | { ok: true; persisted: false }
  | {
      ok: true;
      persisted: true;
      handoverNumber: string;
      ticketCode: string;
    }
  | { ok: false; error: string }
> {
  try {
    const ctx = await resolveWorkspaceWriteContext(input.entityCode);
    if (!ctx) return { ok: true, persisted: false };

    const result = await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const entityRow = await resolveEntityRow(tx, input.entityCode);
      assertAllowedEntity(ctx.actor, entityRow.id);
      assertPermission(ctx.actor.ability, "assets:write", entityRow.code);

      const entityUsers = await tx
        .select()
        .from(users)
        .where(and(eq(users.entityId, entityRow.id), eq(users.isActive, true)));

      const recipient =
        entityUsers.find(
          (u) => u.email.toLowerCase() === input.recipientEmail.trim().toLowerCase(),
        ) ??
        entityUsers.find(
          (u) =>
            [u.firstName, u.lastName].filter(Boolean).join(" ").toLowerCase() ===
            input.recipientName.trim().toLowerCase(),
        );

      if (!recipient) {
        throw new Error(
          `Same-Entity Invariant: recipient "${input.recipientName}" is not active in ${entityRow.code}.`,
        );
      }

      const [deployedStatus] = await tx
        .select({ id: statusLabels.id })
        .from(statusLabels)
        .where(eq(statusLabels.code, "DEPLOYED"))
        .limit(1);
      if (!deployedStatus) throw new Error("No DEPLOYED status configured.");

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
          handoverTypeCode: "HO",
          statusCode: "PENDING_SIG",
          issuedById: ctx.actor.userId,
          receivedById: recipient.id,
          receivedByName: recipientFullName,
          departmentId: recipient.departmentId,
          verificationToken: randomUUID().slice(0, 16).toUpperCase(),
          notes:
            input.notes?.trim() ||
            `Onboarding Kit Checkout: ${input.kitName} for ${recipientFullName}`,
        })
        .returning({ id: handoverDocuments.id, handoverNumber: handoverDocuments.handoverNumber });

      let firstAsset: { id: string; assetTag: string; name: string | null } | null = null;

      if (input.assetTags.length > 0) {
        const assetRows = await tx
          .select()
          .from(assets)
          .where(
            and(
              eq(assets.entityId, entityRow.id),
              inArray(assets.assetTag, input.assetTags),
              isNull(assets.deletedAt),
            ),
          )
          .for("update");

        for (const assetRow of assetRows) {
          if (!firstAsset) firstAsset = assetRow;
          await tx
            .update(assets)
            .set({
              statusId: deployedStatus.id,
              assignedType: "user",
              assignedId: recipient.id,
              departmentId: recipient.departmentId,
              updatedAt: new Date(),
            })
            .where(eq(assets.id, assetRow.id));

          await tx.insert(handoverItems).values({
            handoverId: handoverDoc.id,
            itemType: "asset",
            assetId: assetRow.id,
            itemCode: assetRow.assetTag,
            itemName: assetRow.name ?? assetRow.assetTag,
            quantity: 1,
            unit: "unit",
          });

          await tx.insert(custodyTransactions).values({
            entityId: entityRow.id,
            resourceType: "asset",
            assetId: assetRow.id,
            handoverId: handoverDoc.id,
            eventType: "Handover",
            qtyDelta: -1,
            actorName: ctx.actor.name,
            targetName: recipientFullName,
            notes: `Kit ${input.kitName} handover`,
          });
        }
      }

      if (input.consumableSkus.length > 0) {
        const skuList = input.consumableSkus.map((c) => c.sku);
        const conRows = await tx
          .select()
          .from(consumables)
          .where(
            and(
              eq(consumables.entityId, entityRow.id),
              inArray(consumables.code, skuList),
              isNull(consumables.deletedAt),
            ),
          )
          .for("update");

        for (const conRow of conRows) {
          const reqItem = input.consumableSkus.find((c) => c.sku === conRow.code);
          const qty = Math.max(1, reqItem?.qty ?? 1);
          if (qty > conRow.qtyAvailable) {
            throw new Error(`Insufficient stock for ${conRow.code}.`);
          }
          await tx
            .update(consumables)
            .set({ qtyAvailable: conRow.qtyAvailable - qty })
            .where(eq(consumables.id, conRow.id));

          await tx.insert(handoverItems).values({
            handoverId: handoverDoc.id,
            itemType: "consumable",
            consumableId: conRow.id,
            itemCode: conRow.code,
            itemName: conRow.name,
            quantity: qty,
            unit: conRow.unit,
          });

          await tx.insert(custodyTransactions).values({
            entityId: entityRow.id,
            resourceType: "consumable",
            consumableId: conRow.id,
            handoverId: handoverDoc.id,
            eventType: "Issue / handover",
            qtyDelta: -qty,
            actorName: ctx.actor.name,
            targetName: recipientFullName,
            notes: `Issued as part of kit ${input.kitName}`,
          });
        }
      }

      const ticket = await createAutoAssetTicketInTx(tx, {
        kind: "checkout",
        entityId: entityRow.id,
        entityCode: entityRow.code,
        assetId: firstAsset?.id ?? null,
        assetTag: firstAsset?.assetTag ?? input.kitName,
        assetName: firstAsset?.name ?? input.kitName,
        handoverId: handoverDoc.id,
        actorUserId: ctx.actor.userId,
        actorName: ctx.actor.name,
        targetUserId: recipient.id,
        targetUserName: recipientFullName,
        notes: `Bulk Kit Handover (${handoverDoc.handoverNumber})`,
      });

      return {
        handoverNumber: handoverDoc.handoverNumber,
        ticketCode: ticket.ticketCode ?? "",
      };
    });

    revalidatePath("/c/[companyCode]/kits", "layout");
    revalidatePath("/c/[companyCode]/assets", "layout");
    revalidatePath("/c/[companyCode]/consumables", "layout");
    revalidatePath("/c/[companyCode]/tickets", "layout");
    return { ok: true, persisted: true, ...result };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to checkout asset kit.",
    };
  }
}
