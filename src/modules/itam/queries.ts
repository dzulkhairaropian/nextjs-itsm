import "server-only";

import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { unstable_rethrow } from "next/navigation";
import { isAuthBackendConfigured } from "@/core/auth/auth";
import { getCurrentActor } from "@/core/auth/session";
import { type ActorContext, withDbContext } from "@/core/scope";
import { isGroupScopeCode } from "@/lib/design-system";
import { handoverDocuments } from "@/modules/handover/schema";
import { users } from "@/modules/iam/schema";
import type {
  AssetComponentRecord,
  AssetCustodyRecord,
  AssetMaintenanceRecord,
  AssetRecord,
  AssetStatusDef,
  AssetTicketRecord,
  StatusTone,
} from "@/modules/itam/mock-assets";
import { assets } from "@/modules/itam/schema";
import {
  assetDefinitions,
  assetModels,
  categories,
  manufacturers,
  statusLabels,
} from "@/modules/master/schema";
import { departments, entities, locations } from "@/modules/org/schema";
import type { PublicAssetSummary } from "./public-asset-types";

export interface DbAssetSummary {
  id: string;
  entityId: string;
  entityCode: string;
  entityName: string;
  assetTag: string;
  deviceName: string | null;
  serial: string | null;
  name: string | null;
  productCode: string | null;
  modelName: string | null;
  manufacturerName: string | null;
  definitionCode: string;
  statusCode: string;
  statusName: string;
  statusTone: string;
  isDeployable: boolean;
  isDeployed: boolean;
  departmentCode: string | null;
  departmentName: string | null;
  locationName: string | null;
  assignedUserName: string | null;
  purchaseDate: string | null;
  purchaseCost: string | null;
}

export async function listAssetsFromDb(
  actor: ActorContext,
  activePath: string,
): Promise<DbAssetSummary[]> {
  return withDbContext(actor, activePath, async (tx) => {
    const rows = await tx
      .select({
        id: assets.id,
        entityId: assets.entityId,
        entityCode: entities.code,
        entityName: entities.name,
        assetTag: assets.assetTag,
        deviceName: assets.deviceName,
        serial: assets.serial,
        name: assets.name,
        productCode: assetModels.productCode,
        modelName: assetModels.name,
        manufacturerName: manufacturers.name,
        definitionCode: assetDefinitions.code,
        statusCode: statusLabels.code,
        statusName: statusLabels.name,
        statusTone: statusLabels.colorTone,
        isDeployable: statusLabels.isDeployable,
        isDeployed: statusLabels.isDeployed,
        departmentCode: departments.code,
        departmentName: departments.name,
        locationName: locations.name,
        assignedFirstName: users.firstName,
        assignedLastName: users.lastName,
        purchaseDate: assets.purchaseDate,
        purchaseCost: assets.purchaseCost,
      })
      .from(assets)
      .innerJoin(entities, eq(assets.entityId, entities.id))
      .innerJoin(assetDefinitions, eq(assets.definitionId, assetDefinitions.id))
      .innerJoin(statusLabels, eq(assets.statusId, statusLabels.id))
      .leftJoin(assetModels, eq(assets.modelId, assetModels.id))
      .leftJoin(manufacturers, eq(assetModels.manufacturerId, manufacturers.id))
      .leftJoin(departments, eq(assets.departmentId, departments.id))
      .leftJoin(locations, eq(assets.locationId, locations.id))
      .leftJoin(users, eq(assets.assignedId, users.id))
      .where(isNull(assets.deletedAt))
      .orderBy(desc(assets.createdAt));

    return rows.map((row) => ({
      id: row.id,
      entityId: row.entityId,
      entityCode: row.entityCode,
      entityName: row.entityName,
      assetTag: row.assetTag,
      deviceName: row.deviceName,
      serial: row.serial,
      name: row.name,
      productCode: row.productCode,
      modelName: row.modelName,
      manufacturerName: row.manufacturerName,
      definitionCode: row.definitionCode,
      statusCode: row.statusCode,
      statusName: row.statusName,
      statusTone: row.statusTone,
      isDeployable: row.isDeployable,
      isDeployed: row.isDeployed,
      departmentCode: row.departmentCode,
      departmentName: row.departmentName,
      locationName: row.locationName,
      assignedUserName: row.assignedFirstName
        ? [row.assignedFirstName, row.assignedLastName].filter(Boolean).join(" ")
        : null,
      purchaseDate: row.purchaseDate,
      purchaseCost: row.purchaseCost,
    }));
  });
}

function toAssetIdSlug(assetTag: string): string {
  return assetTag
    .trim()
    .toLowerCase()
    .replaceAll("/", "-")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function mapCategory(raw?: string | null): AssetRecord["category"] {
  if (raw === "Desktop" || raw === "Printer" || raw === "Monitor") return raw;
  return "Notebook";
}

function mapStatusCode(raw: string): AssetStatusDef["code"] {
  switch (raw) {
    case "RTD":
    case "DEPLOYED":
    case "REPAIR":
    case "BROKEN":
    case "DISPOSED":
    case "LOANER":
    case "DRAFT":
    case "FOR_SALE":
      return raw;
    default:
      return "RTD";
  }
}

function mapTone(raw: string): StatusTone {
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

export async function listFullAssetRecordsFromDb(
  actor: ActorContext,
  activePath: string,
): Promise<AssetRecord[]> {
  return withDbContext(actor, activePath, async (tx) => {
    const rows = await tx
      .select({
        id: assets.id,
        entityCode: entities.code,
        entityName: entities.name,
        assetTag: assets.assetTag,
        deviceName: assets.deviceName,
        serial: assets.serial,
        name: assets.name,
        productCode: assetModels.productCode,
        modelName: assetModels.name,
        manufacturerName: manufacturers.name,
        categoryName: categories.name,
        definitionCode: assetDefinitions.code,
        statusCode: statusLabels.code,
        statusLabel: statusLabels.name,
        statusTone: statusLabels.colorTone,
        isDeployable: statusLabels.isDeployable,
        isDeployed: statusLabels.isDeployed,
        isInRepair: statusLabels.isInRepair,
        isBroken: statusLabels.isBroken,
        isTerminal: statusLabels.isTerminal,
        departmentCode: departments.code,
        departmentName: departments.name,
        locationName: locations.name,
        assignedFirstName: users.firstName,
        assignedLastName: users.lastName,
        assignedEmail: users.email,
        purchaseDate: assets.purchaseDate,
        purchaseCost: assets.purchaseCost,
        warrantyMonths: assets.warrantyMonths,
        lastAuditAt: assets.lastAuditAt,
        customValues: assets.customValues,
        notes: assets.notes,
      })
      .from(assets)
      .innerJoin(entities, eq(assets.entityId, entities.id))
      .innerJoin(assetDefinitions, eq(assets.definitionId, assetDefinitions.id))
      .innerJoin(statusLabels, eq(assets.statusId, statusLabels.id))
      .leftJoin(assetModels, eq(assets.modelId, assetModels.id))
      .leftJoin(manufacturers, eq(assetModels.manufacturerId, manufacturers.id))
      .leftJoin(categories, eq(assetModels.categoryId, categories.id))
      .leftJoin(departments, eq(assets.departmentId, departments.id))
      .leftJoin(locations, eq(assets.locationId, locations.id))
      .leftJoin(users, eq(assets.assignedId, users.id))
      .where(isNull(assets.deletedAt))
      .orderBy(desc(assets.createdAt));

    const assetIds = rows.map((r) => r.id);
    const custodyMap = new Map<string, AssetCustodyRecord[]>();
    const maintenanceMap = new Map<string, AssetMaintenanceRecord[]>();
    const ticketMap = new Map<string, AssetTicketRecord[]>();
    const componentMap = new Map<string, AssetComponentRecord[]>();
    const expectedReturnMap = new Map<string, string>();

    if (assetIds.length > 0) {
      const { handoverItems, custodyTransactions } = await import(
        "@/modules/handover/schema"
      );
      const { tickets } = await import("@/modules/itsm/schema");
      const { componentInstallations, components } = await import(
        "@/modules/components/schema"
      );

      const custodyRows = await tx
        .select({
          id: custodyTransactions.id,
          assetId: custodyTransactions.assetId,
          eventType: custodyTransactions.eventType,
          handoverNumber: handoverDocuments.handoverNumber,
          actorName: custodyTransactions.actorName,
          targetName: custodyTransactions.targetName,
          occurredAt: custodyTransactions.occurredAt,
          notes: custodyTransactions.notes,
        })
        .from(custodyTransactions)
        .leftJoin(handoverDocuments, eq(custodyTransactions.handoverId, handoverDocuments.id))
        .where(inArray(custodyTransactions.assetId, assetIds))
        .orderBy(desc(custodyTransactions.occurredAt));

      for (const c of custodyRows) {
        if (!c.assetId) continue;
        if (c.eventType === "Maintenance") {
          const list = maintenanceMap.get(c.assetId) ?? [];
          let parsed: {
            type?: string;
            vendor?: string;
            costIdr?: number;
            date?: string;
            summary?: string;
          } = {};
          try {
            if (c.notes?.startsWith("{")) {
              parsed = JSON.parse(c.notes) as typeof parsed;
            }
          } catch {
            parsed = {};
          }
          list.push({
            id: c.id,
            type: parsed.type ?? "Corrective Repair",
            vendor: parsed.vendor ?? c.targetName,
            costIdr: Number(parsed.costIdr ?? 0) || 0,
            date: parsed.date ?? c.occurredAt.toISOString().slice(0, 10),
            summary: parsed.summary ?? c.notes ?? "",
          });
          maintenanceMap.set(c.assetId, list);
          continue;
        }
        const list = custodyMap.get(c.assetId) ?? [];
        const evtType =
          c.eventType === "Return" ||
          c.eventType === "Transfer" ||
          c.eventType === "Audit"
            ? c.eventType
            : "Handover";
        list.push({
          id: c.id,
          eventType: evtType,
          handoverNumber: c.handoverNumber ?? null,
          actor: c.actorName,
          target: c.targetName,
          date: c.occurredAt.toISOString().slice(0, 16).replace("T", " "),
          notes: c.notes ?? "",
        });
        custodyMap.set(c.assetId, list);
      }

      const linkedTicketRows = await tx
        .select({
          assetId: tickets.assetId,
          ticketCode: tickets.ticketCode,
          subject: tickets.subject,
          priorityCode: tickets.priorityCode,
          statusCode: tickets.statusCode,
          updatedAt: tickets.updatedAt,
        })
        .from(tickets)
        .where(inArray(tickets.assetId, assetIds))
        .orderBy(desc(tickets.updatedAt));

      for (const t of linkedTicketRows) {
        if (!t.assetId) continue;
        const list = ticketMap.get(t.assetId) ?? [];
        const priority =
          t.priorityCode === "P1_CRIT"
            ? "Critical"
            : t.priorityCode === "P2_HIGH"
              ? "High"
              : t.priorityCode === "P4_LOW"
                ? "Low"
                : "Medium";
        list.push({
          code: t.ticketCode,
          subject: t.subject,
          priority,
          status: t.statusCode,
          updatedAt: t.updatedAt.toISOString().slice(0, 10),
        });
        ticketMap.set(t.assetId, list);
      }

      const compInstRows = await tx
        .select({
          assetId: componentInstallations.assetId,
          partCode: components.partCode,
          name: components.name,
          categoryName: categories.name,
          installedAt: componentInstallations.installedAt,
        })
        .from(componentInstallations)
        .innerJoin(components, eq(componentInstallations.componentId, components.id))
        .leftJoin(categories, eq(components.categoryId, categories.id))
        .where(
          and(
            inArray(componentInstallations.assetId, assetIds),
            isNull(componentInstallations.detachedAt),
          ),
        );

      for (const ci of compInstRows) {
        const list = componentMap.get(ci.assetId) ?? [];
        list.push({
          code: ci.partCode,
          name: ci.name,
          category: ci.categoryName ?? "Component",
          installedAt: ci.installedAt,
        });
        componentMap.set(ci.assetId, list);
      }

      const handoverLoanRows = await tx
        .select({
          assetId: handoverItems.assetId,
          expectedReturnDate: handoverDocuments.expectedReturnDate,
        })
        .from(handoverItems)
        .innerJoin(handoverDocuments, eq(handoverItems.handoverId, handoverDocuments.id))
        .where(inArray(handoverItems.assetId, assetIds))
        .orderBy(desc(handoverDocuments.createdAt));

      for (const bl of handoverLoanRows) {
        if (bl.assetId && bl.expectedReturnDate && !expectedReturnMap.has(bl.assetId)) {
          expectedReturnMap.set(bl.assetId, bl.expectedReturnDate);
        }
      }
    }

    return rows.map((row) => {
      const pDate = row.purchaseDate ?? "2026-01-01";
      const warrantyDate = new Date(pDate);
      warrantyDate.setMonth(
        warrantyDate.getMonth() + (row.warrantyMonths ?? 36),
      );
      const warrantyUntil = Number.isNaN(warrantyDate.getTime())
        ? "2029-01-01"
        : warrantyDate.toISOString().slice(0, 10);

      const specsObj = (row.customValues ?? {}) as Record<string, unknown>;
      const assignedUser = row.assignedFirstName
        ? [row.assignedFirstName, row.assignedLastName].filter(Boolean).join(" ")
        : null;

      return {
        id: toAssetIdSlug(row.assetTag),
        assetTag: row.assetTag,
        deviceName: row.deviceName ?? row.assetTag,
        serialNumber: row.serial ?? "-",
        entityCode:
          row.entityCode === "ABC" || row.entityCode === "DEF"
            ? row.entityCode
            : "DB",
        entityName: row.entityName,
        productCode: row.productCode ?? row.definitionCode,
        productName: row.modelName ?? row.name ?? row.assetTag,
        category: mapCategory(row.categoryName),
        brand: row.manufacturerName ?? "Lenovo",
        departmentCode: row.departmentCode ?? "IT",
        departmentName: row.departmentName ?? "Information Technology",
        locationName: row.locationName ?? "IT Storage Room A",
        assignedUser,
        assignedEmail: row.assignedEmail ?? null,
        expectedReturnDate: expectedReturnMap.get(row.id) ?? null,
        notes: row.notes ?? null,
        status: {
          code: mapStatusCode(row.statusCode),
          label: row.statusLabel,
          tone: mapTone(row.statusTone),
          isDeployable: row.isDeployable,
          isDeployed: row.isDeployed,
          isInRepair: row.isInRepair,
          isBroken: row.isBroken,
          isTerminal: row.isTerminal,
        },
        purchaseDate: pDate,
        purchaseCostIdr: Number(row.purchaseCost ?? 0) || 0,
        warrantyUntil,
        lastAuditAt: row.lastAuditAt
          ? row.lastAuditAt.toISOString().slice(0, 10)
          : pDate,
        specs: {
          processor: String(specsObj.processor ?? "-"),
          memory: String(specsObj.memory ?? "-"),
          storage: String(specsObj.storage ?? "-"),
          os: String(specsObj.os ?? "-"),
        },
        custodyHistory: custodyMap.get(row.id) ?? [],
        maintenanceHistory: maintenanceMap.get(row.id) ?? [],
        installedComponents: componentMap.get(row.id) ?? [],
        linkedTickets: ticketMap.get(row.id) ?? [],
        auditTrail: [],
      };
    });
  });
}

export async function loadWorkspaceAssetsForCurrentActor(
  scopeCode: string,
): Promise<AssetRecord[] | null> {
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
    return await listFullAssetRecordsFromDb(actor, permittedPath);
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}

export async function getAssetByIdFromDb(
  actor: ActorContext,
  activePath: string,
  assetId: string,
) {
  return withDbContext(actor, activePath, async (tx) => {
    const [row] = await tx
      .select()
      .from(assets)
      .where(and(eq(assets.id, assetId), isNull(assets.deletedAt)))
      .limit(1);
    return row ?? null;
  });
}

const PUBLIC_ASSET_CONTEXT: ActorContext = {
  userId: "00000000-0000-0000-0000-000000000000",
  homeEntityId: "00000000-0000-0000-0000-000000000000",
  allowedEntityIds: new Set<string>(),
  allowedPaths: ["grpa"],
  permissions: new Set<string>(),
};

const ASSET_UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getPublicAssetSummaryFromDb(
  entityCode: string,
  assetRef: string,
): Promise<PublicAssetSummary | null> {
  const normalizedEntityCode = entityCode.trim().toUpperCase();
  const ref = assetRef.trim();
  if (
    !isAuthBackendConfigured() ||
    !/^[A-Z0-9_-]{1,20}$/.test(normalizedEntityCode) ||
    !ref ||
    ref.length > 200
  ) {
    return null;
  }

  try {
    return await withDbContext(PUBLIC_ASSET_CONTEXT, "grpa", async (tx) => {
      const [row] = await tx
        .select({
          assetTag: assets.assetTag,
          serial: assets.serial,
          entityCode: entities.code,
          entityName: entities.name,
          modelName: assetModels.name,
          manufacturerName: manufacturers.name,
          categoryName: categories.name,
          statusName: statusLabels.name,
        })
        .from(assets)
        .innerJoin(entities, eq(assets.entityId, entities.id))
        .innerJoin(
          assetDefinitions,
          eq(assets.definitionId, assetDefinitions.id),
        )
        .innerJoin(statusLabels, eq(assets.statusId, statusLabels.id))
        .leftJoin(assetModels, eq(assets.modelId, assetModels.id))
        .leftJoin(
          manufacturers,
          eq(assetModels.manufacturerId, manufacturers.id),
        )
        .leftJoin(categories, eq(assetModels.categoryId, categories.id))
        .where(
          and(
            eq(entities.code, normalizedEntityCode),
            isNull(assets.deletedAt),
            ASSET_UUID_REGEX.test(ref)
              ? eq(assets.id, ref)
              : eq(assets.assetTag, ref),
          ),
        )
        .limit(1);

      if (!row) return null;
      return {
        entityCode: row.entityCode,
        entityName: row.entityName,
        assetTag: row.assetTag,
        modelName:
          [row.manufacturerName, row.modelName].filter(Boolean).join(" ") ||
          "Unspecified model",
        categoryName: row.categoryName ?? "Uncategorized",
        statusName: row.statusName,
        maskedSerial: row.serial
          ? `••••${row.serial.slice(-4)}`
          : null,
      };
    });
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}
