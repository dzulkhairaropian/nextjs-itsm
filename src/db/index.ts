import "server-only";

import { sql } from "drizzle-orm";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { getServerEnv, requireDatabaseUrl } from "@/lib/env";
import * as schema from "./schema";

export type AppDatabase = NodePgDatabase<typeof schema>;
export type DbTransaction = Parameters<Parameters<AppDatabase["transaction"]>[0]>[0];

declare global {
  var __itsmPgPool: Pool | undefined;
  var __itsmPgDb: AppDatabase | undefined;
}

function createRuntimePool(): Pool {
  const connectionString = requireDatabaseUrl();
  return new Pool({
    connectionString,
    max: 15,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });
}

export function getDbPool(): Pool {
  if (!globalThis.__itsmPgPool) {
    globalThis.__itsmPgPool = createRuntimePool();
  }
  return globalThis.__itsmPgPool;
}

/**
 * Runtime Drizzle client (uses DATABASE_URL -> non-superuser `app_runtime`).
 * All tenant-scoped queries must execute inside `withDbContext(...)` once RLS policies are active.
 */
export function getDb(): AppDatabase {
  if (!globalThis.__itsmPgDb) {
    globalThis.__itsmPgDb = drizzle(getDbPool(), { schema });
  }
  return globalThis.__itsmPgDb;
}

/**
 * Opens an admin-privileged Drizzle client (`DATABASE_ADMIN_URL`) exclusively
 * for migrations, RLS bootstrap, and CLI seeding. Never call from user requests.
 */
export function createAdminDbClient(): { db: AppDatabase; pool: Pool } {
  const env = getServerEnv();
  const adminUrl = env.DATABASE_ADMIN_URL?.trim() || requireDatabaseUrl();
  const pool = new Pool({
    connectionString: adminUrl,
    max: 3,
    connectionTimeoutMillis: 5_000,
  });
  return {
    db: drizzle(pool, { schema }),
    pool,
  };
}

export async function checkDbHealth(): Promise<{
  ok: boolean;
  currentUser?: string;
  postgresVersion?: string;
  error?: string;
}> {
  try {
    const db = getDb();
    const res = await db.execute(
      sql`SELECT current_user AS current_user, version() AS pg_version`,
    );
    const row = res.rows[0] as
      | { current_user?: string; pg_version?: string }
      | undefined;
    return {
      ok: true,
      currentUser: row?.current_user,
      postgresVersion: row?.pg_version,
    };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
