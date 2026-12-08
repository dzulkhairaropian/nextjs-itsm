import "server-only";

import { asc, eq } from "drizzle-orm";
import { unstable_rethrow } from "next/navigation";
import { isAuthBackendConfigured } from "@/core/auth/auth";
import { getCurrentActor } from "@/core/auth/session";
import { type ActorContext, withDbContext } from "@/core/scope";
import { isGroupScopeCode } from "@/lib/design-system";
import type { StatusTone } from "@/modules/itam/mock-assets";
import { users } from "@/modules/iam/schema";
import {
  deriveCategoryCode,
  type MasterDataset,
} from "@/modules/master/mock-master";
import {
  assetDefinitions,
  assetModels,
  categories,
  customFields,
  customFieldsets,
  depreciationRules,
  manufacturers,
  masterCategories,
  numberingRules,
  numberingSequences,
  priorities,
  statusLabels,
  suppliers,
} from "@/modules/master/schema";
import {
  departments,
  entities,
  locations,
  positions,
} from "@/modules/org/schema";

export async function getMasterLookupsFromDb(
  actor: ActorContext,
  activePath: string,
) {
  return withDbContext(actor, activePath, async (tx) => {
    const [
      entityList,
      locationList,
      departmentList,
      statusList,
      priorityList,
      definitionList,
      modelList,
      ruleList,
      userList,
    ] = await Promise.all([
      tx.select().from(entities).orderBy(asc(entities.level), asc(entities.code)),
      tx.select().from(locations).orderBy(asc(locations.name)),
      tx.select().from(departments).orderBy(asc(departments.code)),
      tx.select().from(statusLabels).orderBy(asc(statusLabels.code)),
      tx.select().from(priorities).orderBy(asc(priorities.sortOrder)),
      tx.select().from(assetDefinitions).orderBy(asc(assetDefinitions.code)),
      tx.select().from(assetModels).orderBy(asc(assetModels.name)),
      tx.select().from(numberingRules).where(eq(numberingRules.isActive, true)),
      tx.select().from(users).where(eq(users.isActive, true)),
    ]);

    return {
      entities: entityList,
      locations: locationList,
      departments: departmentList,
      statusLabels: statusList,
      priorities: priorityList,
      assetDefinitions: definitionList,
      assetModels: modelList,
      numberingRules: ruleList,
      users: userList,
    };
  });
}

function normalizeTone(raw: string | null | undefined): StatusTone {
  switch (raw) {
    case "emerald":
    case "sky":
    case "amber":
    case "rose":
    case "purple":
    case "stone":
      return raw;
    default:
      return "stone";
  }
}

function toScopeEntityCode(
  code: string | null | undefined,
): "GRPA" | "DB" | "ABC" | "DEF" {
  switch (code?.toUpperCase()) {
    case "DB":
    case "ABC":
    case "DEF":
    case "GRPA":
      return code.toUpperCase() as "GRPA" | "DB" | "ABC" | "DEF";
    default:
      return "GRPA";
  }
}

export async function loadMasterDatasetForCurrentActor(
  scopeCode: string,
): Promise<MasterDataset | null> {
  if (!isAuthBackendConfigured()) return null;
  try {
    const actor = await getCurrentActor();
    if (!actor || actor.authSource !== "better-auth") {
      return null;
    }

    const activePath = isGroupScopeCode(scopeCode)
      ? "grpa"
      : `grpa.${scopeCode.trim().toLowerCase()}`;

    const permittedPath = actor.allowedPaths.some(
      (allowed) => activePath === allowed || activePath.startsWith(`${allowed}.`),
    )
      ? activePath
      : actor.allowedPaths[0];

    if (!permittedPath) return null;

    return await withDbContext(actor, permittedPath, async (tx) => {
      const [
        entityRows,
        locationRows,
        departmentRows,
        positionRows,
        definitionRows,
        modelRows,
        categoryRows,
        brandRows,
        supplierRows,
        statusRows,
        masterCatRows,
        priorityRows,
        ruleRows,
        seqRows,
        deprRows,
        fieldsetRows,
        fieldRows,
      ] = await Promise.all([
        tx.select().from(entities).orderBy(asc(entities.level), asc(entities.code)),
        tx.select().from(locations).orderBy(asc(locations.name)),
        tx.select().from(departments).orderBy(asc(departments.code)),
        tx.select().from(positions).orderBy(asc(positions.name)),
        tx.select().from(assetDefinitions).orderBy(asc(assetDefinitions.code)),
        tx.select().from(assetModels).orderBy(asc(assetModels.name)),
        tx.select().from(categories).orderBy(asc(categories.name)),
        tx.select().from(manufacturers).orderBy(asc(manufacturers.name)),
        tx.select().from(suppliers).orderBy(asc(suppliers.name)),
        tx.select().from(statusLabels).orderBy(asc(statusLabels.code)),
        tx.select().from(masterCategories),
        tx.select().from(priorities).orderBy(asc(priorities.sortOrder)),
        tx.select().from(numberingRules).orderBy(asc(numberingRules.targetField)),
        tx.select().from(numberingSequences),
        tx.select().from(depreciationRules).orderBy(asc(depreciationRules.months)),
        tx.select().from(customFieldsets).orderBy(asc(customFieldsets.name)),
        tx.select().from(customFields).orderBy(asc(customFields.displayOrder)),
      ]);

      const entityById = new Map(entityRows.map((e) => [e.id, e]));
      const locById = new Map(locationRows.map((l) => [l.id, l]));
      const defById = new Map(definitionRows.map((d) => [d.id, d]));
      const brandById = new Map(brandRows.map((b) => [b.id, b]));
      const catById = new Map(categoryRows.map((c) => [c.id, c]));
      const masterCatById = new Map(masterCatRows.map((m) => [m.id, m.code]));

      return {
        entities: entityRows.map((e) => ({
          id: e.id,
          code: e.code,
          name: e.name,
          entityKind:
            e.entityKind === "group" || e.entityKind === "branch"
              ? e.entityKind
              : "company",
          parentCode: e.parentId ? (entityById.get(e.parentId)?.code ?? null) : null,
          path: e.path,
          email: e.email ?? "",
          address: e.address ?? "",
          isActive: e.isActive,
        })),
        locations: locationRows.map((l) => ({
          id: l.id,
          code: l.code ?? l.name.slice(0, 12).toUpperCase(),
          name: l.name,
          entityCode: toScopeEntityCode(entityById.get(l.entityId)?.code),
          path: l.path,
          city: l.city ?? "-",
          isRecursive: l.isRecursive,
        })),
        departments: departmentRows.map((d) => {
          const code = toScopeEntityCode(entityById.get(d.entityId)?.code);
          return {
            id: d.id,
            code: d.code,
            name: d.name,
            entityCode: code === "GRPA" ? "DB" : code,
            locationName: d.locationId
              ? (locById.get(d.locationId)?.name ?? "HQ")
              : "HQ",
            managerName: "-",
          };
        }),
        positions: positionRows.map((p) => ({
          id: p.id,
          name: p.name,
          entityCode: toScopeEntityCode(
            p.entityId ? entityById.get(p.entityId)?.code : "GRPA",
          ),
          isRecursive: p.isRecursive,
        })),
        assetDefinitions: definitionRows.map((d) => ({
          id: d.id,
          code: d.code,
          systemName: d.systemName,
          label: d.label,
          icon: d.icon ?? "laptop",
          checkoutable: Boolean(d.capacities?.checkoutable ?? true),
          auditable: Boolean(d.capacities?.auditable ?? true),
          itsmLinkable: Boolean(d.capacities?.itsm_linkable ?? true),
          isActive: d.isActive,
        })),
        productModels: modelRows.map((m) => ({
          id: m.id,
          productCode: m.productCode,
          name: m.name,
          definitionCode: defById.get(m.definitionId)?.code ?? "LTP",
          brand: m.manufacturerId
            ? (brandById.get(m.manufacturerId)?.name ?? "Generic")
            : "Generic",
          category: m.categoryId
            ? (catById.get(m.categoryId)?.name ?? "Hardware")
            : "Hardware",
          eolMonths: m.eolMonths ?? 48,
          requestable: m.requestable,
        })),
        categories: categoryRows.map((c) => ({
          id: c.id,
          code: c.code || deriveCategoryCode(c.name),
          name: c.name,
          categoryType:
            c.categoryType === "consumable" ||
            c.categoryType === "component" ||
            c.categoryType === "license" ||
            c.categoryType === "ticket"
              ? c.categoryType
              : "asset",
          requireAcceptance: c.requireAcceptance,
          checkinEmail: c.checkinEmail,
        })),
        brands: brandRows.map((b) => ({
          id: b.id,
          name: b.name,
          supportUrl: b.supportUrl ?? "",
          supportEmail: b.supportEmail ?? "",
        })),
        vendors: supplierRows.map((v) => ({
          id: v.id,
          name: v.name,
          contactName: v.contactName ?? "-",
          email: v.email ?? "",
          phone: v.phone ?? "",
          entityScope: v.isRecursive
            ? "GRPA (Shared)"
            : (entityById.get(v.entityId)?.code ?? "DB"),
        })),
        statusLabels: statusRows.map((s) => ({
          id: s.id,
          domain:
            s.masterCategoryId && masterCatById.get(s.masterCategoryId) === "TICKET"
              ? "ticket"
              : "it_asset",
          code: s.code,
          name: s.name,
          icon: s.icon,
          colorTone: normalizeTone(s.colorTone),
          isInitial: s.isInitial,
          isDeployable: s.isDeployable,
          isDeployed: s.isDeployed,
          isInRepair: s.isInRepair,
          isBroken: s.isBroken,
          isPaused: s.isPaused,
          isClosed: s.isClosed,
          isTerminal: s.isTerminal,
        })),
        priorities: priorityRows.map((p) => ({
          id: p.id,
          code: p.code,
          name: p.name,
          icon: p.icon,
          colorTone: normalizeTone(p.colorTone),
          sortOrder: p.sortOrder,
          defaultTtoMinutes: p.defaultTtoMinutes,
          defaultTtrMinutes: p.defaultTtrMinutes,
          isActive: p.isActive,
        })),
        numberingRules: ruleRows.map((r) => {
          const maxSeq = seqRows
            .filter((s) => s.ruleId === r.id)
            .reduce((acc, s) => Math.max(acc, s.lastSeq), 0);
          return {
            id: r.id,
            targetField: r.targetField,
            label: r.targetField.replace(/_/g, " ").toUpperCase(),
            pattern: r.pattern,
            resetScope:
              r.resetScope === "per_month" ||
              r.resetScope === "per_year" ||
              r.resetScope === "never"
                ? r.resetScope
                : "per_day",
            entityScope: toScopeEntityCode(entityById.get(r.entityId)?.code),
            nextSeq: maxSeq + 1,
            isActive: r.isActive,
          };
        }),
        depreciationRules: deprRows.map((d) => ({
          id: d.id,
          name: d.name,
          months: d.months,
          method:
            d.method === "declining_balance"
              ? "declining_balance"
              : "straight_line",
          minimumValueIdr: Number(d.minimumValue ?? 0) || 0,
        })),
        customFieldsets: fieldsetRows.map((fs) => ({
          id: fs.id,
          name: fs.name,
          description: fs.description ?? "",
          fields: fieldRows
            .filter((f) => f.fieldsetId === fs.id)
            .map((f) => ({
              key: f.fieldKey,
              label: f.label,
              type: f.fieldType,
              required: f.isRequired,
            })),
        })),
      };
    });
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}
