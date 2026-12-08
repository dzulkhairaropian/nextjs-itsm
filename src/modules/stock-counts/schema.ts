import { sql } from "drizzle-orm";
import {
  check,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { entities } from "@/modules/org/schema";

export const stockCounts = pgTable("stock_counts", {
  id: uuid("id").defaultRandom().primaryKey(),
  entityId: uuid("entity_id")
    .notNull()
    .references(() => entities.id, { onDelete: "restrict" }),
  countNumber: varchar("count_number", { length: 60 }).notNull().unique(),
  title: varchar("title", { length: 200 }).notNull(),
  locationName: varchar("location_name", { length: 180 }).notNull(),
  scopeType: varchar("scope_type", { length: 30 }).notNull().default("mixed"),
  statusCode: varchar("status_code", { length: 30 })
    .notNull()
    .default("IN_PROGRESS"),
  auditorName: varchar("auditor_name", { length: 150 }).notNull(),
  notes: text("notes"),
  startedAt: timestamp("started_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const stockCountItems = pgTable(
  "stock_count_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    stockCountId: uuid("stock_count_id")
      .notNull()
      .references(() => stockCounts.id, { onDelete: "cascade" }),
    itemType: varchar("item_type", { length: 30 }).notNull(),
    code: varchar("code", { length: 100 }).notNull(),
    secondaryCode: varchar("secondary_code", { length: 100 }),
    name: varchar("name", { length: 200 }).notNull(),
    locationName: varchar("location_name", { length: 180 }).notNull(),
    expectedQty: integer("expected_qty").notNull().default(0),
    countedQty: integer("counted_qty").notNull().default(0),
    verifiedBy: varchar("verified_by", { length: 150 }),
    scannedAt: timestamp("scanned_at", { withTimezone: true }),
    notes: text("notes"),
  },
  (table) => [
    check(
      "chk_stock_count_qty",
      sql`${table.expectedQty} >= 0 AND ${table.countedQty} >= 0`,
    ),
  ],
);
