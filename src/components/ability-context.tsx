"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

import {
  type AppAbility,
  buildAbility,
  canPermission,
} from "@/core/auth/ability";
import { useIamDataset } from "@/modules/iam/iam-store";
import type { IamRoleRecord } from "@/modules/iam/mock-iam";

export interface AbilityContextValue {
  ability: AppAbility;
  roleSlug: string;
  roleName: string;
  permissions: string[];
  availableRoles: IamRoleRecord[];
  previewRoleSlug: string | null;
  setPreviewRoleSlug: (slug: string | null) => void;
  can: (permissionKey: string, entityCode?: string) => boolean;
}

const DEFAULT_ABILITY = buildAbility([], { isSuperAdmin: true });

const AbilityContext = createContext<AbilityContextValue>({
  ability: DEFAULT_ABILITY,
  roleSlug: "super_admin",
  roleName: "Group Super Admin",
  permissions: [],
  availableRoles: [],
  previewRoleSlug: null,
  setPreviewRoleSlug: () => {},
  can: () => true,
});

export function AbilityProvider({
  sessionRole,
  sessionEmail,
  actorPermissions,
  actorRoleSlug,
  actorRoleName,
  authSource = "demo",
  children,
}: {
  sessionRole: "admin" | "user";
  sessionEmail?: string;
  actorPermissions?: string[];
  actorRoleSlug?: string;
  actorRoleName?: string;
  authSource?: "better-auth" | "demo";
  children: React.ReactNode;
}) {
  const iam = useIamDataset();
  const [previewRoleSlug, setPreviewRoleSlug] = useState<string | null>(null);

  const matchedUser = useMemo(
    () =>
      sessionEmail
        ? iam.users.find(
            (u) => u.email.toLowerCase() === sessionEmail.toLowerCase(),
          )
        : undefined,
    [iam.users, sessionEmail],
  );

  const effectiveRoleSlug =
    previewRoleSlug ??
    (authSource === "better-auth" && actorRoleSlug ? actorRoleSlug : undefined) ??
    matchedUser?.roleSlug ??
    (sessionRole === "admin" ? "super_admin" : "employee");

  const activeRole = useMemo(
    () =>
      iam.roles.find((r) => r.slug === effectiveRoleSlug) ??
      iam.roles[0] ?? {
        id: "fallback",
        slug: effectiveRoleSlug,
        name: actorRoleName ?? effectiveRoleSlug,
        description: "",
        isSystem: true,
        permissions: actorPermissions ?? [],
      },
    [actorPermissions, actorRoleName, effectiveRoleSlug, iam.roles],
  );

  const resolvedPermissions = useMemo(() => {
    if (
      !previewRoleSlug &&
      authSource === "better-auth" &&
      actorPermissions &&
      actorPermissions.length > 0
    ) {
      return actorPermissions;
    }
    return activeRole.permissions;
  }, [activeRole.permissions, actorPermissions, authSource, previewRoleSlug]);

  const ability = useMemo(
    () =>
      buildAbility(resolvedPermissions, {
        isSuperAdmin: effectiveRoleSlug === "super_admin",
      }),
    [effectiveRoleSlug, resolvedPermissions],
  );

  const can = useCallback(
    (permissionKey: string, entityCode?: string) =>
      canPermission(ability, permissionKey, entityCode),
    [ability],
  );

  const value = useMemo<AbilityContextValue>(
    () => ({
      ability,
      roleSlug: activeRole.slug,
      roleName:
        !previewRoleSlug && authSource === "better-auth" && actorRoleName
          ? actorRoleName
          : activeRole.name,
      permissions: resolvedPermissions,
      availableRoles: iam.roles,
      previewRoleSlug,
      setPreviewRoleSlug,
      can,
    }),
    [
      ability,
      activeRole.name,
      activeRole.slug,
      actorRoleName,
      authSource,
      can,
      iam.roles,
      previewRoleSlug,
      resolvedPermissions,
    ],
  );

  return (
    <AbilityContext.Provider value={value}>{children}</AbilityContext.Provider>
  );
}

export function useAppAbility(): AbilityContextValue {
  return useContext(AbilityContext);
}

export function useCan(permissionKey: string, entityCode?: string): boolean {
  const { can } = useAppAbility();
  return can(permissionKey, entityCode);
}
