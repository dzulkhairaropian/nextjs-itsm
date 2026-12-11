import type { StatusTone } from "@/lib/design-system";

export type handoverStatusCode =
  | "DRAFT"
  | "PENDING_SIG"
  | "SIGNED"
  | "REJECTED"
  | "VOID";

export interface handoverStatusDef {
  code: handoverStatusCode;
  label: string;
  tone: StatusTone;
  isDraft: boolean;
  isPendingSignature: boolean;
  isSigned: boolean;
  isRejected: boolean;
  isVoid: boolean;
  isTerminal: boolean;
}

export const handover_STATUS_MAP: Record<handoverStatusCode, handoverStatusDef> = {
  DRAFT: {
    code: "DRAFT",
    label: "Draft",
    tone: "stone",
    isDraft: true,
    isPendingSignature: false,
    isSigned: false,
    isRejected: false,
    isVoid: false,
    isTerminal: false,
  },
  PENDING_SIG: {
    code: "PENDING_SIG",
    label: "Pending Signature",
    tone: "amber",
    isDraft: false,
    isPendingSignature: true,
    isSigned: false,
    isRejected: false,
    isVoid: false,
    isTerminal: false,
  },
  SIGNED: {
    code: "SIGNED",
    label: "Signed",
    tone: "emerald",
    isDraft: false,
    isPendingSignature: false,
    isSigned: true,
    isRejected: false,
    isVoid: false,
    isTerminal: true,
  },
  REJECTED: {
    code: "REJECTED",
    label: "Rejected",
    tone: "rose",
    isDraft: false,
    isPendingSignature: false,
    isSigned: false,
    isRejected: true,
    isVoid: false,
    isTerminal: true,
  },
  VOID: {
    code: "VOID",
    label: "Voided",
    tone: "stone",
    isDraft: false,
    isPendingSignature: false,
    isSigned: false,
    isRejected: false,
    isVoid: true,
    isTerminal: true,
  },
};

export type handoverDocTypeCode = "HO" | "LN" | "RT" | "TR";

export const handover_DOC_TYPE_META: Record<
  handoverDocTypeCode,
  { code: handoverDocTypeCode; label: string; tone: StatusTone }
> = {
  HO: { code: "HO", label: "Handover", tone: "purple" },
  LN: { code: "LN", label: "Temporary Loan", tone: "amber" },
  RT: { code: "RT", label: "Return / Check-In", tone: "sky" },
  TR: { code: "TR", label: "Transfer", tone: "emerald" },
};

export interface SignaturePoint {
  x: number;
  y: number;
}

export type SignatureStroke = SignaturePoint[];

/**
 * SEC-04 compliant signature payload: strictly stroke coordinates and/or PNG base64
 * (never SVG).
 */
export interface handoverSignaturePayload {
  strokes: SignatureStroke[];
  pngDataUrl: string | null;
  signedAt: string;
  signerName: string;
  signerEmail: string;
}

export type handoverItemKind = "asset" | "consumable";

export interface handoverDocumentItem {
  id: string;
  itemKind: handoverItemKind;
  sourceId: string;
  primaryCode: string;
  secondaryCode: string | null;
  name: string;
  serialOrUnit: string;
  qty: number;
  unitLabel: string;
}

export interface handoverDocumentRecord {
  id: string;
  handoverNumber: string;
  verificationToken: string;
  docType: handoverDocTypeCode;
  status: handoverStatusDef;
  entityCode: "DB" | "ABC" | "DEF";
  entityName: string;
  departmentCode: string;
  departmentName: string;
  locationName: string;
  issuedByName: string;
  issuedByEmail: string;
  receivedByName: string;
  receivedByEmail: string;
  receivedByEmpNo: string;
  supervisorName: string | null;
  issuedAt: string;
  expectedReturnDate: string | null;
  signedAt: string | null;
  rejectedAt: string | null;
  voidedAt: string | null;
  rolledBackAt: string | null;
  rejectionReason: string | null;
  signature: handoverSignaturePayload | null;
  notes: string;
  items: handoverDocumentItem[];
}

export function maskRecipientInitials(fullName: string): string {
  return fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => {
      if (part.length <= 1) return `${part}*`;
      return `${part[0]}${"*".repeat(Math.min(part.length - 1, 4))}`;
    })
    .join(" ");
}

export const MOCK_handover_DOCUMENTS: handoverDocumentRecord[] = [
  {
    id: "handover-db-ho-2612-0001",
    handoverNumber: "HANDOVER/DB/HO/2612/0001",
    verificationToken: "handover-DB-HO-2612-0001",
    docType: "HO",
    status: handover_STATUS_MAP.PENDING_SIG,
    entityCode: "DB",
    entityName: "PT Daya Buana",
    departmentCode: "FAT",
    departmentName: "Finance & Tax",
    locationName: "Jakarta HQ - Floor 4",
    issuedByName: "Alex Pratama",
    issuedByEmail: "admin@group-a.local",
    receivedByName: "Dina Kusuma",
    receivedByEmail: "dina.kusuma@pt-db.local",
    receivedByEmpNo: "EMP-DB-014",
    supervisorName: "Budi Santoso",
    issuedAt: "2026-12-07",
    expectedReturnDate: null,
    signedAt: null,
    rejectedAt: null,
    voidedAt: null,
    rolledBackAt: null,
    rejectionReason: null,
    signature: null,
    notes: "Onboarding workstation + wireless mouse + laptop backpack.",
    items: [
      {
        id: "bi-1",
        itemKind: "asset",
        sourceId: "db-nb-261207-007",
        primaryCode: "DB/NB/261207/007",
        secondaryCode: "DBNBFAT-001",
        name: "Lenovo ThinkPad L14 Gen 4",
        serialOrUnit: "PF4X9012",
        qty: 1,
        unitLabel: "1 Unit",
      },
      {
        id: "bi-2",
        itemKind: "consumable",
        sourceId: "db-con-mou-001",
        primaryCode: "DB-CON-MOU-001",
        secondaryCode: "LOGI-M331-BLK",
        name: "Logitech M331 Silent Plus Wireless Mouse",
        serialOrUnit: "pcs",
        qty: 1,
        unitLabel: "1 pcs",
      },
      {
        id: "bi-3",
        itemKind: "consumable",
        sourceId: "db-con-bag-001",
        primaryCode: "DB-CON-BAG-001",
        secondaryCode: "LEN-BAG-14",
        name: "Lenovo Business Casual 14-inch Backpack",
        serialOrUnit: "pcs",
        qty: 1,
        unitLabel: "1 pcs",
      },
    ],
  },
  {
    id: "handover-db-ho-2402-0008",
    handoverNumber: "HANDOVER/DB/HO/2402/0008",
    verificationToken: "handover-DB-HO-2402-0008",
    docType: "HO",
    status: handover_STATUS_MAP.SIGNED,
    entityCode: "DB",
    entityName: "PT Daya Buana",
    departmentCode: "TS",
    departmentName: "Technical Support",
    locationName: "Jakarta HQ - Floor 2",
    issuedByName: "Alex Pratama",
    issuedByEmail: "admin@group-a.local",
    receivedByName: "Bramasta",
    receivedByEmail: "bramasta@pt-db.local",
    receivedByEmpNo: "EMP-DB-021",
    supervisorName: "Rafi Pratama",
    issuedAt: "2024-02-10",
    expectedReturnDate: null,
    signedAt: "2024-02-10 14:22",
    rejectedAt: null,
    voidedAt: null,
    rolledBackAt: null,
    rejectionReason: null,
    signature: {
      strokes: [
        [
          { x: 36, y: 84 },
          { x: 58, y: 42 },
          { x: 82, y: 76 },
          { x: 112, y: 46 },
          { x: 146, y: 74 },
          { x: 184, y: 58 },
        ],
      ],
      pngDataUrl: null,
      signedAt: "2024-02-10 14:22",
      signerName: "Bramasta",
      signerEmail: "bramasta@pt-db.local",
    },
    notes: "Field diagnostic laptop handover.",
    items: [
      {
        id: "bi-4",
        itemKind: "asset",
        sourceId: "db-nb-240209-008",
        primaryCode: "DB/NB/240209/008",
        secondaryCode: "DBNBTS-008",
        name: "Acer Nitro V15",
        serialOrUnit: "NHQMMAA002",
        qty: 1,
        unitLabel: "1 Unit",
      },
    ],
  },
  {
    id: "handover-abc-ho-2611-0003",
    handoverNumber: "HANDOVER/ABC/HO/2611/0003",
    verificationToken: "handover-ABC-HO-2611-0003",
    docType: "HO",
    status: handover_STATUS_MAP.SIGNED,
    entityCode: "ABC",
    entityName: "PT ABC",
    departmentCode: "HRD",
    departmentName: "Human Resources",
    locationName: "Surabaya Branch - Floor 3",
    issuedByName: "Alex Pratama",
    issuedByEmail: "admin@group-a.local",
    receivedByName: "Nadia Permata",
    receivedByEmail: "nadia@pt-abc.local",
    receivedByEmpNo: "EMP-ABC-009",
    supervisorName: "Hendra Wijaya",
    issuedAt: "2026-11-12",
    expectedReturnDate: null,
    signedAt: "2026-11-12 11:05",
    rejectedAt: null,
    voidedAt: null,
    rolledBackAt: null,
    rejectionReason: null,
    signature: {
      strokes: [
        [
          { x: 40, y: 70 },
          { x: 90, y: 38 },
          { x: 130, y: 78 },
          { x: 195, y: 48 },
        ],
      ],
      pngDataUrl: null,
      signedAt: "2026-11-12 11:05",
      signerName: "Nadia Permata",
      signerEmail: "nadia@pt-abc.local",
    },
    notes: "HR recruitment workstation assignment.",
    items: [
      {
        id: "bi-5",
        itemKind: "asset",
        sourceId: "abc-nb-261102-003",
        primaryCode: "ABC/NB/261102/003",
        secondaryCode: "ABCNBHR-003",
        name: "Dell Latitude 5440",
        serialOrUnit: "DL5440XYZ99",
        qty: 1,
        unitLabel: "1 Unit",
      },
    ],
  },
  {
    id: "handover-def-ln-2612-0002",
    handoverNumber: "HANDOVER/DEF/LN/2612/0002",
    verificationToken: "handover-DEF-LN-2612-0002",
    docType: "LN",
    status: handover_STATUS_MAP.REJECTED,
    entityCode: "DEF",
    entityName: "PT DEF",
    departmentCode: "OPS",
    departmentName: "Operations",
    locationName: "Bandung Hub",
    issuedByName: "Alex Pratama",
    issuedByEmail: "admin@group-a.local",
    receivedByName: "Rizky Mahendra",
    receivedByEmail: "rizky@pt-def.local",
    receivedByEmpNo: "EMP-DEF-004",
    supervisorName: null,
    issuedAt: "2026-12-03",
    expectedReturnDate: "2026-12-17",
    signedAt: null,
    rejectedAt: "2026-12-03 16:40",
    voidedAt: null,
    rolledBackAt: "2026-12-03 16:40",
    rejectionReason: "Incorrect keyboard layout requested; switched to 15-inch pool unit.",
    signature: null,
    notes: "Temporary site survey loaner (rolled back).",
    items: [
      {
        id: "bi-6",
        itemKind: "asset",
        sourceId: "def-nb-250814-001",
        primaryCode: "DEF/NB/250814/001",
        secondaryCode: "DEFNBOP-001",
        name: "HP ProBook 440 G10",
        serialOrUnit: "5CD41088AA",
        qty: 1,
        unitLabel: "1 Unit",
      },
    ],
  },
];
