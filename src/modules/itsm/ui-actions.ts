"use server";

import { desc, eq, like } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertPermission } from "@/core/auth/ability";
import {
  resolveEntityRow,
  resolveWorkspaceWriteContext,
  UUID_REGEX,
} from "@/core/auth/action-context";
import { domainEventBus } from "@/core/event-bus";
import { assertAllowedEntity, withDbContext } from "@/core/scope";
import { recordAuditEvent } from "@/modules/audit/audit.service";
import { ticketActivities, tickets } from "@/modules/itsm/schema";

const createTicketSchema = z.object({
  entityCode: z.string().trim().min(1),
  subject: z.string().trim().min(2).max(220),
  description: z.string().trim().min(1),
  ticketType: z.enum(["INCIDENT", "SERVICE_REQUEST", "CHANGE"]),
  category: z.string().trim().min(1).max(120),
  priorityCode: z.enum(["P1_CRIT", "P2_HIGH", "P3_MED", "P4_LOW"]),
  requesterName: z.string().trim().optional(),
  linkedAssetId: z.string().optional().nullable(),
});

export async function createTicketFromUiAction(
  input: z.infer<typeof createTicketSchema>,
): Promise<
  | { ok: true; persisted: false }
  | { ok: true; persisted: true; id: string; ticketCode: string }
  | { ok: false; error: string }
> {
  try {
    const parsed = createTicketSchema.parse(input);
    const ctx = await resolveWorkspaceWriteContext(parsed.entityCode);
    if (!ctx) return { ok: true, persisted: false };

    const result = await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const entityRow = await resolveEntityRow(tx, parsed.entityCode);
      assertAllowedEntity(ctx.actor, entityRow.id);
      assertPermission(ctx.actor.ability, "tickets:write", entityRow.code);

      const yymm = new Date().toISOString().slice(2, 7).replace("-", "");
      const prefix = `TKT/${entityRow.code}/${yymm}/`;
      const [latest] = await tx
        .select({ ticketCode: tickets.ticketCode })
        .from(tickets)
        .where(like(tickets.ticketCode, `${prefix}%`))
        .orderBy(desc(tickets.createdAt))
        .limit(1);

      let nextSeq = 1;
      if (latest?.ticketCode.startsWith(prefix)) {
        const num = Number.parseInt(
          latest.ticketCode.slice(prefix.length).replace(/[^0-9]/g, ""),
          10,
        );
        if (Number.isFinite(num)) nextSeq = num + 1;
      }
      const ticketCode = `${prefix}${String(nextSeq).padStart(4, "0")}`;
      const dbType =
        parsed.ticketType === "SERVICE_REQUEST"
          ? "REQ"
          : parsed.ticketType === "CHANGE"
            ? "CHG"
            : "INC";

      const [created] = await tx
        .insert(tickets)
        .values({
          entityId: entityRow.id,
          ticketCode,
          ticketType: dbType,
          subject: parsed.subject,
          description: parsed.description,
          categoryName: parsed.category,
          statusCode: "NEW",
          priorityCode: parsed.priorityCode,
          requesterId: ctx.actor.userId,
          requesterName: parsed.requesterName?.trim() || ctx.actor.name,
          assetId:
            parsed.linkedAssetId && UUID_REGEX.test(parsed.linkedAssetId)
              ? parsed.linkedAssetId
              : null,
        })
        .returning({ id: tickets.id, ticketCode: tickets.ticketCode });

      await tx.insert(ticketActivities).values({
        ticketId: created.id,
        actorName: parsed.requesterName?.trim() || ctx.actor.name,
        activityType: "comment",
        isPrivate: false,
        body: `Ticket opened (${parsed.priorityCode}).`,
      });

      await recordAuditEvent(tx, {
        entityId: entityRow.id,
        actorUserId: ctx.actor.userId,
        actionType: "ticket.created",
        itemType: "ticket",
        itemId: created.id,
        diffMeta: { ticketCode },
      });

      return { entityId: entityRow.id, ...created };
    });

    await domainEventBus.emit("ticket.created", {
      entityId: result.entityId,
      ticketId: result.id,
      ticketCode: result.ticketCode,
      priorityCode: parsed.priorityCode,
    });
    revalidatePath("/c/[companyCode]/tickets", "layout");
    revalidatePath("/portal");
    return {
      ok: true,
      persisted: true,
      id: result.id,
      ticketCode: result.ticketCode,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to create ticket.",
    };
  }
}

export async function transitionTicketStatusFromUiAction(input: {
  ticketId: string;
  nextStatusCode: "NEW" | "IN_PROGRESS" | "PENDING" | "RESOLVED" | "CLOSED";
  note?: string;
}): Promise<{ ok: true; persisted: boolean } | { ok: false; error: string }> {
  try {
    const ctx = await resolveWorkspaceWriteContext();
    if (!ctx) return { ok: true, persisted: false };
    if (!UUID_REGEX.test(input.ticketId)) return { ok: true, persisted: false };

    await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const [row] = await tx
        .select()
        .from(tickets)
        .where(eq(tickets.id, input.ticketId))
        .limit(1);
      if (!row) throw new Error("Ticket not found in PostgreSQL.");

      assertAllowedEntity(ctx.actor, row.entityId);
      assertPermission(ctx.actor.ability, "tickets:manage");

      await tx
        .update(tickets)
        .set({
          statusCode: input.nextStatusCode,
          updatedAt: new Date(),
        })
        .where(eq(tickets.id, row.id));

      await tx.insert(ticketActivities).values({
        ticketId: row.id,
        actorName: ctx.actor.name,
        activityType: "status_change",
        isPrivate: false,
        body:
          input.note?.trim() ||
          `Status updated from ${row.statusCode} to ${input.nextStatusCode}.`,
      });

      await recordAuditEvent(tx, {
        entityId: row.entityId,
        actorUserId: ctx.actor.userId,
        actionType: "ticket.status_updated",
        itemType: "ticket",
        itemId: row.id,
        diffMeta: { statusCode: input.nextStatusCode },
      });
    });

    revalidatePath("/c/[companyCode]/tickets", "layout");
    revalidatePath("/portal");
    return { ok: true, persisted: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to update ticket status.",
    };
  }
}

export async function addTicketActivityFromUiAction(input: {
  ticketId: string;
  body: string;
  isPrivate: boolean;
}): Promise<{ ok: true; persisted: boolean } | { ok: false; error: string }> {
  try {
    const ctx = await resolveWorkspaceWriteContext();
    if (!ctx) return { ok: true, persisted: false };
    if (!UUID_REGEX.test(input.ticketId)) return { ok: true, persisted: false };

    await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const [row] = await tx
        .select()
        .from(tickets)
        .where(eq(tickets.id, input.ticketId))
        .limit(1);
      if (!row) throw new Error("Ticket not found in PostgreSQL.");

      assertAllowedEntity(ctx.actor, row.entityId);
      assertPermission(ctx.actor.ability, "tickets:write");

      await tx.insert(ticketActivities).values({
        ticketId: row.id,
        actorName: ctx.actor.name,
        activityType: "comment",
        isPrivate: input.isPrivate,
        body: input.body.trim(),
      });
    });

    revalidatePath("/c/[companyCode]/tickets", "layout");
    revalidatePath("/portal");
    return { ok: true, persisted: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to add comment.",
    };
  }
}

export async function assignTicketFromUiAction(input: {
  ticketId: string;
  assigneeName: string | null;
}): Promise<{ ok: true; persisted: boolean } | { ok: false; error: string }> {
  try {
    const ctx = await resolveWorkspaceWriteContext();
    if (!ctx) return { ok: true, persisted: false };
    if (!UUID_REGEX.test(input.ticketId)) return { ok: true, persisted: false };

    await withDbContext(ctx.actor, ctx.activePath, async (tx) => {
      const [row] = await tx
        .select()
        .from(tickets)
        .where(eq(tickets.id, input.ticketId))
        .limit(1);
      if (!row) throw new Error("Ticket not found.");

      assertAllowedEntity(ctx.actor, row.entityId);
      assertPermission(ctx.actor.ability, "tickets:manage");

      const nextName = input.assigneeName?.trim() || null;
      await tx
        .update(tickets)
        .set({
          assigneeName: nextName,
          updatedAt: new Date(),
        })
        .where(eq(tickets.id, row.id));

      await tx.insert(ticketActivities).values({
        ticketId: row.id,
        actorName: ctx.actor.name,
        activityType: "status_change",
        isPrivate: true,
        body: nextName
          ? `Assigned ticket to ${nextName}.`
          : "Cleared ticket assignee.",
      });
    });

    revalidatePath("/c/[companyCode]/tickets", "layout");
    return { ok: true, persisted: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to assign ticket.",
    };
  }
}
