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
  children,
}: {
  sessionRole: "admin" | "user";
  sessionEmail?: string;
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
    matchedUser?.roleSlug ??
    (sessionRole === "admin" ? "super_admin" : "employee");

  const activeRole = useMemo(
    () =>
      iam.roles.find((r) => r.slug === effectiveRoleSlug) ??
      iam.roles[0] ?? {
        id: "fallback",
        slug: effectiveRoleSlug,
        name: effectiveRoleSlug,
        description: "",
        isSystem: true,
        permissions: [],
      },
    [effectiveRoleSlug, iam.roles],
  );

  const ability = useMemo(
    () => buildAbility(activeRole.permissions),
    [activeRole.permissions],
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
      roleName: activeRole.name,
      permissions: activeRole.permissions,
      availableRoles: iam.roles,
      previewRoleSlug,
      setPreviewRoleSlug,
      can,
    }),
    [ability, activeRole, can, iam.roles, previewRoleSlug],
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
