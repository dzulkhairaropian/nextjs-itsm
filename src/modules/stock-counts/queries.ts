import "server-only";

import { asc, desc, inArray } from "drizzle-orm";
import { unstable_rethrow } from "next/navigation";
import {
  normalizeScopeEntityCode,
  resolveWorkspaceQueryContext,
} from "@/core/auth/action-context";
import { withDbContext } from "@/core/scope";
import { entities } from "@/modules/org/schema";
import {
  type StockCountItemRecord,
  type StockCountScopeType,
  type StockCountSessionRecord,
  type StockCountStatusCode,
} from "@/modules/stock-counts/mock-stock-counts";
import { stockCountItems, stockCounts } from "@/modules/stock-counts/schema";

function mapScope(raw: string): StockCountScopeType {
  if (raw === "assets" || raw === "consumables") return raw;
  return "mixed";
}

function mapStatus(raw: string): StockCountStatusCode {
  if (raw === "COMPLETED" || raw === "CANCELLED") return raw;
  return "IN_PROGRESS";
}

/**
 * Load scoped Stock Opname sessions & checklist items from PostgreSQL when
 * Better Auth is active. Returns `null` in Demo Mode.
 */
export async function loadWorkspaceStockCountsForCurrentActor(
  companyCode?: string,
): Promise<StockCountSessionRecord[] | null> {
  const ctx = await resolveWorkspaceQueryContext(companyCode);
  if (!ctx) return null;

  try {
    return await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const rows = await tx
        .select()
        .from(stockCounts)
        .orderBy(desc(stockCounts.startedAt));
      const entityRows = await tx.select().from(entities);
      const entityById = new Map(entityRows.map((e) => [e.id, e]));

      const countIds = rows.map((r) => r.id);
      const itemMap = new Map<string, StockCountItemRecord[]>();

      if (countIds.length > 0) {
        const itemRows = await tx
          .select()
          .from(stockCountItems)
          .where(inArray(stockCountItems.stockCountId, countIds))
          .orderBy(asc(stockCountItems.code));

        for (const item of itemRows) {
          const list = itemMap.get(item.stockCountId) ?? [];
          list.push({
            id: item.id,
            itemType: item.itemType === "consumable" ? "consumable" : "asset",
            code: item.code,
            secondaryCode: item.secondaryCode,
            name: item.name,
            locationName: item.locationName,
            expectedQty: item.expectedQty,
            countedQty: item.countedQty,
            scannedAt: item.scannedAt
              ? item.scannedAt.toISOString().slice(0, 16).replace("T", " ")
              : null,
            verifiedBy: item.verifiedBy,
            notes: item.notes,
          });
          itemMap.set(item.stockCountId, list);
        }
      }

      return rows.map((row) => ({
        id: row.id,
        countNumber: row.countNumber,
        title: row.title,
        entityCode: normalizeScopeEntityCode(entityById.get(row.entityId)?.code),
        locationName: row.locationName,
        scopeType: mapScope(row.scopeType),
        statusCode: mapStatus(row.statusCode),
        auditorName: row.auditorName,
        startedAt: row.startedAt.toISOString().slice(0, 16).replace("T", " "),
        completedAt: row.completedAt
          ? row.completedAt.toISOString().slice(0, 16).replace("T", " ")
          : null,
        notes: row.notes ?? "",
        items: itemMap.get(row.id) ?? [],
      }));
    });
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}
