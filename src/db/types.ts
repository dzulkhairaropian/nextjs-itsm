import { customType } from "drizzle-orm/pg-core";

/**
 * PostgreSQL `ltree` column type for entity and location hierarchy paths
 * (e.g., `grpa`, `grpa.db`, `grpa.db.jkt`).
 */
export const ltree = customType<{ data: string; driverData: string }>({
  dataType() {
    return "ltree";
  },
  toDriver(value: string): string {
    return value;
  },
  fromDriver(value: string): string {
    return value;
  },
});
