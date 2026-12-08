import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { config } from "dotenv";
import { Pool } from "pg";

if (existsSync(".env.local")) {
  config({ path: ".env.local" });
}
if (existsSync(".env")) {
  config({ path: ".env" });
}

async function main() {
  const adminUrl = process.env.DATABASE_ADMIN_URL?.trim();
  if (!adminUrl) {
    console.error("Missing DATABASE_ADMIN_URL in .env.local / .env.");
    process.exit(1);
  }

  const sqlPath = path.resolve(process.cwd(), "docker/postgres/rls-policies.sql");
  const rlsSql = readFileSync(sqlPath, "utf8");

  const pool = new Pool({
    connectionString: adminUrl,
    connectionTimeoutMillis: 5_000,
  });

  try {
    await pool.query(rlsSql);
    const res = await pool.query<{ count: string }>(
      `SELECT count(*)::text AS count FROM pg_policies WHERE schemaname = 'public'`,
    );
    console.log(
      `✓ Applied FORCE ROW LEVEL SECURITY & audit triggers (${res.rows[0]?.count ?? 0} active public policies).`,
    );
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error("Failed to apply RLS policies:", error instanceof Error ? error.message : error);
  process.exit(1);
});
