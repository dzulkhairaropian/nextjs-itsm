import "server-only";

import { sql } from "drizzle-orm";
import { getDb, type DbTransaction } from "@/db";

export interface ActorContext {
  userId: string;
  homeEntityId: string;
  allowedEntityIds: Set<string>;
  allowedPaths: string[];
  permissions: Set<string>;
}

export class ForbiddenError extends Error {
  constructor(message = "Access denied for the requested resource or scope.") {
    super(message);
    this.name = "ForbiddenError";
  }
}

export function assertAllowedEntity(
  actor: ActorContext,
  requestedEntityId: string,
): string {
  if (!actor.allowedEntityIds.has(requestedEntityId)) {
    throw new ForbiddenError("Entity is outside your authorized scope.");
  }
  return requestedEntityId;
}

export function assertAllowedPath(
  actor: ActorContext,
  requestedPath: string,
): string {
  const normalized = requestedPath.trim();
  const isAllowed =
    normalized.length > 0 &&
    actor.allowedPaths.some(
      (allowed) =>
        normalized === allowed || normalized.startsWith(`${allowed}.`),
    );

  if (!isAllowed) {
    throw new ForbiddenError("Entity hierarchy path is outside your scope.");
  }
  return normalized;
}

/**
 * Executes a Drizzle transaction scoped to a verified entity hierarchy path.
 * PostgreSQL RLS policies read `app.entity_path` and `app.user_id` via `current_setting(...)`
 * and fail closed when unset.
 */
export async function withDbContext<T>(
  actor: ActorContext,
  activePath: string,
  fn: (tx: DbTransaction) => Promise<T>,
): Promise<T> {
  const verifiedPath = assertAllowedPath(actor, activePath);
  const db = getDb();

  return db.transaction(async (tx) => {
    await tx.execute(
      sql`SELECT set_config('app.entity_path', ${verifiedPath}, true)`,
    );
    await tx.execute(
      sql`SELECT set_config('app.user_id', ${actor.userId}, true)`,
    );
    return fn(tx);
  });
}
