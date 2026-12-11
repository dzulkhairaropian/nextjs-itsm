import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { handoverDocuments } from "@/modules/HANDOVER/schema";
import { users } from "@/modules/iam/schema";
import { assets } from "@/modules/itam/schema";
import { entities } from "@/modules/org/schema";

export const calendars = pgTable("calendars", {
  id: uuid("id").defaultRandom().primaryKey(),
  entityId: uuid("entity_id")
    .notNull()
    .references(() => entities.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 120 }).notNull(),
  timezone: varchar("timezone", { length: 80 })
    .notNull()
    .default("Asia/Jakarta"),
  workingHours: jsonb("working_hours")
    .$type<Record<string, { start: string; end: string }>>()
    .notNull(),
  holidays: jsonb("holidays")
    .$type<string[]>()
    .notNull()
    .default(sql`'[]'::jsonb`),
});

export const slaPolicies = pgTable(
  "sla_policies",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    entityId: uuid("entity_id")
      .notNull()
      .references(() => entities.id, { onDelete: "cascade" }),
    calendarId: uuid("calendar_id").references(() => calendars.id, {
      onDelete: "set null",
    }),
    name: varchar("name", { length: 150 }).notNull(),
    ttoMinutes: integer("tto_minutes").notNull(),
    ttrMinutes: integer("ttr_minutes").notNull(),
    escalationRules: jsonb("escalation_rules")
      .$type<Array<Record<string, unknown>>>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    isActive: boolean("is_active").notNull().default(true),
  },
  (table) => [
    check(
      "chk_sla_minutes",
      sql`${table.ttoMinutes} > 0 AND ${table.ttrMinutes} > 0`,
    ),
  ],
);

export const tickets = pgTable("tickets", {
  id: uuid("id").defaultRandom().primaryKey(),
  entityId: uuid("entity_id")
    .notNull()
    .references(() => entities.id, { onDelete: "restrict" }),
  ticketCode: varchar("ticket_code", { length: 80 }).notNull().unique(),
  ticketType: varchar("ticket_type", { length: 20 })
    .notNull()
    .default("INC"),
  subject: varchar("subject", { length: 220 }).notNull(),
  description: text("description").notNull(),
  categoryName: varchar("category_name", { length: 120 }).notNull(),
  statusCode: varchar("status_code", { length: 30 }).notNull().default("NEW"),
  priorityCode: varchar("priority_code", { length: 30 })
    .notNull()
    .default("P3_MED"),
  requesterId: uuid("requester_id").references(() => users.id, {
    onDelete: "set null",
  }),
  requesterName: varchar("requester_name", { length: 150 }).notNull(),
  assigneeId: uuid("assignee_id").references(() => users.id, {
    onDelete: "set null",
  }),
  assigneeName: varchar("assignee_name", { length: 150 }),
  assetId: uuid("asset_id").references(() => assets.id, {
    onDelete: "set null",
  }),
  handoverId: uuid("handover_id").references(() => handoverDocuments.id, {
    onDelete: "set null",
  }),
  slaPolicyId: uuid("sla_policy_id").references(() => slaPolicies.id, {
    onDelete: "set null",
  }),
  pausedMinutes: integer("paused_minutes").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const ticketActivities = pgTable("ticket_activities", {
  id: uuid("id").defaultRandom().primaryKey(),
  ticketId: uuid("ticket_id")
    .notNull()
    .references(() => tickets.id, { onDelete: "cascade" }),
  actorName: varchar("actor_name", { length: 150 }).notNull(),
  activityType: varchar("activity_type", { length: 40 })
    .notNull()
    .default("comment"),
  isPrivate: boolean("is_private").notNull().default(false),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
