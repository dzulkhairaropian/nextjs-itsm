import "server-only";

import { like, desc } from "drizzle-orm";
import type { DbTransaction } from "@/db";
import { ticketActivities, tickets } from "@/modules/itsm/schema";

export interface AutoAssetTicketInput {
  kind: "checkout" | "checkin" | "maintenance";
  entityId: string;
  entityCode: string;
  assetId?: string | null;
  assetTag: string;
  assetName: string;
  handoverId?: string | null;
  actorUserId?: string | null;
  actorName: string;
  targetUserId?: string | null;
  targetUserName?: string | null;
  notes?: string | null;
}

/**
 * Assetika `AssetTicketService` parity: automatically creates a linked Service
 * Desk ticket inside the active DB transaction whenever an asset is checked out,
 * checked in, or sent to maintenance.
 */
export async function createAutoAssetTicketInTx(
  tx: DbTransaction,
  input: AutoAssetTicketInput,
): Promise<{ id: string; ticketCode: string }> {
  const yymm = new Date().toISOString().slice(2, 7).replace("-", "");
  const prefix = `TKT/${input.entityCode}/${yymm}/`;
  const [latest] = await tx
    .select({ ticketCode: tickets.ticketCode })
    .from(tickets)
    .where(like(tickets.ticketCode, `${prefix}%`))
    .orderBy(desc(tickets.createdAt))
    .limit(1);

  let nextSeq = 1;
  if (latest?.ticketCode.startsWith(prefix)) {
    const parsed = Number.parseInt(
      latest.ticketCode.slice(prefix.length).replace(/[^0-9]/g, ""),
      10,
    );
    if (Number.isFinite(parsed)) nextSeq = parsed + 1;
  }
  const ticketCode = `${prefix}${String(nextSeq).padStart(4, "0")}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;

  const isMaint = input.kind === "maintenance";
  const subject =
    input.kind === "checkout"
      ? `Checkout Asset: ${input.assetTag} - ${input.assetName}`
      : input.kind === "checkin"
        ? `Checkin Asset: ${input.assetTag} - ${input.assetName}`
        : `Asset Maintenance: ${input.assetTag} - ${input.assetName}`;

  const description =
    input.kind === "checkout"
      ? `[Auto-Generated] Checkout asset ${input.assetTag} (${input.assetName}) to ${input.targetUserName ?? "Employee"}.${input.notes ? `\nNotes: ${input.notes}` : ""}`
      : input.kind === "checkin"
        ? `[Auto-Generated] Checkin asset ${input.assetTag} (${input.assetName}) from ${input.targetUserName ?? "Previous Holder"}.${input.notes ? `\nCondition/Notes: ${input.notes}` : ""}`
        : `[Auto-Generated] Maintenance logged for ${input.assetTag} (${input.assetName}).${input.notes ? `\nDetails: ${input.notes}` : ""}`;

  const [created] = await tx
    .insert(tickets)
    .values({
      entityId: input.entityId,
      ticketCode,
      ticketType: isMaint ? "INC" : "REQ",
      subject,
      description,
      categoryName: "Hardware & Peripherals",
      statusCode: isMaint ? "IN_PROGRESS" : "RESOLVED",
      priorityCode: isMaint ? "P2_HIGH" : "P3_MED",
      requesterId: input.targetUserId ?? input.actorUserId ?? null,
      requesterName: input.targetUserName ?? input.actorName,
      assigneeId: input.actorUserId ?? null,
      assigneeName: input.actorName,
      assetId: input.assetId ?? null,
      handoverId: input.handoverId ?? null,
    })
    .returning({ id: tickets.id, ticketCode: tickets.ticketCode });

  await tx.insert(ticketActivities).values({
    ticketId: created.id,
    actorName: input.actorName,
    activityType: "status_change",
    isPrivate: false,
    body: description,
  });

  return created;
}
