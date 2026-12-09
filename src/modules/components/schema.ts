import { sql } from "drizzle-orm";
import {
  check,
  date,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { assets } from "@/modules/itam/schema";
import { categories, manufacturers } from "@/modules/master/schema";
import { entities, locations } from "@/modules/org/schema";

export const components = pgTable(
  "components",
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
    partCode: varchar("part_code", { length: 40 }).notNull(),
    name: varchar("name", { length: 180 }).notNull(),
    serial: varchar("serial", { length: 150 }),
    qtyTotal: integer("qty_total").notNull().default(0),
    minAmt: integer("min_amt").notNull().default(0),
    purchaseCost: numeric("purchase_cost", { precision: 15, scale: 2 }),
    purchaseDate: date("purchase_date"),
    notes: text("notes"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [check("chk_components_qty", sql`${table.qtyTotal} >= 0`)],
);

export const componentInstallations = pgTable(
  "component_installations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    componentId: uuid("component_id")
      .notNull()
      .references(() => components.id, { onDelete: "cascade" }),
    assetId: uuid("asset_id")
      .notNull()
      .references(() => assets.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull().default(1),
    installedBy: varchar("installed_by", { length: 120 }).notNull(),
    installedAt: date("installed_at").notNull(),
    detachedAt: date("detached_at"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [check("chk_component_install_qty", sql`${table.quantity} > 0`)],
);
