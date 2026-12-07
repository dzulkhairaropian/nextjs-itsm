import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { categories, manufacturers } from "@/modules/master/schema";
import { entities, locations } from "@/modules/org/schema";

export const consumables = pgTable(
  "consumables",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    entityId: uuid("entity_id")
      .notNull()
      .references(() => entities.id, { onDelete: "restrict" }),
    categoryId: uuid("category_id").references(() => categories.id, {
      onDelete: "set null",
    }),
    manufacturerId: uuid("manufacturer_id").references(() => manufacturers.id, {
      onDelete: "set null",
    }),
    locationId: uuid("location_id").references(() => locations.id, {
      onDelete: "set null",
    }),
    code: varchar("code", { length: 40 }).notNull(),
    itemNo: varchar("item_no", { length: 100 }),
    name: varchar("name", { length: 180 }).notNull(),
    unit: varchar("unit", { length: 30 }).notNull().default("pcs"),
    qtyAvailable: integer("qty_available").notNull().default(0),
    minAmt: integer("min_amt").notNull().default(0),
    purchaseCost: numeric("purchase_cost", { precision: 15, scale: 2 }),
    requestable: boolean("requestable").notNull().default(false),
    notes: text("notes"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [check("chk_consumables_qty", sql`${table.qtyAvailable} >= 0`)],
);
