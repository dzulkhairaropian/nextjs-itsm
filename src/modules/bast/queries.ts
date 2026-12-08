import "server-only";

import { desc, eq, ilike, inArray, or } from "drizzle-orm";
import { unstable_rethrow } from "next/navigation";
import { isAuthBackendConfigured } from "@/core/auth/auth";
import { type AuthenticatedActor, getCurrentActor } from "@/core/auth/session";
import { type ActorContext, withDbContext } from "@/core/scope";
import { isGroupScopeCode } from "@/lib/design-system";
import {
  BAST_DOC_TYPE_META,
  BAST_STATUS_MAP,
  type BastDocTypeCode,
  type BastDocumentRecord,
  type BastSignaturePayload,
  type BastStatusCode,
  type BastStatusDef,
  maskRecipientInitials,
} from "@/modules/bast/mock-bast";
import { bastDocuments, bastItems } from "@/modules/bast/schema";
import { users } from "@/modules/iam/schema";
import { assets } from "@/modules/itam/schema";
import { departments, entities } from "@/modules/org/schema";

function mapDbEntityCode(code: string | null | undefined): "DB" | "ABC" | "DEF" {
  const upper = code?.toUpperCase();
  if (upper === "ABC" || upper === "DEF") return upper;
  return "DB";
}

function mapDbDocType(code: string | null | undefined): BastDocTypeCode {
  switch (code?.toUpperCase()) {
    case "LN":
      return "LN";
    case "RT":
      return "RT";
    case "TR":
    case "TRF":
      return "TR";
    default:
      return "HO";
  }
}

function mapDbStatus(code: string | null | undefined) {
  const upper = (code?.toUpperCase() ?? "PENDING_SIG") as BastStatusCode;
  return BAST_STATUS_MAP[upper] ?? BAST_STATUS_MAP.PENDING_SIG;
}

export async function listFullBastRecordsFromDb(
  actor: AuthenticatedActor,
  activePath: string,
): Promise<BastDocumentRecord[]> {
  return withDbContext(actor, activePath, async (tx) => {
    const docQuery = tx
      .select()
      .from(bastDocuments)
      .where(
        actor.roleSlug === "employee"
          ? eq(bastDocuments.receivedById, actor.userId)
          : undefined,
      )
      .orderBy(desc(bastDocuments.createdAt));

    const docs = await docQuery;
    if (docs.length === 0) return [];

    const docIds = docs.map((d) => d.id);
    const entityIds = Array.from(new Set(docs.map((d) => d.entityId)));
    const deptIds = Array.from(
      new Set(docs.map((d) => d.departmentId).filter((v): v is string => Boolean(v))),
    );
    const userIds = Array.from(
      new Set(
        docs
          .flatMap((d) => [d.issuedById, d.receivedById])
          .filter((v): v is string => Boolean(v)),
      ),
    );

    const [itemRows, entityRows, deptRows, userRows] = await Promise.all([
      tx.select().from(bastItems).where(inArray(bastItems.bastId, docIds)),
      tx.select().from(entities).where(inArray(entities.id, entityIds)),
      deptIds.length > 0
        ? tx.select().from(departments).where(inArray(departments.id, deptIds))
        : Promise.resolve([]),
      userIds.length > 0
        ? tx.select().from(users).where(inArray(users.id, userIds))
        : Promise.resolve([]),
    ]);

    const assetIds = Array.from(
      new Set(
        itemRows
          .map((item) => item.assetId)
          .filter((v): v is string => Boolean(v)),
      ),
    );
    const assetRows =
      assetIds.length > 0
        ? await tx
            .select({
              id: assets.id,
              deviceName: assets.deviceName,
              serial: assets.serial,
            })
            .from(assets)
            .where(inArray(assets.id, assetIds))
        : [];

    const entityById = new Map(entityRows.map((e) => [e.id, e]));
    const deptById = new Map(deptRows.map((d) => [d.id, d]));
    const userById = new Map(userRows.map((u) => [u.id, u]));
    const assetById = new Map(assetRows.map((a) => [a.id, a]));

    const itemsByBastId = new Map<string, typeof itemRows>();
    for (const item of itemRows) {
      const list = itemsByBastId.get(item.bastId) ?? [];
      list.push(item);
      itemsByBastId.set(item.bastId, list);
    }

    return docs.map((doc) => {
      const entity = entityById.get(doc.entityId);
      const dept = doc.departmentId ? deptById.get(doc.departmentId) : undefined;
      const issuer = doc.issuedById ? userById.get(doc.issuedById) : undefined;
      const recipient = doc.receivedById
        ? userById.get(doc.receivedById)
        : undefined;

      const rawSig = doc.signaturePayload as Partial<BastSignaturePayload> | null;
      const signature: BastSignaturePayload | null = rawSig
        ? {
            strokes: Array.isArray(rawSig.strokes) ? rawSig.strokes : [],
            pngDataUrl:
              typeof rawSig.pngDataUrl === "string" ? rawSig.pngDataUrl : null,
            signedAt:
              typeof rawSig.signedAt === "string"
                ? rawSig.signedAt
                : (doc.signedAt?.toISOString() ?? ""),
            signerName:
              typeof rawSig.signerName === "string"
                ? rawSig.signerName
                : doc.receivedByName,
            signerEmail:
              typeof rawSig.signerEmail === "string"
                ? rawSig.signerEmail
                : (recipient?.email ?? ""),
          }
        : null;

      const docItems = itemsByBastId.get(doc.id) ?? [];

      return {
        id: doc.id,
        bastNumber: doc.bastNumber,
        verificationToken: doc.verificationToken,
        docType: mapDbDocType(doc.bastTypeCode),
        status: mapDbStatus(doc.statusCode),
        entityCode: mapDbEntityCode(entity?.code),
        entityName: entity?.name ?? "PT Daya Buana",
        departmentCode: dept?.code ?? "IT",
        departmentName: dept?.name ?? "IT Operations",
        locationName: entity?.address ?? "Enterprise Hub",
        issuedByName: issuer
          ? [issuer.firstName, issuer.lastName].filter(Boolean).join(" ")
          : "IT Administrator",
        issuedByEmail: issuer?.email ?? "admin@group-a.local",
        receivedByName: doc.receivedByName,
        receivedByEmail: recipient?.email ?? "",
        receivedByEmpNo: recipient?.employeeNumber ?? "EMP",
        supervisorName: null,
        issuedAt: doc.createdAt.toISOString().slice(0, 10),
        expectedReturnDate: null,
        signedAt: doc.signedAt ? doc.signedAt.toISOString().slice(0, 10) : null,
        rejectedAt:
          doc.statusCode === "REJECTED"
            ? doc.createdAt.toISOString().slice(0, 10)
            : null,
        voidedAt:
          doc.statusCode === "VOID"
            ? doc.createdAt.toISOString().slice(0, 10)
            : null,
        rolledBackAt:
          doc.statusCode === "REJECTED" || doc.statusCode === "VOID"
            ? doc.createdAt.toISOString().slice(0, 10)
            : null,
        rejectionReason: doc.rejectedReason ?? null,
        signature,
        notes: doc.notes ?? "",
        items: docItems.map((item) => {
          const linkedAsset = item.assetId
            ? assetById.get(item.assetId)
            : undefined;
          return {
            id: item.id,
            itemKind: item.itemType === "consumable" ? "consumable" : "asset",
            sourceId: item.assetId ?? item.consumableId ?? item.id,
            primaryCode: item.itemCode,
            secondaryCode: linkedAsset?.deviceName ?? null,
            name: item.itemName,
            serialOrUnit:
              linkedAsset?.serial ??
              item.conditionNote ??
              `${item.quantity} ${item.unit}`,
            qty: item.quantity,
            unitLabel: `${item.quantity} ${item.unit}`,
          };
        }),
      };
    });
  });
}

export async function loadWorkspaceBastsForCurrentActor(
  scopeCode?: string,
): Promise<BastDocumentRecord[] | null> {
  if (!isAuthBackendConfigured()) return null;
  try {
    const actor = await getCurrentActor();
    if (!actor || actor.authSource !== "better-auth") {
      return null;
    }

    const effectiveScope = scopeCode ?? actor.homeEntityCode;
    const activePath = isGroupScopeCode(effectiveScope)
      ? "grpa"
      : `grpa.${effectiveScope.trim().toLowerCase()}`;

    const permittedPath = actor.allowedPaths.some(
      (allowed) => activePath === allowed || activePath.startsWith(`${allowed}.`),
    )
      ? activePath
      : actor.allowedPaths[0];

    if (!permittedPath) return null;
    return await listFullBastRecordsFromDb(actor, permittedPath);
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}

export interface PublicBastVerificationSummary {
  bastNumber: string;
  entityCode: "DB" | "ABC" | "DEF";
  entityName: string;
  docTypeLabel: string;
  status: BastStatusDef;
  issuedAt: string;
  signedAt: string | null;
  itemCount: number;
  recipientInitials: string;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PUBLIC_VERIFY_CONTEXT: ActorContext = {
  userId: "00000000-0000-0000-0000-000000000000",
  homeEntityId: "00000000-0000-0000-0000-000000000000",
  allowedEntityIds: new Set<string>(),
  allowedPaths: ["grpa"],
  permissions: new Set<string>(),
};

export async function getPublicBastVerificationFromDb(
  token: string,
): Promise<PublicBastVerificationSummary | null> {
  if (!isAuthBackendConfigured()) return null;
  const trimmed = decodeURIComponent(token).trim();
  if (!trimmed) return null;

  try {
    return await withDbContext(PUBLIC_VERIFY_CONTEXT, "grpa", async (tx) => {
      const [doc] = await tx
        .select({
          id: bastDocuments.id,
          bastNumber: bastDocuments.bastNumber,
          bastTypeCode: bastDocuments.bastTypeCode,
          statusCode: bastDocuments.statusCode,
          entityId: bastDocuments.entityId,
          receivedByName: bastDocuments.receivedByName,
          createdAt: bastDocuments.createdAt,
          signedAt: bastDocuments.signedAt,
        })
        .from(bastDocuments)
        .where(
          or(
            ilike(bastDocuments.verificationToken, trimmed),
            UUID_REGEX.test(trimmed)
              ? eq(bastDocuments.id, trimmed)
              : eq(bastDocuments.bastNumber, trimmed),
          ),
        )
        .limit(1);

      if (!doc) return null;

      const [entityRow, itemRows] = await Promise.all([
        tx
          .select({ code: entities.code, name: entities.name })
          .from(entities)
          .where(eq(entities.id, doc.entityId))
          .limit(1)
          .then((rows) => rows[0]),
        tx
          .select({ quantity: bastItems.quantity })
          .from(bastItems)
          .where(eq(bastItems.bastId, doc.id)),
      ]);

      const docType = mapDbDocType(doc.bastTypeCode);

      return {
        bastNumber: doc.bastNumber,
        entityCode: mapDbEntityCode(entityRow?.code),
        entityName: entityRow?.name ?? "PT Daya Buana",
        docTypeLabel: BAST_DOC_TYPE_META[docType].label,
        status: mapDbStatus(doc.statusCode),
        issuedAt: doc.createdAt.toISOString().slice(0, 10),
        signedAt: doc.signedAt ? doc.signedAt.toISOString().slice(0, 10) : null,
        itemCount: itemRows.reduce((sum, item) => sum + item.quantity, 0),
        recipientInitials: maskRecipientInitials(doc.receivedByName),
      };
    });
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}
