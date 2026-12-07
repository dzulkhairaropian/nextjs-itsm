import { existsSync } from "node:fs";
import { config } from "dotenv";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

if (existsSync(".env.local")) {
  config({ path: ".env.local" });
}
if (existsSync(".env")) {
  config({ path: ".env" });
}

/**
 * Standalone CLI Drizzle client (no `server-only` guard) for `tsx` scripts
 * such as `src/db/seed.ts`. Uses DATABASE_ADMIN_URL by default so seeders
 * can populate lookup and multi-entity baseline tables.
 */
export function createCliAdminDb() {
  const url =
    process.env.DATABASE_ADMIN_URL?.trim() || process.env.DATABASE_URL?.trim();

  if (!url) {
    throw new Error(
      "Missing DATABASE_ADMIN_URL or DATABASE_URL in .env.local / .env.",
    );
  }

  const pool = new Pool({
    connectionString: url,
    max: 5,
    connectionTimeoutMillis: 10_000,
  });

  return {
    db: drizzle(pool, { schema }),
    pool,
  };
}
