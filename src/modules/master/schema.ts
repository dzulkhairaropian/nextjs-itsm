import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  integer,
  jsonb,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { entities } from "@/modules/org/schema";

export const manufacturers = pgTable("manufacturers", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 150 }).notNull().unique(),
  supportUrl: text("support_url"),
  supportPhone: varchar("support_phone", { length: 50 }),
  supportEmail: varchar("support_email", { length: 255 }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const suppliers = pgTable("suppliers", {
  id: uuid("id").defaultRandom().primaryKey(),
  entityId: uuid("entity_id")
    .notNull()
    .references(() => entities.id, { onDelete: "cascade" }),
  isRecursive: boolean("is_recursive").notNull().default(true),
  name: varchar("name", { length: 180 }).notNull(),
  contactName: varchar("contact_name", { length: 150 }),
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 50 }),
  address: text("address"),
  website: text("website"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const categories = pgTable("categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  entityId: uuid("entity_id")
    .notNull()
    .references(() => entities.id, { onDelete: "cascade" }),
  isRecursive: boolean("is_recursive").notNull().default(true),
  code: varchar("code", { length: 20 }).notNull().default("GEN"),
  name: varchar("name", { length: 150 }).notNull(),
  categoryType: varchar("category_type", { length: 40 }).notNull(),
  eulaText: text("eula_text"),
  requireAcceptance: boolean("require_acceptance").notNull().default(false),
  checkinEmail: boolean("checkin_email").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const masterCategories = pgTable("master_categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  code: varchar("code", { length: 40 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
});

export const statusLabels = pgTable("status_labels", {
  id: uuid("id").defaultRandom().primaryKey(),
  entityId: uuid("entity_id").references(() => entities.id, {
    onDelete: "cascade",
  }),
  masterCategoryId: uuid("master_category_id").references(
    () => masterCategories.id,
    { onDelete: "set null" },
  ),
  isRecursive: boolean("is_recursive").notNull().default(true),
  code: varchar("code", { length: 30 }).notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  icon: varchar("icon", { length: 60 }).notNull().default("circle-dot"),
  colorTone: varchar("color_tone", { length: 20 }).notNull().default("stone"),
  isInitial: boolean("is_initial").notNull().default(false),
  isDeployable: boolean("is_deployable").notNull().default(false),
  isDeployed: boolean("is_deployed").notNull().default(false),
  isInRepair: boolean("is_in_repair").notNull().default(false),
  isBroken: boolean("is_broken").notNull().default(false),
  isPaused: boolean("is_paused").notNull().default(false),
  isClosed: boolean("is_closed").notNull().default(false),
  isTerminal: boolean("is_terminal").notNull().default(false),
  showInNav: boolean("show_in_nav").notNull().default(true),
  notes: text("notes"),
});

export const priorities = pgTable("priorities", {
  id: uuid("id").defaultRandom().primaryKey(),
  entityId: uuid("entity_id").references(() => entities.id, {
    onDelete: "cascade",
  }),
  isRecursive: boolean("is_recursive").notNull().default(true),
  code: varchar("code", { length: 30 }).notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  icon: varchar("icon", { length: 60 }).notNull().default("minus"),
  colorTone: varchar("color_tone", { length: 20 }).notNull().default("stone"),
  sortOrder: integer("sort_order").notNull().default(0),
  defaultTtoMinutes: integer("default_tto_minutes").notNull().default(60),
  defaultTtrMinutes: integer("default_ttr_minutes").notNull().default(480),
  isActive: boolean("is_active").notNull().default(true),
});

export const numberingRules = pgTable("numbering_rules", {
  id: uuid("id").defaultRandom().primaryKey(),
  entityId: uuid("entity_id")
    .notNull()
    .references(() => entities.id, { onDelete: "cascade" }),
  isRecursive: boolean("is_recursive").notNull().default(true),
  targetField: varchar("target_field", { length: 40 }).notNull(),
  pattern: varchar("pattern", { length: 180 }).notNull(),
  resetScope: varchar("reset_scope", { length: 20 })
    .notNull()
    .default("per_day"),
  isActive: boolean("is_active").notNull().default(true),
});

export const numberingSequences = pgTable(
  "numbering_sequences",
  {
    ruleId: uuid("rule_id")
      .notNull()
      .references(() => numberingRules.id, { onDelete: "cascade" }),
    scopeKey: varchar("scope_key", { length: 180 }).notNull(),
    lastSeq: integer("last_seq").notNull().default(0),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.ruleId, table.scopeKey] })],
);

export const depreciationRules = pgTable(
  "depreciation_rules",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    months: integer("months").notNull(),
    minimumValue: numeric("minimum_value", { precision: 15, scale: 2 })
      .notNull()
      .default("0.00"),
    method: varchar("method", { length: 30 })
      .notNull()
      .default("straight_line"),
  },
  (table) => [check("chk_depreciation_months", sql`${table.months} > 0`)],
);

export const customFieldsets = pgTable("custom_fieldsets", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 150 }).notNull().unique(),
  description: text("description"),
});

export const customFields = pgTable(
  "custom_fields",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    fieldsetId: uuid("fieldset_id")
      .notNull()
      .references(() => customFieldsets.id, { onDelete: "cascade" }),
    fieldKey: varchar("field_key", { length: 80 }).notNull(),
    label: varchar("label", { length: 120 }).notNull(),
    fieldType: varchar("field_type", { length: 40 }).notNull(),
    options: jsonb("options")
      .$type<string[]>()
      .notNull()
      .default(sql`'[]'::jsonb`),
    validationRule: text("validation_rule"),
    isRequired: boolean("is_required").notNull().default(false),
    isEncrypted: boolean("is_encrypted").notNull().default(false),
    displayOrder: integer("display_order").notNull().default(0),
  },
  (table) => [
    uniqueIndex("uq_custom_fields_key").on(table.fieldsetId, table.fieldKey),
  ],
);

export const assetDefinitions = pgTable("asset_definitions", {
  id: uuid("id").defaultRandom().primaryKey(),
  systemName: varchar("system_name", { length: 80 }).notNull().unique(),
  code: varchar("code", { length: 20 }).notNull().unique(),
  label: varchar("label", { length: 120 }).notNull(),
  icon: varchar("icon", { length: 80 }),
  fieldsetId: uuid("fieldset_id").references(() => customFieldsets.id, {
    onDelete: "set null",
  }),
  capacities: jsonb("capacities")
    .$type<Record<string, boolean>>()
    .notNull()
    .default(
      sql`'{"checkoutable":true,"auditable":true,"inventory_agent":false,"itsm_linkable":true}'::jsonb`,
    ),
  isActive: boolean("is_active").notNull().default(true),
});

export const assetModels = pgTable("asset_models", {
  id: uuid("id").defaultRandom().primaryKey(),
  entityId: uuid("entity_id").references(() => entities.id, {
    onDelete: "cascade",
  }),
  isRecursive: boolean("is_recursive").notNull().default(true),
  definitionId: uuid("definition_id")
    .notNull()
    .references(() => assetDefinitions.id, { onDelete: "restrict" }),
  manufacturerId: uuid("manufacturer_id").references(() => manufacturers.id, {
    onDelete: "set null",
  }),
  categoryId: uuid("category_id").references(() => categories.id, {
    onDelete: "set null",
  }),
  fieldsetId: uuid("fieldset_id").references(() => customFieldsets.id, {
    onDelete: "set null",
  }),
  depreciationId: uuid("depreciation_id").references(
    () => depreciationRules.id,
    { onDelete: "set null" },
  ),
  productCode: varchar("product_code", { length: 20 }).notNull(),
  name: varchar("name", { length: 180 }).notNull(),
  modelNumber: varchar("model_number", { length: 120 }),
  eolMonths: integer("eol_months"),
  requestable: boolean("requestable").notNull().default(false),
  imageUrl: text("image_url"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
