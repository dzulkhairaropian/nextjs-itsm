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
import { encryptSecret } from "@/lib/crypto";
import { recordAuditEvent } from "@/modules/audit/audit.service";
import { users } from "@/modules/iam/schema";
import { assets } from "@/modules/itam/schema";
import { licenseSeats, licenses } from "@/modules/licenses/schema";
import { categories, manufacturers, suppliers } from "@/modules/master/schema";

async function resolveLicenseLookups(
  tx: DbTransaction,
  entityId: string,
  categoryName: string,
  manufacturerName: string,
  supplierName: string,
) {
  const [catRow] = await tx
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.categoryType, "license"), ilike(categories.name, categoryName)))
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

  let [supRow] = await tx
    .select({ id: suppliers.id })
    .from(suppliers)
    .where(ilike(suppliers.name, supplierName))
    .limit(1);
  if (!supRow && supplierName.trim()) {
    [supRow] = await tx
      .insert(suppliers)
      .values({ entityId, name: supplierName.trim(), isRecursive: true })
      .returning({ id: suppliers.id });
  }

  return {
    categoryId: catRow?.id ?? null,
    manufacturerId: mfgRow?.id ?? null,
    supplierId: supRow?.id ?? null,
  };
}

const licensePayloadSchema = z.object({
  entityCode: z.string().trim().min(1),
  licenseCode: z.string().trim().optional(),
  name: z.string().trim().min(2).max(200),
  category: z.string().trim().min(1),
  manufacturer: z.string().trim().min(1),
  supplier: z.string().trim().min(1),
  productKey: z.string().trim().min(1),
  totalSeats: z.number().int().min(1).max(2000),
  licensedToName: z.string().trim().min(1),
  licensedToEmail: z.string().trim().email(),
  purchaseDate: z.string().min(4),
  expirationDate: z.string().nullable().optional(),
  purchaseCostIdr: z.number().nonnegative().default(0),
  maintained: z.boolean().default(true),
  reassignable: z.boolean().default(true),
  notes: z.string().nullable().optional(),
});

export async function createLicenseFromUiAction(
  input: z.infer<typeof licensePayloadSchema>,
): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true; id: string; licenseCode: string }
  | { ok: false; error: string }
> {
  try {
    const parsed = licensePayloadSchema.parse(input);
    const ctx = await resolveWorkspaceWriteContext(parsed.entityCode);
    if (!ctx) return { ok: true, persisted: false };

    const result = await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const entityRow = await resolveEntityRow(tx, parsed.entityCode);
      assertAllowedEntity(ctx.actor, entityRow.id);
      assertPermission(ctx.actor.ability, "licenses:write", entityRow.code);

      const { categoryId, manufacturerId, supplierId } =
        await resolveLicenseLookups(
          tx,
          entityRow.id,
          parsed.category,
          parsed.manufacturer,
          parsed.supplier,
        );

      let licenseCode = parsed.licenseCode?.trim();
      if (!licenseCode) {
        const prefix = `${entityRow.code}-LIC-${parsed.category.slice(0, 3).toUpperCase()}-`;
        const existing = await tx
          .select({ licenseCode: licenses.licenseCode })
          .from(licenses)
          .where(like(licenses.licenseCode, `${prefix}%`));
        let maxSeq = 0;
        for (const r of existing) {
          const n = Number.parseInt(r.licenseCode.slice(prefix.length), 10);
          if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
        }
        licenseCode = `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
      }

      const [created] = await tx
        .insert(licenses)
        .values({
          entityId: entityRow.id,
          categoryId,
          manufacturerId,
          supplierId,
          licenseCode,
          name: parsed.name,
          productKeyEnc: encryptSecret(parsed.productKey),
          totalSeats: parsed.totalSeats,
          licensedToName: parsed.licensedToName,
          licensedToEmail: parsed.licensedToEmail,
          purchaseDate: parsed.purchaseDate,
          expirationDate: parsed.expirationDate || null,
          purchaseCost: parsed.purchaseCostIdr.toFixed(2),
          maintained: parsed.maintained,
          reassignable: parsed.reassignable,
          notes: parsed.notes ?? null,
        })
        .returning({ id: licenses.id, licenseCode: licenses.licenseCode });

      const seatValues = Array.from({ length: parsed.totalSeats }, (_, idx) => ({
        licenseId: created.id,
        seatNumber: idx + 1,
      }));
      await tx.insert(licenseSeats).values(seatValues);

      await recordAuditEvent(tx, {
        entityId: entityRow.id,
        actorUserId: ctx.actor.userId,
        actionType: "license.created",
        itemType: "license",
        itemId: created.id,
        diffMeta: { licenseCode: created.licenseCode, totalSeats: parsed.totalSeats },
      });

      return created;
    });

    revalidatePath("/c/[companyCode]/licenses", "layout");
    return {
      ok: true,
      persisted: true,
      id: result.id,
      licenseCode: result.licenseCode,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to save license.",
    };
  }
}

export async function updateLicenseFromUiAction(input: {
  id: string;
  patch: z.infer<typeof licensePayloadSchema>;
}): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true }
  | { ok: false; error: string }
> {
  try {
    const parsed = licensePayloadSchema.parse(input.patch);
    const ctx = await resolveWorkspaceWriteContext(parsed.entityCode);
    if (!ctx || !UUID_REGEX.test(input.id)) return { ok: true, persisted: false };

    await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const [row] = await tx
        .select()
        .from(licenses)
        .where(and(eq(licenses.id, input.id), isNull(licenses.deletedAt)))
        .for("update");
      if (!row) throw new Error("License pool not found.");

      const entityRow = await resolveEntityRow(tx, parsed.entityCode);
      assertAllowedEntity(ctx.actor, entityRow.id);
      assertPermission(ctx.actor.ability, "licenses:write", entityRow.code);

      const { categoryId, manufacturerId, supplierId } =
        await resolveLicenseLookups(
          tx,
          entityRow.id,
          parsed.category,
          parsed.manufacturer,
          parsed.supplier,
        );

      await tx
        .update(licenses)
        .set({
          categoryId,
          manufacturerId,
          supplierId,
          licenseCode: parsed.licenseCode || row.licenseCode,
          name: parsed.name,
          productKeyEnc: encryptSecret(parsed.productKey),
          totalSeats: parsed.totalSeats,
          licensedToName: parsed.licensedToName,
          licensedToEmail: parsed.licensedToEmail,
          purchaseDate: parsed.purchaseDate,
          expirationDate: parsed.expirationDate || null,
          purchaseCost: parsed.purchaseCostIdr.toFixed(2),
          maintained: parsed.maintained,
          reassignable: parsed.reassignable,
          notes: parsed.notes ?? null,
        })
        .where(eq(licenses.id, row.id));
    });

    revalidatePath("/c/[companyCode]/licenses", "layout");
    return { ok: true, persisted: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to update license.",
    };
  }
}

export async function deleteLicenseFromUiAction(input: {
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
        .from(licenses)
        .where(and(eq(licenses.id, input.id), isNull(licenses.deletedAt)))
        .for("update");
      if (!row) throw new Error("License not found.");

      assertAllowedEntity(ctx.actor, row.entityId);
      assertPermission(ctx.actor.ability, "licenses:write");

      await tx
        .update(licenses)
        .set({ deletedAt: new Date() })
        .where(eq(licenses.id, row.id));
    });

    revalidatePath("/c/[companyCode]/licenses", "layout");
    return { ok: true, persisted: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to delete license.",
    };
  }
}

export async function allocateLicenseSeatFromUiAction(input: {
  licenseId: string;
  seatId?: string;
  assignedType: "user" | "asset";
  assignedName: string;
  assignedMeta?: string;
  notes?: string;
}): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true }
  | { ok: false; error: string }
> {
  try {
    const ctx = await resolveWorkspaceWriteContext();
    if (!ctx || !UUID_REGEX.test(input.licenseId)) {
      return { ok: true, persisted: false };
    }

    await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const [lic] = await tx
        .select()
        .from(licenses)
        .where(and(eq(licenses.id, input.licenseId), isNull(licenses.deletedAt)))
        .for("update");
      if (!lic) throw new Error("License pool not found.");

      assertAllowedEntity(ctx.actor, lic.entityId);
      assertPermission(ctx.actor.ability, "licenses:write");

      const seats = await tx
        .select()
        .from(licenseSeats)
        .where(eq(licenseSeats.licenseId, lic.id))
        .for("update");

      const targetSeat = input.seatId && UUID_REGEX.test(input.seatId)
        ? seats.find((s) => s.id === input.seatId && !s.assignedUserId && !s.assignedAssetId)
        : seats.find((s) => !s.assignedUserId && !s.assignedAssetId);

      if (!targetSeat) {
        throw new Error("No available seats remaining in this license pool.");
      }

      let assignedUserId: string | null = null;
      let assignedAssetId: string | null = null;

      if (input.assignedType === "user") {
        const entityUsers = await tx
          .select()
          .from(users)
          .where(eq(users.entityId, lic.entityId));
        const qName = input.assignedName.trim().toLowerCase();
        const qMeta = input.assignedMeta?.trim().toLowerCase();
        const found =
          entityUsers.find((u) => qMeta && u.email.toLowerCase() === qMeta) ??
          entityUsers.find((u) =>
            [u.firstName, u.lastName].filter(Boolean).join(" ").toLowerCase() === qName,
          );
        if (!found) {
          throw new Error(
            `Same-Entity Invariant: user "${input.assignedName}" not found in entity IAM directory.`,
          );
        }
        assignedUserId = found.id;
      } else {
        const [assetRow] = await tx
          .select({ id: assets.id })
          .from(assets)
          .where(
            and(
              eq(assets.entityId, lic.entityId),
              eq(assets.assetTag, input.assignedName.trim()),
              isNull(assets.deletedAt),
            ),
          )
          .limit(1);
        if (!assetRow) {
          throw new Error(`Asset "${input.assignedName}" not found in entity.`);
        }
        assignedAssetId = assetRow.id;
      }

      await tx
        .update(licenseSeats)
        .set({
          assignedUserId,
          assignedAssetId,
          assignedAt: new Date(),
          notes:
            input.notes?.trim() ||
            `Seat #${targetSeat.seatNumber} allocated to ${input.assignedName.trim()}.`,
        })
        .where(eq(licenseSeats.id, targetSeat.id));
    });

    revalidatePath("/c/[companyCode]/licenses", "layout");
    return { ok: true, persisted: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to allocate seat.",
    };
  }
}

export async function revokeLicenseSeatFromUiAction(input: {
  licenseId: string;
  seatId: string;
}): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true }
  | { ok: false; error: string }
> {
  try {
    const ctx = await resolveWorkspaceWriteContext();
    if (!ctx || !UUID_REGEX.test(input.seatId)) {
      return { ok: true, persisted: false };
    }

    await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const [seat] = await tx
        .select()
        .from(licenseSeats)
        .where(eq(licenseSeats.id, input.seatId))
        .for("update");
      if (!seat) throw new Error("License seat not found.");

      const [lic] = await tx
        .select()
        .from(licenses)
        .where(eq(licenses.id, seat.licenseId))
        .limit(1);
      if (!lic) throw new Error("License pool not found.");
      if (!lic.reassignable) {
        throw new Error("This license is non-reassignable (OEM/hardware bound).");
      }

      assertAllowedEntity(ctx.actor, lic.entityId);
      assertPermission(ctx.actor.ability, "licenses:write");

      let prevName: string | null = seat.previousAssigneeName;
      if (seat.assignedUserId) {
        const [u] = await tx
          .select({ firstName: users.firstName, lastName: users.lastName })
          .from(users)
          .where(eq(users.id, seat.assignedUserId))
          .limit(1);
        if (u) prevName = [u.firstName, u.lastName].filter(Boolean).join(" ");
      } else if (seat.assignedAssetId) {
        const [a] = await tx
          .select({ assetTag: assets.assetTag })
          .from(assets)
          .where(eq(assets.id, seat.assignedAssetId))
          .limit(1);
        if (a) prevName = a.assetTag;
      }

      await tx
        .update(licenseSeats)
        .set({
          previousAssigneeName: prevName,
          previousAssignedAt: seat.assignedAt ?? seat.previousAssignedAt,
          assignedUserId: null,
          assignedAssetId: null,
          assignedAt: null,
          notes: prevName ? `Released from ${prevName}.` : seat.notes,
        })
        .where(eq(licenseSeats.id, seat.id));
    });

    revalidatePath("/c/[companyCode]/licenses", "layout");
    return { ok: true, persisted: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to revoke seat.",
    };
  }
}

export async function renewLicenseOneYearFromUiAction(input: {
  licenseId: string;
}): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true; expirationDate: string }
  | { ok: false; error: string }
> {
  try {
    const ctx = await resolveWorkspaceWriteContext();
    if (!ctx || !UUID_REGEX.test(input.licenseId)) {
      return { ok: true, persisted: false };
    }

    const nextDate = await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const [lic] = await tx
        .select()
        .from(licenses)
        .where(eq(licenses.id, input.licenseId))
        .for("update");
      if (!lic) throw new Error("License pool not found.");

      assertAllowedEntity(ctx.actor, lic.entityId);
      assertPermission(ctx.actor.ability, "licenses:write");

      const base = lic.expirationDate
        ? new Date(lic.expirationDate)
        : new Date();
      const next = new Date(Math.max(base.getTime(), Date.now()));
      next.setFullYear(next.getFullYear() + 1);
      const iso = next.toISOString().slice(0, 10);

      await tx
        .update(licenses)
        .set({ expirationDate: iso, maintained: true })
        .where(eq(licenses.id, lic.id));

      return iso;
    });

    revalidatePath("/c/[companyCode]/licenses", "layout");
    return { ok: true, persisted: true, expirationDate: nextDate };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to renew license.",
    };
  }
}
