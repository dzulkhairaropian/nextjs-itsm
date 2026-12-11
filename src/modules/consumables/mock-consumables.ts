import type { StatusTone } from "@/modules/itam/mock-assets";

export type ConsumableUnit = "pcs" | "box" | "pack" | "rim" | "roll";

export type ConsumableCategory =
  | "Peripherals"
  | "Cables & Adapters"
  | "Printing & Toner"
  | "Storage & Media"
  | "Networking";

export type ConsumableMovementType =
  | "Restock"
  | "Issue / handover"
  | "Adjustment"
  | "Transfer";

export type ConsumableMovementRecord = {
  id: string;
  type: ConsumableMovementType;
  qtyDelta: number;
  balanceAfter: number;
  referenceNo: string | null;
  actor: string;
  recipientOrSource: string;
  date: string;
  notes: string;
};

export type ConsumableRecord = {
  id: string;
  sku: string;
  itemCode: string;
  name: string;
  category: ConsumableCategory;
  manufacturer: string;
  entityCode: "DB" | "ABC" | "DEF";
  entityName: string;
  locationName: string;
  unit: ConsumableUnit;
  qtyAvailable: number;
  minAmt: number;
  unitCostIdr: number;
  requestable: boolean;
  notes: string | null;
  lastRestockedAt: string;
  movements: ConsumableMovementRecord[];
};

export type StockHealth = "healthy" | "low" | "out";

export const STOCK_HEALTH_META: Record<
  StockHealth,
  { label: string; tone: StatusTone }
> = {
  healthy: { label: "In Stock", tone: "emerald" },
  low: { label: "Low Stock", tone: "amber" },
  out: { label: "Out of Stock", tone: "rose" },
};

export function getStockHealth(
  qtyAvailable: number,
  minAmt: number,
): StockHealth {
  if (qtyAvailable <= 0) return "out";
  if (qtyAvailable <= minAmt) return "low";
  return "healthy";
}

export function getSuggestedReorderQty(
  qtyAvailable: number,
  minAmt: number,
): number {
  const target = Math.max(minAmt * 2, minAmt + 5, 10);
  return Math.max(0, target - qtyAvailable);
}

export const MOCK_CONSUMABLES: ConsumableRecord[] = [
  {
    id: "db-con-mou-001",
    sku: "DB-CON-MOU-001",
    itemCode: "LOGI-M331-BLK",
    name: "Logitech M331 Silent Plus Wireless Mouse",
    category: "Peripherals",
    manufacturer: "Logitech",
    entityCode: "DB",
    entityName: "PT Daya Buana",
    locationName: "IT Storage Room A",
    unit: "pcs",
    qtyAvailable: 3,
    minAmt: 5,
    unitCostIdr: 245000,
    requestable: true,
    notes: "Standard wireless mouse bundled with new laptop handovers.",
    lastRestockedAt: "2026-11-18",
    movements: [
      {
        id: "mov-101",
        type: "Issue / handover",
        qtyDelta: -1,
        balanceAfter: 3,
        referenceNo: "HANDOVER/DB/HO/2612/0001",
        actor: "Admin Demo",
        recipientOrSource: "Dina Kusuma (FAT)",
        date: "2026-12-07",
        notes: "Issued alongside ThinkPad L14 Gen 4 onboarding kit.",
      },
      {
        id: "mov-100",
        type: "Restock",
        qtyDelta: 10,
        balanceAfter: 10,
        referenceNo: "PO-DB-2611-084",
        actor: "Admin Demo",
        recipientOrSource: "PT Bhinneka Mentari Dimensi",
        date: "2026-11-18",
        notes: "Monthly Q4 peripheral replenishment.",
      },
    ],
  },
  {
    id: "db-con-bag-001",
    sku: "DB-CON-BAG-001",
    itemCode: "LEN-B210-15",
    name: "Lenovo Casual Toploader Backpack 15.6\"",
    category: "Peripherals",
    manufacturer: "Lenovo",
    entityCode: "DB",
    entityName: "PT Daya Buana",
    locationName: "IT Storage Room A",
    unit: "pcs",
    qtyAvailable: 14,
    minAmt: 6,
    unitCostIdr: 310000,
    requestable: true,
    notes: "Included in standard onboarding kit for mobile notebook users.",
    lastRestockedAt: "2026-11-28",
    movements: [
      {
        id: "mov-102",
        type: "Issue / handover",
        qtyDelta: -1,
        balanceAfter: 14,
        referenceNo: "HANDOVER/DB/HO/2612/0001",
        actor: "Admin Demo",
        recipientOrSource: "Dina Kusuma (FAT)",
        date: "2026-12-07",
        notes: "Issued with ThinkPad L14 handover.",
      },
      {
        id: "mov-103",
        type: "Restock",
        qtyDelta: 15,
        balanceAfter: 15,
        referenceNo: "PO-DB-2611-091",
        actor: "Admin Demo",
        recipientOrSource: "PT Ingram Micro Indonesia",
        date: "2026-11-28",
        notes: "Stocked for Q4-Q1 onboarding batch.",
      },
    ],
  },
  {
    id: "db-con-ton-001",
    sku: "DB-CON-TON-001",
    itemCode: "EPS-LX300-RIB",
    name: "Epson LX-300+II Black Fabric Ribbon Cartridge (#8750)",
    category: "Printing & Toner",
    manufacturer: "Epson",
    entityCode: "DB",
    entityName: "PT Daya Buana",
    locationName: "Surabaya Plant - Server Desk",
    unit: "box",
    qtyAvailable: 0,
    minAmt: 4,
    unitCostIdr: 185000,
    requestable: true,
    notes: "Used for warehouse delivery order dot-matrix printers.",
    lastRestockedAt: "2026-10-12",
    movements: [
      {
        id: "mov-104",
        type: "Issue / handover",
        qtyDelta: -2,
        balanceAfter: 0,
        referenceNo: "HANDOVER/DB/CON/2612/0003",
        actor: "Rafi Pratama",
        recipientOrSource: "Supply Chain & Logistics (Surabaya)",
        date: "2026-12-05",
        notes: "Last 2 boxes dispatched for year-end dispatch printing.",
      },
    ],
  },
  {
    id: "db-con-cab-002",
    sku: "DB-CON-CAB-002",
    itemCode: "UGN-HDM-2M",
    name: "Ugreen HDMI 2.0 Braided Display Cable (2 Meter)",
    category: "Cables & Adapters",
    manufacturer: "Ugreen",
    entityCode: "DB",
    entityName: "PT Daya Buana",
    locationName: "Jakarta HQ - Floor 2",
    unit: "pcs",
    qtyAvailable: 22,
    minAmt: 8,
    unitCostIdr: 115000,
    requestable: true,
    notes: "Meeting room & dual-monitor workstation spares.",
    lastRestockedAt: "2026-11-30",
    movements: [
      {
        id: "mov-105",
        type: "Restock",
        qtyDelta: 25,
        balanceAfter: 25,
        referenceNo: "PO-DB-2611-099",
        actor: "Admin Demo",
        recipientOrSource: "Direct OEM Procurement",
        date: "2026-11-30",
        notes: "HQ meeting room cable refresh.",
      },
      {
        id: "mov-106",
        type: "Issue / handover",
        qtyDelta: -3,
        balanceAfter: 22,
        referenceNo: "HANDOVER/DB/CON/2612/0004",
        actor: "Rafi Pratama",
        recipientOrSource: "Meeting Room Floor 4",
        date: "2026-12-03",
        notes: "Replaced worn HDMI cables in Boardroom A & B.",
      },
    ],
  },
  {
    id: "abc-con-net-001",
    sku: "ABC-CON-NET-001",
    itemCode: "BEL-CAT6-305",
    name: "Belden Cat6 UTP Patch Cable Roll (305m Box)",
    category: "Networking",
    manufacturer: "Belden",
    entityCode: "ABC",
    entityName: "PT ABC",
    locationName: "PT ABC - Floor 7",
    unit: "box",
    qtyAvailable: 2,
    minAmt: 2,
    unitCostIdr: 2350000,
    requestable: false,
    notes: "Technician-only structured cabling pool.",
    lastRestockedAt: "2026-10-25",
    movements: [
      {
        id: "mov-107",
        type: "Adjustment",
        qtyDelta: -1,
        balanceAfter: 2,
        referenceNo: "SO/ABC/2611/002",
        actor: "Admin Demo",
        recipientOrSource: "PT ABC Server Rack B",
        date: "2026-11-29",
        notes: "Consumed during Floor 7 AP expansion.",
      },
    ],
  },
  {
    id: "abc-con-adp-003",
    sku: "ABC-CON-ADP-003",
    itemCode: "ANK-USBC-HUB",
    name: "Anker 7-in-1 USB-C Hub Adapter (HDMI + RJ45)",
    category: "Cables & Adapters",
    manufacturer: "Anker",
    entityCode: "ABC",
    entityName: "PT ABC",
    locationName: "PT ABC - Floor 7",
    unit: "pcs",
    qtyAvailable: 11,
    minAmt: 5,
    unitCostIdr: 580000,
    requestable: true,
    notes: "Issued to MacBook Pro & ultrabook users.",
    lastRestockedAt: "2026-11-15",
    movements: [
      {
        id: "mov-108",
        type: "Issue / handover",
        qtyDelta: -1,
        balanceAfter: 11,
        referenceNo: "HANDOVER/ABC/HO/2611/0009",
        actor: "Admin Demo",
        recipientOrSource: "Nadia Putri (Sales)",
        date: "2026-11-20",
        notes: "Bundled with MacBook Pro 14 M3 Pro.",
      },
    ],
  },
  {
    id: "def-con-sto-001",
    sku: "DEF-CON-STO-001",
    itemCode: "SAM-T7-1TB",
    name: "Samsung T7 Shield Portable SSD 1TB",
    category: "Storage & Media",
    manufacturer: "Samsung",
    entityCode: "DEF",
    entityName: "PT DEF",
    locationName: "Jakarta HQ - Floor 2",
    unit: "pcs",
    qtyAvailable: 4,
    minAmt: 4,
    unitCostIdr: 1650000,
    requestable: true,
    notes: "Encrypted external backup drives for creative & engineering teams.",
    lastRestockedAt: "2026-11-05",
    movements: [
      {
        id: "mov-109",
        type: "Issue / handover",
        qtyDelta: -2,
        balanceAfter: 4,
        referenceNo: "HANDOVER/DEF/CON/2611/0002",
        actor: "Admin Demo",
        recipientOrSource: "PT DEF Engineering",
        date: "2026-11-22",
        notes: "Offsite project archive kits.",
      },
    ],
  },
  {
    id: "db-con-lbl-001",
    sku: "DB-CON-LBL-001",
    itemCode: "ZEB-5030-1K",
    name: "Thermal Asset Sticker Roll 50x30mm (1,000 pcs/roll)",
    category: "Printing & Toner",
    manufacturer: "Zebra",
    entityCode: "DB",
    entityName: "PT Daya Buana",
    locationName: "IT Storage Room A",
    unit: "roll",
    qtyAvailable: 9,
    minAmt: 3,
    unitCostIdr: 95000,
    requestable: false,
    notes: "Polyester tear-resistant thermal labels for QR asset tags.",
    lastRestockedAt: "2026-12-01",
    movements: [
      {
        id: "mov-110",
        type: "Restock",
        qtyDelta: 6,
        balanceAfter: 9,
        referenceNo: "PO-DB-2612-002",
        actor: "Admin Demo",
        recipientOrSource: "PT Astra Graphia",
        date: "2026-12-01",
        notes: "Replenished ahead of Q4 hardware intake.",
      },
    ],
  },
];
