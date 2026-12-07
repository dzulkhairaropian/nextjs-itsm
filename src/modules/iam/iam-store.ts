"use client";

import { useSyncExternalStore } from "react";
import { INITIAL_IAM_DATASET, type IamDataset } from "./mock-iam";

export const IAM_STORAGE_KEY = "itsm_iam_data_v1";

const LISTENERS = new Set<() => void>();
let cachedIam: IamDataset = INITIAL_IAM_DATASET;
let hydrated = false;

function readIamStorage(): IamDataset {
  if (typeof window === "undefined") return INITIAL_IAM_DATASET;
  try {
    const raw = window.localStorage.getItem(IAM_STORAGE_KEY);
    if (!raw) {
      cachedIam = INITIAL_IAM_DATASET;
      return cachedIam;
    }
    const parsed = JSON.parse(raw) as Partial<IamDataset>;
    cachedIam = {
      users: parsed.users ?? INITIAL_IAM_DATASET.users,
      roles: parsed.roles ?? INITIAL_IAM_DATASET.roles,
      groups: parsed.groups ?? INITIAL_IAM_DATASET.groups,
    };
    return cachedIam;
  } catch {
    cachedIam = INITIAL_IAM_DATASET;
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
  return INITIAL_IAM_DATASET;
}

export function useIamDataset(): IamDataset {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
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
  writeIamStorage(INITIAL_IAM_DATASET);
}
