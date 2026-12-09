"use client";

import { useSyncExternalStore } from "react";
import {
  MOCK_KB_ARTICLES,
  type KbArticleRecord,
  type KbAudience,
  type KbCategory,
} from "./mock-kb";

export const KB_STORAGE_KEY = "itsm_kb_articles_v1";

const LISTENERS = new Set<() => void>();
let cachedArticles: KbArticleRecord[] = MOCK_KB_ARTICLES;
let hasHydrated = false;

function readStorage(): KbArticleRecord[] {
  if (typeof window === "undefined") return MOCK_KB_ARTICLES;
  try {
    const raw = window.localStorage.getItem(KB_STORAGE_KEY);
    if (!raw) {
      cachedArticles = MOCK_KB_ARTICLES;
      return cachedArticles;
    }
    const parsed = JSON.parse(raw) as KbArticleRecord[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      cachedArticles = MOCK_KB_ARTICLES;
      return cachedArticles;
    }
    cachedArticles = parsed;
    return cachedArticles;
  } catch {
    cachedArticles = MOCK_KB_ARTICLES;
    return cachedArticles;
  }
}

function writeStorage(next: KbArticleRecord[]) {
  cachedArticles = next;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(KB_STORAGE_KEY, JSON.stringify(next));
  }
  LISTENERS.forEach((l) => l());
}

function subscribe(listener: () => void) {
  LISTENERS.add(listener);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === KB_STORAGE_KEY) {
      hasHydrated = false;
      cachedArticles = readStorage();
      LISTENERS.forEach((cb) => cb());
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    LISTENERS.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function getSnapshot(): KbArticleRecord[] {
  if (!hasHydrated && typeof window !== "undefined") {
    hasHydrated = true;
    cachedArticles = readStorage();
  }
  return cachedArticles;
}

function getServerSnapshot(): KbArticleRecord[] {
  return MOCK_KB_ARTICLES;
}

export function useKbArticles(): KbArticleRecord[] {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function hydrateKbArticlesFromServer(
  serverItems: KbArticleRecord[],
): void {
  if (hasHydrated && JSON.stringify(cachedArticles) === JSON.stringify(serverItems)) {
    return;
  }
  hasHydrated = true;
  writeStorage(serverItems);
}

export function getNextKbCode(existing: KbArticleRecord[]): string {
  const seq = existing.length + 1;
  return `KB-IT-${String(seq).padStart(3, "0")}`;
}

export function createKbArticleInStore(input: {
  title: string;
  category: KbCategory;
  audience: KbAudience;
  entityCode: "GRPA" | "DB" | "ABC" | "DEF";
  summary: string;
  steps: string[];
  tags: string[];
  authorName: string;
  isPinned: boolean;
  isPublished: boolean;
}): KbArticleRecord {
  const current = getSnapshot();
  const created: KbArticleRecord = {
    id: `kb-${Date.now()}`,
    code: getNextKbCode(current),
    title: input.title.trim(),
    category: input.category,
    audience: input.audience,
    entityCode: input.entityCode,
    summary: input.summary.trim(),
    steps: input.steps.filter((s) => s.trim().length > 0),
    tags: input.tags.filter((t) => t.trim().length > 0),
    helpfulCount: 0,
    views: 1,
    updatedAt: new Date().toISOString().slice(0, 10),
    authorName: input.authorName,
    isPinned: input.isPinned,
    isPublished: input.isPublished,
  };
  writeStorage([created, ...current]);
  return created;
}

export function updateKbArticleInStore(
  id: string,
  patch: Partial<Omit<KbArticleRecord, "id" | "code">>,
): KbArticleRecord | null {
  const current = getSnapshot();
  let updatedRecord: KbArticleRecord | null = null;
  const next = current.map((row) => {
    if (row.id !== id) return row;
    updatedRecord = {
      ...row,
      ...patch,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    return updatedRecord;
  });
  if (updatedRecord) {
    writeStorage(next);
  }
  return updatedRecord;
}

export function markKbArticleHelpfulInStore(id: string) {
  const current = getSnapshot();
  writeStorage(
    current.map((row) =>
      row.id === id ? { ...row, helpfulCount: row.helpfulCount + 1 } : row,
    ),
  );
}

export function deleteKbArticleInStore(id: string) {
  const current = getSnapshot();
  writeStorage(current.filter((row) => row.id !== id));
}

export function resetKbStore() {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(KB_STORAGE_KEY);
  }
  hasHydrated = true;
  writeStorage(MOCK_KB_ARTICLES);
}
