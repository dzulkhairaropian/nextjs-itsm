import { existsSync } from "node:fs";
import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

if (existsSync(".env.local")) {
  config({ path: ".env.local" });
}
if (existsSync(".env")) {
  config({ path: ".env" });
}

const connectionString =
  process.env.DATABASE_ADMIN_URL ?? process.env.DATABASE_URL ?? "";

export default defineConfig({
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: connectionString,
  },
  verbose: true,
  strict: true,
});
