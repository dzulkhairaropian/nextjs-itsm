import "server-only";

import { desc, inArray } from "drizzle-orm";
import { unstable_rethrow } from "next/navigation";
import {
  normalizeScopeEntityCode,
  resolveWorkspaceQueryContext,
} from "@/core/auth/action-context";
import { withDbContext } from "@/core/scope";
import { handoverDocuments } from "@/modules/handover/schema";
import { users } from "@/modules/iam/schema";
import { assets } from "@/modules/itam/schema";
import {
  type ServiceTicketRecord,
  TICKET_PRIORITY_MAP,
  TICKET_STATUS_MAP,
  type TicketPriorityCode,
  type TicketStatusCode,
  type TicketTypeCode,
} from "@/modules/itsm/mock-tickets";
import { ticketActivities, tickets } from "@/modules/itsm/schema";
import { departments, entities } from "@/modules/org/schema";

function mapDbTicketType(raw: string): TicketTypeCode {
  if (raw === "REQ" || raw === "SERVICE_REQUEST") return "SERVICE_REQUEST";
  if (raw === "CHG" || raw === "CHANGE") return "CHANGE";
  return "INCIDENT";
}

function mapDbPriority(raw: string): TicketPriorityCode {
  if (raw === "P1_CRIT" || raw === "P2_HIGH" || raw === "P4_LOW") return raw;
  return "P3_MED";
}

function mapDbStatus(raw: string): TicketStatusCode {
  if (
    raw === "NEW" ||
    raw === "IN_PROGRESS" ||
    raw === "PENDING" ||
    raw === "RESOLVED" ||
    raw === "CLOSED"
  ) {
    return raw;
  }
  return "NEW";
}

/**
 * Load scoped Service Desk tickets + activity timelines from PostgreSQL when
 * Better Auth is active. Returns `null` in Demo Mode.
 */
export async function loadWorkspaceTicketsForCurrentActor(
  companyCode?: string,
): Promise<ServiceTicketRecord[] | null> {
  const ctx = await resolveWorkspaceQueryContext(companyCode);
  if (!ctx) return null;

  try {
    return await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const ticketRows = await tx
        .select()
        .from(tickets)
        .orderBy(desc(tickets.createdAt));

      const entityRows = await tx.select().from(entities);
      const userRows = await tx.select().from(users);
      const deptRows = await tx.select().from(departments);
      const assetRows = await tx
        .select({
          id: assets.id,
          assetTag: assets.assetTag,
          name: assets.name,
        })
        .from(assets);
      const handoverRows = await tx
        .select({
          id: handoverDocuments.id,
          handoverNumber: handoverDocuments.handoverNumber,
        })
        .from(handoverDocuments);

      const entityById = new Map(entityRows.map((e) => [e.id, e]));
      const userById = new Map(userRows.map((u) => [u.id, u]));
      const deptById = new Map(deptRows.map((d) => [d.id, d]));
      const assetById = new Map(assetRows.map((a) => [a.id, a]));
      const handoverById = new Map(handoverRows.map((b) => [b.id, b]));

      const ticketIds = ticketRows.map((t) => t.id);
      const activityMap = new Map<string, ServiceTicketRecord["activities"]>();

      if (ticketIds.length > 0) {
        const actRows = await tx
          .select()
          .from(ticketActivities)
          .where(inArray(ticketActivities.ticketId, ticketIds))
          .orderBy(desc(ticketActivities.createdAt));

        for (const a of actRows) {
          const list = activityMap.get(a.ticketId) ?? [];
          list.push({
            id: a.id,
            authorName: a.actorName,
            authorEmail: "",
            authorRole:
              a.activityType === "status_change" || a.activityType === "handover_linked"
                ? "Technician"
                : "Requester",
            isPrivate: a.isPrivate,
            kind:
              a.activityType === "status_change" || a.activityType === "handover_linked"
                ? a.activityType
                : "comment",
            body: a.body,
            createdAt: a.createdAt.toISOString().slice(0, 16).replace("T", " "),
          });
          activityMap.set(a.ticketId, list);
        }
      }

      return ticketRows.map((row) => {
        const entity = entityById.get(row.entityId);
        const requester = row.requesterId ? userById.get(row.requesterId) : undefined;
        const assignee = row.assigneeId ? userById.get(row.assigneeId) : undefined;
        const dept = requester?.departmentId
          ? deptById.get(requester.departmentId)
          : undefined;
        const linkedAsset = row.assetId ? assetById.get(row.assetId) : undefined;
        const linkedhandover = row.handoverId ? handoverById.get(row.handoverId) : undefined;
        const statusCode = mapDbStatus(row.statusCode);
        const priorityCode = mapDbPriority(row.priorityCode);

        return {
          id: row.id,
          ticketCode: row.ticketCode,
          subject: row.subject,
          description: row.description,
          ticketType: mapDbTicketType(row.ticketType),
          category: row.categoryName,
          status: TICKET_STATUS_MAP[statusCode],
          priority: TICKET_PRIORITY_MAP[priorityCode],
          entityCode: normalizeScopeEntityCode(entity?.code),
          entityName: entity?.name ?? "PT Daya Buana",
          departmentCode: dept?.code ?? "IT",
          departmentName: dept?.name ?? "Information Technology",
          requesterName: row.requesterName,
          requesterEmail: requester?.email ?? "",
          requesterEmpNo: requester?.employeeNumber ?? "-",
          assigneeName: row.assigneeName,
          assigneeEmail: assignee?.email ?? null,
          linkedAssetId: linkedAsset?.id ?? null,
          linkedAssetTag: linkedAsset?.assetTag ?? null,
          linkedAssetName: linkedAsset?.name ?? null,
          linkedhandoverId: linkedhandover?.id ?? null,
          linkedhandoverNumber: linkedhandover?.handoverNumber ?? null,
          createdAtIso: row.createdAt.toISOString(),
          firstResponseAtIso:
            statusCode !== "NEW" ? row.updatedAt.toISOString() : null,
          resolvedAtIso:
            statusCode === "RESOLVED" || statusCode === "CLOSED"
              ? row.updatedAt.toISOString()
              : null,
          closedAtIso:
            statusCode === "CLOSED" ? row.updatedAt.toISOString() : null,
          slaPausedAtIso:
            statusCode === "PENDING" ? row.updatedAt.toISOString() : null,
          totalPausedMinutes: row.pausedMinutes,
          activities: activityMap.get(row.id) ?? [],
        };
      });
    });
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}
