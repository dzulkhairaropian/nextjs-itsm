import type { StatusTone } from "@/modules/itam/mock-assets";

export type ComponentCategory =
  | "Memory (RAM)"
  | "Storage (SSD/NVMe)"
  | "Battery & Power"
  | "Input & Display"
  | "Networking & Card";

export type ComponentInstallationRecord = {
  id: string;
  assetId: string;
  assetTag: string;
  deviceName: string;
  assetModel: string;
  quantity: number;
  installedBy: string;
  installedAt: string;
  notes: string;
};

export type ComponentDetachmentRecord = ComponentInstallationRecord & {
  detachedAt: string;
};

export type ComponentRecord = {
  id: string;
  partCode: string;
  serialOrBatch: string;
  name: string;
  category: ComponentCategory;
  manufacturer: string;
  entityCode: "DB" | "ABC" | "DEF";
  entityName: string;
  locationName: string;
  qtyTotal: number;
  minAmt: number;
  purchaseCostIdr: number;
  purchaseDate: string;
  notes: string | null;
  installations: ComponentInstallationRecord[];
  detachmentHistory?: ComponentDetachmentRecord[];
};

export type ComponentStockHealth = "available" | "low" | "depleted";

export const COMPONENT_HEALTH_META: Record<
  ComponentStockHealth,
  { label: string; tone: StatusTone }
> = {
  available: { label: "In Stock", tone: "emerald" },
  low: { label: "Low Spare", tone: "amber" },
  depleted: { label: "All Installed / Empty", tone: "rose" },
};

export function getComponentInstalledQty(item: ComponentRecord): number {
  return item.installations.reduce((sum, inst) => sum + inst.quantity, 0);
}

export function getComponentRemainingQty(item: ComponentRecord): number {
  return Math.max(0, item.qtyTotal - getComponentInstalledQty(item));
}

export function getComponentHealth(
  item: ComponentRecord,
): ComponentStockHealth {
  const remaining = getComponentRemainingQty(item);
  if (remaining <= 0) return "depleted";
  if (remaining <= item.minAmt) return "low";
  return "available";
}

export const MOCK_COMPONENTS: ComponentRecord[] = [
  {
    id: "db-cmp-ram-001",
    partCode: "DB-CMP-RAM-001",
    serialOrBatch: "KVR32S22S8/16",
    name: "Kingston ValueRAM 16GB DDR4 3200MHz SODIMM",
    category: "Memory (RAM)",
    manufacturer: "Kingston",
    entityCode: "DB",
    entityName: "PT Daya Buana",
    locationName: "IT Storage Room A",
    qtyTotal: 8,
    minAmt: 2,
    purchaseCostIdr: 685000,
    purchaseDate: "2026-10-15",
    notes: "Standard upgrade module for ThinkPad L14 & Dell Latitude 5420.",
    installations: [
      {
        id: "inst-1",
        assetId: "db-nb-261207-007",
        assetTag: "DB/NB/261207/007",
        deviceName: "DBNBFAT-001",
        assetModel: "Lenovo ThinkPad L14 Gen 4",
        quantity: 1,
        installedBy: "Admin Demo",
        installedAt: "2026-12-02",
        notes: "Upgraded base unit to dual-channel 16GB prior to FAT handover.",
      },
      {
        id: "inst-2",
        assetId: "db-nb-240209-008",
        assetTag: "DB/NB/240209/008",
        deviceName: "DBNBTS-001",
        assetModel: "Lenovo ThinkPad E14 Gen 5",
        quantity: 1,
        installedBy: "Rafi Pratama",
        installedAt: "2026-11-12",
        notes: "Replaced faulty 8GB stick during PM check.",
      },
    ],
  },
  {
    id: "db-cmp-ssd-001",
    partCode: "DB-CMP-SSD-001",
    serialOrBatch: "MZ-V8V500BW",
    name: "Samsung 980 NVMe M.2 SSD 512GB PCIe 3.0",
    category: "Storage (SSD/NVMe)",
    manufacturer: "Samsung",
    entityCode: "DB",
    entityName: "PT Daya Buana",
    locationName: "IT Storage Room A",
    qtyTotal: 6,
    minAmt: 2,
    purchaseCostIdr: 890000,
    purchaseDate: "2026-09-20",
    notes: "Primary replacement SSD for laptop storage upgrades.",
    installations: [
      {
        id: "inst-3",
        assetId: "db-nb-220401-004",
        assetTag: "DB/NB/220401/004",
        deviceName: "DBNBTS-002",
        assetModel: "Dell Latitude 5420",
        quantity: 1,
        installedBy: "Admin Demo",
        installedAt: "2026-11-28",
        notes: "Installed after SMART wear warning on original OEM drive.",
      },
    ],
  },
  {
    id: "db-cmp-bat-001",
    partCode: "DB-CMP-BAT-001",
    serialOrBatch: "L20M3P71-45WH",
    name: "Lenovo ThinkPad L14 Gen 3/4 Genuine Battery (46.5Wh)",
    category: "Battery & Power",
    manufacturer: "Lenovo",
    entityCode: "DB",
    entityName: "PT Daya Buana",
    locationName: "Jakarta HQ - Floor 2",
    qtyTotal: 3,
    minAmt: 2,
    purchaseCostIdr: 1250000,
    purchaseDate: "2026-11-02",
    notes: "For aging notebook fleet battery replacements.",
    installations: [
      {
        id: "inst-4",
        assetId: "db-nb-210401-023",
        assetTag: "DB/NB/210401/023",
        deviceName: "DBNBSLS-003",
        assetModel: "Lenovo ThinkPad L14 Gen 2",
        quantity: 1,
        installedBy: "Rafi Pratama",
        installedAt: "2026-11-25",
        notes: "Original battery health below 48%.",
      },
    ],
  },
  {
    id: "abc-cmp-ram-001",
    partCode: "ABC-CMP-RAM-001",
    serialOrBatch: "CT32G48C40S5",
    name: "Crucial 32GB DDR5 4800MHz Laptop SODIMM",
    category: "Memory (RAM)",
    manufacturer: "Crucial",
    entityCode: "ABC",
    entityName: "PT ABC",
    locationName: "PT ABC - Floor 7",
    qtyTotal: 2,
    minAmt: 1,
    purchaseCostIdr: 1580000,
    purchaseDate: "2026-11-10",
    notes: "Reserved for finance modeling & engineering workstations.",
    installations: [
      {
        id: "inst-5",
        assetId: "abc-nb-261114-003",
        assetTag: "ABC/NB/261114/003",
        deviceName: "ABCNBSLS-001",
        assetModel: "Apple MacBook Pro 14 M3 Pro",
        quantity: 2,
        installedBy: "Admin Demo",
        installedAt: "2026-11-15",
        notes: "Allocated to PT ABC test bench laptops.",
      },
    ],
  },
  {
    id: "def-cmp-ssd-001",
    partCode: "DEF-CMP-SSD-001",
    serialOrBatch: "WDS100T3X0E",
    name: "WD Black SN770 1TB NVMe Gen4 SSD",
    category: "Storage (SSD/NVMe)",
    manufacturer: "Western Digital",
    entityCode: "DEF",
    entityName: "PT DEF",
    locationName: "Jakarta HQ - Floor 2",
    qtyTotal: 4,
    minAmt: 1,
    purchaseCostIdr: 1420000,
    purchaseDate: "2026-10-08",
    notes: "Desktop engineering & VM build storage pool.",
    installations: [
      {
        id: "inst-6",
        assetId: "def-pc-261005-002",
        assetTag: "DEF/PC/261005/002",
        deviceName: "DEFPCSLS-001",
        assetModel: "Dell OptiPlex 7010 SFF",
        quantity: 1,
        installedBy: "Admin Demo",
        installedAt: "2026-10-12",
        notes: "Secondary scratch NVMe drive for CAD exports.",
      },
    ],
  },
  {
    id: "db-cmp-key-001",
    partCode: "DB-CMP-KEY-001",
    serialOrBatch: "5N20W68190",
    name: "Dell Latitude 3410 Backlit Replacement Keyboard (US)",
    category: "Input & Display",
    manufacturer: "Dell",
    entityCode: "DB",
    entityName: "PT Daya Buana",
    locationName: "IT Storage Room A",
    qtyTotal: 3,
    minAmt: 1,
    purchaseCostIdr: 490000,
    purchaseDate: "2026-08-19",
    notes: "Donor/replacement keyboard assembly for Latitude 34xx fleet.",
    installations: [
      {
        id: "inst-7",
        assetId: "db-nb-210901-004",
        assetTag: "DB/NB/210901/004",
        deviceName: "DBNBFAT-004",
        assetModel: "Dell Latitude 3410",
        quantity: 1,
        installedBy: "Rafi Pratama",
        installedAt: "2026-11-30",
        notes: "Replaced missing Esc & Ctrl keys during check-in refurbishment.",
      },
    ],
  },
];
