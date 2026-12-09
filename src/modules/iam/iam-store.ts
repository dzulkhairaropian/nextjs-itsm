"use client";

import { useSyncExternalStore } from "react";
import { EMPTY_IAM_DATASET, type IamDataset } from "./mock-iam";

export const IAM_STORAGE_KEY = "itsm_iam_data_v2";

const LISTENERS = new Set<() => void>();
let cachedIam: IamDataset = EMPTY_IAM_DATASET;
let hydrated = false;

function readIamStorage(): IamDataset {
  if (typeof window === "undefined") return EMPTY_IAM_DATASET;
  try {
    const raw = window.localStorage.getItem(IAM_STORAGE_KEY);
    if (!raw) {
      cachedIam = EMPTY_IAM_DATASET;
      return cachedIam;
    }
    const parsed = JSON.parse(raw) as Partial<IamDataset>;
    cachedIam = {
      users: parsed.users ?? EMPTY_IAM_DATASET.users,
      roles: parsed.roles ?? EMPTY_IAM_DATASET.roles,
      groups: parsed.groups ?? EMPTY_IAM_DATASET.groups,
    };
    return cachedIam;
  } catch {
    cachedIam = EMPTY_IAM_DATASET;
    return cachedIam;
  }
}

function writeIamStorage(next: IamDataset) {
  cachedIam = next;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(IAM_STORAGE_KEY, JSON.stringify(next));
  }
  LISTENERS.forEach((l) => l());
}

function subscribe(listener: () => void) {
  LISTENERS.add(listener);
  return () => {
    LISTENERS.delete(listener);
  };
}

function getSnapshot(): IamDataset {
  if (!hydrated && typeof window !== "undefined") {
    hydrated = true;
    cachedIam = readIamStorage();
  }
  return cachedIam;
}

function getServerSnapshot(): IamDataset {
  return EMPTY_IAM_DATASET;
}

export function useIamDataset(): IamDataset {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function hydrateIamFromServer(serverDataset: IamDataset) {
  const nextJson = JSON.stringify(serverDataset);
  if (hydrated && JSON.stringify(cachedIam) === nextJson) {
    return;
  }
  hydrated = true;
  writeIamStorage(serverDataset);
}

export function updateIamCollection<K extends keyof IamDataset>(
  key: K,
  updater: (current: IamDataset[K]) => IamDataset[K],
) {
  const current = getSnapshot();
  writeIamStorage({
    ...current,
    [key]: updater(current[key]),
  });
}

export function toggleRolePermissionInStore(roleId: string, permissionKey: string) {
  updateIamCollection("roles", (roles) =>
    roles.map((role) => {
      if (role.id !== roleId) return role;
      const exists = role.permissions.includes(permissionKey);
      return {
        ...role,
        permissions: exists
          ? role.permissions.filter((p) => p !== permissionKey)
          : [...role.permissions, permissionKey],
      };
    }),
  );
}

export function resetIamStore() {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(IAM_STORAGE_KEY);
  }
  hydrated = true;
  writeIamStorage(EMPTY_IAM_DATASET);
}
