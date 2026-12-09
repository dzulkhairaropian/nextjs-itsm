import type { LucideIcon } from "lucide-react";
import {
  AlertOctagonIcon,
  AlertTriangleIcon,
  ArchiveIcon,
  ArrowDownIcon,
  ArrowLeftRightIcon,
  ArrowUpIcon,
  BookOpenIcon,
  BoxIcon,
  BoxesIcon,
  Building2Icon,
  CalendarClockIcon,
  CheckCircle2Icon,
  CircleDotIcon,
  ClipboardCheckIcon,
  ClipboardListIcon,
  ClockIcon,
  CpuIcon,
  FileEditIcon,
  FileSpreadsheetIcon,
  FlameIcon,
  GlobeIcon,
  HardDriveIcon,
  InfinityIcon,
  KeyRoundIcon,
  LandmarkIcon,
  LaptopIcon,
  Layers3Icon,
  LayersIcon,
  LifeBuoyIcon,
  LockIcon,
  MapPinIcon,
  MemoryStickIcon,
  MinusIcon,
  MonitorIcon,
  PackageIcon,
  PauseCircleIcon,
  PrinterIcon,
  RefreshCwIcon,
  RouterIcon,
  ServerIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
  TagIcon,
  TruckIcon,
  UserCheckIcon,
  WrenchIcon,
  XCircleIcon,
} from "lucide-react";

import type { StatusTone } from "@/modules/itam/mock-assets";

export type { StatusTone };

export type PastelSurfaceTone = "lavender" | "mint" | "peach" | "blush";

export const TONE_CLASS_MAP: Record<StatusTone, string> = {
  emerald:
    "border-(--status-emerald-border) bg-(--status-emerald-bg) text-(--status-emerald-fg)",
  sky: "border-(--status-sky-border) bg-(--status-sky-bg) text-(--status-sky-fg)",
  amber:
    "border-(--status-amber-border) bg-(--status-amber-bg) text-(--status-amber-fg)",
  rose: "border-(--status-rose-border) bg-(--status-rose-bg) text-(--status-rose-fg)",
  purple:
    "border-(--status-purple-border) bg-(--status-purple-bg) text-(--status-purple-fg)",
  stone:
    "border-(--status-stone-border) bg-(--status-stone-bg) text-(--status-stone-fg)",
};

export const PASTEL_SURFACE_MAP: Record<PastelSurfaceTone, string> = {
  lavender: "bg-(--pastel-lavender)",
  mint: "bg-(--pastel-mint)",
  peach: "bg-(--pastel-peach)",
  blush: "bg-(--pastel-blush)",
};

export const ICON_REGISTRY: Record<string, LucideIcon> = {
  "alert-octagon": AlertOctagonIcon,
  "alert-triangle": AlertTriangleIcon,
  archive: ArchiveIcon,
  "arrow-down": ArrowDownIcon,
  "arrow-left-right": ArrowLeftRightIcon,
  "arrow-up": ArrowUpIcon,
  "book-open": BookOpenIcon,
  box: BoxIcon,
  boxes: BoxesIcon,
  "building-2": Building2Icon,
  "calendar-clock": CalendarClockIcon,
  "check-circle-2": CheckCircle2Icon,
  "circle-dot": CircleDotIcon,
  "clipboard-check": ClipboardCheckIcon,
  "clipboard-list": ClipboardListIcon,
  clock: ClockIcon,
  cpu: CpuIcon,
  "file-edit": FileEditIcon,
  "file-spreadsheet": FileSpreadsheetIcon,
  flame: FlameIcon,
  globe: GlobeIcon,
  "hard-drive": HardDriveIcon,
  infinity: InfinityIcon,
  "key-round": KeyRoundIcon,
  landmark: LandmarkIcon,
  laptop: LaptopIcon,
  layers: LayersIcon,
  "layers-3": Layers3Icon,
  "life-buoy": LifeBuoyIcon,
  lock: LockIcon,
  "map-pin": MapPinIcon,
  "memory-stick": MemoryStickIcon,
  minus: MinusIcon,
  monitor: MonitorIcon,
  package: PackageIcon,
  "pause-circle": PauseCircleIcon,
  printer: PrinterIcon,
  "refresh-cw": RefreshCwIcon,
  router: RouterIcon,
  server: ServerIcon,
  "shield-alert": ShieldAlertIcon,
  "shield-check": ShieldCheckIcon,
  "sliders-horizontal": SlidersHorizontalIcon,
  sparkles: SparklesIcon,
  tag: TagIcon,
  truck: TruckIcon,
  "user-check": UserCheckIcon,
  wrench: WrenchIcon,
  "x-circle": XCircleIcon,
};

export type TenantEntityCode = "DB" | "ABC" | "DEF";

export interface TenantEntityOption {
  code: TenantEntityCode;
  name: string;
  shortName: string;
  icon: string;
  tone: StatusTone;
  city: string;
}

export const GROUP_ENTITY = {
  code: "GRPA",
  routeSegment: "ALL",
  name: "Group A (All Companies)",
  shortName: "Group A",
  icon: "globe",
  tone: "purple" as StatusTone,
};

export const TENANT_ENTITIES: TenantEntityOption[] = [
  {
    code: "DB",
    name: "PT Daya Buana",
    shortName: "PT Daya Buana",
    icon: "building-2",
    tone: "sky",
    city: "Jakarta Timur",
  },
  {
    code: "ABC",
    name: "PT ABC",
    shortName: "PT ABC",
    icon: "landmark",
    tone: "emerald",
    city: "Jakarta Selatan",
  },
  {
    code: "DEF",
    name: "PT DEF",
    shortName: "PT DEF",
    icon: "server",
    tone: "amber",
    city: "Surabaya",
  },
];

export const DEFAULT_COMPANY_CODE: TenantEntityCode = "DB";

/**
 * Runtime tenant scope option (code is free-form string so DB-backed entities
 * are not constrained to the build-time TENANT_ENTITIES list).
 */
export interface TenantScopeOption {
  code: string;
  name: string;
  shortName: string;
  icon: string;
  tone: StatusTone;
  city: string;
}

export const STATIC_TENANT_SCOPE_OPTIONS: TenantScopeOption[] =
  TENANT_ENTITIES.map((entity) => ({
    code: entity.code,
    name: entity.name,
    shortName: entity.shortName,
    icon: entity.icon,
    tone: entity.tone,
    city: entity.city,
  }));

export const STATIC_GROUP_SCOPE_OPTION: TenantScopeOption = {
  code: GROUP_ENTITY.code,
  name: GROUP_ENTITY.name,
  shortName: GROUP_ENTITY.shortName,
  icon: GROUP_ENTITY.icon,
  tone: GROUP_ENTITY.tone,
  city: "",
};

export function isGroupScopeCode(code?: string | null): boolean {
  const normalized = code?.trim().toUpperCase();
  return normalized === "GRPA" || normalized === "ALL" || normalized === "GROUP";
}

export function normalizeCompanyCode(code?: string | null): TenantEntityCode | null {
  const normalized = code?.trim().toUpperCase();
  const match = TENANT_ENTITIES.find((entity) => entity.code === normalized);
  return match ? match.code : null;
}

export function getTenantEntity(code?: string | null): TenantEntityOption {
  const normalized = normalizeCompanyCode(code) ?? DEFAULT_COMPANY_CODE;
  return (
    TENANT_ENTITIES.find((entity) => entity.code === normalized) ??
    TENANT_ENTITIES[0]
  );
}
