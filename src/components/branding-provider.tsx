"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useSyncExternalStore,
} from "react";

import {
  BRANDING_STORAGE_KEY,
  buildBrandingCssText,
  DEFAULT_BRANDING,
  sanitizeBrandingSettings,
  type BrandingSettings,
} from "@/lib/branding";

type BrandingContextValue = {
  branding: BrandingSettings;
  updateBranding: (patch: Partial<BrandingSettings>) => void;
  setBranding: (next: BrandingSettings) => void;
  resetBranding: () => void;
};

const BrandingContext = createContext<BrandingContextValue | null>(null);

const listeners = new Set<() => void>();
let cachedRawJson: string | null = null;
let cachedSnapshot: BrandingSettings = DEFAULT_BRANDING;

function notifyListeners() {
  for (const listener of listeners) {
    listener();
  }
}

function readSnapshot(): BrandingSettings {
  if (typeof window === "undefined") {
    return DEFAULT_BRANDING;
  }
  try {
    const raw = window.localStorage.getItem(BRANDING_STORAGE_KEY);
    if (raw === cachedRawJson) {
      return cachedSnapshot;
    }
    cachedRawJson = raw;
    if (!raw) {
      cachedSnapshot = DEFAULT_BRANDING;
      return cachedSnapshot;
    }
    const parsed = JSON.parse(raw) as Partial<BrandingSettings>;
    cachedSnapshot = sanitizeBrandingSettings(parsed);
    return cachedSnapshot;
  } catch {
    return DEFAULT_BRANDING;
  }
}

function writeSnapshot(next: BrandingSettings) {
  if (typeof window === "undefined") return;
  const sanitized = sanitizeBrandingSettings(next);
  const serialized = JSON.stringify(sanitized);
  cachedRawJson = serialized;
  cachedSnapshot = sanitized;
  try {
    window.localStorage.setItem(BRANDING_STORAGE_KEY, serialized);
  } catch {
    // Ignore storage quota errors in restricted browsers.
  }
  notifyListeners();
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  function handleStorage(event: StorageEvent) {
    if (event.key === BRANDING_STORAGE_KEY) {
      cachedRawJson = null;
      callback();
    }
  }
  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }
  return () => {
    listeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function getServerSnapshot(): BrandingSettings {
  return DEFAULT_BRANDING;
}

const STYLE_ELEMENT_ID = "itsm-branding-overrides";

export function BrandingProvider({ children }: { children: React.ReactNode }) {
  const branding = useSyncExternalStore(
    subscribe,
    readSnapshot,
    getServerSnapshot,
  );
  const prevAppNameRef = useRef<string>(DEFAULT_BRANDING.appName);

  useEffect(() => {
    if (typeof document === "undefined") return;
    let styleEl = document.getElementById(
      STYLE_ELEMENT_ID,
    ) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement("style");
      styleEl.id = STYLE_ELEMENT_ID;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = buildBrandingCssText(branding);
  }, [branding]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const baseTitle = branding.appName;
    const prevAppName = prevAppNameRef.current;
    if (document.title.includes(" | ")) {
      const prefix = document.title.split(" | ")[0];
      document.title = `${prefix} | ${baseTitle}`;
    } else if (!document.title || document.title === prevAppName) {
      document.title = baseTitle;
    }
    prevAppNameRef.current = baseTitle;
  }, [branding.appName]);

  const setBranding = useCallback((next: BrandingSettings) => {
    writeSnapshot(next);
  }, []);

  const updateBranding = useCallback((patch: Partial<BrandingSettings>) => {
    const current = readSnapshot();
    writeSnapshot({ ...current, ...patch });
  }, []);

  const resetBranding = useCallback(() => {
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(BRANDING_STORAGE_KEY);
      } catch {
        // Ignore storage errors.
      }
      cachedRawJson = null;
      cachedSnapshot = DEFAULT_BRANDING;
      notifyListeners();
    }
  }, []);

  return (
    <BrandingContext.Provider
      value={{ branding, updateBranding, setBranding, resetBranding }}
    >
      {children}
    </BrandingContext.Provider>
  );
}

export function useBranding(): BrandingContextValue {
  const ctx = useContext(BrandingContext);
  if (!ctx) {
    throw new Error("useBranding must be used within a BrandingProvider");
  }
  return ctx;
}
