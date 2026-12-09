import { sql } from "drizzle-orm";
import {
  check,
  date,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { consumables } from "@/modules/consumables/schema";
import { users } from "@/modules/iam/schema";
import { assets } from "@/modules/itam/schema";
import { departments, entities } from "@/modules/org/schema";

export const bastDocuments = pgTable("bast_documents", {
  id: uuid("id").defaultRandom().primaryKey(),
  entityId: uuid("entity_id")
    .notNull()
    .references(() => entities.id, { onDelete: "restrict" }),
  bastNumber: varchar("bast_number", { length: 80 }).notNull().unique(),
  bastTypeCode: varchar("bast_type_code", { length: 20 }).notNull(),
  statusCode: varchar("status_code", { length: 30 })
    .notNull()
    .default("PENDING_SIG"),
  issuedById: uuid("issued_by_id").references(() => users.id, {
    onDelete: "set null",
  }),
  receivedById: uuid("received_by_id").references(() => users.id, {
    onDelete: "set null",
  }),
  receivedByName: varchar("received_by_name", { length: 180 }).notNull(),
  departmentId: uuid("department_id").references(() => departments.id, {
    onDelete: "set null",
  }),
  verificationToken: varchar("verification_token", { length: 80 })
    .notNull()
    .unique(),
  signaturePayload: jsonb("signature_payload").$type<Record<string, unknown>>(),
  expectedReturnDate: date("expected_return_date"),
  signedAt: timestamp("signed_at", { withTimezone: true }),
  rejectedReason: text("rejected_reason"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const bastItems = pgTable(
  "bast_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    bastId: uuid("bast_id")
      .notNull()
      .references(() => bastDocuments.id, { onDelete: "cascade" }),
    itemType: varchar("item_type", { length: 30 }).notNull(),
    assetId: uuid("asset_id").references(() => assets.id, {
      onDelete: "set null",
    }),
    consumableId: uuid("consumable_id").references(() => consumables.id, {
      onDelete: "set null",
    }),
    itemCode: varchar("item_code", { length: 100 }).notNull(),
    itemName: varchar("item_name", { length: 200 }).notNull(),
    quantity: integer("quantity").notNull().default(1),
    unit: varchar("unit", { length: 30 }).notNull().default("unit"),
    conditionNote: varchar("condition_note", { length: 150 }).default(
      "Baik / Normal",
    ),
  },
  (table) => [check("chk_bast_item_qty", sql`${table.quantity} > 0`)],
);

export const custodyTransactions = pgTable("custody_transactions", {
  id: uuid("id").defaultRandom().primaryKey(),
  entityId: uuid("entity_id")
    .notNull()
    .references(() => entities.id, { onDelete: "restrict" }),
  resourceType: varchar("resource_type", { length: 30 }).notNull(),
  assetId: uuid("asset_id").references(() => assets.id, {
    onDelete: "set null",
  }),
  consumableId: uuid("consumable_id").references(() => consumables.id, {
    onDelete: "set null",
  }),
  bastId: uuid("bast_id").references(() => bastDocuments.id, {
    onDelete: "set null",
  }),
  eventType: varchar("event_type", { length: 40 }).notNull(),
  qtyDelta: integer("qty_delta").notNull().default(0),
  actorName: varchar("actor_name", { length: 150 }).notNull(),
  targetName: varchar("target_name", { length: 150 }).notNull(),
  notes: text("notes"),
  occurredAt: timestamp("occurred_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
