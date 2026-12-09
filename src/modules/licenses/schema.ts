import { sql } from "drizzle-orm";
import {
  boolean,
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
import { users } from "@/modules/iam/schema";
import { assets } from "@/modules/itam/schema";
import { categories, manufacturers, suppliers } from "@/modules/master/schema";
import { entities } from "@/modules/org/schema";

export const licenses = pgTable(
  "licenses",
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
    supplierId: uuid("supplier_id").references(() => suppliers.id, {
      onDelete: "set null",
    }),
    licenseCode: varchar("license_code", { length: 40 }).notNull(),
    name: varchar("name", { length: 200 }).notNull(),
    productKeyEnc: text("product_key_enc"),
    totalSeats: integer("total_seats").notNull().default(1),
    licensedToName: varchar("licensed_to_name", { length: 180 }),
    licensedToEmail: varchar("licensed_to_email", { length: 255 }),
    purchaseDate: date("purchase_date"),
    purchaseCost: numeric("purchase_cost", { precision: 15, scale: 2 }),
    expirationDate: date("expiration_date"),
    terminationDate: date("termination_date"),
    maintained: boolean("maintained").notNull().default(false),
    reassignable: boolean("reassignable").notNull().default(true),
    notes: text("notes"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [check("chk_licenses_total_seats", sql`${table.totalSeats} >= 0`)],
);

export const licenseSeats = pgTable(
  "license_seats",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    licenseId: uuid("license_id")
      .notNull()
      .references(() => licenses.id, { onDelete: "cascade" }),
    seatNumber: integer("seat_number").notNull(),
    assignedUserId: uuid("assigned_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    assignedAssetId: uuid("assigned_asset_id").references(() => assets.id, {
      onDelete: "set null",
    }),
    notes: text("notes"),
    previousAssigneeName: varchar("previous_assignee_name", { length: 180 }),
    previousAssignedAt: timestamp("previous_assigned_at", { withTimezone: true }),
    assignedAt: timestamp("assigned_at", { withTimezone: true }),
  },
  (table) => [
    check(
      "chk_license_seat_exclusive_target",
      sql`NOT (${table.assignedUserId} IS NOT NULL AND ${table.assignedAssetId} IS NOT NULL)`,
    ),
  ],
);
