"use server";

import { and, eq, ilike, isNull, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isAuthBackendConfigured } from "@/core/auth/auth";
import { getCurrentActor } from "@/core/auth/session";
import { withDbContext } from "@/core/scope";
import { isGroupScopeCode } from "@/lib/design-system";
import {
  issuehandoverInDb,
  signOrRejecthandoverInDb,
} from "@/modules/HANDOVER/handover.service";
import { handoverDocuments } from "@/modules/HANDOVER/schema";
import { consumables } from "@/modules/consumables/schema";
import { users } from "@/modules/iam/schema";
import { assets } from "@/modules/itam/schema";
import { departments, entities } from "@/modules/org/schema";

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

const issueFromUiSchema = z.object({
  entityCode: z.string().trim().min(1),
  docType: z.enum(["HO", "LN", "RT", "TR"]),
  departmentCode: z.string().trim().optional(),
  receivedByEmail: z.string().trim().min(1),
  receivedByName: z.string().trim().optional(),
  notes: z.string().max(2000).optional(),
  assetIdentifiers: z.array(z.string().trim().min(1)).default([]),
  consumableSelections: z
    .array(
      z.object({
        skuOrId: z.string().trim().min(1),
        qty: z.coerce.number().int().min(1),
      }),
    )
    .default([]),
  inPersonSignature: z
    .object({
      strokes: z
        .array(z.array(z.object({ x: z.number(), y: z.number() })))
        .default([]),
      pngDataUrl: z.string().nullable().optional(),
    })
    .nullable()
    .optional(),
  notifyByEmail: z.boolean().default(true),
});

export async function issuehandoverFromUiAction(
  input: z.infer<typeof issueFromUiSchema>,
): Promise<
  | { ok: true; persisted: false }
  | {
      ok: true;
      persisted: true;
      handoverId: string;
      handoverNumber: string;
      verificationToken: string;
    }
  | { ok: false; error: string }
> {
  try {
    const parsed = issueFromUiSchema.parse(input);
    const ctx = await resolveBetterAuthContext(parsed.entityCode);
    if (!ctx) return { ok: true, persisted: false };

    const resolved = await withDbContext(
      ctx.actor,
      ctx.activePath,
      async (tx) => {
        const [entityRow] = await tx
          .select()
          .from(entities)
          .where(eq(entities.code, parsed.entityCode.toUpperCase()))
          .limit(1);
        if (!entityRow) {
          throw new Error(`Entity ${parsed.entityCode} not found in PostgreSQL.`);
        }

        const [recipient] = await tx
          .select()
          .from(users)
          .where(
            and(
              eq(users.entityId, entityRow.id),
              ilike(users.email, parsed.receivedByEmail),
            ),
          )
          .limit(1);
        if (!recipient) {
          throw new Error(
            `Same-Entity Invariant: user ${parsed.receivedByEmail} was not found under ${entityRow.code}.`,
          );
        }

        let deptId = recipient.departmentId ?? undefined;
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

        const assetIds: string[] = [];
        for (const ident of parsed.assetIdentifiers) {
          const [assetRow] = await tx
            .select({ id: assets.id })
            .from(assets)
            .where(
              and(
                UUID_REGEX.test(ident)
                  ? eq(assets.id, ident)
                  : eq(assets.assetTag, ident),
                isNull(assets.deletedAt),
              ),
            )
            .limit(1);
          if (!assetRow) {
            throw new Error(`Asset "${ident}" was not found in PostgreSQL.`);
          }
          assetIds.push(assetRow.id);
        }

        const consumableItems: Array<{ consumableId: string; quantity: number }> =
          [];
        for (const item of parsed.consumableSelections) {
          const [conRow] = await tx
            .select({ id: consumables.id })
            .from(consumables)
            .where(
              and(
                UUID_REGEX.test(item.skuOrId)
                  ? eq(consumables.id, item.skuOrId)
                  : or(
                      eq(consumables.code, item.skuOrId),
                      eq(consumables.itemNo, item.skuOrId),
                    ),
                isNull(consumables.deletedAt),
              ),
            )
            .limit(1);
          if (!conRow) {
            throw new Error(`Consumable "${item.skuOrId}" was not found in PostgreSQL.`);
          }
          consumableItems.push({
            consumableId: conRow.id,
            quantity: item.qty,
          });
        }

        return {
          entityId: entityRow.id,
          recipientId: recipient.id,
          departmentId: deptId,
          assetIds,
          consumableItems,
        };
      },
    );

    const dbDocType = parsed.docType === "TR" ? "TRF" : parsed.docType;
    const issued = await issuehandoverInDb(ctx.actor, ctx.activePath, {
      entityId: resolved.entityId,
      docTypeCode: dbDocType,
      receivedById: resolved.recipientId,
      departmentId: resolved.departmentId,
      notes: parsed.notes,
      assetIds: resolved.assetIds,
      consumableItems: resolved.consumableItems,
      notifyByEmail: parsed.notifyByEmail && !parsed.inPersonSignature,
    });

    if (parsed.inPersonSignature) {
      await signOrRejecthandoverInDb(ctx.actor, ctx.activePath, {
        handoverId: issued.id,
        decision: "signed",
        signature: parsed.inPersonSignature,
      });
    }

    revalidatePath("/c/[companyCode]/handover", "layout");
    revalidatePath("/c/[companyCode]/assets", "layout");
    revalidatePath("/portal", "layout");

    return {
      ok: true,
      persisted: true,
      handoverId: issued.id,
      handoverNumber: issued.handoverNumber,
      verificationToken: issued.verificationToken,
    };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to issue handover note in PostgreSQL.",
    };
  }
}

const transitionFromUiSchema = z.object({
  handoverIdOrNumber: z.string().trim().min(1),
  decision: z.enum(["signed", "rejected", "void"]),
  reason: z.string().trim().max(1000).optional(),
  signature: z
    .object({
      strokes: z
        .array(z.array(z.object({ x: z.number(), y: z.number() })))
        .default([]),
      pngDataUrl: z.string().nullable().optional(),
    })
    .optional(),
});

export async function transitionhandoverFromUiAction(
  input: z.infer<typeof transitionFromUiSchema>,
): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true; statusCode: string }
  | { ok: false; error: string }
> {
  try {
    const parsed = transitionFromUiSchema.parse(input);
    const ctx = await resolveBetterAuthContext();
    if (!ctx) return { ok: true, persisted: false };

    const targetId = await withDbContext(
      ctx.actor,
      ctx.activePath,
      async (tx) => {
        const [doc] = await tx
          .select({ id: handoverDocuments.id })
          .from(handoverDocuments)
          .where(
            or(
              UUID_REGEX.test(parsed.handoverIdOrNumber)
                ? eq(handoverDocuments.id, parsed.handoverIdOrNumber)
                : eq(handoverDocuments.handoverNumber, parsed.handoverIdOrNumber),
              eq(handoverDocuments.verificationToken, parsed.handoverIdOrNumber),
            ),
          )
          .limit(1);
        if (!doc) {
          throw new Error("Handover note was not found in PostgreSQL.");
        }
        return doc.id;
      },
    );

    const updated = await signOrRejecthandoverInDb(ctx.actor, ctx.activePath, {
      handoverId: targetId,
      decision: parsed.decision,
      reason: parsed.reason,
      signature: parsed.signature,
    });

    revalidatePath("/c/[companyCode]/handover", "layout");
    revalidatePath("/c/[companyCode]/assets", "layout");
    revalidatePath("/portal", "layout");

    return { ok: true, persisted: true, statusCode: updated.statusCode };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to update handover note in PostgreSQL.",
    };
  }
}
