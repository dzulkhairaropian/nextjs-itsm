export type BrandIconId =
  | "layers"
  | "shield"
  | "sparkles"
  | "cpu"
  | "boxes"
  | "compass";

export type PalettePresetId =
  | "lavender"
  | "mint"
  | "sky"
  | "rose"
  | "peach"
  | "custom";

export type SansFontId =
  | "plus-jakarta"
  | "inter"
  | "dm-sans"
  | "nunito-sans";

export type MonoFontId = "jetbrains-mono" | "ibm-plex-mono" | "fira-code";

export type RadiusScale = "0.5rem" | "0.75rem" | "1rem";

export type BrandingSettings = {
  appName: string;
  shortName: string;
  consoleSubtitle: string;
  portalTitle: string;
  workspaceTagline: string;
  brandIcon: BrandIconId;
  paletteId: PalettePresetId;
  customPrimaryHex: string;
  sansFont: SansFontId;
  monoFont: MonoFontId;
  radius: RadiusScale;
};

export const BRANDING_STORAGE_KEY = "itsm_branding_settings_v1";

export const DEFAULT_BRANDING: BrandingSettings = {
  appName: "ITSM & ITAM Platform",
  shortName: "ITSM & ITAM",
  consoleSubtitle: "Admin Console",
  portalTitle: "Employee Portal",
  workspaceTagline: "Pastel Workspace",
  brandIcon: "layers",
  paletteId: "lavender",
  customPrimaryHex: "#5e5ce6",
  sansFont: "plus-jakarta",
  monoFont: "jetbrains-mono",
  radius: "0.75rem",
};

export type SansFontOption = {
  id: SansFontId;
  label: string;
  cssVar: string;
  description: string;
};

export const SANS_FONT_OPTIONS: SansFontOption[] = [
  {
    id: "plus-jakarta",
    label: "Plus Jakarta Sans",
    cssVar: "var(--font-plus-jakarta)",
    description: "Geometric modern sans with clean tabular clarity.",
  },
  {
    id: "inter",
    label: "Inter",
    cssVar: "var(--font-inter)",
    description: "Crisp neutral UI typeface tuned for dense data tables.",
  },
  {
    id: "dm-sans",
    label: "DM Sans",
    cssVar: "var(--font-dm-sans)",
    description: "Soft low-contrast grotesque with airy editorial feel.",
  },
  {
    id: "nunito-sans",
    label: "Nunito Sans",
    cssVar: "var(--font-nunito-sans)",
    description: "Rounded friendly terminals suited for pastel surfaces.",
  },
];

export type MonoFontOption = {
  id: MonoFontId;
  label: string;
  cssVar: string;
  description: string;
};

export const MONO_FONT_OPTIONS: MonoFontOption[] = [
  {
    id: "jetbrains-mono",
    label: "JetBrains Mono",
    cssVar: "var(--font-jetbrains-mono)",
    description: "High-legibility mono for asset tags, S/N, and handover codes.",
  },
  {
    id: "ibm-plex-mono",
    label: "IBM Plex Mono",
    cssVar: "var(--font-ibm-plex-mono)",
    description: "Technical engineered monospace with sharp numeral glyphs.",
  },
  {
    id: "fira-code",
    label: "Fira Code",
    cssVar: "var(--font-fira-code)",
    description: "Balanced proportional feel for identifiers and license keys.",
  },
];

export const RADIUS_OPTIONS: Array<{
  value: RadiusScale;
  label: string;
  hint: string;
}> = [
  { value: "0.5rem", label: "Crisp (8px)", hint: "Compact enterprise cards" },
  { value: "0.75rem", label: "Balanced (12px)", hint: "Default pastel geometry" },
  { value: "1rem", label: "Soft (16px)", hint: "Rounded friendly surfaces" },
];

export const BRAND_ICON_OPTIONS: Array<{ id: BrandIconId; label: string }> = [
  { id: "layers", label: "Layers" },
  { id: "shield", label: "Shield" },
  { id: "sparkles", label: "Sparkles" },
  { id: "cpu", label: "Hardware" },
  { id: "boxes", label: "Inventory" },
  { id: "compass", label: "Compass" },
];

export type ThemeVarMap = Record<string, string>;

export type PalettePreset = {
  id: Exclude<PalettePresetId, "custom">;
  name: string;
  description: string;
  swatches: [string, string, string, string];
  light: ThemeVarMap;
  dark: ThemeVarMap;
};

export const COLOR_PALETTES: PalettePreset[] = [
  {
    id: "lavender",
    name: "Lavender Mist",
    description: "Soft violet canvas with mint & peach accents (Default).",
    swatches: ["#5e5ce6", "#ece8fc", "#e4f6ef", "#fdf1e4"],
    light: {},
    dark: {},
  },
  {
    id: "mint",
    name: "Mint Breeze",
    description: "Fresh eucalyptus sage with soft aqua & lavender highlights.",
    swatches: ["#1f8a70", "#dff5ed", "#e7effe", "#fdf1e4"],
    light: {
      "--background": "#f5fbf8",
      "--foreground": "#162923",
      "--card": "#ffffff",
      "--card-foreground": "#162923",
      "--popover": "#ffffff",
      "--popover-foreground": "#162923",
      "--primary": "#1f8a70",
      "--primary-foreground": "#ffffff",
      "--secondary": "#e6f4ee",
      "--secondary-foreground": "#1c4337",
      "--muted": "#ebf6f1",
      "--muted-foreground": "#4f6b61",
      "--accent": "#e4effd",
      "--accent-foreground": "#1e3f6e",
      "--border": "#d7ebe2",
      "--input": "#c5e0d4",
      "--ring": "#299c80",
      "--brand-accent": "#34a88b",
      "--pastel-lavender": "#dff5ed",
      "--pastel-mint": "#e4f1fe",
      "--pastel-peach": "#fdf1e4",
      "--pastel-blush": "#fce9ef",
      "--chart-1": "#2da184",
      "--chart-2": "#749ff5",
      "--chart-3": "#f29cb0",
      "--chart-4": "#f0b978",
      "--chart-5": "#9e8fe8",
      "--sidebar": "#eef8f3",
      "--sidebar-foreground": "#162923",
      "--sidebar-primary": "#1f8a70",
      "--sidebar-primary-foreground": "#ffffff",
      "--sidebar-accent": "#ddf0e7",
      "--sidebar-accent-foreground": "#162923",
      "--sidebar-border": "#d7ebe2",
      "--sidebar-ring": "#299c80",
    },
    dark: {
      "--background": "#121d1a",
      "--foreground": "#eaf7f2",
      "--card": "#182622",
      "--card-foreground": "#eaf7f2",
      "--popover": "#182622",
      "--popover-foreground": "#eaf7f2",
      "--primary": "#6ed9bc",
      "--primary-foreground": "#0f1e1a",
      "--secondary": "#20332d",
      "--secondary-foreground": "#def2eb",
      "--muted": "#1d2d28",
      "--muted-foreground": "#98b8ad",
      "--accent": "#202e42",
      "--accent-foreground": "#b5d2ff",
      "--border": "#283e37",
      "--input": "#314c43",
      "--ring": "#6ed9bc",
      "--brand-accent": "#7be3c8",
      "--pastel-lavender": "#1d332c",
      "--pastel-mint": "#1d2c3f",
      "--pastel-peach": "#342920",
      "--pastel-blush": "#36222c",
      "--chart-1": "#6ed9bc",
      "--chart-2": "#8ab2ff",
      "--chart-3": "#f5a8ba",
      "--chart-4": "#f5c689",
      "--chart-5": "#b8a8f5",
      "--sidebar": "#15221e",
      "--sidebar-foreground": "#eaf7f2",
      "--sidebar-primary": "#6ed9bc",
      "--sidebar-primary-foreground": "#0f1e1a",
      "--sidebar-accent": "#20332d",
      "--sidebar-accent-foreground": "#eaf7f2",
      "--sidebar-border": "#283e37",
      "--sidebar-ring": "#6ed9bc",
    },
  },
  {
    id: "sky",
    name: "Sky Periwinkle",
    description: "Calm cloud blue with soft seafoam & lilac tones.",
    swatches: ["#3b6fd8", "#e5eefe", "#e4f6ef", "#f2ecfe"],
    light: {
      "--background": "#f6f9fe",
      "--foreground": "#182238",
      "--card": "#ffffff",
      "--card-foreground": "#182238",
      "--popover": "#ffffff",
      "--popover-foreground": "#182238",
      "--primary": "#3b6fd8",
      "--primary-foreground": "#ffffff",
      "--secondary": "#e8effc",
      "--secondary-foreground": "#203663",
      "--muted": "#edf3fc",
      "--muted-foreground": "#546380",
      "--accent": "#e5f6ef",
      "--accent-foreground": "#194c3c",
      "--border": "#dce5f6",
      "--input": "#cbd8ef",
      "--ring": "#4d80e6",
      "--brand-accent": "#6492ee",
      "--pastel-lavender": "#e5eefe",
      "--pastel-mint": "#e4f6ef",
      "--pastel-peach": "#fdf1e4",
      "--pastel-blush": "#f3ebfe",
      "--chart-1": "#5c8df0",
      "--chart-2": "#66c7b4",
      "--chart-3": "#f29cb0",
      "--chart-4": "#f3bd7d",
      "--chart-5": "#9e8fe8",
      "--sidebar": "#eff4fc",
      "--sidebar-foreground": "#182238",
      "--sidebar-primary": "#3b6fd8",
      "--sidebar-primary-foreground": "#ffffff",
      "--sidebar-accent": "#e1eafb",
      "--sidebar-accent-foreground": "#182238",
      "--sidebar-border": "#dce5f6",
      "--sidebar-ring": "#4d80e6",
    },
    dark: {
      "--background": "#131826",
      "--foreground": "#edf2fc",
      "--card": "#192032",
      "--card-foreground": "#edf2fc",
      "--popover": "#192032",
      "--popover-foreground": "#edf2fc",
      "--primary": "#8db4ff",
      "--primary-foreground": "#10182b",
      "--secondary": "#222c45",
      "--secondary-foreground": "#e1ebfc",
      "--muted": "#1e273d",
      "--muted-foreground": "#a1aecb",
      "--accent": "#1d3530",
      "--accent-foreground": "#a2e6d5",
      "--border": "#2a3552",
      "--input": "#334063",
      "--ring": "#8db4ff",
      "--brand-accent": "#9ec0ff",
      "--pastel-lavender": "#1f2a44",
      "--pastel-mint": "#1c322e",
      "--pastel-peach": "#352921",
      "--pastel-blush": "#2b2442",
      "--chart-1": "#8db4ff",
      "--chart-2": "#7cd9c6",
      "--chart-3": "#f5a8ba",
      "--chart-4": "#f5c689",
      "--chart-5": "#b8a8f5",
      "--sidebar": "#161c2c",
      "--sidebar-foreground": "#edf2fc",
      "--sidebar-primary": "#8db4ff",
      "--sidebar-primary-foreground": "#10182b",
      "--sidebar-accent": "#222c45",
      "--sidebar-accent-foreground": "#edf2fc",
      "--sidebar-border": "#2a3552",
      "--sidebar-ring": "#8db4ff",
    },
  },
  {
    id: "rose",
    name: "Rose Quartz",
    description: "Gentle blush & dusty rose with warm cream & mint contrast.",
    swatches: ["#b5496e", "#fce8ef", "#e5f6ef", "#fdf2e6"],
    light: {
      "--background": "#fcf7f9",
      "--foreground": "#2c1921",
      "--card": "#ffffff",
      "--card-foreground": "#2c1921",
      "--popover": "#ffffff",
      "--popover-foreground": "#2c1921",
      "--primary": "#b5496e",
      "--primary-foreground": "#ffffff",
      "--secondary": "#f8e8ee",
      "--secondary-foreground": "#572236",
      "--muted": "#faf0f4",
      "--muted-foreground": "#735561",
      "--accent": "#e5f6ef",
      "--accent-foreground": "#184a3d",
      "--border": "#f0dce4",
      "--input": "#e6cad5",
      "--ring": "#c95b80",
      "--brand-accent": "#d97395",
      "--pastel-lavender": "#fce8ef",
      "--pastel-mint": "#e4f6ef",
      "--pastel-peach": "#fdf1e4",
      "--pastel-blush": "#f3ebfe",
      "--chart-1": "#d96b90",
      "--chart-2": "#6ecab6",
      "--chart-3": "#8c8ef5",
      "--chart-4": "#f3bd7d",
      "--chart-5": "#c48ce6",
      "--sidebar": "#faf1f5",
      "--sidebar-foreground": "#2c1921",
      "--sidebar-primary": "#b5496e",
      "--sidebar-primary-foreground": "#ffffff",
      "--sidebar-accent": "#f5e2e9",
      "--sidebar-accent-foreground": "#2c1921",
      "--sidebar-border": "#f0dce4",
      "--sidebar-ring": "#c95b80",
    },
    dark: {
      "--background": "#1f151a",
      "--foreground": "#faf0f4",
      "--card": "#281b22",
      "--card-foreground": "#faf0f4",
      "--popover": "#281b22",
      "--popover-foreground": "#faf0f4",
      "--primary": "#f29ab8",
      "--primary-foreground": "#25121a",
      "--secondary": "#36232d",
      "--secondary-foreground": "#f7e3eb",
      "--muted": "#301f28",
      "--muted-foreground": "#c4a3b0",
      "--accent": "#1e3430",
      "--accent-foreground": "#a5e8d8",
      "--border": "#422c37",
      "--input": "#523745",
      "--ring": "#f29ab8",
      "--brand-accent": "#f7acc5",
      "--pastel-lavender": "#3b222e",
      "--pastel-mint": "#1d322e",
      "--pastel-peach": "#352921",
      "--pastel-blush": "#2e2440",
      "--chart-1": "#f29ab8",
      "--chart-2": "#7cd9c6",
      "--chart-3": "#9ea6ff",
      "--chart-4": "#f5c689",
      "--chart-5": "#c9a3f0",
      "--sidebar": "#23181e",
      "--sidebar-foreground": "#faf0f4",
      "--sidebar-primary": "#f29ab8",
      "--sidebar-primary-foreground": "#25121a",
      "--sidebar-accent": "#36232d",
      "--sidebar-accent-foreground": "#faf0f4",
      "--sidebar-border": "#422c37",
      "--sidebar-ring": "#f29ab8",
    },
  },
  {
    id: "peach",
    name: "Peach & Sage",
    description: "Sunlit pastel apricot paired with cool sage & lavender.",
    swatches: ["#c26230", "#fdefe2", "#e4f6ef", "#ece8fc"],
    light: {
      "--background": "#fcf9f5",
      "--foreground": "#2a2018",
      "--card": "#ffffff",
      "--card-foreground": "#2a2018",
      "--popover": "#ffffff",
      "--popover-foreground": "#2a2018",
      "--primary": "#c26230",
      "--primary-foreground": "#ffffff",
      "--secondary": "#f8ece0",
      "--secondary-foreground": "#542c16",
      "--muted": "#faf2ea",
      "--muted-foreground": "#736052",
      "--accent": "#e4f6ef",
      "--accent-foreground": "#184a3d",
      "--border": "#efe1d4",
      "--input": "#e3cfbe",
      "--ring": "#d47442",
      "--brand-accent": "#e08757",
      "--pastel-lavender": "#fdefe2",
      "--pastel-mint": "#e4f6ef",
      "--pastel-peach": "#ece8fc",
      "--pastel-blush": "#fce9ef",
      "--chart-1": "#e08352",
      "--chart-2": "#6ecab6",
      "--chart-3": "#828cf8",
      "--chart-4": "#f29cb0",
      "--chart-5": "#b299e6",
      "--sidebar": "#faf4ed",
      "--sidebar-foreground": "#2a2018",
      "--sidebar-primary": "#c26230",
      "--sidebar-primary-foreground": "#ffffff",
      "--sidebar-accent": "#f5e6d7",
      "--sidebar-accent-foreground": "#2a2018",
      "--sidebar-border": "#efe1d4",
      "--sidebar-ring": "#d47442",
    },
    dark: {
      "--background": "#1d1713",
      "--foreground": "#faf3ec",
      "--card": "#261f1a",
      "--card-foreground": "#faf3ec",
      "--popover": "#261f1a",
      "--popover-foreground": "#faf3ec",
      "--primary": "#f5ac82",
      "--primary-foreground": "#24160e",
      "--secondary": "#342a22",
      "--secondary-foreground": "#f7eadf",
      "--muted": "#2d241e",
      "--muted-foreground": "#bfa998",
      "--accent": "#1e3430",
      "--accent-foreground": "#a5e8d8",
      "--border": "#40342b",
      "--input": "#4f4035",
      "--ring": "#f5ac82",
      "--brand-accent": "#f8bc99",
      "--pastel-lavender": "#382a1f",
      "--pastel-mint": "#1d322e",
      "--pastel-peach": "#27233f",
      "--pastel-blush": "#36222c",
      "--chart-1": "#f5ac82",
      "--chart-2": "#7cd9c6",
      "--chart-3": "#9ea6ff",
      "--chart-4": "#f5a8ba",
      "--chart-5": "#c3acf0",
      "--sidebar": "#211a16",
      "--sidebar-foreground": "#faf3ec",
      "--sidebar-primary": "#f5ac82",
      "--sidebar-primary-foreground": "#24160e",
      "--sidebar-accent": "#342a22",
      "--sidebar-accent-foreground": "#faf3ec",
      "--sidebar-border": "#40342b",
      "--sidebar-ring": "#f5ac82",
    },
  },
];

export function normalizeHex(input: string): string | null {
  const cleaned = input.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toLowerCase()}`;
  }
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split("")
      .map((c) => `${c}${c}`)
      .join("");
    return `#${expanded.toLowerCase()}`;
  }
  return null;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = normalizeHex(hex) ?? "#5e5ce6";
  const r = parseInt(n.slice(1, 3), 16);
  const g = parseInt(n.slice(3, 5), 16);
  const b = parseInt(n.slice(5, 7), 16);
  return [r, g, b];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

function hslString(h: number, s: number, l: number): string {
  return `hsl(${h} ${s}% ${l}%)`;
}

function relativeLuminance(r: number, g: number, b: number): number {
  const toLinear = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

export function buildCustomPalette(hex: string): {
  light: ThemeVarMap;
  dark: ThemeVarMap;
} {
  const validHex = normalizeHex(hex) ?? "#5e5ce6";
  const [r, g, b] = hexToRgb(validHex);
  const [h, rawS, rawL] = rgbToHsl(r, g, b);
  const s = Math.max(28, Math.min(82, rawS));
  const lightPrimaryL = Math.max(36, Math.min(54, rawL));
  const darkPrimaryL = Math.max(70, Math.min(82, rawL + 22));
  const needsDarkText = relativeLuminance(r, g, b) > 0.45 && lightPrimaryL > 50;

  return {
    light: {
      "--background": hslString(h, Math.min(35, s), 98),
      "--foreground": hslString(h, 24, 15),
      "--primary": validHex,
      "--primary-foreground": needsDarkText ? "#18181b" : "#ffffff",
      "--secondary": hslString(h, Math.min(48, s), 94),
      "--secondary-foreground": hslString(h, 30, 22),
      "--muted": hslString(h, Math.min(36, s), 95),
      "--muted-foreground": hslString(h, 16, 42),
      "--border": hslString(h, Math.min(35, s), 90),
      "--input": hslString(h, Math.min(35, s), 85),
      "--ring": hslString(h, s, Math.min(62, lightPrimaryL + 6)),
      "--brand-accent": hslString(h, s, Math.min(66, lightPrimaryL + 10)),
      "--pastel-lavender": hslString(h, Math.min(65, s + 8), 94),
      "--chart-1": hslString(h, Math.min(78, s + 6), 66),
      "--sidebar": hslString(h, Math.min(40, s), 96),
      "--sidebar-foreground": hslString(h, 24, 15),
      "--sidebar-primary": validHex,
      "--sidebar-primary-foreground": needsDarkText ? "#18181b" : "#ffffff",
      "--sidebar-accent": hslString(h, Math.min(52, s), 92),
      "--sidebar-accent-foreground": hslString(h, 24, 15),
      "--sidebar-border": hslString(h, Math.min(35, s), 90),
      "--sidebar-ring": hslString(h, s, Math.min(62, lightPrimaryL + 6)),
    },
    dark: {
      "--background": hslString(h, 22, 10),
      "--foreground": hslString(h, 28, 95),
      "--card": hslString(h, 22, 14),
      "--card-foreground": hslString(h, 28, 95),
      "--popover": hslString(h, 22, 14),
      "--popover-foreground": hslString(h, 28, 95),
      "--primary": hslString(h, Math.min(82, s + 8), darkPrimaryL),
      "--primary-foreground": hslString(h, 28, 12),
      "--secondary": hslString(h, 22, 19),
      "--secondary-foreground": hslString(h, 28, 92),
      "--muted": hslString(h, 20, 17),
      "--muted-foreground": hslString(h, 18, 70),
      "--border": hslString(h, 22, 24),
      "--input": hslString(h, 22, 28),
      "--ring": hslString(h, Math.min(82, s + 8), darkPrimaryL),
      "--brand-accent": hslString(h, Math.min(84, s + 10), darkPrimaryL + 4),
      "--pastel-lavender": hslString(h, 28, 20),
      "--chart-1": hslString(h, Math.min(82, s + 8), darkPrimaryL),
      "--sidebar": hslString(h, 22, 12),
      "--sidebar-foreground": hslString(h, 28, 95),
      "--sidebar-primary": hslString(h, Math.min(82, s + 8), darkPrimaryL),
      "--sidebar-primary-foreground": hslString(h, 28, 12),
      "--sidebar-accent": hslString(h, 22, 19),
      "--sidebar-accent-foreground": hslString(h, 28, 95),
      "--sidebar-border": hslString(h, 22, 24),
      "--sidebar-ring": hslString(h, Math.min(82, s + 8), darkPrimaryL),
    },
  };
}

function serializeVars(vars: ThemeVarMap): string {
  return Object.entries(vars)
    .map(([key, value]) => `  ${key}: ${value};`)
    .join("\n");
}

export function buildBrandingCssText(settings: BrandingSettings): string {
  const sansOption =
    SANS_FONT_OPTIONS.find((f) => f.id === settings.sansFont) ??
    SANS_FONT_OPTIONS[0];
  const monoOption =
    MONO_FONT_OPTIONS.find((f) => f.id === settings.monoFont) ??
    MONO_FONT_OPTIONS[0];

  const palette =
    settings.paletteId === "custom"
      ? buildCustomPalette(settings.customPrimaryHex)
      : COLOR_PALETTES.find((p) => p.id === settings.paletteId) ??
        COLOR_PALETTES[0];

  const rootVars: ThemeVarMap = {
    "--app-font-sans": sansOption.cssVar,
    "--app-font-mono": monoOption.cssVar,
    "--radius": settings.radius,
    ...palette.light,
  };

  const darkVars: ThemeVarMap = {
    ...palette.dark,
  };

  const parts = [`:root {\n${serializeVars(rootVars)}\n}`];
  if (Object.keys(darkVars).length > 0) {
    parts.push(`.dark {\n${serializeVars(darkVars)}\n}`);
  }
  return parts.join("\n");
}

export function sanitizeBrandingSettings(
  raw: Partial<BrandingSettings> | null | undefined,
): BrandingSettings {
  if (!raw || typeof raw !== "object") {
    return DEFAULT_BRANDING;
  }
  const sansValid = SANS_FONT_OPTIONS.some((f) => f.id === raw.sansFont)
    ? (raw.sansFont as SansFontId)
    : DEFAULT_BRANDING.sansFont;
  const monoValid = MONO_FONT_OPTIONS.some((f) => f.id === raw.monoFont)
    ? (raw.monoFont as MonoFontId)
    : DEFAULT_BRANDING.monoFont;
  const radiusValid = RADIUS_OPTIONS.some((r) => r.value === raw.radius)
    ? (raw.radius as RadiusScale)
    : DEFAULT_BRANDING.radius;
  const iconValid = BRAND_ICON_OPTIONS.some((i) => i.id === raw.brandIcon)
    ? (raw.brandIcon as BrandIconId)
    : DEFAULT_BRANDING.brandIcon;
  const paletteValid =
    raw.paletteId === "custom" ||
    COLOR_PALETTES.some((p) => p.id === raw.paletteId)
      ? (raw.paletteId as PalettePresetId)
      : DEFAULT_BRANDING.paletteId;

  return {
    appName:
      typeof raw.appName === "string" && raw.appName.trim().length > 0
        ? raw.appName.trim().slice(0, 60)
        : DEFAULT_BRANDING.appName,
    shortName:
      typeof raw.shortName === "string" && raw.shortName.trim().length > 0
        ? raw.shortName.trim().slice(0, 32)
        : DEFAULT_BRANDING.shortName,
    consoleSubtitle:
      typeof raw.consoleSubtitle === "string" &&
      raw.consoleSubtitle.trim().length > 0
        ? raw.consoleSubtitle.trim().slice(0, 40)
        : DEFAULT_BRANDING.consoleSubtitle,
    portalTitle:
      typeof raw.portalTitle === "string" && raw.portalTitle.trim().length > 0
        ? raw.portalTitle.trim().slice(0, 40)
        : DEFAULT_BRANDING.portalTitle,
    workspaceTagline:
      typeof raw.workspaceTagline === "string" &&
      raw.workspaceTagline.trim().length > 0
        ? raw.workspaceTagline.trim().slice(0, 36)
        : DEFAULT_BRANDING.workspaceTagline,
    brandIcon: iconValid,
    paletteId: paletteValid,
    customPrimaryHex:
      typeof raw.customPrimaryHex === "string"
        ? normalizeHex(raw.customPrimaryHex) ?? DEFAULT_BRANDING.customPrimaryHex
        : DEFAULT_BRANDING.customPrimaryHex,
    sansFont: sansValid,
    monoFont: monoValid,
    radius: radiusValid,
  };
}
