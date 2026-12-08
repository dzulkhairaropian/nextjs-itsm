import { sql } from "drizzle-orm";
import {
  index,
  inet,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { users } from "@/modules/iam/schema";
import { entities } from "@/modules/org/schema";

export const auditEvents = pgTable(
  "audit_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    entityId: uuid("entity_id").references(() => entities.id, {
      onDelete: "set null",
    }),
    actorUserId: uuid("actor_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    source: varchar("source", { length: 30 }).notNull().default("web"),
    userAgent: text("user_agent"),
    ipAddress: inet("ip_address"),
    actionType: varchar("action_type", { length: 60 }).notNull(),
    itemType: varchar("item_type", { length: 60 }).notNull(),
    itemId: uuid("item_id").notNull(),
    targetType: varchar("target_type", { length: 60 }),
    targetId: uuid("target_id"),
    diffMeta: jsonb("diff_meta")
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    occurredAt: timestamp("occurred_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("idx_audit_item").on(table.itemType, table.itemId, table.occurredAt),
    index("idx_audit_time").on(table.occurredAt),
  ],
);
