import "dotenv/config";

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { and, eq, inArray, ne } from "drizzle-orm";

import { createCliAdminDb } from "@/db/cli-client";
import { users } from "@/modules/iam/schema";
import { assets } from "@/modules/itam/schema";
import {
  assetDefinitions,
  assetModels,
  categories,
  manufacturers,
  priorities,
  statusLabels,
  suppliers,
} from "@/modules/master/schema";
import { departments, entities, locations, positions } from "@/modules/org/schema";

type SqlRow = Record<string, string | number | boolean | null>;

/**
 * Deterministic UUIDv5-like helper from namespace + legacy MySQL ID
 * so re-running the migration is idempotent.
 */
function legacyUuid(namespace: string, legacyId: string | number): string {
  const hash = createHash("sha256")
    .update(`assetika:${namespace}:${String(legacyId)}`)
    .digest("hex");
  return [
    hash.slice(0, 8),
    hash.slice(8, 12),
    `4${hash.slice(13, 16)}`,
    `8${hash.slice(17, 20)}`,
    hash.slice(20, 32),
  ].join("-");
}

/**
 * Parse `CREATE TABLE` column order from a MySQL dump so positional
 * `INSERT INTO table VALUES (...)` statements can be mapped to column names.
 */
function parseTableColumns(sqlText: string): Map<string, string[]> {
  const map = new Map<string, string[]>();
  const createRe = /CREATE TABLE `([^`]+)`\s*\(([\s\S]*?)\)\s*ENGINE=/gi;
  let match: RegExpExecArray | null;
  while ((match = createRe.exec(sqlText)) !== null) {
    const tableName = match[1];
    const body = match[2];
    const cols: string[] = [];
    for (const rawLine of body.split("\n")) {
      const line = rawLine.trim();
      if (line.startsWith("`")) {
        const colMatch = /^`([^`]+)`/.exec(line);
        if (colMatch) cols.push(colMatch[1]);
      }
    }
    if (cols.length > 0) {
      map.set(tableName, cols);
    }
  }
  return map;
}

/**
 * Parse a single MySQL `VALUES (...), (...)` tuple list into JS primitives.
 */
function parseValuesTuples(valuesBody: string): (string | number | boolean | null)[][] {
  const rows: (string | number | boolean | null)[][] = [];
  let i = 0;
  const len = valuesBody.length;

  while (i < len) {
    while (i < len && valuesBody[i] !== "(") i++;
    if (i >= len) break;
    i++; // skip '('

    const row: (string | number | boolean | null)[] = [];
    while (i < len) {
      while (i < len && /\s/.test(valuesBody[i])) i++;
      if (valuesBody[i] === ")") {
        i++;
        break;
      }

      if (valuesBody[i] === "'") {
        i++;
        let str = "";
        while (i < len) {
          const ch = valuesBody[i];
          if (ch === "\\") {
            const next = valuesBody[i + 1];
            if (next === "n") str += "\n";
            else if (next === "r") str += "\r";
            else if (next === "t") str += "\t";
            else if (next === "0") str += "\0";
            else str += next ?? "";
            i += 2;
            continue;
          }
          if (ch === "'" && valuesBody[i + 1] === "'") {
            str += "'";
            i += 2;
            continue;
          }
          if (ch === "'") {
            i++;
            break;
          }
          str += ch;
          i++;
        }
        row.push(str);
      } else {
        let token = "";
        while (i < len && valuesBody[i] !== "," && valuesBody[i] !== ")") {
          token += valuesBody[i];
          i++;
        }
        const trimmed = token.trim();
        if (trimmed.toUpperCase() === "NULL") {
          row.push(null);
        } else if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
          row.push(Number(trimmed));
        } else {
          row.push(trimmed);
        }
      }

      while (i < len && /\s/.test(valuesBody[i])) i++;
      if (valuesBody[i] === ",") i++;
    }

    rows.push(row);
  }

  return rows;
}

/**
 * Extract all `INSERT INTO` rows grouped by table name.
 */
function parseMysqlDump(sqlText: string): Map<string, SqlRow[]> {
  const tableColumns = parseTableColumns(sqlText);
  const result = new Map<string, SqlRow[]>();

  const insertRe =
    /INSERT INTO `([^`]+)`(?:\s*\(([^)]+)\))?\s*VALUES\s*([\s\S]*?);\s*(?=\n|--|\/\*|$)/gi;

  let match: RegExpExecArray | null;
  while ((match = insertRe.exec(sqlText)) !== null) {
    const tableName = match[1];
    const explicitCols = match[2]
      ? match[2].split(",").map((c) => c.trim().replace(/^`|`$/g, ""))
      : tableColumns.get(tableName);

    if (!explicitCols || explicitCols.length === 0) continue;

    const tuples = parseValuesTuples(match[3]);
    const existing = result.get(tableName) ?? [];
    for (const tuple of tuples) {
      const row: SqlRow = {};
      for (let idx = 0; idx < explicitCols.length; idx++) {
        row[explicitCols[idx]] = tuple[idx] ?? null;
      }
      existing.push(row);
    }
    result.set(tableName, existing);
  }

  return result;
}

function asStr(v: unknown, fallback = ""): string {
  if (v === null || v === undefined) return fallback;
  return String(v).trim();
}

function asNum(v: unknown, fallback = 0): number {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  const parsed = Number(v);
  return Number.isFinite(parsed) ? parsed : fallback;
}

async function main() {
  const args = process.argv.slice(2);
  const fileFlagIdx = args.indexOf("--file");
  const dryRun = args.includes("--dry-run");
  const cleanDemo = args.includes("--clean");
  const dumpPath =
    (fileFlagIdx >= 0 ? args[fileFlagIdx + 1] : undefined) ??
    process.env.MYSQL_DUMP_PATH;

  if (!dumpPath) {
    console.error(
      "Usage: npm.cmd run db:migrate-mysql -- --file <path-to-mysql-dump.sql> [--dry-run] [--clean]",
    );
    process.exit(1);
  }

  const resolvedPath = resolve(dumpPath);
  if (!existsSync(resolvedPath)) {
    console.error(`MySQL dump file not found: ${resolvedPath}`);
    process.exit(1);
  }

  console.log(`Reading MySQL dump: ${resolvedPath}`);
  const sqlText = readFileSync(resolvedPath, "utf8");
  const tables = parseMysqlDump(sqlText);

  const summary = Array.from(tables.entries()).map(([name, rows]) => ({
    table: name,
    rows: rows.length,
  }));
  console.table(summary);

  if (dryRun) {
    console.log("Dry-run complete. No changes written to PostgreSQL.");
    return;
  }

  const { db, pool } = createCliAdminDb();
  try {
    const companyMap = new Map<number, string>();
    const locationMap = new Map<number, string>();
    const departmentMap = new Map<number, string>();
    const positionMap = new Map<number, string>();
    const manufacturerMap = new Map<number, string>();
    const categoryMap = new Map<number, string>();
    const supplierMap = new Map<number, string>();
    const modelMap = new Map<number, string>();
    const statusMap = new Map<number, string>();
    const userMap = new Map<number, string>();

    // Ensure root Group A entity exists
    const existingGroup = await db
      .select()
      .from(entities)
      .where(eq(entities.code, "GRPA"))
      .limit(1);
    const rootGroupId =
      existingGroup[0]?.id ??
      (
        await db
          .insert(entities)
          .values({
            id: legacyUuid("entity", "GRPA"),
            entityKind: "group",
            name: "Group A Holding",
            code: "GRPA",
            path: "grpa",
            level: 0,
          })
          .onConflictDoNothing()
          .returning({ id: entities.id })
      )[0]?.id ??
      legacyUuid("entity", "GRPA");

    if (cleanDemo) {
      console.log("Cleaning demo seed data (DB, ABC, DEF) before import...");
      await db.delete(assets);
      await db.delete(assetModels);
      await db.delete(assetDefinitions);
      await db.delete(statusLabels);
      await db.delete(priorities);
      await db.delete(categories);
      await db.delete(suppliers);
      await db.delete(manufacturers);
      await db
        .update(users)
        .set({ entityId: rootGroupId, departmentId: null, locationId: null, positionId: null })
        .where(eq(users.email, "admin@group-a.local"));
      await db.delete(users).where(ne(users.email, "admin@group-a.local"));
      await db.delete(departments);
      await db.delete(locations);
      await db.delete(positions);
      await db
        .delete(entities)
        .where(inArray(entities.code, ["DB", "ABC", "DEF"]));
    }

    // 1. Companies -> entities
    for (const row of tables.get("companies") ?? []) {
      const legacyId = asNum(row.id);
      const code = asStr(row.code, `CO${legacyId}`).toUpperCase();
      const existing = await db
        .select()
        .from(entities)
        .where(eq(entities.code, code))
        .limit(1);
      if (existing[0]) {
        companyMap.set(legacyId, existing[0].id);
        continue;
      }
      const id = legacyUuid("company", legacyId);
      await db
        .insert(entities)
        .values({
          id,
          parentId: rootGroupId,
          entityKind: "company",
          name: asStr(row.name, code),
          code,
          path: `grpa.${code.toLowerCase().replace(/[^a-z0-9_]/g, "_")}`,
          level: 1,
          email: asStr(row.email) || null,
          phone: asStr(row.phone) || null,
          address: asStr(row.address) || null,
        })
        .onConflictDoNothing();
      companyMap.set(legacyId, id);
    }

    const defaultEntityId =
      companyMap.values().next().value ?? rootGroupId;

    // 2. Locations
    for (const row of tables.get("locations") ?? []) {
      const legacyId = asNum(row.id);
      const entityId = companyMap.get(asNum(row.company_id)) ?? defaultEntityId;
      const id = legacyUuid("location", legacyId);
      const slug = asStr(row.name, `loc_${legacyId}`)
        .toLowerCase()
        .replace(/[^a-z0-9_]+/g, "_");
      await db
        .insert(locations)
        .values({
          id,
          entityId,
          name: asStr(row.name, `Location ${legacyId}`),
          path: `root.${slug}`,
          address: asStr(row.description) || null,
        })
        .onConflictDoNothing();
      locationMap.set(legacyId, id);
    }

    // 3. Departments
    for (const row of tables.get("departments") ?? []) {
      const legacyId = asNum(row.id);
      const entityId = companyMap.get(asNum(row.company_id)) ?? defaultEntityId;
      const code = asStr(row.code, `DEPT${legacyId}`).slice(0, 20);
      const existing = await db
        .select({ id: departments.id })
        .from(departments)
        .where(and(eq(departments.entityId, entityId), eq(departments.code, code)))
        .limit(1);
      if (existing[0]) {
        departmentMap.set(legacyId, existing[0].id);
        continue;
      }
      const id = legacyUuid("department", legacyId);
      await db
        .insert(departments)
        .values({
          id,
          entityId,
          code,
          name: asStr(row.name, `Department ${legacyId}`),
        })
        .onConflictDoNothing();
      departmentMap.set(legacyId, id);
    }

    // 4. Positions
    for (const row of tables.get("job_positions") ?? tables.get("positions") ?? []) {
      const legacyId = asNum(row.id);
      const id = legacyUuid("position", legacyId);
      await db
        .insert(positions)
        .values({
          id,
          entityId: defaultEntityId,
          name: asStr(row.name, `Position ${legacyId}`),
        })
        .onConflictDoNothing();
      positionMap.set(legacyId, id);
    }

    // 5. Brands -> manufacturers
    for (const row of tables.get("brands") ?? []) {
      const legacyId = asNum(row.id);
      const name = asStr(row.name, `Brand ${legacyId}`);
      const existing = await db
        .select({ id: manufacturers.id })
        .from(manufacturers)
        .where(eq(manufacturers.name, name))
        .limit(1);
      if (existing[0]) {
        manufacturerMap.set(legacyId, existing[0].id);
        continue;
      }
      const id = legacyUuid("brand", legacyId);
      await db
        .insert(manufacturers)
        .values({
          id,
          name,
          supportUrl: asStr(row.website) || null,
        })
        .onConflictDoNothing();
      manufacturerMap.set(legacyId, id);
    }

    // 6. Categories
    for (const row of tables.get("categories") ?? []) {
      const legacyId = asNum(row.id);
      const id = legacyUuid("category", legacyId);
      await db
        .insert(categories)
        .values({
          id,
          entityId: defaultEntityId,
          code: asStr(row.code, `CAT${legacyId}`).slice(0, 20),
          name: asStr(row.name, `Category ${legacyId}`),
          categoryType: asStr(row.device_type, "asset"),
        })
        .onConflictDoNothing();
      categoryMap.set(legacyId, id);
    }

    // 7. Vendors -> suppliers
    for (const row of tables.get("vendors") ?? []) {
      const legacyId = asNum(row.id);
      const id = legacyUuid("vendor", legacyId);
      await db
        .insert(suppliers)
        .values({
          id,
          entityId: defaultEntityId,
          name: asStr(row.name, `Vendor ${legacyId}`),
          contactName: asStr(row.contact_person) || null,
          email: asStr(row.email) || null,
          phone: asStr(row.phone) || null,
          address: asStr(row.address) || null,
          website: asStr(row.website) || null,
        })
        .onConflictDoNothing();
      supplierMap.set(legacyId, id);
    }

    // 8. Statuses -> status_labels
    for (const row of tables.get("statuses") ?? []) {
      const legacyId = asNum(row.id);
      const name = asStr(row.name, `Status ${legacyId}`);
      const code = name.toUpperCase().replace(/[^A-Z0-9]+/g, "_").slice(0, 30);
      const id = legacyUuid("status", legacyId);
      const isDeployed = /deploy|used|active/i.test(name);
      const isDeployable = /ready|available|rtd/i.test(name);
      await db
        .insert(statusLabels)
        .values({
          id,
          entityId: defaultEntityId,
          code,
          name,
          isDeployable,
          isDeployed,
          isTerminal: /retire|dispos|lost/i.test(name),
        })
        .onConflictDoNothing();
      statusMap.set(legacyId, id);
    }

    // Ensure at least one fallback asset_definition exists for migrated assets
    const existingDef = await db
      .select({ id: assetDefinitions.id })
      .from(assetDefinitions)
      .where(eq(assetDefinitions.code, "HARDWARE"))
      .limit(1);
    const fallbackDefId =
      existingDef[0]?.id ?? legacyUuid("asset_definition", "hardware");
    if (!existingDef[0]) {
      await db
        .insert(assetDefinitions)
        .values({
          id: fallbackDefId,
          systemName: "hardware",
          code: "HARDWARE",
          label: "IT Hardware",
        })
        .onConflictDoNothing();
    }

    // 9. Products -> asset_models
    for (const row of tables.get("products") ?? []) {
      const legacyId = asNum(row.id);
      const id = legacyUuid("product", legacyId);
      await db
        .insert(assetModels)
        .values({
          id,
          entityId: defaultEntityId,
          definitionId: fallbackDefId,
          manufacturerId: manufacturerMap.get(asNum(row.brand_id)) ?? null,
          categoryId: categoryMap.get(asNum(row.category_id)) ?? null,
          productCode: `PRD-${legacyId}`.slice(0, 20),
          name: asStr(row.name, `Model ${legacyId}`),
        })
        .onConflictDoNothing();
      modelMap.set(legacyId, id);
    }

    // 10. Users
    for (const row of tables.get("users") ?? []) {
      const legacyId = asNum(row.id);
      const email = asStr(row.email, `user${legacyId}@migrated.local`).toLowerCase();
      const existing = await db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);
      if (existing[0]) {
        userMap.set(legacyId, existing[0].id);
        continue;
      }
      const id = legacyUuid("user", legacyId);
      const fullName = asStr(row.name, email);
      const [firstName, ...restName] = fullName.split(/\s+/);
      const usernameBase = email.split("@")[0].replace(/[^a-z0-9._-]/gi, "");
      await db
        .insert(users)
        .values({
          id,
          entityId: companyMap.get(asNum(row.company_id)) ?? defaultEntityId,
          departmentId: departmentMap.get(asNum(row.department_id)) ?? null,
          positionId: positionMap.get(asNum(row.position_id)) ?? null,
          locationId: locationMap.get(asNum(row.location_id)) ?? null,
          username: `${usernameBase}_${legacyId}`.slice(0, 120),
          email,
          firstName: firstName || "User",
          lastName: restName.length > 0 ? restName.join(" ") : null,
          phone: asStr(row.phone) || null,
          isActive: Boolean(row.is_active ?? 1),
        })
        .onConflictDoNothing();
      userMap.set(legacyId, id);
    }

    // 11. Priorities
    for (const row of tables.get("priorities") ?? []) {
      const legacyId = asNum(row.id);
      const id = legacyUuid("priority", legacyId);
      await db
        .insert(priorities)
        .values({
          id,
          entityId: defaultEntityId,
          code: asStr(row.code, `P${legacyId}`).slice(0, 20),
          name: asStr(row.name, `Priority ${legacyId}`),
          defaultTtoMinutes: asNum(row.response_time_minutes, 60),
          defaultTtrMinutes: asNum(row.resolution_time_hours, 24) * 60,
        })
        .onConflictDoNothing();
    }

    // 12. Assets (skipping ga_assets by design)
    const fallbackStatusId =
      statusMap.values().next().value ?? legacyUuid("status", "fallback");
    let migratedAssets = 0;
    for (const row of tables.get("assets") ?? []) {
      const legacyId = asNum(row.id);
      const assetTag = asStr(row.asset_tag, `AST-${legacyId}`);
      const deptId = departmentMap.get(asNum(row.department_id)) ?? null;
      const locId = locationMap.get(asNum(row.location_id)) ?? null;
      const assignedUserId = userMap.get(asNum(row.assigned_to_user_id)) ?? null;
      await db
        .insert(assets)
        .values({
          id: legacyUuid("asset", legacyId),
          entityId: defaultEntityId,
          definitionId: fallbackDefId,
          modelId: modelMap.get(asNum(row.product_id)) ?? null,
          statusId: statusMap.get(asNum(row.status_id)) ?? fallbackStatusId,
          departmentId: deptId,
          locationId: locId,
          supplierId: supplierMap.get(asNum(row.vendor_id)) ?? null,
          assetTag,
          deviceName: asStr(row.device_name) || null,
          serial: asStr(row.serial_number) || null,
          assignedType: assignedUserId ? "user" : null,
          assignedId: assignedUserId,
          purchaseDate: asStr(row.purchase_date) || null,
          purchaseCost: row.purchase_cost != null ? String(row.purchase_cost) : null,
          notes: asStr(row.notes) || null,
        })
        .onConflictDoNothing();
      migratedAssets++;
    }

    console.log(
      `Migration completed: ${companyMap.size} entities, ${userMap.size} users, ${migratedAssets} assets imported.`,
    );
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
