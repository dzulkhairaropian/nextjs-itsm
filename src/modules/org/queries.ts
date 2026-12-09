import "server-only";

import { asc } from "drizzle-orm";
import { unstable_rethrow } from "next/navigation";
import { isAuthBackendConfigured } from "@/core/auth/auth";
import { getCurrentActor } from "@/core/auth/session";
import { type ActorContext, withDbContext } from "@/core/scope";
import { isGroupScopeCode, type TenantScopeOption } from "@/lib/design-system";
import { entities, locations } from "@/modules/org/schema";

const COMPANY_TONES: TenantScopeOption["tone"][] = [
  "sky",
  "emerald",
  "amber",
  "purple",
  "rose",
  "stone",
];

export interface TenantScopeData {
  group: TenantScopeOption;
  companies: TenantScopeOption[];
}

/**
 * Loads the tenant switcher options from the database `entities` table.
 * Returns null for demo sessions / when the auth backend is not configured,
 * so callers fall back to the static TENANT_ENTITIES list.
 */
export async function loadTenantScopeDataForCurrentActor(
  scopeCode: string,
): Promise<TenantScopeData | null> {
  if (!isAuthBackendConfigured()) return null;
  try {
    const actor = await getCurrentActor();
    if (!actor || actor.authSource !== "better-auth") return null;

    const activePath = isGroupScopeCode(scopeCode)
      ? "grpa"
      : `grpa.${scopeCode.trim().toLowerCase()}`;

    const permittedPath = actor.allowedPaths.some(
      (allowed) => activePath === allowed || activePath.startsWith(`${allowed}.`),
    )
      ? activePath
      : actor.allowedPaths[0];

    if (!permittedPath) return null;

    return await buildTenantScopeData(actor, permittedPath);
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}

export async function buildTenantScopeData(
  actor: ActorContext,
  activePath: string,
): Promise<TenantScopeData | null> {
  try {
    return await withDbContext(actor, activePath, async (tx) => {
      const [entityRows, locationRows] = await Promise.all([
        tx
          .select()
          .from(entities)
          .orderBy(asc(entities.level), asc(entities.code)),
        tx
          .select({ entityId: locations.entityId, city: locations.city })
          .from(locations),
      ]);

      const cityByEntityId = new Map<string, string>();
      for (const loc of locationRows) {
        if (loc.city && !cityByEntityId.has(loc.entityId)) {
          cityByEntityId.set(loc.entityId, loc.city);
        }
      }

      const groupRow = entityRows.find(
        (e) => e.entityKind === "group" || e.code === "GRPA",
      );

      const group: TenantScopeOption = {
        code: groupRow?.code ?? "GRPA",
        name: groupRow?.name ?? "Group A (All Companies)",
        shortName: groupRow?.name ?? "Group A",
        icon: "globe",
        tone: "purple",
        city: "",
      };

      const companies: TenantScopeOption[] = entityRows
        .filter(
          (e) => e.isActive && e.entityKind !== "group" && e.code !== "GRPA",
        )
        .map((e, idx) => ({
          code: e.code,
          name: e.name,
          shortName: e.name,
          icon: e.entityKind === "branch" ? "server" : "building-2",
          tone: COMPANY_TONES[idx % COMPANY_TONES.length],
          city: cityByEntityId.get(e.id) ?? "",
        }));

      return { group, companies };
    });
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}
