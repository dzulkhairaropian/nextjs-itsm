import "server-only";

import { asc, desc, inArray, isNull } from "drizzle-orm";
import { unstable_rethrow } from "next/navigation";
import {
  normalizeScopeEntityCode,
  resolveWorkspaceQueryContext,
} from "@/core/auth/action-context";
import { withDbContext } from "@/core/scope";
import { decryptSecret } from "@/lib/crypto";
import { users } from "@/modules/iam/schema";
import { assets } from "@/modules/itam/schema";
import {
  type LicenseCategory,
  type LicenseRecord,
  type LicenseSeatRecord,
} from "@/modules/licenses/mock-licenses";
import { licenseSeats, licenses } from "@/modules/licenses/schema";
import { categories, manufacturers, suppliers } from "@/modules/master/schema";
import { entities } from "@/modules/org/schema";

const VALID_CATEGORIES = new Set<LicenseCategory>([
  "Productivity Suite",
  "Operating System",
  "Design & CAD",
  "Developer Tools",
  "Security & Endpoint",
]);

function mapCategory(name: string | undefined): LicenseCategory {
  if (name && VALID_CATEGORIES.has(name as LicenseCategory)) {
    return name as LicenseCategory;
  }
  return "Productivity Suite";
}

function safeDecryptKey(enc: string | null): string {
  if (!enc) return "";
  try {
    return decryptSecret(enc);
  } catch {
    return enc;
  }
}

/**
 * Load scoped software license pools & seat allocations from PostgreSQL when
 * Better Auth is active. Returns `null` in Demo Mode.
 */
export async function loadWorkspaceLicensesForCurrentActor(
  companyCode?: string,
): Promise<LicenseRecord[] | null> {
  const ctx = await resolveWorkspaceQueryContext(companyCode);
  if (!ctx) return null;

  try {
    return await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const rows = await tx
        .select()
        .from(licenses)
        .where(isNull(licenses.deletedAt))
        .orderBy(desc(licenses.createdAt));

      const entityRows = await tx.select().from(entities);
      const catRows = await tx.select().from(categories);
      const mfgRows = await tx.select().from(manufacturers);
      const supRows = await tx.select().from(suppliers);
      const userRows = await tx.select().from(users);
      const assetRows = await tx
        .select({
          id: assets.id,
          assetTag: assets.assetTag,
          deviceName: assets.deviceName,
          name: assets.name,
        })
        .from(assets);

      const entityById = new Map(entityRows.map((e) => [e.id, e]));
      const catById = new Map(catRows.map((c) => [c.id, c]));
      const mfgById = new Map(mfgRows.map((m) => [m.id, m]));
      const supById = new Map(supRows.map((s) => [s.id, s]));
      const userById = new Map(userRows.map((u) => [u.id, u]));
      const assetById = new Map(assetRows.map((a) => [a.id, a]));

      const licIds = rows.map((r) => r.id);
      const seatMap = new Map<string, LicenseSeatRecord[]>();

      if (licIds.length > 0) {
        const seatRows = await tx
          .select()
          .from(licenseSeats)
          .where(inArray(licenseSeats.licenseId, licIds))
          .orderBy(asc(licenseSeats.seatNumber));

        for (const s of seatRows) {
          const user = s.assignedUserId ? userById.get(s.assignedUserId) : undefined;
          const asset = s.assignedAssetId ? assetById.get(s.assignedAssetId) : undefined;
          const assignedType = user ? "user" : asset ? "asset" : null;
          const assignedName = user
            ? [user.firstName, user.lastName].filter(Boolean).join(" ")
            : asset
              ? asset.assetTag
              : null;
          const assignedMeta = user
            ? user.email
            : asset
              ? asset.deviceName ?? asset.name ?? asset.assetTag
              : null;

          const list = seatMap.get(s.licenseId) ?? [];
          list.push({
            id: s.id,
            seatNumber: s.seatNumber,
            assignedType,
            assignedTargetId: user?.id ?? asset?.id ?? null,
            assignedName,
            assignedMeta,
            assignedAt: s.assignedAt ? s.assignedAt.toISOString().slice(0, 10) : null,
            previousAssigneeName: s.previousAssigneeName ?? null,
            previousAssignedAt: s.previousAssignedAt
              ? s.previousAssignedAt.toISOString().slice(0, 10)
              : null,
            notes: s.notes ?? null,
          });
          seatMap.set(s.licenseId, list);
        }
      }

      return rows.map((row) => {
        const entity = entityById.get(row.entityId);
        const category = row.categoryId ? catById.get(row.categoryId) : undefined;
        const mfg = row.manufacturerId ? mfgById.get(row.manufacturerId) : undefined;
        const sup = row.supplierId ? supById.get(row.supplierId) : undefined;

        return {
          id: row.id,
          licenseCode: row.licenseCode,
          name: row.name,
          category: mapCategory(category?.name),
          manufacturer: mfg?.name ?? "Microsoft",
          supplier: sup?.name ?? "PT Bhinneka Mentari Dimensi",
          entityCode: normalizeScopeEntityCode(entity?.code),
          entityName: entity?.name ?? "PT Daya Buana",
          productKey: safeDecryptKey(row.productKeyEnc),
          totalSeats: row.totalSeats,
          licensedToName: row.licensedToName ?? "PT Daya Buana IT Operations",
          licensedToEmail: row.licensedToEmail ?? "it-ops@dayabuana.co.id",
          purchaseDate: row.purchaseDate ?? "2026-01-01",
          expirationDate: row.expirationDate ?? null,
          purchaseCostIdr: Number(row.purchaseCost ?? 0) || 0,
          maintained: row.maintained,
          reassignable: row.reassignable,
          notes: row.notes,
          seats: seatMap.get(row.id) ?? [],
        };
      });
    });
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}
