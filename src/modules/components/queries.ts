import "server-only";

import { desc, inArray, isNull } from "drizzle-orm";
import { unstable_rethrow } from "next/navigation";
import {
  normalizeScopeEntityCode,
  resolveWorkspaceQueryContext,
} from "@/core/auth/action-context";
import { withDbContext } from "@/core/scope";
import {
  type ComponentCategory,
  type ComponentDetachmentRecord,
  type ComponentInstallationRecord,
  type ComponentRecord,
} from "@/modules/components/mock-components";
import { componentInstallations, components } from "@/modules/components/schema";
import { assets } from "@/modules/itam/schema";
import { assetModels, categories, manufacturers } from "@/modules/master/schema";
import { entities, locations } from "@/modules/org/schema";

const VALID_CATEGORIES = new Set<ComponentCategory>([
  "Memory (RAM)",
  "Storage (SSD/NVMe)",
  "Battery & Power",
  "Input & Display",
  "Networking & Card",
]);

function mapCategory(name: string | undefined): ComponentCategory {
  if (name && VALID_CATEGORIES.has(name as ComponentCategory)) {
    return name as ComponentCategory;
  }
  return "Memory (RAM)";
}

/**
 * Load scoped hardware components + active/detached installation history from
 * PostgreSQL when Better Auth is active. Returns `null` in Demo Mode.
 */
export async function loadWorkspaceComponentsForCurrentActor(
  companyCode?: string,
): Promise<ComponentRecord[] | null> {
  const ctx = await resolveWorkspaceQueryContext(companyCode);
  if (!ctx) return null;

  try {
    return await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const rows = await tx
        .select()
        .from(components)
        .where(isNull(components.deletedAt))
        .orderBy(desc(components.createdAt));

      const entityRows = await tx.select().from(entities);
      const catRows = await tx.select().from(categories);
      const mfgRows = await tx.select().from(manufacturers);
      const locRows = await tx.select().from(locations);
      const assetRows = await tx
        .select({
          id: assets.id,
          assetTag: assets.assetTag,
          deviceName: assets.deviceName,
          name: assets.name,
          modelId: assets.modelId,
        })
        .from(assets);
      const modelRows = await tx
        .select({ id: assetModels.id, name: assetModels.name })
        .from(assetModels);

      const entityById = new Map(entityRows.map((e) => [e.id, e]));
      const catById = new Map(catRows.map((c) => [c.id, c]));
      const mfgById = new Map(mfgRows.map((m) => [m.id, m]));
      const locById = new Map(locRows.map((l) => [l.id, l]));
      const assetById = new Map(assetRows.map((a) => [a.id, a]));
      const modelById = new Map(modelRows.map((m) => [m.id, m]));

      const compIds = rows.map((r) => r.id);
      const activeInstMap = new Map<string, ComponentInstallationRecord[]>();
      const detachedMap = new Map<string, ComponentDetachmentRecord[]>();

      if (compIds.length > 0) {
        const instRows = await tx
          .select()
          .from(componentInstallations)
          .where(inArray(componentInstallations.componentId, compIds))
          .orderBy(desc(componentInstallations.installedAt));

        for (const inst of instRows) {
          const asset = assetById.get(inst.assetId);
          const model = asset?.modelId ? modelById.get(asset.modelId) : undefined;
          const record: ComponentInstallationRecord = {
            id: inst.id,
            assetId: asset?.id ?? inst.assetId,
            assetTag: asset?.assetTag ?? "-",
            deviceName: asset?.deviceName ?? asset?.assetTag ?? "-",
            assetModel: model?.name ?? asset?.name ?? "-",
            quantity: inst.quantity,
            installedBy: inst.installedBy,
            installedAt: inst.installedAt,
            notes: inst.notes ?? "",
          };

          if (inst.detachedAt) {
            const list = detachedMap.get(inst.componentId) ?? [];
            list.push({ ...record, detachedAt: inst.detachedAt });
            detachedMap.set(inst.componentId, list);
          } else {
            const list = activeInstMap.get(inst.componentId) ?? [];
            list.push(record);
            activeInstMap.set(inst.componentId, list);
          }
        }
      }

      return rows.map((row) => {
        const entity = entityById.get(row.entityId);
        const category = row.categoryId ? catById.get(row.categoryId) : undefined;
        const mfg = row.manufacturerId ? mfgById.get(row.manufacturerId) : undefined;
        const loc = row.locationId ? locById.get(row.locationId) : undefined;

        return {
          id: row.id,
          partCode: row.partCode,
          serialOrBatch: row.serial ?? "-",
          name: row.name,
          category: mapCategory(category?.name),
          manufacturer: mfg?.name ?? "Kingston",
          entityCode: normalizeScopeEntityCode(entity?.code),
          entityName: entity?.name ?? "PT Daya Buana",
          locationName: loc?.name ?? "IT Storage Room A",
          qtyTotal: row.qtyTotal,
          minAmt: row.minAmt,
          purchaseCostIdr: Number(row.purchaseCost ?? 0) || 0,
          purchaseDate: row.purchaseDate ?? "2026-01-01",
          notes: row.notes,
          installations: activeInstMap.get(row.id) ?? [],
          detachmentHistory: detachedMap.get(row.id) ?? [],
        };
      });
    });
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}
