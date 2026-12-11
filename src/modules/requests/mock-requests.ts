import type { StatusTone } from "@/modules/itam/mock-assets";
import type { KitItemTemplate } from "@/modules/requests/schema";

export type RequestType = "asset" | "consumable" | "kit";
export type RequestStatusCode =
  | "PENDING"
  | "APPROVED"
  | "FULFILLED"
  | "REJECTED";

export type AssetRequestRecord = {
  id: string;
  requestNumber: string;
  requestType: RequestType;
  entityCode: "DB" | "ABC" | "DEF";
  entityName: string;
  requesterName: string;
  requesterEmail: string;
  itemName: string;
  targetCode?: string | null;
  quantity: number;
  reason: string;
  statusCode: RequestStatusCode;
  reviewedByName: string | null;
  reviewedAt: string | null;
  reviewNotes: string | null;
  linkedhandoverNumber: string | null;
  createdAt: string;
};

export type AssetKitRecord = {
  id: string;
  code: string;
  name: string;
  entityCode: "GRPA" | "DB" | "ABC" | "DEF";
  isRecursive: boolean;
  description: string;
  items: KitItemTemplate[];
  isActive: boolean;
  createdAt: string;
};

export const REQUEST_STATUS_META: Record<
  RequestStatusCode,
  { label: string; tone: StatusTone }
> = {
  PENDING: { label: "Pending Approval", tone: "amber" },
  APPROVED: { label: "Approved", tone: "sky" },
  FULFILLED: { label: "Fulfilled & handover Issued", tone: "emerald" },
  REJECTED: { label: "Rejected", tone: "rose" },
};

export const MOCK_ASSET_REQUESTS: AssetRequestRecord[] = [
  {
    id: "req-db-2612-0001",
    requestNumber: "REQ/DB/2612/0001",
    requestType: "consumable",
    entityCode: "DB",
    entityName: "PT Daya Buana",
    requesterName: "Rani Kusuma",
    requesterEmail: "rani.kusuma@dayabuana.co.id",
    itemName: "Logitech M331 Silent Plus Wireless Mouse",
    targetCode: "DB-CON-MOU-001",
    quantity: 1,
    reason: "Replacement wireless mouse for Finance workstation (scroll wheel faulty).",
    statusCode: "PENDING",
    reviewedByName: null,
    reviewedAt: null,
    reviewNotes: null,
    linkedhandoverNumber: null,
    createdAt: "2026-12-08 09:15",
  },
  {
    id: "req-db-2612-0002",
    requestNumber: "REQ/DB/2612/0002",
    requestType: "asset",
    entityCode: "DB",
    entityName: "PT Daya Buana",
    requesterName: "Bima Santoso",
    requesterEmail: "bima.santoso@dayabuana.co.id",
    itemName: "Dell UltraSharp U2422H 24-inch Monitor",
    targetCode: "MON",
    quantity: 1,
    reason: "Dual-display ergonomics setup for Q1 budgeting & ERP reconciliation.",
    statusCode: "APPROVED",
    reviewedByName: "Alex Pratama",
    reviewedAt: "2026-12-08 11:30",
    reviewNotes: "Approved — assign available spare monitor from IT Storage Room A.",
    linkedhandoverNumber: null,
    createdAt: "2026-12-07 14:20",
  },
  {
    id: "req-abc-2612-0001",
    requestNumber: "REQ/ABC/2612/0001",
    requestType: "kit",
    entityCode: "ABC",
    entityName: "PT Abdi Buana Cemerlang",
    requesterName: "Hendra Wijaya",
    requesterEmail: "hendra.wijaya@abc.co.id",
    itemName: "Standard Corporate Onboarding Kit",
    targetCode: "KIT-ONB-STD",
    quantity: 1,
    reason: "New Operations Coordinator joining Monday morning.",
    statusCode: "FULFILLED",
    reviewedByName: "Alex Pratama",
    reviewedAt: "2026-12-06 16:00",
    reviewNotes: "Issued ThinkPad L14 + Wireless Mouse + USB-C Hub bundle.",
    linkedhandoverNumber: "HANDOVER/ABC/HO/2612/0001",
    createdAt: "2026-12-06 10:05",
  },
];

export const MOCK_ASSET_KITS: AssetKitRecord[] = [
  {
    id: "kit-onb-std",
    code: "KIT-ONB-STD",
    name: "Standard Corporate Onboarding Kit",
    entityCode: "GRPA",
    isRecursive: true,
    description:
      "Complete day-1 workstation bundle for new Finance, HR, and Operations staff across Holding & Subsidiaries.",
    items: [
      {
        itemType: "asset_model",
        code: "NB",
        name: "14-inch Business Notebook (ThinkPad L14 / Latitude 5420)",
        quantity: 1,
      },
      {
        itemType: "consumable",
        code: "DB-CON-MOU-001",
        name: "Logitech M331 Silent Plus Wireless Mouse",
        quantity: 1,
      },
      {
        itemType: "consumable",
        code: "DB-CON-CAB-001",
        name: "UGREEN USB-C 6-in-1 Gigabit & HDMI Hub",
        quantity: 1,
      },
      {
        itemType: "license",
        code: "DB-LIC-PRD-001",
        name: "Microsoft 365 Business Standard",
        quantity: 1,
      },
    ],
    isActive: true,
    createdAt: "2026-11-15",
  },
  {
    id: "kit-eng-dev",
    code: "KIT-ENG-DEV",
    name: "Engineering & Architecture Workstation Kit",
    entityCode: "GRPA",
    isRecursive: true,
    description:
      "High-memory developer and CAD workstation kit with external 24-inch IPS monitor & JetBrains/IDE seat.",
    items: [
      {
        itemType: "asset_model",
        code: "NB",
        name: "High-Spec Engineering Laptop (16GB/32GB RAM)",
        quantity: 1,
      },
      {
        itemType: "asset_model",
        code: "MON",
        name: "24-inch IPS Ergonomic Display",
        quantity: 1,
      },
      {
        itemType: "consumable",
        code: "DB-CON-MOU-001",
        name: "Wireless Silent Mouse",
        quantity: 1,
      },
      {
        itemType: "license",
        code: "DB-LIC-DEV-001",
        name: "JetBrains All Products Pack",
        quantity: 1,
      },
    ],
    isActive: true,
    createdAt: "2026-11-20",
  },
];
