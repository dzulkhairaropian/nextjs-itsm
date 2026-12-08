import { existsSync } from "node:fs";
import { verifyPassword } from "better-auth/crypto";
import { config } from "dotenv";
import { and, eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { decryptSecret } from "../lib/crypto";
import { generateNextCodes } from "../modules/numbering/numbering.service";
import * as schema from "./schema";

if (existsSync(".env.local")) {
  config({ path: ".env.local" });
}
if (existsSync(".env")) {
  config({ path: ".env" });
}

async function verifyPhase1() {
  const runtimeUrl = process.env.DATABASE_URL?.trim();
  if (!runtimeUrl) throw new Error("DATABASE_URL missing.");

  const pool = new Pool({ connectionString: runtimeUrl });
  const db = drizzle(pool, { schema });

  try {
    // 1. Verify Better Auth seeded credential password
    const [adminAcc] = await db
      .select({
        userId: schema.authUser.id,
        email: schema.authUser.email,
        password: schema.authAccount.password,
      })
      .from(schema.authUser)
      .innerJoin(
        schema.authAccount,
        eq(schema.authUser.id, schema.authAccount.userId),
      )
      .where(
        and(
          eq(schema.authUser.email, "admin@group-a.local"),
          eq(schema.authAccount.providerId, "credential"),
        ),
      )
      .limit(1);

    if (!adminAcc?.password) {
      throw new Error("Seeded Better Auth admin account missing.");
    }
    const pwdOk = await verifyPassword({
      password: "DiastikaITSM#2026",
      hash: adminAcc.password,
    });
    if (!pwdOk) {
      throw new Error("Seeded Better Auth password verification failed.");
    }
    console.log("✓ Verified Better Auth credential hash for admin@group-a.local");

    // 2. Verify AES-256-GCM encrypted license key roundtrip from DB
    const [licRow] = await db.transaction(async (tx) => {
      await tx.execute(sql`SELECT set_config('app.entity_path', 'grpa', true)`);
      return tx
        .select({
          licenseCode: schema.licenses.licenseCode,
          productKeyEnc: schema.licenses.productKeyEnc,
        })
        .from(schema.licenses)
        .limit(1);
    });
    if (!licRow?.productKeyEnc) {
      throw new Error("No seeded encrypted license found.");
    }
    const decrypted = decryptSecret(licRow.productKeyEnc);
    if (!decrypted || decrypted.length < 6) {
      throw new Error("License key decryption returned empty value.");
    }
    console.log(`✓ Verified AES-256-GCM decryption for ${licRow.licenseCode}`);

    // 3. Verify atomic batch numbering (Playbook 1.2 Done Criteria: 10 unique sequential tags)
    let generatedTags: string[] = [];
    try {
      await db.transaction(async (tx) => {
        await tx.execute(sql`SELECT set_config('app.entity_path', 'grpa.db', true)`);
        generatedTags = await generateNextCodes(
          tx,
          "asset_tag",
          {
            entityCode: "DB",
            productCode: "NB",
            date: new Date("2026-12-08T09:00:00+07:00"),
          },
          10,
        );
        throw new Error("__TEST_ROLLBACK__");
      });
    } catch (error) {
      if (!(error instanceof Error) || error.message !== "__TEST_ROLLBACK__") {
        throw error;
      }
    }

    if (
      generatedTags.length !== 10 ||
      new Set(generatedTags).size !== 10 ||
      generatedTags[0] !== "DB/NB/261208/001" ||
      generatedTags[9] !== "DB/NB/261208/010"
    ) {
      throw new Error(
        `Unexpected atomic batch numbering output: ${JSON.stringify(generatedTags)}`,
      );
    }
    console.log(
      `✓ Verified atomic batch numbering (10 unique sequential tags): ${generatedTags[0]} .. ${generatedTags[9]}`,
    );

    // 4. Verify audit_events append-only immutability trigger
    let immutableBlocked = false;
    try {
      await db.transaction(async (tx) => {
        await tx.execute(sql`SELECT set_config('app.entity_path', 'grpa', true)`);
        await tx.execute(
          sql`UPDATE audit_events SET action_type = 'tampered' WHERE action_type = 'seed.initialized'`,
        );
      });
    } catch {
      immutableBlocked = true;
    }
    if (!immutableBlocked) {
      throw new Error("Security violation: audit_events allowed UPDATE!");
    }
    console.log("✓ Verified audit_events immutable append-only trigger blocks UPDATE.");
  } finally {
    await pool.end();
  }
}

verifyPhase1().catch((error) => {
  console.error("Live DB verification failed:", error);
  process.exit(1);
});
