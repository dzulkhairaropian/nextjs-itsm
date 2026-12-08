import "server-only";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";

import { getBetterAuth, isAuthBackendConfigured } from "@/core/auth/auth";
import { type AppAbility, buildAbility } from "@/core/auth/ability";
import { type ActorContext, ForbiddenError } from "@/core/scope";
import { getDb } from "@/db";
import { getDemoSession } from "@/modules/iam/demo-session";
import { roles, userRoleAssignments, users } from "@/modules/iam/schema";
import { INITIAL_IAM_DATASET } from "@/modules/iam/mock-iam";
import { entities } from "@/modules/org/schema";

export interface AuthenticatedActor extends ActorContext {
  email: string;
  name: string;
  roleSlug: string;
  ability: AppAbility;
  authSource: "better-auth" | "demo";
}

async function resolveActorFromDatabase(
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

  const assignments = await db
    .select({
      entityId: entities.id,
      entityPath: entities.path,
      roleSlug: roles.slug,
      permissions: roles.permissions,
    })
    .from(userRoleAssignments)
    .innerJoin(entities, eq(userRoleAssignments.entityId, entities.id))
    .innerJoin(roles, eq(userRoleAssignments.roleId, roles.id))
    .where(eq(userRoleAssignments.userId, domainUser.id));

  const allowedEntityIds = new Set<string>([domainUser.entityId]);
  const allowedPaths = new Set<string>();
  const permissionSet = new Set<string>();
  let primaryRoleSlug = "employee";

  for (const row of assignments) {
    allowedEntityIds.add(row.entityId);
    if (row.entityPath) {
      allowedPaths.add(row.entityPath);
    }
    primaryRoleSlug = row.roleSlug;
    for (const perm of row.permissions) {
      permissionSet.add(perm);
    }
  }

  if (allowedPaths.size === 0) {
    const [homeEntity] = await db
      .select({ path: entities.path })
      .from(entities)
      .where(eq(entities.id, domainUser.entityId))
      .limit(1);
    if (homeEntity?.path) {
      allowedPaths.add(homeEntity.path);
    }
  }

  const ability = buildAbility(permissionSet, {
    isSuperAdmin: primaryRoleSlug === "super_admin",
  });

  return {
    userId: domainUser.id,
    homeEntityId: domainUser.entityId,
    allowedEntityIds,
    allowedPaths: Array.from(allowedPaths),
    permissions: permissionSet,
    email: domainUser.email,
    name:
      [domainUser.firstName, domainUser.lastName].filter(Boolean).join(" ") ||
      fallbackName,
    roleSlug: primaryRoleSlug,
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
    try {
      const reqHeaders = await headers();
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
    } catch {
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
    allowedEntityIds: new Set(
      demo.role === "admin" ? ["GRPA", "DB", "ABC", "DEF"] : [demo.entityCode],
    ),
    allowedPaths: demo.role === "admin" ? ["grpa"] : [`grpa.${demo.entityCode.toLowerCase()}`],
    permissions,
    email: demo.email,
    name: demo.name,
    roleSlug,
    ability: buildAbility(permissions),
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
