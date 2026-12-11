/**
 * Central Drizzle schema barrel.
 * Re-exports modular Zero-Enum table definitions + Better Auth schema for Drizzle ORM & drizzle-kit.
 */
export * from "@/modules/org/schema";
export * from "@/modules/iam/schema";
export * from "@/modules/iam/auth-schema";
export * from "@/modules/master/schema";
export * from "@/modules/itam/schema";
export * from "@/modules/consumables/schema";
export * from "@/modules/components/schema";
export * from "@/modules/licenses/schema";
export * from "@/modules/handover/schema";
export * from "@/modules/itsm/schema";
export * from "@/modules/kb/schema";
export * from "@/modules/stock-counts/schema";
export * from "@/modules/requests/schema";
export * from "@/modules/audit/schema";
