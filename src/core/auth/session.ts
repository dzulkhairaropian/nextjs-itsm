import "server-only";

import { eq, inArray, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";

import { getBetterAuth, isAuthBackendConfigured } from "@/core/auth/auth";
import { type AppAbility, buildAbility } from "@/core/auth/ability";
import { type ActorContext, ForbiddenError } from "@/core/scope";
import { getDb } from "@/db";
import type { TenantEntityCode } from "@/lib/design-system";
import { type DemoAccountProfile, getDemoSession } from "@/modules/iam/demo-session";
import { INITIAL_IAM_DATASET } from "@/modules/iam/mock-iam";
import { roles, userRoleAssignments, users } from "@/modules/iam/schema";
import { entities } from "@/modules/org/schema";

export interface AuthenticatedActor extends ActorContext {
  email: string;
  name: string;
  roleSlug: string;
  roleLabel: string;
  homeEntityCode: string;
  homeEntityName: string;
  allowedEntityCodes: string[];
  ability: AppAbility;
  authSource: "better-auth" | "demo";
}

/**
 * Resolves a verified email into a scoped `AuthenticatedActor` from PostgreSQL.
 * Reads `entities` inside a scoped lookup transaction so `FORCE ROW LEVEL SECURITY`
 * never blocks initial authentication bootstrap before `ActorContext` is built.
 */
export async function resolveActorFromDatabase(
  email: string,
  fallbackName: string,
): Promise<AuthenticatedActor | null> {
  const db = getDb();
  const [domainUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, email.toLowerCase()))
    .limit(1);

  if (!domainUser || !domainUser.isActive || !domainUser.canLogin) {
    return null;
  }

  const roleRows = await db
    .select({
      entityId: userRoleAssignments.entityId,
      isRecursive: userRoleAssignments.isRecursive,
      roleSlug: roles.slug,
      roleName: roles.name,
      permissions: roles.permissions,
    })
    .from(userRoleAssignments)
    .innerJoin(roles, eq(userRoleAssignments.roleId, roles.id))
    .where(eq(userRoleAssignments.userId, domainUser.id));

  const entityIdsToFetch = Array.from(
    new Set([domainUser.entityId, ...roleRows.map((r) => r.entityId)]),
  );

  // Scoped transaction with `grpa` strictly to resolve entity metadata for this verified user.
  const entityRecords = await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT set_config('app.entity_path', 'grpa', true)`);
    return tx
      .select({
        id: entities.id,
        code: entities.code,
        name: entities.name,
        path: entities.path,
      })
      .from(entities)
      .where(inArray(entities.id, entityIdsToFetch));
  });

  const entityById = new Map(entityRecords.map((e) => [e.id, e]));
  const homeEntity = entityById.get(domainUser.entityId);

  const allowedEntityIds = new Set<string>([domainUser.entityId]);
  const allowedPaths = new Set<string>();
  const allowedEntityCodes = new Set<string>();
  const permissionSet = new Set<string>();
  let primaryRoleSlug = "employee";
  let primaryRoleLabel = "Employee";

  if (homeEntity?.code) {
    allowedEntityCodes.add(homeEntity.code);
  }

  for (const row of roleRows) {
    allowedEntityIds.add(row.entityId);
    const ent = entityById.get(row.entityId);
    if (ent?.path) {
      allowedPaths.add(ent.path);
    }
    if (ent?.code) {
      allowedEntityCodes.add(ent.code);
    }
    primaryRoleSlug = row.roleSlug;
    primaryRoleLabel = row.roleName;
    for (const perm of row.permissions) {
      permissionSet.add(perm);
    }
  }

  if (allowedPaths.size === 0 && homeEntity?.path) {
    allowedPaths.add(homeEntity.path);
  }

  // Recursive group assignment grants access to all subsidiary codes under Group A.
  if (allowedPaths.has("grpa")) {
    allowedEntityCodes.add("GRPA");
    allowedEntityCodes.add("DB");
    allowedEntityCodes.add("ABC");
    allowedEntityCodes.add("DEF");
  }

  const isSuperAdmin = primaryRoleSlug === "super_admin";
  const ability = buildAbility(permissionSet, {
    isSuperAdmin,
    allowedEntityCodes: isSuperAdmin
      ? undefined
      : Array.from(allowedEntityCodes).filter(
          (c): c is TenantEntityCode => c === "DB" || c === "ABC" || c === "DEF",
        ),
  });

  return {
    userId: domainUser.id,
    homeEntityId: domainUser.entityId,
    homeEntityCode: homeEntity?.code ?? "DB",
    homeEntityName: homeEntity?.name ?? "PT Daya Buana",
    allowedEntityIds,
    allowedEntityCodes: Array.from(allowedEntityCodes),
    allowedPaths: Array.from(allowedPaths),
    permissions: permissionSet,
    email: domainUser.email,
    name:
      [domainUser.firstName, domainUser.lastName].filter(Boolean).join(" ") ||
      fallbackName,
    roleSlug: primaryRoleSlug,
    roleLabel: primaryRoleLabel,
    ability,
    authSource: "better-auth",
  };
}

/**
 * Resolves the current authenticated actor via Better Auth (when DB is configured)
 * or falls back to the signed Demo Session in non-production preview mode.
 */
export async function getCurrentActor(): Promise<AuthenticatedActor | null> {
  if (isAuthBackendConfigured()) {
    const reqHeaders = await headers();
    try {
      const session = await getBetterAuth().api.getSession({
        headers: reqHeaders,
      });
      if (session?.user?.email) {
        const dbActor = await resolveActorFromDatabase(
          session.user.email,
          session.user.name,
        );
        if (dbActor) return dbActor;
      }
    } catch (error) {
      unstable_rethrow(error);
      // Fall through to demo session if Better Auth session check fails in local preview
    }
  }

  const demo = await getDemoSession();
  if (!demo) return null;

  const mockUser = INITIAL_IAM_DATASET.users.find(
    (u) => u.email.toLowerCase() === demo.email.toLowerCase(),
  );
  const roleSlug =
    mockUser?.roleSlug ?? (demo.role === "admin" ? "super_admin" : "employee");
  const roleRecord = INITIAL_IAM_DATASET.roles.find(
    (r) => r.slug === roleSlug,
  );
  const permissions = new Set(roleRecord?.permissions ?? []);

  return {
    userId: mockUser?.id ?? `demo-${demo.role}`,
    homeEntityId: demo.entityCode,
    homeEntityCode: demo.entityCode,
    homeEntityName: demo.entityName,
    allowedEntityIds: new Set(
      demo.role === "admin" ? ["GRPA", "DB", "ABC", "DEF"] : [demo.entityCode],
    ),
    allowedEntityCodes:
      demo.role === "admin" ? ["GRPA", "DB", "ABC", "DEF"] : [demo.entityCode],
    allowedPaths:
      demo.role === "admin"
        ? ["grpa"]
        : [`grpa.${demo.entityCode.toLowerCase()}`],
    permissions,
    email: demo.email,
    name: demo.name,
    roleSlug,
    roleLabel: roleRecord?.name ?? demo.roleLabel,
    ability: buildAbility(permissions, {
      isSuperAdmin: roleSlug === "super_admin",
    }),
    authSource: "demo",
  };
}

export async function requireActor(): Promise<AuthenticatedActor> {
  const actor = await getCurrentActor();
  if (!actor) {
    throw new ForbiddenError("Authentication is required.");
  }
  return actor;
}

export function actorToSessionProfile(
  actor: AuthenticatedActor,
): DemoAccountProfile {
  const isEndUser = actor.roleSlug === "employee";
  const landingPath = isEndUser
    ? "/portal"
    : actor.allowedPaths.includes("grpa")
      ? "/g/dashboard"
      : `/c/${actor.homeEntityCode === "GRPA" ? "DB" : actor.homeEntityCode}/dashboard`;

  return {
    role: isEndUser ? "user" : "admin",
    name: actor.name,
    email: actor.email,
    roleLabel: actor.roleLabel,
    entityCode: actor.homeEntityCode,
    entityName: actor.homeEntityName,
    landingPath,
  };
}
