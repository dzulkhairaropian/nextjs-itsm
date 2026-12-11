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
import { consumables } from "@/modules/consumables/schema";
import { users } from "@/modules/iam/schema";
import { assetModels } from "@/modules/master/schema";
import { entities } from "@/modules/org/schema";

export type KitItemTemplate = {
  itemType: "asset_model" | "consumable" | "license";
  code: string;
  name: string;
  quantity: number;
};

export const assetRequests = pgTable(
  "asset_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    entityId: uuid("entity_id")
      .notNull()
      .references(() => entities.id, { onDelete: "restrict" }),
    requestNumber: varchar("request_number", { length: 60 }).notNull().unique(),
    requestType: varchar("request_type", { length: 30 })
      .notNull()
      .default("asset"),
    requesterId: uuid("requester_id").references(() => users.id, {
      onDelete: "set null",
    }),
    requesterName: varchar("requester_name", { length: 150 }).notNull(),
    requesterEmail: varchar("requester_email", { length: 255 }).notNull(),
    productModelId: uuid("product_model_id").references(() => assetModels.id, {
      onDelete: "set null",
    }),
    consumableId: uuid("consumable_id").references(() => consumables.id, {
      onDelete: "set null",
    }),
    itemName: varchar("item_name", { length: 200 }).notNull(),
    quantity: integer("quantity").notNull().default(1),
    reason: text("reason").notNull(),
    statusCode: varchar("status_code", { length: 30 })
      .notNull()
      .default("PENDING"),
    reviewedByName: varchar("reviewed_by_name", { length: 150 }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    reviewNotes: text("review_notes"),
    linkedhandoverId: uuid("linked_handover_id").references(() => handoverDocuments.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [check("chk_asset_request_qty", sql`${table.quantity} > 0`)],
);

export const assetKits = pgTable("asset_kits", {
  id: uuid("id").defaultRandom().primaryKey(),
  entityId: uuid("entity_id")
    .notNull()
    .references(() => entities.id, { onDelete: "cascade" }),
  isRecursive: boolean("is_recursive").notNull().default(true),
  code: varchar("code", { length: 40 }).notNull().unique(),
  name: varchar("name", { length: 180 }).notNull(),
  description: text("description"),
  items: jsonb("items")
    .$type<KitItemTemplate[]>()
    .notNull()
    .default(sql`'[]'::jsonb`),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
