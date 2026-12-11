import "server-only";

import { desc, inArray, isNull } from "drizzle-orm";
import { unstable_rethrow } from "next/navigation";
import {
  normalizeScopeEntityCode,
  resolveWorkspaceQueryContext,
} from "@/core/auth/action-context";
import { withDbContext } from "@/core/scope";
import { custodyTransactions } from "@/modules/handover/schema";
import {
  type ConsumableCategory,
  type ConsumableMovementRecord,
  type ConsumableRecord,
  type ConsumableUnit,
} from "@/modules/consumables/mock-consumables";
import { consumables } from "@/modules/consumables/schema";
import { categories, manufacturers } from "@/modules/master/schema";
import { entities, locations } from "@/modules/org/schema";

const VALID_CATEGORIES = new Set<ConsumableCategory>([
  "Peripherals",
  "Cables & Adapters",
  "Printing & Toner",
  "Storage & Media",
  "Networking",
]);

const VALID_UNITS = new Set<ConsumableUnit>([
  "pcs",
  "box",
  "pack",
  "rim",
  "roll",
]);

function mapCategory(name: string | undefined): ConsumableCategory {
  if (name && VALID_CATEGORIES.has(name as ConsumableCategory)) {
    return name as ConsumableCategory;
  }
  return "Peripherals";
}

function mapUnit(raw: string): ConsumableUnit {
  if (VALID_UNITS.has(raw as ConsumableUnit)) {
    return raw as ConsumableUnit;
  }
  return "pcs";
}

function mapMovementType(raw: string): ConsumableMovementRecord["type"] {
  if (raw === "Restock" || raw === "Adjustment") return raw;
  return "Issue / handover";
}

/**
 * Load scoped consumables + movement history from PostgreSQL when Better Auth
 * is active. Returns `null` in Demo Mode so client mock/localStorage stands in.
 */
export async function loadWorkspaceConsumablesForCurrentActor(
  companyCode?: string,
): Promise<ConsumableRecord[] | null> {
  const ctx = await resolveWorkspaceQueryContext(companyCode);
  if (!ctx) return null;

  try {
    return await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const rows = await tx
        .select()
        .from(consumables)
        .where(isNull(consumables.deletedAt))
        .orderBy(desc(consumables.createdAt));

      const entityRows = await tx.select().from(entities);
      const categoryRows = await tx.select().from(categories);
      const mfgRows = await tx.select().from(manufacturers);
      const locRows = await tx.select().from(locations);

      const entityById = new Map(entityRows.map((e) => [e.id, e]));
      const catById = new Map(categoryRows.map((c) => [c.id, c]));
      const mfgById = new Map(mfgRows.map((m) => [m.id, m]));
      const locById = new Map(locRows.map((l) => [l.id, l]));

      const ids = rows.map((r) => r.id);
      const movMap = new Map<string, ConsumableMovementRecord[]>();

      if (ids.length > 0) {
        const txRows = await tx
          .select()
          .from(custodyTransactions)
          .where(inArray(custodyTransactions.consumableId, ids))
          .orderBy(desc(custodyTransactions.occurredAt));

        for (const row of txRows) {
          if (!row.consumableId) continue;
          const list = movMap.get(row.consumableId) ?? [];
          list.push({
            id: row.id,
            type: mapMovementType(row.eventType),
            qtyDelta: row.qtyDelta,
            balanceAfter: 0,
            referenceNo: row.handoverId ? "handover-LINKED" : "-",
            actor: row.actorName,
            recipientOrSource: row.targetName,
            date: row.occurredAt.toISOString().slice(0, 10),
            notes: row.notes ?? "",
          });
          movMap.set(row.consumableId, list);
        }
      }

      return rows.map((row) => {
        const entity = entityById.get(row.entityId);
        const category = row.categoryId ? catById.get(row.categoryId) : undefined;
        const mfg = row.manufacturerId ? mfgById.get(row.manufacturerId) : undefined;
        const loc = row.locationId ? locById.get(row.locationId) : undefined;
        const rawMovements = movMap.get(row.id) ?? [];

        // Reconstruct running balances from current qtyAvailable walking backwards
        let running = row.qtyAvailable;
        const movements = rawMovements.map((m) => {
          const entry = { ...m, balanceAfter: running };
          running = Math.max(0, running - m.qtyDelta);
          return entry;
        });

        const restockEntry = movements.find((m) => m.type === "Restock");

        return {
          id: row.id,
          sku: row.code,
          itemCode: row.itemNo ?? row.code,
          name: row.name,
          category: mapCategory(category?.name),
          manufacturer: mfg?.name ?? "Logitech",
          entityCode: normalizeScopeEntityCode(entity?.code),
          entityName: entity?.name ?? "PT Daya Buana",
          locationName: loc?.name ?? "IT Storage Room A",
          unit: mapUnit(row.unit),
          qtyAvailable: row.qtyAvailable,
          minAmt: row.minAmt,
          unitCostIdr: Number(row.purchaseCost ?? 0) || 0,
          requestable: row.requestable,
          notes: row.notes,
          lastRestockedAt:
            restockEntry?.date ?? row.createdAt.toISOString().slice(0, 10),
          movements,
        };
      });
    });
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}
