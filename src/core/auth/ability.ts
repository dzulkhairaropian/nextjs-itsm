import {
  AbilityBuilder,
  createMongoAbility,
  ForbiddenError as CaslForbiddenError,
  type MongoAbility,
  subject as caslSubject,
} from "@casl/ability";

export type AppSubject =
  | "assets"
  | "consumables"
  | "components"
  | "licenses"
  | "master"
  | "iam"
  | "portal"
  | "handover"
  | "tickets"
  | "all";

export type AppAction =
  | "read"
  | "write"
  | "issue"
  | "checkout"
  | "checkin"
  | "transfer"
  | "view_keys"
  | "manage"
  | "sign_own"
  | "create_own";

export interface ScopedResource {
  entityCode?: string;
}

export type AppAbility = MongoAbility<[AppAction, AppSubject | ScopedResource]>;

const VALID_SUBJECTS = new Set<AppSubject>([
  "assets",
  "consumables",
  "components",
  "licenses",
  "master",
  "iam",
  "portal",
  "handover",
  "tickets",
  "all",
]);

const VALID_ACTIONS = new Set<AppAction>([
  "read",
  "write",
  "issue",
  "checkout",
  "checkin",
  "transfer",
  "view_keys",
  "manage",
  "sign_own",
  "create_own",
]);

export function parsePermissionKey(
  permissionKey: string,
): { subject: AppSubject; action: AppAction } | null {
  const [rawSubject, rawAction] = permissionKey.trim().split(":");
  if (!rawSubject || !rawAction) return null;
  if (
    !VALID_SUBJECTS.has(rawSubject as AppSubject) ||
    !VALID_ACTIONS.has(rawAction as AppAction)
  ) {
    return null;
  }
  return {
    subject: rawSubject as AppSubject,
    action: rawAction as AppAction,
  };
}

export interface BuildAbilityOptions {
  allowedEntityCodes?: string[];
  isSuperAdmin?: boolean;
}

/**
 * Compiles a CASL `MongoAbility` from IAM permission strings (`"subject:action"`)
 * and optional tenant entity scope restrictions.
 */
export function buildAbility(
  permissions: Iterable<string>,
  options: BuildAbilityOptions = {},
): AppAbility {
  const { can, build } = new AbilityBuilder<AppAbility>(createMongoAbility);
  const allowedEntities = options.allowedEntityCodes?.filter(Boolean);
  const hasEntityScope = Boolean(allowedEntities && allowedEntities.length > 0);
  const condition = hasEntityScope
    ? { entityCode: { $in: allowedEntities } }
    : undefined;

  if (options.isSuperAdmin) {
    if (condition) {
      can("manage", "all", condition);
    } else {
      can("manage", "all");
    }
    return build();
  }

  for (const key of permissions) {
    const parsed = parsePermissionKey(key);
    if (!parsed) continue;
    if (condition) {
      can(parsed.action, parsed.subject, condition);
    } else {
      can(parsed.action, parsed.subject);
    }
  }

  return build();
}

export function canPermission(
  ability: AppAbility,
  permissionKey: string,
  entityCode?: string,
): boolean {
  const parsed = parsePermissionKey(permissionKey);
  if (!parsed) return false;
  if (entityCode) {
    return ability.can(
      parsed.action,
      caslSubject(parsed.subject, { entityCode }),
    );
  }
  return ability.can(parsed.action, parsed.subject);
}

export function assertPermission(
  ability: AppAbility,
  permissionKey: string,
  entityCode?: string,
): void {
  const parsed = parsePermissionKey(permissionKey);
  if (!parsed) {
    throw new Error(`Invalid permission key: ${permissionKey}`);
  }
  const target = entityCode
    ? caslSubject(parsed.subject, { entityCode })
    : parsed.subject;
  CaslForbiddenError.from(ability).throwUnlessCan(parsed.action, target);
}
