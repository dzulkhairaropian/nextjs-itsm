import type { DbTransaction } from "@/db";
import { auditEvents } from "./schema";

export interface RecordAuditEventInput {
  entityId: string | null;
  actorUserId: string | null;
  source?: "web" | "api" | "agent" | "ldap_sync" | "rule_engine" | "cli";
  userAgent?: string | null;
  ipAddress?: string | null;
  actionType: string;
  itemType: string;
  itemId: string;
  targetType?: string | null;
  targetId?: string | null;
  diffMeta?: Record<string, unknown>;
}

/**
 * Appends an immutable event row to `audit_events` inside the active
 * database transaction. PostgreSQL trigger `trg_audit_events_immutable`
 * rejects any subsequent UPDATE or DELETE on this table.
 */
export async function recordAuditEvent(
  tx: DbTransaction,
  input: RecordAuditEventInput,
) {
  const [inserted] = await tx
    .insert(auditEvents)
    .values({
      entityId: input.entityId,
      actorUserId: input.actorUserId,
      source: input.source ?? "web",
      userAgent: input.userAgent ?? null,
      ipAddress: input.ipAddress ?? null,
      actionType: input.actionType,
      itemType: input.itemType,
      itemId: input.itemId,
      targetType: input.targetType ?? null,
      targetId: input.targetId ?? null,
      diffMeta: input.diffMeta ?? {},
    })
    .returning({ id: auditEvents.id });

  return inserted;
}
