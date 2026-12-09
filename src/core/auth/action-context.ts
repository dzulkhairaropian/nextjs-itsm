import "server-only";

import { eq } from "drizzle-orm";
import { unstable_rethrow } from "next/navigation";
import { isAuthBackendConfigured } from "@/core/auth/auth";
import { type AuthenticatedActor, getCurrentActor } from "@/core/auth/session";
import type { DbTransaction } from "@/db";
import { isGroupScopeCode } from "@/lib/design-system";
import { entities } from "@/modules/org/schema";

export const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface WorkspaceWriteContext {
  actor: AuthenticatedActor;
  activePath: string;
}

/**
 * Resolve Better Auth actor & validated RLS ltree path for UI Server Actions.
 * Returns `null` when running in Demo Mode so client stores fall back cleanly.
 */
export async function resolveWorkspaceWriteContext(
  scopeCode?: string,
): Promise<WorkspaceWriteContext | null> {
  if (!isAuthBackendConfigured()) return null;
  const actor = await getCurrentActor();
  if (!actor || actor.authSource !== "better-auth") {
    return null;
  }

  const candidatePath = scopeCode
    ? isGroupScopeCode(scopeCode)
      ? "grpa"
      : `grpa.${scopeCode.trim().toLowerCase()}`
    : undefined;

  const activePath =
    (candidatePath &&
    actor.allowedPaths.some(
      (allowed) =>
        candidatePath === allowed || candidatePath.startsWith(`${allowed}.`),
    )
      ? candidatePath
      : actor.allowedPaths.find((p) => p === "grpa")) ?? actor.allowedPaths[0];

  if (!activePath) {
    throw new Error("No active entity path authorized for actor.");
  }

  return { actor, activePath };
}

/**
 * Resolve actor & scope path for Server Component DB hydrators, preserving
 * Next.js control-flow exceptions via `unstable_rethrow`.
 */
export async function resolveWorkspaceQueryContext(
  companyCode?: string,
): Promise<WorkspaceWriteContext | null> {
  if (!isAuthBackendConfigured()) return null;

  try {
    const actor = await getCurrentActor();
    if (!actor || actor.authSource !== "better-auth") {
      return null;
    }

    const candidatePath = companyCode
      ? isGroupScopeCode(companyCode)
        ? "grpa"
        : `grpa.${companyCode.trim().toLowerCase()}`
      : actor.allowedPaths[0];

    const activePath =
      (candidatePath &&
      actor.allowedPaths.some(
        (allowed) =>
          candidatePath === allowed || candidatePath.startsWith(`${allowed}.`),
      )
        ? candidatePath
        : actor.allowedPaths.find((p) => p === "grpa")) ?? actor.allowedPaths[0];

    if (!activePath) return null;
    return { actor, activePath };
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}

/**
 * Resolve an entity row inside an active RLS transaction by entity code or fallback.
 */
export async function resolveEntityRow(
  tx: DbTransaction,
  entityCode: string,
) {
  const normalized = isGroupScopeCode(entityCode)
    ? "DB"
    : entityCode.trim().toUpperCase();
  const [entityRow] = await tx
    .select()
    .from(entities)
    .where(eq(entities.code, normalized))
    .limit(1);
  if (!entityRow) {
    throw new Error(`Entity "${entityCode}" not found or outside scope.`);
  }
  return entityRow;
}

export function normalizeScopeEntityCode(
  code: string | null | undefined,
): "DB" | "ABC" | "DEF" {
  const upper = (code ?? "DB").toUpperCase();
  if (upper === "ABC") return "ABC";
  if (upper === "DEF") return "DEF";
  return "DB";
}
