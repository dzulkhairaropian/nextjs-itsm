import { sql } from "drizzle-orm";
import {
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { entities } from "@/modules/org/schema";

export const kbArticles = pgTable("kb_articles", {
  id: uuid("id").defaultRandom().primaryKey(),
  entityId: uuid("entity_id")
    .notNull()
    .references(() => entities.id, { onDelete: "restrict" }),
  code: varchar("code", { length: 40 }).notNull().unique(),
  title: varchar("title", { length: 220 }).notNull(),
  category: varchar("category", { length: 100 }).notNull(),
  audience: varchar("audience", { length: 30 })
    .notNull()
    .default("public_portal"),
  summary: text("summary").notNull(),
  steps: jsonb("steps")
    .$type<string[]>()
    .notNull()
    .default(sql`'[]'::jsonb`),
  tags: jsonb("tags")
    .$type<string[]>()
    .notNull()
    .default(sql`'[]'::jsonb`),
  helpfulCount: integer("helpful_count").notNull().default(0),
  views: integer("views").notNull().default(0),
  authorName: varchar("author_name", { length: 150 }).notNull(),
  isPinned: boolean("is_pinned").notNull().default(false),
  isPublished: boolean("is_published").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
