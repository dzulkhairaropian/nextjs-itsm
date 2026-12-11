import type { StatusTone } from "@/modules/itam/mock-assets";

export type StockCountScopeType = "assets" | "consumables" | "mixed";

export type StockCountStatusCode = "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

export type StockCountItemRecord = {
  id: string;
  itemType: "asset" | "consumable";
  code: string;
  secondaryCode: string | null;
  name: string;
  locationName: string;
  expectedQty: number;
  countedQty: number;
  scannedAt: string | null;
  verifiedBy: string | null;
  notes: string | null;
};

export type StockCountSessionRecord = {
  id: string;
  countNumber: string;
  title: string;
  entityCode: "DB" | "ABC" | "DEF";
  locationName: string;
  scopeType: StockCountScopeType;
  statusCode: StockCountStatusCode;
  auditorName: string;
  startedAt: string;
  completedAt: string | null;
  notes: string;
  items: StockCountItemRecord[];
};

export const STOCK_COUNT_STATUS_META: Record<
  StockCountStatusCode,
  { label: string; tone: StatusTone; icon: string; isLocked: boolean }
> = {
  IN_PROGRESS: {
    label: "In Progress",
    tone: "amber",
    icon: "clock",
    isLocked: false,
  },
  COMPLETED: {
    label: "Completed & Locked",
    tone: "emerald",
    icon: "check-circle-2",
    isLocked: true,
  },
  CANCELLED: {
    label: "Cancelled",
    tone: "stone",
    icon: "x-circle",
    isLocked: true,
  },
};

export type OpnameDiscrepancyState =
  | "Matched"
  | "Pending"
  | "Shortage"
  | "Surplus";

export function getItemDiscrepancyState(item: StockCountItemRecord): {
  state: OpnameDiscrepancyState;
  variance: number;
  tone: StatusTone;
  icon: string;
} {
  const variance = item.countedQty - item.expectedQty;
  if (!item.scannedAt && item.countedQty === 0) {
    return {
      state: "Pending",
      variance,
      tone: "stone",
      icon: "circle-dot",
    };
  }
  if (variance === 0) {
    return {
      state: "Matched",
      variance: 0,
      tone: "emerald",
      icon: "check-circle-2",
    };
  }
  if (variance < 0) {
    return {
      state: "Shortage",
      variance,
      tone: "rose",
      icon: "alert-triangle",
    };
  }
  return {
    state: "Surplus",
    variance,
    tone: "purple",
    icon: "sparkles",
  };
}

export const MOCK_STOCK_COUNTS: StockCountSessionRecord[] = [
  {
    id: "opn-db-2612-0001",
    countNumber: "OPN/DB/2612/0001",
    title: "Q4 IT Storage Room A — Physical QR & Consumables Audit",
    entityCode: "DB",
    locationName: "IT Storage Room A",
    scopeType: "mixed",
    statusCode: "IN_PROGRESS",
    auditorName: "Alex Pratama",
    startedAt: "2026-12-07 09:00",
    completedAt: null,
    notes: "Year-end physical verification of shelf hardware and wireless peripheral stock.",
    items: [
      {
        id: "opn-item-1",
        itemType: "asset",
        code: "DB/NB/261207/007",
        secondaryCode: "PF49L14G",
        name: "Lenovo ThinkPad L14 Gen 4",
        locationName: "IT Storage Room A",
        expectedQty: 1,
        countedQty: 1,
        scannedAt: "2026-12-07 09:14",
        verifiedBy: "Alex Pratama",
        notes: "QR verified before onboarding dispatch.",
      },
      {
        id: "opn-item-2",
        itemType: "asset",
        code: "DB/NB/210901/004",
        secondaryCode: "DL3410X88",
        name: "Dell Latitude 3410",
        locationName: "IT Storage Room A",
        expectedQty: 1,
        countedQty: 0,
        scannedAt: null,
        verifiedBy: null,
        notes: "Awaiting shelf scan in Rack B2.",
      },
      {
        id: "opn-item-3",
        itemType: "consumable",
        code: "DB-CON-MOU-001",
        secondaryCode: "LOGI-M331-BLK",
        name: "Logitech M331 Silent Plus Wireless Mouse",
        locationName: "IT Storage Room A",
        expectedQty: 3,
        countedQty: 3,
        scannedAt: "2026-12-07 09:20",
        verifiedBy: "Rafi Pratama",
        notes: "3 sealed boxes on bin A-04.",
      },
      {
        id: "opn-item-4",
        itemType: "consumable",
        code: "DB-CON-BAG-001",
        secondaryCode: "LEN-BAG-14",
        name: "Lenovo ThinkPad 15.6-inch Business Backpack",
        locationName: "IT Storage Room A",
        expectedQty: 6,
        countedQty: 5,
        scannedAt: "2026-12-07 09:25",
        verifiedBy: "Rafi Pratama",
        notes: "1 unit missing handover movement record; verify with HR onboarding.",
      },
    ],
  },
  {
    id: "opn-db-2611-0004",
    countNumber: "OPN/DB/2611/0004",
    title: "Jakarta HQ Floor 2 Workstation Verification",
    entityCode: "DB",
    locationName: "Jakarta HQ - Floor 2",
    scopeType: "assets",
    statusCode: "COMPLETED",
    auditorName: "Rafi Pratama",
    startedAt: "2026-11-28 10:00",
    completedAt: "2026-11-28 16:40",
    notes: "Monthly spot audit completed with zero missing units.",
    items: [
      {
        id: "opn-item-5",
        itemType: "asset",
        code: "DB/NB/210401/023",
        secondaryCode: "DL3410S01",
        name: "Dell Latitude 3410 (Sahat)",
        locationName: "Jakarta HQ - Floor 2",
        expectedQty: 1,
        countedQty: 1,
        scannedAt: "2026-11-28 11:05",
        verifiedBy: "Rafi Pratama",
        notes: "Verified on desk.",
      },
    ],
  },
  {
    id: "opn-abc-2611-0002",
    countNumber: "OPN/ABC/2611/0002",
    title: "PT ABC Floor 7 & IT Rack Audit",
    entityCode: "ABC",
    locationName: "PT ABC - Floor 7",
    scopeType: "assets",
    statusCode: "COMPLETED",
    auditorName: "Alex Pratama",
    startedAt: "2026-11-19 13:00",
    completedAt: "2026-11-19 15:30",
    notes: "Subsidiary workstation & monitor serial verification.",
    items: [
      {
        id: "opn-item-6",
        itemType: "asset",
        code: "ABC/MON/250601/002",
        secondaryCode: "U2422H-991",
        name: "Dell UltraSharp U2422H 24\"",
        locationName: "PT ABC - Floor 7",
        expectedQty: 1,
        countedQty: 1,
        scannedAt: "2026-11-19 14:10",
        verifiedBy: "Alex Pratama",
        notes: "Matched serial tag.",
      },
    ],
  },
];
