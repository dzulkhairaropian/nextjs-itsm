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

const mode = process.argv.includes("--check-only") ? "check" : "bootstrap";

async function main() {
  const adminUrl = process.env.DATABASE_ADMIN_URL?.trim();
  const runtimeUrl = process.env.DATABASE_URL?.trim();

  if (!adminUrl || !runtimeUrl) {
    console.error(
      "Missing DATABASE_ADMIN_URL or DATABASE_URL in .env.local / .env.",
    );
    process.exit(1);
  }

  const adminPool = new Pool({
    connectionString: adminUrl,
    connectionTimeoutMillis: 5_000,
  });

  try {
    if (mode === "bootstrap") {
      const initSqlPath = path.resolve(
        process.cwd(),
        "docker/postgres/init/01-init.sql",
      );
      const initSql = readFileSync(initSqlPath, "utf8");
      await adminPool.query(initSql);
      console.log("✓ Applied PostgreSQL extensions and app_runtime RLS role.");
    }

    const extRes = await adminPool.query<{ extname: string }>(
      `SELECT extname FROM pg_extension WHERE extname IN ('pgcrypto', 'ltree', 'pg_trgm', 'btree_gist') ORDER BY extname`,
    );
    console.log(
      "✓ Installed extensions:",
      extRes.rows.map((row) => row.extname).join(", ") || "none",
    );

    const roleRes = await adminPool.query<{
      rolname: string;
      rolsuper: boolean;
      rolbypassrls: boolean;
    }>(
      `SELECT rolname, rolsuper, rolbypassrls FROM pg_roles WHERE rolname = 'app_runtime'`,
    );

    if (roleRes.rows.length === 0) {
      throw new Error("Role 'app_runtime' was not found.");
    }

    const runtimeRole = roleRes.rows[0];
    if (runtimeRole.rolsuper || runtimeRole.rolbypassrls) {
      throw new Error(
        "Security violation: app_runtime must have NOSUPERUSER and NOBYPASSRLS.",
      );
    }
    console.log(
      `✓ Verified runtime role '${runtimeRole.rolname}' (rolsuper=${runtimeRole.rolsuper}, rolbypassrls=${runtimeRole.rolbypassrls}).`,
    );
  } finally {
    await adminPool.end();
  }

  const runtimePool = new Pool({
    connectionString: runtimeUrl,
    connectionTimeoutMillis: 5_000,
  });

  try {
    const res = await runtimePool.query<{
      current_user: string;
      current_database: string;
    }>(`SELECT current_user, current_database()`);
    const row = res.rows[0];
    console.log(
      `✓ Verified runtime connection as '${row.current_user}' on database '${row.current_database}'.`,
    );
  } finally {
    await runtimePool.end();
  }
}

main().catch((error) => {
  console.error("Database bootstrap/check failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
