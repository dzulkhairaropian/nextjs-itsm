import { isNull, sql } from "drizzle-orm";
import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import {
  assetDefinitions,
  assetModels,
  depreciationRules,
  statusLabels,
  suppliers,
} from "@/modules/master/schema";
import { departments, entities, locations } from "@/modules/org/schema";

export const assets = pgTable(
  "assets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    entityId: uuid("entity_id")
      .notNull()
      .references(() => entities.id, { onDelete: "restrict" }),
    definitionId: uuid("definition_id")
      .notNull()
      .references(() => assetDefinitions.id, { onDelete: "restrict" }),
    modelId: uuid("model_id").references(() => assetModels.id, {
      onDelete: "restrict",
    }),
    statusId: uuid("status_id")
      .notNull()
      .references(() => statusLabels.id, { onDelete: "restrict" }),
    departmentId: uuid("department_id").references(() => departments.id, {
      onDelete: "set null",
    }),
    rtdLocationId: uuid("rtd_location_id").references(() => locations.id, {
      onDelete: "set null",
    }),
    locationId: uuid("location_id").references(() => locations.id, {
      onDelete: "set null",
    }),
    supplierId: uuid("supplier_id").references(() => suppliers.id, {
      onDelete: "set null",
    }),
    depreciationId: uuid("depreciation_id").references(
      () => depreciationRules.id,
      { onDelete: "set null" },
    ),
    assetTag: varchar("asset_tag", { length: 100 }).notNull(),
    deviceName: varchar("device_name", { length: 120 }),
    name: varchar("name", { length: 200 }),
    serial: varchar("serial", { length: 200 }),
    systemUuid: varchar("system_uuid", { length: 120 }),
    assignedType: varchar("assigned_type", { length: 20 }),
    assignedId: uuid("assigned_id"),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    requestable: boolean("requestable").notNull().default(false),
    isDynamic: boolean("is_dynamic").notNull().default(false),
    purchaseDate: date("purchase_date"),
    purchaseCost: numeric("purchase_cost", { precision: 15, scale: 2 }),
    warrantyMonths: integer("warranty_months"),
    eolDate: date("eol_date"),
    orderNumber: varchar("order_number", { length: 100 }),
    lastCheckinAt: timestamp("last_checkin_at", { withTimezone: true }),
    lastAuditAt: timestamp("last_audit_at", { withTimezone: true }),
    nextAuditDate: date("next_audit_date"),
    lastInventoryAt: timestamp("last_inventory_at", { withTimezone: true }),
    customValues: jsonb("custom_values")
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    notes: text("notes"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_assets_tag_entity")
      .on(table.entityId, table.assetTag)
      .where(isNull(table.deletedAt)),
    uniqueIndex("uq_assets_device_name_entity")
      .on(table.entityId, table.deviceName)
      .where(
        sql`${table.deviceName} IS NOT NULL AND ${table.deletedAt} IS NULL`,
      ),
    index("idx_assets_serial")
      .on(table.serial)
      .where(sql`${table.serial} IS NOT NULL`),
    index("idx_assets_assigned")
      .on(table.assignedType, table.assignedId)
      .where(sql`${table.assignedId} IS NOT NULL`),
    index("idx_assets_custom_values").using("gin", table.customValues),
  ],
);
