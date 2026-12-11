import "server-only";

import { desc } from "drizzle-orm";
import { unstable_rethrow } from "next/navigation";
import {
  normalizeScopeEntityCode,
  resolveWorkspaceQueryContext,
} from "@/core/auth/action-context";
import { withDbContext } from "@/core/scope";
import { handoverDocuments } from "@/modules/HANDOVER/schema";
import { entities } from "@/modules/org/schema";
import type {
  AssetKitRecord,
  AssetRequestRecord,
  RequestStatusCode,
  RequestType,
} from "@/modules/requests/mock-requests";
import { assetKits, assetRequests } from "@/modules/requests/schema";

function mapRequestType(raw: string): RequestType {
  if (raw === "consumable" || raw === "kit") return raw;
  return "asset";
}

function mapStatusCode(raw: string): RequestStatusCode {
  if (raw === "APPROVED" || raw === "FULFILLED" || raw === "REJECTED") {
    return raw;
  }
  return "PENDING";
}

function mapKitEntityCode(raw: string | undefined): AssetKitRecord["entityCode"] {
  const upper = (raw ?? "GRPA").toUpperCase();
  if (upper === "DB" || upper === "ABC" || upper === "DEF") return upper;
  return "GRPA";
}

export async function loadWorkspaceRequestsForCurrentActor(
  companyCode?: string,
): Promise<AssetRequestRecord[] | null> {
  const ctx = await resolveWorkspaceQueryContext(companyCode);
  if (!ctx) return null;

  try {
    return await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const rows = await tx
        .select()
        .from(assetRequests)
        .orderBy(desc(assetRequests.createdAt));
      const entityRows = await tx.select().from(entities);
      const handoverRows = await tx
        .select({ id: handoverDocuments.id, handoverNumber: handoverDocuments.handoverNumber })
        .from(handoverDocuments);

      const entityById = new Map(entityRows.map((e) => [e.id, e]));
      const handoverById = new Map(handoverRows.map((b) => [b.id, b.handoverNumber]));

      return rows.map((row) => {
        const entity = entityById.get(row.entityId);
        return {
          id: row.id,
          requestNumber: row.requestNumber,
          requestType: mapRequestType(row.requestType),
          entityCode: normalizeScopeEntityCode(entity?.code),
          entityName: entity?.name ?? "PT Daya Buana",
          requesterName: row.requesterName,
          requesterEmail: row.requesterEmail,
          itemName: row.itemName,
          targetCode: null,
          quantity: row.quantity,
          reason: row.reason,
          statusCode: mapStatusCode(row.statusCode),
          reviewedByName: row.reviewedByName,
          reviewedAt: row.reviewedAt
            ? row.reviewedAt.toISOString().slice(0, 16).replace("T", " ")
            : null,
          reviewNotes: row.reviewNotes,
          linkedhandoverNumber: row.linkedhandoverId
            ? (handoverById.get(row.linkedhandoverId) ?? null)
            : null,
          createdAt: row.createdAt.toISOString().slice(0, 16).replace("T", " "),
        };
      });
    });
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}

export async function loadWorkspaceKitsForCurrentActor(
  companyCode?: string,
): Promise<AssetKitRecord[] | null> {
  const ctx = await resolveWorkspaceQueryContext(companyCode);
  if (!ctx) return null;

  try {
    return await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const rows = await tx
        .select()
        .from(assetKits)
        .orderBy(desc(assetKits.createdAt));
      const entityRows = await tx.select().from(entities);
      const entityById = new Map(entityRows.map((e) => [e.id, e]));

      return rows.map((row) => ({
        id: row.id,
        code: row.code,
        name: row.name,
        entityCode: mapKitEntityCode(entityById.get(row.entityId)?.code),
        isRecursive: row.isRecursive,
        description: row.description ?? "",
        items: Array.isArray(row.items) ? row.items : [],
        isActive: row.isActive,
        createdAt: row.createdAt.toISOString().slice(0, 10),
      }));
    });
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}
