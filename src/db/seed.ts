import { createHash } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { encryptSecret } from "../lib/crypto";
import { MOCK_handover_DOCUMENTS } from "../modules/HANDOVER/mock-handover";
import { MOCK_COMPONENTS } from "../modules/components/mock-components";
import { MOCK_CONSUMABLES } from "../modules/consumables/mock-consumables";
import { MOCK_ASSETS } from "../modules/itam/mock-assets";
import { MOCK_SERVICE_TICKETS } from "../modules/itsm/mock-tickets";
import { MOCK_KB_ARTICLES } from "../modules/kb/mock-kb";
import { MOCK_LICENSES } from "../modules/licenses/mock-licenses";
import { deriveCategoryCode } from "../modules/master/mock-master";
import {
  MOCK_ASSET_KITS,
  MOCK_ASSET_REQUESTS,
} from "../modules/requests/mock-requests";
import { MOCK_STOCK_COUNTS } from "../modules/stock-counts/mock-stock-counts";
import { createCliAdminDb } from "./cli-client";
import {
  assetDefinitions,
  assetKits,
  assetModels,
  assetRequests,
  assets,
  auditEvents,
  authAccount,
  authUser,
  handoverDocuments,
  handoverItems,
  categories,
  componentInstallations,
  components,
  consumables,
  departments,
  depreciationRules,
  entities,
  kbArticles,
  licenseSeats,
  licenses,
  locations,
  manufacturers,
  masterCategories,
  numberingRules,
  positions,
  priorities,
  roles,
  statusLabels,
  stockCountItems,
  stockCounts,
  suppliers,
  ticketActivities,
  tickets,
  userRoleAssignments,
  users,
} from "./schema";

/**
 * Generates a deterministic RFC 4122 v4-formatted UUID from a stable seed key,
 * making re-runs of `npm run db:seed` 100% idempotent.
 */
function seedUuid(key: string): string {
  const hash = createHash("sha256").update(`itsm-seed:${key}`).digest();
  hash[6] = (hash[6] & 0x0f) | 0x40;
  hash[8] = (hash[8] & 0x3f) | 0x80;
  const hex = hash.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

function slugifyPathSegment(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 32);
}

async function seed() {
  const { db, pool } = createCliAdminDb();

  try {
    console.log("Seeding Group A / PT Daya Buana ITSM baseline...");

    // 1. Entities (Group -> Companies)
    const entityRows = [
      {
        id: seedUuid("entity:GRPA"),
        parentId: null,
        entityKind: "group",
        name: "Group A",
        code: "GRPA",
        path: "grpa",
        level: 0,
        email: "it-group@group-a.local",
      },
      {
        id: seedUuid("entity:DB"),
        parentId: seedUuid("entity:GRPA"),
        entityKind: "company",
        name: "PT Daya Buana",
        code: "DB",
        path: "grpa.db",
        level: 1,
        email: "it@dayabuana.co.id",
        address: "Jl. Rawa Gelam IV No. 12, Jakarta Timur",
      },
      {
        id: seedUuid("entity:ABC"),
        parentId: seedUuid("entity:GRPA"),
        entityKind: "company",
        name: "PT ABC",
        code: "ABC",
        path: "grpa.abc",
        level: 1,
        email: "it@pt-abc.local",
        address: "Jakarta Selatan",
      },
      {
        id: seedUuid("entity:DEF"),
        parentId: seedUuid("entity:GRPA"),
        entityKind: "company",
        name: "PT DEF",
        code: "DEF",
        path: "grpa.def",
        level: 1,
        email: "it@pt-def.local",
        address: "Surabaya",
      },
    ];
    await db.insert(entities).values(entityRows).onConflictDoNothing();

    const entityIdByCode = new Map<string, string>(
      entityRows.map((e) => [e.code, e.id]),
    );

    // 2. Locations
    const locationSeedNames = new Set<string>([
      "IT Storage Room A",
      "Jakarta HQ - Floor 2",
      "Jakarta HQ - Floor 4",
      "PT ABC - Floor 7",
      "PT ABC - IT Rack",
      "Surabaya Plant - Server Desk",
      "Vendor Service Center",
      "Warehouse Dispatch Desk",
      "Archive Storage",
      "Decommission Vault",
    ]);
    for (const a of MOCK_ASSETS) locationSeedNames.add(a.locationName);
    for (const c of MOCK_CONSUMABLES) locationSeedNames.add(c.locationName);
    for (const cmp of MOCK_COMPONENTS) locationSeedNames.add(cmp.locationName);

    const locationRows = Array.from(locationSeedNames).map((name) => {
      const entityCode = name.startsWith("PT ABC")
        ? "ABC"
        : name.startsWith("Surabaya")
          ? "DEF"
          : "DB";
      const slug = slugifyPathSegment(name);
      return {
        id: seedUuid(`location:${entityCode}:${name}`),
        entityId: entityIdByCode.get(entityCode)!,
        code: slug.slice(0, 16).toUpperCase(),
        name,
        path: `grpa.${entityCode.toLowerCase()}.${slug}`,
        isRecursive: true,
      };
    });
    await db.insert(locations).values(locationRows).onConflictDoNothing();

    const locationIdByName = new Map<string, string>(
      locationRows.map((l) => [l.name, l.id]),
    );

    // 3. Departments (per entity + code unique)
    const deptPairs = new Map<string, { entityCode: string; code: string; name: string }>();
    const defaultDepts: Array<[string, string, string]> = [
      ["DB", "IT", "Information Technology"],
      ["DB", "FAT", "Finance Accounting & Tax"],
      ["DB", "HRD", "Human Resources"],
      ["DB", "SLS", "Sales & Commercial"],
      ["DB", "TS", "Technical Support"],
      ["DB", "PRC", "Procurement"],
      ["DB", "SCL", "Supply Chain & Logistics"],
      ["ABC", "IT", "Information Technology"],
      ["ABC", "SLS", "Sales & Commercial"],
      ["DEF", "IT", "Information Technology"],
      ["DEF", "OPS", "Plant Operations"],
    ];
    for (const [eCode, dCode, dName] of defaultDepts) {
      deptPairs.set(`${eCode}:${dCode}`, { entityCode: eCode, code: dCode, name: dName });
    }
    for (const asset of MOCK_ASSETS) {
      const key = `${asset.entityCode}:${asset.departmentCode}`;
      if (!deptPairs.has(key)) {
        deptPairs.set(key, {
          entityCode: asset.entityCode,
          code: asset.departmentCode,
          name: asset.departmentName,
        });
      }
    }

    const departmentRows = Array.from(deptPairs.values()).map((dept) => ({
      id: seedUuid(`dept:${dept.entityCode}:${dept.code}`),
      entityId: entityIdByCode.get(dept.entityCode)!,
      code: dept.code,
      name: dept.name,
    }));
    await db.insert(departments).values(departmentRows).onConflictDoNothing();

    const deptIdByEntityAndCode = new Map<string, string>(
      Array.from(deptPairs.values()).map((d) => [
        `${d.entityCode}:${d.code}`,
        seedUuid(`dept:${d.entityCode}:${d.code}`),
      ]),
    );

    // 4. Positions & Roles
    const positionRows = [
      { id: seedUuid("pos:group_it_admin"), entityId: entityIdByCode.get("GRPA")!, name: "Group IT Admin" },
      { id: seedUuid("pos:it_support"), entityId: entityIdByCode.get("DB")!, name: "IT Support Engineer" },
      { id: seedUuid("pos:fat_staff"), entityId: entityIdByCode.get("DB")!, name: "Finance & Tax Officer" },
      { id: seedUuid("pos:field_eng"), entityId: entityIdByCode.get("DB")!, name: "Field Engineer" },
    ];
    await db.insert(positions).values(positionRows).onConflictDoNothing();

    const roleRows = [
      {
        id: seedUuid("role:super_admin"),
        slug: "super_admin",
        name: "Group Super Admin",
        description: "Full access across Group A entities, master data, IAM, and encrypted keys.",
        permissions: [
          "assets:read",
          "assets:write",
          "assets:checkout",
          "assets:checkin",
          "assets:transfer",
          "consumables:read",
          "consumables:write",
          "components:read",
          "components:write",
          "licenses:read",
          "licenses:write",
          "licenses:view_keys",
          "handover:issue",
          "tickets:manage",
          "iam:manage",
        ],
        isSystem: true,
      },
      {
        id: seedUuid("role:entity_it_admin"),
        slug: "entity_it_admin",
        name: "Entity IT Admin",
        description: "Full ITAM, handover, and ITSM administration scoped to assigned PT.",
        permissions: [
          "assets:read",
          "assets:write",
          "assets:checkout",
          "assets:checkin",
          "assets:transfer",
          "consumables:read",
          "consumables:write",
          "components:read",
          "components:write",
          "licenses:read",
          "licenses:write",
          "licenses:view_keys",
          "handover:issue",
          "tickets:manage",
        ],
        isSystem: true,
      },
      {
        id: seedUuid("role:it_technician"),
        slug: "it_technician",
        name: "IT Technician / Service Desk",
        description: "Operational IT support, asset handover, and ticket resolution without license key decryption.",
        permissions: [
          "assets:read",
          "assets:checkout",
          "assets:checkin",
          "consumables:read",
          "components:read",
          "licenses:read",
          "handover:issue",
          "tickets:manage",
        ],
        isSystem: true,
      },
      {
        id: seedUuid("role:employee"),
        slug: "employee",
        name: "Employee (Self-Service)",
        description: "End-user portal access for assigned assets, handover signing, and service tickets.",
        permissions: ["portal:read", "handover:sign_own", "tickets:create_own"],
        isSystem: true,
      },
    ];
    await db.insert(roles).values(roleRows).onConflictDoNothing();

    // 5. Users & Role Assignments
    const userRows = [
      {
        id: seedUuid("user:alex"),
        entityId: entityIdByCode.get("GRPA")!,
        departmentId: deptIdByEntityAndCode.get("DB:IT"),
        positionId: seedUuid("pos:group_it_admin"),
        locationId: locationIdByName.get("IT Storage Room A"),
        username: "alex.pratama",
        email: "admin@group-a.local",
        firstName: "Alex",
        lastName: "Pratama",
        employeeNumber: "EMP-GRPA-001",
        jobTitle: "Group IT Admin",
      },
      {
        id: seedUuid("user:dina"),
        entityId: entityIdByCode.get("DB")!,
        departmentId: deptIdByEntityAndCode.get("DB:FAT"),
        positionId: seedUuid("pos:fat_staff"),
        locationId: locationIdByName.get("Jakarta HQ - Floor 2"),
        username: "dina.kusuma",
        email: "dina.kusuma@pt-db.local",
        firstName: "Dina",
        lastName: "Kusuma",
        employeeNumber: "EMP-DB-014",
        jobTitle: "Finance & Tax Officer",
      },
      {
        id: seedUuid("user:bramasta"),
        entityId: entityIdByCode.get("DB")!,
        departmentId: deptIdByEntityAndCode.get("DB:TS"),
        positionId: seedUuid("pos:field_eng"),
        locationId: locationIdByName.get("Jakarta HQ - Floor 4"),
        username: "bramasta",
        email: "bramasta@pt-db.local",
        firstName: "Bramasta",
        lastName: null,
        employeeNumber: "EMP-DB-021",
        jobTitle: "Field Engineer",
      },
      {
        id: seedUuid("user:sahat"),
        entityId: entityIdByCode.get("DB")!,
        departmentId: deptIdByEntityAndCode.get("DB:SLS"),
        positionId: seedUuid("pos:field_eng"),
        locationId: locationIdByName.get("Jakarta HQ - Floor 2"),
        username: "sahat",
        email: "sahat@pt-db.local",
        firstName: "Sahat",
        lastName: null,
        employeeNumber: "EMP-DB-009",
        jobTitle: "Sales Executive",
      },
      {
        id: seedUuid("user:rafi"),
        entityId: entityIdByCode.get("DB")!,
        departmentId: deptIdByEntityAndCode.get("DB:IT"),
        positionId: seedUuid("pos:it_support"),
        locationId: locationIdByName.get("IT Storage Room A"),
        username: "rafi.pratama",
        email: "rafi.pratama@pt-db.local",
        firstName: "Rafi",
        lastName: "Pratama",
        employeeNumber: "EMP-DB-005",
        jobTitle: "IT Support Engineer",
      },
    ];
    await db.insert(users).values(userRows).onConflictDoNothing();

    const userIdByName = new Map<string, string>([
      ["Alex Pratama", seedUuid("user:alex")],
      ["Dina Kusuma", seedUuid("user:dina")],
      ["Bramasta", seedUuid("user:bramasta")],
      ["Sahat", seedUuid("user:sahat")],
      ["Rafi Pratama", seedUuid("user:rafi")],
    ]);

    await db
      .insert(userRoleAssignments)
      .values([
        {
          id: seedUuid("ura:alex:super_admin"),
          userId: seedUuid("user:alex"),
          roleId: seedUuid("role:super_admin"),
          entityId: entityIdByCode.get("GRPA")!,
          isRecursive: true,
        },
        {
          id: seedUuid("ura:dina:employee"),
          userId: seedUuid("user:dina"),
          roleId: seedUuid("role:employee"),
          entityId: entityIdByCode.get("DB")!,
          isRecursive: false,
        },
        {
          id: seedUuid("ura:rafi:tech"),
          userId: seedUuid("user:rafi"),
          roleId: seedUuid("role:it_technician"),
          entityId: entityIdByCode.get("DB")!,
          isRecursive: false,
        },
      ])
      .onConflictDoNothing();

    // 6. Master Data (Zero-Enum Lookups)
    const masterCategoryRows = [
      { id: seedUuid("mcat:it_asset"), code: "it_asset", name: "IT Assets" },
      { id: seedUuid("mcat:ga_asset"), code: "ga_asset", name: "General Affairs Assets" },
      { id: seedUuid("mcat:ticket"), code: "ticket", name: "Service Desk Tickets" },
      { id: seedUuid("mcat:consumable"), code: "consumable", name: "Consumables" },
      { id: seedUuid("mcat:renewal"), code: "renewal", name: "Renewals & Contracts" },
    ];
    await db.insert(masterCategories).values(masterCategoryRows).onConflictDoNothing();

    const statusRows = [
      {
        id: seedUuid("status:RTD"),
        entityId: entityIdByCode.get("GRPA")!,
        masterCategoryId: seedUuid("mcat:it_asset"),
        code: "RTD",
        name: "Ready to Deploy",
        icon: "check-circle-2",
        colorTone: "emerald",
        isInitial: true,
        isDeployable: true,
      },
      {
        id: seedUuid("status:DEPLOYED"),
        entityId: entityIdByCode.get("GRPA")!,
        masterCategoryId: seedUuid("mcat:it_asset"),
        code: "DEPLOYED",
        name: "Deployed",
        icon: "user-check",
        colorTone: "sky",
        isDeployed: true,
      },
      {
        id: seedUuid("status:REPAIR"),
        entityId: entityIdByCode.get("GRPA")!,
        masterCategoryId: seedUuid("mcat:it_asset"),
        code: "REPAIR",
        name: "In Repair",
        icon: "wrench",
        colorTone: "amber",
        isInRepair: true,
      },
      {
        id: seedUuid("status:BROKEN"),
        entityId: entityIdByCode.get("GRPA")!,
        masterCategoryId: seedUuid("mcat:it_asset"),
        code: "BROKEN",
        name: "Broken",
        icon: "alert-octagon",
        colorTone: "rose",
        isBroken: true,
      },
      {
        id: seedUuid("status:DISPOSED"),
        entityId: entityIdByCode.get("GRPA")!,
        masterCategoryId: seedUuid("mcat:it_asset"),
        code: "DISPOSED",
        name: "Disposed",
        icon: "archive",
        colorTone: "stone",
        isTerminal: true,
        showInNav: false,
      },
      {
        id: seedUuid("status:NEW"),
        entityId: entityIdByCode.get("GRPA")!,
        masterCategoryId: seedUuid("mcat:ticket"),
        code: "NEW",
        name: "New",
        icon: "sparkles",
        colorTone: "sky",
        isInitial: true,
      },
      {
        id: seedUuid("status:IN_PROGRESS"),
        entityId: entityIdByCode.get("GRPA")!,
        masterCategoryId: seedUuid("mcat:ticket"),
        code: "IN_PROGRESS",
        name: "In Progress",
        icon: "loader",
        colorTone: "purple",
      },
      {
        id: seedUuid("status:PENDING"),
        entityId: entityIdByCode.get("GRPA")!,
        masterCategoryId: seedUuid("mcat:ticket"),
        code: "PENDING",
        name: "Pending User",
        icon: "pause-circle",
        colorTone: "amber",
        isPaused: true,
      },
      {
        id: seedUuid("status:RESOLVED"),
        entityId: entityIdByCode.get("GRPA")!,
        masterCategoryId: seedUuid("mcat:ticket"),
        code: "RESOLVED",
        name: "Resolved",
        icon: "check-circle-2",
        colorTone: "emerald",
        isClosed: true,
      },
      {
        id: seedUuid("status:CLOSED"),
        entityId: entityIdByCode.get("GRPA")!,
        masterCategoryId: seedUuid("mcat:ticket"),
        code: "CLOSED",
        name: "Closed",
        icon: "lock",
        colorTone: "stone",
        isClosed: true,
        isTerminal: true,
      },
    ];
    await db.insert(statusLabels).values(statusRows).onConflictDoNothing();

    const statusIdByCode = new Map<string, string>(
      statusRows.map((s) => [s.code, s.id]),
    );

    await db
      .insert(priorities)
      .values([
        {
          id: seedUuid("prio:P1_CRIT"),
          entityId: entityIdByCode.get("GRPA")!,
          code: "P1_CRIT",
          name: "Critical",
          icon: "flame",
          colorTone: "rose",
          sortOrder: 1,
          defaultTtoMinutes: 15,
          defaultTtrMinutes: 240,
        },
        {
          id: seedUuid("prio:P2_HIGH"),
          entityId: entityIdByCode.get("GRPA")!,
          code: "P2_HIGH",
          name: "High",
          icon: "arrow-up",
          colorTone: "amber",
          sortOrder: 2,
          defaultTtoMinutes: 30,
          defaultTtrMinutes: 480,
        },
        {
          id: seedUuid("prio:P3_MED"),
          entityId: entityIdByCode.get("GRPA")!,
          code: "P3_MED",
          name: "Medium",
          icon: "minus",
          colorTone: "sky",
          sortOrder: 3,
          defaultTtoMinutes: 60,
          defaultTtrMinutes: 1440,
        },
        {
          id: seedUuid("prio:P4_LOW"),
          entityId: entityIdByCode.get("GRPA")!,
          code: "P4_LOW",
          name: "Low",
          icon: "arrow-down",
          colorTone: "stone",
          sortOrder: 4,
          defaultTtoMinutes: 120,
          defaultTtrMinutes: 2880,
        },
      ])
      .onConflictDoNothing();

    // Manufacturers & Suppliers
    const manufacturerNames = new Set<string>([
      "Lenovo",
      "Dell",
      "Acer",
      "ASUS",
      "Epson",
      "Logitech",
      "Kingston",
      "Samsung",
      "Microsoft",
      "Adobe",
      "Autodesk",
      "JetBrains",
      "CrowdStrike",
    ]);
    for (const a of MOCK_ASSETS) manufacturerNames.add(a.brand);
    for (const c of MOCK_CONSUMABLES) manufacturerNames.add(c.manufacturer);
    for (const cmp of MOCK_COMPONENTS) manufacturerNames.add(cmp.manufacturer);
    for (const lic of MOCK_LICENSES) manufacturerNames.add(lic.manufacturer);

    const manufacturerRows = Array.from(manufacturerNames).map((name) => ({
      id: seedUuid(`mfg:${name}`),
      name,
    }));
    await db.insert(manufacturers).values(manufacturerRows).onConflictDoNothing();

    const mfgIdByName = new Map<string, string>(
      manufacturerRows.map((m) => [m.name, m.id]),
    );

    const supplierNames = new Set<string>([
      "PT Bhinneka Mentari Dimensi",
      "PT Mastersystem Infotama",
    ]);
    for (const lic of MOCK_LICENSES) supplierNames.add(lic.supplier);
    const supplierRows = Array.from(supplierNames).map((name) => ({
      id: seedUuid(`sup:${name}`),
      entityId: entityIdByCode.get("GRPA")!,
      name,
      isRecursive: true,
    }));
    await db.insert(suppliers).values(supplierRows).onConflictDoNothing();

    const supplierIdByName = new Map<string, string>(
      supplierRows.map((s) => [s.name, s.id]),
    );

    // Categories
    const categoryEntries: Array<{ name: string; type: string }> = [];
    const seenCat = new Set<string>();
    const addCategory = (name: string, type: string) => {
      const k = `${type}:${name}`;
      if (!seenCat.has(k)) {
        seenCat.add(k);
        categoryEntries.push({ name, type });
      }
    };
    for (const a of MOCK_ASSETS) addCategory(a.category, "asset");
    for (const c of MOCK_CONSUMABLES) addCategory(c.category, "consumable");
    for (const cmp of MOCK_COMPONENTS) addCategory(cmp.category, "component");
    for (const lic of MOCK_LICENSES) addCategory(lic.category, "license");

    const categoryRows = categoryEntries.map((c) => ({
      id: seedUuid(`cat:${c.type}:${c.name}`),
      entityId: entityIdByCode.get("GRPA")!,
      code: deriveCategoryCode(c.name),
      name: c.name,
      categoryType: c.type,
      isRecursive: true,
    }));
    await db.insert(categories).values(categoryRows).onConflictDoNothing();

    const catIdByKey = new Map<string, string>(
      categoryEntries.map((c) => [
        `${c.type}:${c.name}`,
        seedUuid(`cat:${c.type}:${c.name}`),
      ]),
    );

    // Asset Definitions & Models
    const definitionRows = [
      { id: seedUuid("def:NB"), systemName: "notebook", code: "NB", label: "Notebook / Laptop", icon: "laptop" },
      { id: seedUuid("def:PC"), systemName: "desktop", code: "PC", label: "Desktop Workstation", icon: "monitor-speaker" },
      { id: seedUuid("def:MON"), systemName: "monitor", code: "MON", label: "Monitor Display", icon: "monitor" },
      { id: seedUuid("def:PRN"), systemName: "printer", code: "PRN", label: "Printer / Scanner", icon: "printer" },
      { id: seedUuid("def:KEY"), systemName: "keyboard", code: "KEY", label: "Keyboard / Input Unit", icon: "keyboard" },
    ];
    await db.insert(assetDefinitions).values(definitionRows).onConflictDoNothing();

    const defIdByCategory = new Map<string, string>([
      ["Notebook", seedUuid("def:NB")],
      ["Desktop", seedUuid("def:PC")],
      ["Monitor", seedUuid("def:MON")],
      ["Printer", seedUuid("def:PRN")],
      ["Keyboard", seedUuid("def:KEY")],
    ]);

    const modelRowsMap = new Map<string, typeof assetModels.$inferInsert>();
    for (const a of MOCK_ASSETS) {
      const modelKey = `${a.productCode}:${a.productName}`;
      if (!modelRowsMap.has(modelKey)) {
        modelRowsMap.set(modelKey, {
          id: seedUuid(`model:${modelKey}`),
          entityId: entityIdByCode.get("GRPA")!,
          definitionId: defIdByCategory.get(a.category) ?? seedUuid("def:NB"),
          manufacturerId: mfgIdByName.get(a.brand),
          categoryId: catIdByKey.get(`asset:${a.category}`),
          productCode: a.productCode,
          name: a.productName,
          eolMonths: 48,
          isRecursive: true,
        });
      }
    }
    await db
      .insert(assetModels)
      .values(Array.from(modelRowsMap.values()))
      .onConflictDoNothing();

    // Numbering Rules
    await db
      .insert(numberingRules)
      .values([
        {
          id: seedUuid("num:asset_tag"),
          entityId: entityIdByCode.get("GRPA")!,
          targetField: "asset_tag",
          pattern: "{ENTITY_CODE}/{PRODUCT_CODE}/{YYMMDD}/{SEQ:3}",
          resetScope: "per_day",
        },
        {
          id: seedUuid("num:device_name"),
          entityId: entityIdByCode.get("GRPA")!,
          targetField: "device_name",
          pattern: "{ENTITY_CODE}{PRODUCT_CODE}{DEPT_CODE}-{SEQ:3}",
          resetScope: "never",
        },
        {
          id: seedUuid("num:handover_number"),
          entityId: entityIdByCode.get("GRPA")!,
          targetField: "handover_number",
          pattern: "HANDOVER/{ENTITY_CODE}/{handover_TYPE_CODE}/{YYMM}/{SEQ:4}",
          resetScope: "per_month",
        },
        {
          id: seedUuid("num:consumable_sku"),
          entityId: entityIdByCode.get("GRPA")!,
          targetField: "consumable_sku",
          pattern: "{ENTITY_CODE}-CON-{CAT}-{SEQ:3}",
          resetScope: "never",
        },
        {
          id: seedUuid("num:component_code"),
          entityId: entityIdByCode.get("GRPA")!,
          targetField: "component_code",
          pattern: "{ENTITY_CODE}-CMP-{CAT}-{SEQ:3}",
          resetScope: "never",
        },
        {
          id: seedUuid("num:license_code"),
          entityId: entityIdByCode.get("GRPA")!,
          targetField: "license_code",
          pattern: "{ENTITY_CODE}-LIC-{CAT}-{SEQ:3}",
          resetScope: "never",
        },
      ])
      .onConflictDoNothing();

    // 7. Seed IT Assets
    const assetRows = MOCK_ASSETS.map((a) => {
      const assignedUserId = a.assignedUser
        ? (userIdByName.get(a.assignedUser) ?? null)
        : null;
      return {
        id: seedUuid(`asset:${a.id}`),
        entityId: entityIdByCode.get(a.entityCode)!,
        definitionId: defIdByCategory.get(a.category) ?? seedUuid("def:NB"),
        modelId: seedUuid(`model:${a.productCode}:${a.productName}`),
        statusId: statusIdByCode.get(a.status.code) ?? seedUuid("status:RTD"),
        departmentId: deptIdByEntityAndCode.get(`${a.entityCode}:${a.departmentCode}`),
        locationId: locationIdByName.get(a.locationName),
        assetTag: a.assetTag,
        deviceName: a.deviceName,
        name: a.productName,
        serial: a.serialNumber,
        assignedType: assignedUserId ? "user" : null,
        assignedId: assignedUserId,
        purchaseDate: a.purchaseDate,
        purchaseCost: String(a.purchaseCostIdr.toFixed(2)),
        warrantyMonths: 36,
        customValues: a.specs,
        notes: a.notes,
      };
    });
    await db.insert(assets).values(assetRows).onConflictDoNothing();

    const assetIdByMockId = new Map<string, string>(
      MOCK_ASSETS.map((a) => [a.id, seedUuid(`asset:${a.id}`)]),
    );

    // 8. Seed Consumables
    const consumableRows = MOCK_CONSUMABLES.map((c) => ({
      id: seedUuid(`consumable:${c.id}`),
      entityId: entityIdByCode.get(c.entityCode)!,
      categoryId: catIdByKey.get(`consumable:${c.category}`),
      manufacturerId: mfgIdByName.get(c.manufacturer),
      locationId: locationIdByName.get(c.locationName),
      code: c.sku,
      itemNo: c.itemCode,
      name: c.name,
      unit: c.unit,
      qtyAvailable: c.qtyAvailable,
      minAmt: c.minAmt,
      purchaseCost: String(c.unitCostIdr.toFixed(2)),
      requestable: c.requestable,
      notes: c.notes,
    }));
    await db.insert(consumables).values(consumableRows).onConflictDoNothing();

    // 9. Seed Components & Installations
    const componentRows = MOCK_COMPONENTS.map((cmp) => ({
      id: seedUuid(`component:${cmp.id}`),
      entityId: entityIdByCode.get(cmp.entityCode)!,
      categoryId: catIdByKey.get(`component:${cmp.category}`),
      manufacturerId: mfgIdByName.get(cmp.manufacturer),
      locationId: locationIdByName.get(cmp.locationName),
      partCode: cmp.partCode,
      name: cmp.name,
      serial: cmp.serialOrBatch,
      qtyTotal: cmp.qtyTotal,
      minAmt: cmp.minAmt,
      purchaseCost: String(cmp.purchaseCostIdr.toFixed(2)),
      purchaseDate: cmp.purchaseDate,
      notes: cmp.notes,
    }));
    await db.insert(components).values(componentRows).onConflictDoNothing();

    const installationRows = MOCK_COMPONENTS.flatMap((cmp) =>
      cmp.installations
        .filter((inst) => assetIdByMockId.has(inst.assetId))
        .map((inst) => ({
          id: seedUuid(`comp-inst:${cmp.id}:${inst.id}`),
          componentId: seedUuid(`component:${cmp.id}`),
          assetId: assetIdByMockId.get(inst.assetId)!,
          quantity: inst.quantity,
          installedBy: inst.installedBy,
          installedAt: inst.installedAt,
          notes: inst.notes,
        })),
    );
    if (installationRows.length > 0) {
      await db
        .insert(componentInstallations)
        .values(installationRows)
        .onConflictDoNothing();
    }

    // 10. Seed Licenses & Seats (encrypted product_key_enc)
    const licenseRows = MOCK_LICENSES.map((lic) => ({
      id: seedUuid(`license:${lic.id}`),
      entityId: entityIdByCode.get(lic.entityCode)!,
      categoryId: catIdByKey.get(`license:${lic.category}`),
      manufacturerId: mfgIdByName.get(lic.manufacturer),
      supplierId: supplierIdByName.get(lic.supplier),
      licenseCode: lic.licenseCode,
      name: lic.name,
      productKeyEnc: encryptSecret(lic.productKey),
      totalSeats: lic.totalSeats,
      licensedToName: lic.licensedToName,
      licensedToEmail: lic.licensedToEmail,
      purchaseDate: lic.purchaseDate,
      purchaseCost: String(lic.purchaseCostIdr.toFixed(2)),
      expirationDate: lic.expirationDate,
      maintained: lic.maintained,
      reassignable: lic.reassignable,
      notes: lic.notes,
    }));
    await db.insert(licenses).values(licenseRows).onConflictDoNothing();

    const seatRows = MOCK_LICENSES.flatMap((lic) =>
      lic.seats.map((seat) => {
        const assignedUserId =
          seat.assignedType === "user" && seat.assignedName
            ? (userIdByName.get(seat.assignedName) ?? null)
            : null;
        const assignedAssetId =
          seat.assignedType === "asset" && seat.assignedTargetId
            ? (assetIdByMockId.get(seat.assignedTargetId) ?? null)
            : null;

        return {
          id: seedUuid(`seat:${lic.id}:${seat.seatNumber}`),
          licenseId: seedUuid(`license:${lic.id}`),
          seatNumber: seat.seatNumber,
          assignedUserId,
          assignedAssetId: assignedUserId ? null : assignedAssetId,
          assignedAt: seat.assignedAt ? new Date(seat.assignedAt) : null,
          notes: seat.notes,
        };
      }),
    );
    if (seatRows.length > 0) {
      await db.insert(licenseSeats).values(seatRows).onConflictDoNothing();
    }

    // 11. Seed Unified handover Documents & Items
    const consumableIdByMockId = new Map<string, string>(
      MOCK_CONSUMABLES.map((c) => [c.id, seedUuid(`consumable:${c.id}`)]),
    );

    const handoverRows = MOCK_handover_DOCUMENTS.map((doc) => ({
      id: seedUuid(`handover:${doc.id}`),
      entityId: entityIdByCode.get(doc.entityCode)!,
      handoverNumber: doc.handoverNumber,
      handoverTypeCode: doc.docType,
      statusCode: doc.status.code,
      issuedById: userIdByName.get(doc.issuedByName) ?? null,
      receivedById: userIdByName.get(doc.receivedByName) ?? null,
      receivedByName: doc.receivedByName,
      departmentId:
        deptIdByEntityAndCode.get(`${doc.entityCode}:${doc.departmentCode}`) ??
        null,
      verificationToken: doc.verificationToken,
      signaturePayload: doc.signature
        ? (doc.signature as unknown as Record<string, unknown>)
        : null,
      signedAt: doc.signedAt ? new Date(doc.signedAt) : null,
      rejectedReason: doc.rejectionReason,
      notes: doc.notes,
    }));
    await db.insert(handoverDocuments).values(handoverRows).onConflictDoNothing();

    const handoverIdByMockId = new Map<string, string>(
      MOCK_handover_DOCUMENTS.map((b) => [b.id, seedUuid(`handover:${b.id}`)]),
    );

    const handoverItemRows = MOCK_handover_DOCUMENTS.flatMap((doc) =>
      doc.items.map((item) => ({
        id: seedUuid(`handover-item:${doc.id}:${item.id}`),
        handoverId: seedUuid(`handover:${doc.id}`),
        itemType: item.itemKind,
        assetId:
          item.itemKind === "asset"
            ? (assetIdByMockId.get(item.sourceId) ?? null)
            : null,
        consumableId:
          item.itemKind === "consumable"
            ? (consumableIdByMockId.get(item.sourceId) ?? null)
            : null,
        itemCode: item.primaryCode,
        itemName: item.name,
        quantity: item.qty,
        unit: item.unitLabel,
      })),
    );
    if (handoverItemRows.length > 0) {
      await db.insert(handoverItems).values(handoverItemRows).onConflictDoNothing();
    }

    // 12. Seed Service Desk Tickets & Activities
    const ticketRows = MOCK_SERVICE_TICKETS.map((t) => ({
      id: seedUuid(`ticket:${t.id}`),
      entityId: entityIdByCode.get(t.entityCode)!,
      ticketCode: t.ticketCode,
      ticketType: t.ticketType,
      subject: t.subject,
      description: t.description,
      categoryName: t.category,
      statusCode: t.status.code,
      priorityCode: t.priority.code,
      requesterId: userIdByName.get(t.requesterName) ?? null,
      requesterName: t.requesterName,
      assigneeId: t.assigneeName
        ? (userIdByName.get(t.assigneeName) ?? null)
        : null,
      assigneeName: t.assigneeName,
      assetId: t.linkedAssetId
        ? (assetIdByMockId.get(t.linkedAssetId) ?? null)
        : null,
      handoverId: t.linkedhandoverId
        ? (handoverIdByMockId.get(t.linkedhandoverId) ?? null)
        : null,
      pausedMinutes: t.totalPausedMinutes,
      createdAt: new Date(t.createdAtIso),
    }));
    await db.insert(tickets).values(ticketRows).onConflictDoNothing();

    const activityRows = MOCK_SERVICE_TICKETS.flatMap((t) =>
      t.activities.map((act) => ({
        id: seedUuid(`ticket-act:${t.id}:${act.id}`),
        ticketId: seedUuid(`ticket:${t.id}`),
        actorName: act.authorName,
        activityType: act.kind,
        isPrivate: act.isPrivate,
        body: act.body,
      })),
    );
    if (activityRows.length > 0) {
      await db.insert(ticketActivities).values(activityRows).onConflictDoNothing();
    }

    // 13. Seed Knowledge Base Articles
    const kbRows = MOCK_KB_ARTICLES.map((kb) => ({
      id: seedUuid(`kb:${kb.id}`),
      entityId: entityIdByCode.get(kb.entityCode)!,
      code: kb.code,
      title: kb.title,
      category: kb.category,
      audience: kb.audience,
      summary: kb.summary,
      steps: kb.steps,
      tags: kb.tags,
      helpfulCount: kb.helpfulCount,
      views: kb.views,
      authorName: kb.authorName,
      isPinned: kb.isPinned,
      isPublished: kb.isPublished,
    }));
    await db.insert(kbArticles).values(kbRows).onConflictDoNothing();

    // 14. Seed Stock Opname Sessions & Items
    const opnameRows = MOCK_STOCK_COUNTS.map((sc) => ({
      id: seedUuid(`opn:${sc.id}`),
      entityId: entityIdByCode.get(sc.entityCode)!,
      countNumber: sc.countNumber,
      title: sc.title,
      locationName: sc.locationName,
      scopeType: sc.scopeType,
      statusCode: sc.statusCode,
      auditorName: sc.auditorName,
      notes: sc.notes,
      startedAt: new Date(sc.startedAt.replace(" ", "T")),
      completedAt: sc.completedAt
        ? new Date(sc.completedAt.replace(" ", "T"))
        : null,
    }));
    await db.insert(stockCounts).values(opnameRows).onConflictDoNothing();

    const opnameItemRows = MOCK_STOCK_COUNTS.flatMap((sc) =>
      sc.items.map((item) => ({
        id: seedUuid(`opn-item:${sc.id}:${item.id}`),
        stockCountId: seedUuid(`opn:${sc.id}`),
        itemType: item.itemType,
        code: item.code,
        secondaryCode: item.secondaryCode,
        name: item.name,
        locationName: item.locationName,
        expectedQty: item.expectedQty,
        countedQty: item.countedQty,
        verifiedBy: item.verifiedBy,
        scannedAt: item.scannedAt
          ? new Date(item.scannedAt.replace(" ", "T"))
          : null,
        notes: item.notes,
      })),
    );
    if (opnameItemRows.length > 0) {
      await db
        .insert(stockCountItems)
        .values(opnameItemRows)
        .onConflictDoNothing();
    }

    // 15. Seed Better Auth Credential Accounts (dev password: DiastikaITSM#2026)
    const defaultPasswordHash = await hashPassword("DiastikaITSM#2026");
    const authSeedAccounts = [
      {
        id: seedUuid("auth-user:alex"),
        name: "Alex Pratama",
        email: "admin@group-a.local",
      },
      {
        id: seedUuid("auth-user:dina"),
        name: "Dina Kusuma",
        email: "dina.kusuma@pt-db.local",
      },
      {
        id: seedUuid("auth-user:rafi"),
        name: "Rafi Pratama",
        email: "rafi.pratama@pt-db.local",
      },
    ];

    await db
      .insert(authUser)
      .values(
        authSeedAccounts.map((acc) => ({
          id: acc.id,
          name: acc.name,
          email: acc.email,
          emailVerified: true,
        })),
      )
      .onConflictDoNothing();

    await db
      .insert(authAccount)
      .values(
        authSeedAccounts.map((acc) => ({
          id: seedUuid(`auth-account:${acc.email}`),
          accountId: acc.id,
          providerId: "credential",
          userId: acc.id,
          password: defaultPasswordHash,
        })),
      )
      .onConflictDoNothing();

    // 15b. Seed Depreciation Rules, Asset Kits & Asset Requests
    await db
      .insert(depreciationRules)
      .values([
        {
          id: seedUuid("dep:nb-36m"),
          name: "Corporate Laptops & Notebooks (36 Months)",
          months: 36,
          minimumValue: "500000.00",
          method: "straight_line",
        },
        {
          id: seedUuid("dep:pc-48m"),
          name: "Desktop Workstations & Monitors (48 Months)",
          months: 48,
          minimumValue: "250000.00",
          method: "straight_line",
        },
        {
          id: seedUuid("dep:prn-60m"),
          name: "Enterprise Printers & Office Equipment (60 Months)",
          months: 60,
          minimumValue: "500000.00",
          method: "straight_line",
        },
      ])
      .onConflictDoNothing();

    const kitRows = MOCK_ASSET_KITS.map((k) => ({
      id: seedUuid(`kit:${k.id}`),
      entityId: entityIdByCode.get(k.entityCode)!,
      isRecursive: k.isRecursive,
      code: k.code,
      name: k.name,
      description: k.description,
      items: k.items,
      isActive: k.isActive,
    }));
    await db.insert(assetKits).values(kitRows).onConflictDoNothing();

    const requestRows = MOCK_ASSET_REQUESTS.map((r) => ({
      id: seedUuid(`req:${r.id}`),
      entityId: entityIdByCode.get(r.entityCode)!,
      requestNumber: r.requestNumber,
      requestType: r.requestType,
      requesterId: userIdByName.get(r.requesterName) ?? null,
      requesterName: r.requesterName,
      requesterEmail: r.requesterEmail,
      consumableId:
        r.targetCode && consumableIdByMockId.has(r.targetCode.toLowerCase())
          ? (consumableIdByMockId.get(r.targetCode.toLowerCase()) ?? null)
          : null,
      itemName: r.itemName,
      quantity: r.quantity,
      reason: r.reason,
      statusCode: r.statusCode,
      reviewedByName: r.reviewedByName,
      reviewedAt: r.reviewedAt ? new Date(r.reviewedAt.replace(" ", "T")) : null,
      reviewNotes: r.reviewNotes,
    }));
    await db.insert(assetRequests).values(requestRows).onConflictDoNothing();

    // 16. Baseline Audit Ledger entry
    await db
      .insert(auditEvents)
      .values([
        {
          id: seedUuid("audit:baseline"),
          entityId: entityIdByCode.get("GRPA")!,
          actorUserId: seedUuid("user:alex"),
          source: "cli",
          actionType: "seed.initialized",
          itemType: "entity",
          itemId: entityIdByCode.get("GRPA")!,
          diffMeta: {
            assets: assetRows.length,
            consumables: consumableRows.length,
            components: componentRows.length,
            licenses: licenseRows.length,
          },
        },
      ])
      .onConflictDoNothing();

    console.log(
      `✓ Seed complete: ${entityRows.length} entities, ${userRows.length} users (+ ${authSeedAccounts.length} Better Auth accounts), ${assetRows.length} assets, ${consumableRows.length} consumables, ${componentRows.length} components, ${licenseRows.length} licenses, ${handoverRows.length} handovers, ${ticketRows.length} tickets, ${kbRows.length} KB articles, ${opnameRows.length} stock counts.`,
    );
  } finally {
    await pool.end();
  }
}

seed().catch((error) => {
  console.error("Database seed failed:", error);
  process.exit(1);
});
