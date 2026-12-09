"use client";

import { useSyncExternalStore } from "react";

export type CustomCalendarColor =
  | "blue"
  | "emerald"
  | "amber"
  | "rose"
  | "purple"
  | "teal";

export interface CustomCalendarEventRecord {
  id: string;
  title: string;
  date: string;
  endDate?: string | null;
  color: CustomCalendarColor;
  entityCode: "GRPA" | "DB" | "ABC" | "DEF";
  description: string;
  createdBy: string;
}

const STORAGE_KEY = "itsm_custom_calendar_events_v1";
const listeners = new Set<() => void>();
let cachedJson: string | null = null;
let cachedEvents: CustomCalendarEventRecord[] = [];
const EMPTY_SERVER: CustomCalendarEventRecord[] = [];

function notify() {
  for (const fn of listeners) fn();
}

function readSnapshot(): CustomCalendarEventRecord[] {
  if (typeof window === "undefined") return EMPTY_SERVER;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedJson) return cachedEvents;
    if (!raw) {
      cachedJson = null;
      cachedEvents = [];
      return cachedEvents;
    }
    const parsed = JSON.parse(raw) as CustomCalendarEventRecord[];
    if (Array.isArray(parsed)) {
      cachedJson = raw;
      cachedEvents = parsed;
      return cachedEvents;
    }
  } catch {
    // ignore
  }
  return [];
}

function writeSnapshot(next: CustomCalendarEventRecord[]) {
  cachedEvents = next;
  if (typeof window !== "undefined") {
    try {
      const json = JSON.stringify(next);
      window.localStorage.setItem(STORAGE_KEY, json);
      cachedJson = json;
    } catch {
      cachedJson = null;
    }
  }
  notify();
}

export function useCustomCalendarEvents(): CustomCalendarEventRecord[] {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    readSnapshot,
    () => EMPTY_SERVER,
  );
}

export function createCustomCalendarEvent(input: {
  title: string;
  date: string;
  endDate?: string | null;
  color: CustomCalendarColor;
  entityCode: "GRPA" | "DB" | "ABC" | "DEF";
  description: string;
  createdBy: string;
}): CustomCalendarEventRecord {
  const current = readSnapshot();
  const created: CustomCalendarEventRecord = {
    id: `custom-${Date.now()}`,
    title: input.title.trim(),
    date: input.date,
    endDate: input.endDate || null,
    color: input.color,
    entityCode: input.entityCode,
    description: input.description.trim(),
    createdBy: input.createdBy,
  };
  writeSnapshot([created, ...current]);
  return created;
}

export function deleteCustomCalendarEvent(id: string): void {
  const current = readSnapshot();
  writeSnapshot(current.filter((e) => e.id !== id));
}
