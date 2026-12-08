export type LicenseCategory =
  | "Productivity Suite"
  | "Operating System"
  | "Design & CAD"
  | "Developer Tools"
  | "Security & Endpoint";

export type LicenseSeatRecord = {
  id: string;
  seatNumber: number;
  assignedType: "user" | "asset" | null;
  assignedTargetId: string | null;
  assignedName: string | null;
  assignedMeta: string | null;
  assignedAt: string | null;
  previousAssigneeName?: string | null;
  previousAssignedMeta?: string | null;
  previousAssignedAt?: string | null;
  notes: string | null;
};

export type LicenseRecord = {
  id: string;
  licenseCode: string;
  name: string;
  category: LicenseCategory;
  manufacturer: string;
  supplier: string;
  entityCode: "DB" | "ABC" | "DEF";
  entityName: string;
  productKey: string;
  totalSeats: number;
  licensedToName: string;
  licensedToEmail: string;
  purchaseDate: string;
  expirationDate: string | null;
  purchaseCostIdr: number;
  maintained: boolean;
  reassignable: boolean;
  notes: string | null;
  seats: LicenseSeatRecord[];
};

export type LicenseExpirationState =
  | "Perpetual"
  | "Active"
  | "Expiring Soon"
  | "Expired";

export function getLicenseExpirationState(
  expirationDate: string | null,
): LicenseExpirationState {
  if (!expirationDate) return "Perpetual";
  const ref = new Date("2026-12-07").getTime();
  const exp = new Date(expirationDate).getTime();
  if (!Number.isFinite(exp)) return "Active";
  const diffDays = (exp - ref) / (1000 * 60 * 60 * 24);
  if (diffDays < 0) return "Expired";
  if (diffDays <= 90) return "Expiring Soon";
  return "Active";
}

export function getAllocatedSeatsCount(license: LicenseRecord): number {
  return license.seats.filter((s) => s.assignedType !== null).length;
}

export function getAvailableSeatsCount(license: LicenseRecord): number {
  return Math.max(0, license.totalSeats - getAllocatedSeatsCount(license));
}

export function maskProductKey(key: string): string {
  const trimmed = key.trim();
  if (trimmed.length <= 4) return "••••";
  const suffix = trimmed.slice(-4);
  return `••••-••••-••••-${suffix}`;
}

function buildSeatList(
  licenseId: string,
  total: number,
  occupied: Array<Omit<LicenseSeatRecord, "id" | "seatNumber">>,
): LicenseSeatRecord[] {
  return Array.from({ length: total }, (_, idx) => {
    const preset = occupied[idx];
    return {
      id: `${licenseId}-seat-${idx + 1}`,
      seatNumber: idx + 1,
      assignedType: preset?.assignedType ?? null,
      assignedTargetId: preset?.assignedTargetId ?? null,
      assignedName: preset?.assignedName ?? null,
      assignedMeta: preset?.assignedMeta ?? null,
      assignedAt: preset?.assignedAt ?? null,
      notes: preset?.notes ?? null,
    };
  });
}

export const MOCK_LICENSES: LicenseRecord[] = [
  {
    id: "db-lic-prd-001",
    licenseCode: "DB-LIC-PRD-001",
    name: "Microsoft 365 Business Premium",
    category: "Productivity Suite",
    manufacturer: "Microsoft",
    supplier: "PT Bhinneka Mentari Dimensi",
    entityCode: "DB",
    entityName: "PT Daya Buana",
    productKey: "M365BP-DB88-K92Q-7712-X49P",
    totalSeats: 8,
    licensedToName: "PT Daya Buana IT Operations",
    licensedToEmail: "it-licensing@dayabuana.co.id",
    purchaseDate: "2026-01-15",
    expirationDate: "2027-01-15",
    purchaseCostIdr: 28800000,
    maintained: true,
    reassignable: true,
    notes: "Annual CSP tenant pool including Exchange, Teams, Intune, and Defender.",
    seats: buildSeatList("db-lic-prd-001", 8, [
      {
        assignedType: "user",
        assignedTargetId: "u-dina",
        assignedName: "Dina Kusuma",
        assignedMeta: "dina.kusuma@dayabuana.co.id · FAT",
        assignedAt: "2026-12-07",
        notes: "Provisioned during laptop onboarding.",
      },
      {
        assignedType: "user",
        assignedTargetId: "u-rafi",
        assignedName: "Rafi Pratama",
        assignedMeta: "rafi.pratama@dayabuana.co.id · IT",
        assignedAt: "2026-02-10",
        notes: "IT Systems Administrator seat.",
      },
      {
        assignedType: "user",
        assignedTargetId: "u-budi",
        assignedName: "Budi Santoso",
        assignedMeta: "budi.santoso@dayabuana.co.id · SCL",
        assignedAt: "2026-03-01",
        notes: "Logistics operations lead.",
      },
      {
        assignedType: "user",
        assignedTargetId: "u-sahat",
        assignedName: "Sahat Maruli",
        assignedMeta: "sahat.maruli@dayabuana.co.id · SLS",
        assignedAt: "2026-04-12",
        notes: "Sales division seat.",
      },
      {
        assignedType: "user",
        assignedTargetId: "u-hendra",
        assignedName: "Hendra Wijaya",
        assignedMeta: "hendra.wijaya@dayabuana.co.id · IT",
        assignedAt: "2026-01-20",
        notes: "Head of IT.",
      },
    ]),
  },
  {
    id: "db-lic-os-001",
    licenseCode: "DB-LIC-OS-001",
    name: "Windows 11 Pro Retail / MAK Volume",
    category: "Operating System",
    manufacturer: "Microsoft",
    supplier: "PT Ingram Micro Indonesia",
    entityCode: "DB",
    entityName: "PT Daya Buana",
    productKey: "W11PR-992X-44KV-882M-F91B",
    totalSeats: 6,
    licensedToName: "PT Daya Buana Workstation Pool",
    licensedToEmail: "it-licensing@dayabuana.co.id",
    purchaseDate: "2025-11-01",
    expirationDate: null,
    purchaseCostIdr: 16200000,
    maintained: false,
    reassignable: false,
    notes: "Perpetual OS keys bound to specific hardware motherboards.",
    seats: buildSeatList("db-lic-os-001", 6, [
      {
        assignedType: "asset",
        assignedTargetId: "db-nb-261207-007",
        assignedName: "DB/NB/261207/007",
        assignedMeta: "DBNBFAT-001 · Lenovo ThinkPad L14 Gen 4",
        assignedAt: "2026-12-01",
        notes: "Activated via KMS/MAK during staging.",
      },
      {
        assignedType: "asset",
        assignedTargetId: "db-nb-240209-008",
        assignedName: "DB/NB/240209/008",
        assignedMeta: "DBNBTS-001 · Lenovo ThinkPad E14 Gen 5",
        assignedAt: "2024-02-09",
        notes: "Active OEM/Volume bind.",
      },
      {
        assignedType: "asset",
        assignedTargetId: "db-nb-220401-004",
        assignedName: "DB/NB/220401/004",
        assignedMeta: "DBNBTS-002 · Dell Latitude 5420",
        assignedAt: "2022-04-01",
        notes: "Installed on Dell Latitude 5420.",
      },
      {
        assignedType: "asset",
        assignedTargetId: "db-nb-220301-003",
        assignedName: "DB/NB/220301/003",
        assignedMeta: "DBNBSLS-001 · Lenovo IdeaPad Slim 3",
        assignedAt: "2022-03-01",
        notes: "Assigned to sales unit.",
      },
    ]),
  },
  {
    id: "abc-lic-cad-001",
    licenseCode: "ABC-LIC-CAD-001",
    name: "Adobe Creative Cloud All Apps Teams",
    category: "Design & CAD",
    manufacturer: "Adobe",
    supplier: "PT Astra Graphia",
    entityCode: "ABC",
    entityName: "PT ABC",
    productKey: "ADBE-CCAT-5510-891Z-Q33L",
    totalSeats: 3,
    licensedToName: "PT ABC Creative & Marketing",
    licensedToEmail: "creative@ptabc.co.id",
    purchaseDate: "2025-12-20",
    expirationDate: "2026-12-20",
    purchaseCostIdr: 39600000,
    maintained: true,
    reassignable: true,
    notes: "Renewal due within 13 days — Finance PO required.",
    seats: buildSeatList("abc-lic-cad-001", 3, [
      {
        assignedType: "user",
        assignedTargetId: "u-nadia",
        assignedName: "Nadia Putri",
        assignedMeta: "nadia.putri@ptabc.co.id · SLS",
        assignedAt: "2025-12-22",
        notes: "Primary brand designer seat.",
      },
      {
        assignedType: "user",
        assignedTargetId: "u-clara",
        assignedName: "Clara Wijaya",
        assignedMeta: "clara.wijaya@ptabc.co.id · MKT",
        assignedAt: "2026-01-10",
        notes: "Video & social campaign workstation.",
      },
      {
        assignedType: "asset",
        assignedTargetId: "abc-nb-261114-003",
        assignedName: "ABC/NB/261114/003",
        assignedMeta: "ABCNBSLS-001 · Apple MacBook Pro 14 M3 Pro",
        assignedAt: "2026-11-15",
        notes: "Shared creative studio MacBook.",
      },
    ]),
  },
  {
    id: "db-lic-sec-001",
    licenseCode: "DB-LIC-SEC-001",
    name: "CrowdStrike Falcon Pro Endpoint Protection",
    category: "Security & Endpoint",
    manufacturer: "CrowdStrike",
    supplier: "Direct OEM Procurement",
    entityCode: "DB",
    entityName: "PT Daya Buana",
    productKey: "CSFP-CID8-9104-77AE-V21N",
    totalSeats: 10,
    licensedToName: "Group A Endpoint Security",
    licensedToEmail: "secops@dayabuana.co.id",
    purchaseDate: "2026-05-01",
    expirationDate: "2027-05-01",
    purchaseCostIdr: 19500000,
    maintained: true,
    reassignable: true,
    notes: "Mandatory EDR agent deployed across active laptops and desktops.",
    seats: buildSeatList("db-lic-sec-001", 10, [
      {
        assignedType: "asset",
        assignedTargetId: "db-nb-261207-007",
        assignedName: "DB/NB/261207/007",
        assignedMeta: "DBNBFAT-001 · Lenovo ThinkPad L14 Gen 4",
        assignedAt: "2026-12-01",
        notes: "Sensor active & healthy.",
      },
      {
        assignedType: "asset",
        assignedTargetId: "db-nb-240209-008",
        assignedName: "DB/NB/240209/008",
        assignedMeta: "DBNBTS-001 · Lenovo ThinkPad E14 Gen 5",
        assignedAt: "2026-05-02",
        notes: "Sensor active.",
      },
      {
        assignedType: "asset",
        assignedTargetId: "def-pc-261005-002",
        assignedName: "DEF/PC/261005/002",
        assignedMeta: "DEFPCSLS-001 · Dell OptiPlex 7010 SFF",
        assignedAt: "2026-10-06",
        notes: "Desktop protection.",
      },
    ]),
  },
  {
    id: "def-lic-dev-001",
    licenseCode: "DEF-LIC-DEV-001",
    name: "JetBrains All Products Pack (Commercial)",
    category: "Developer Tools",
    manufacturer: "JetBrains",
    supplier: "PT Bhinneka Mentari Dimensi",
    entityCode: "DEF",
    entityName: "PT DEF",
    productKey: "JBAP-3302-991X-614P-K80D",
    totalSeats: 4,
    licensedToName: "PT DEF Software Engineering",
    licensedToEmail: "eng@ptdef.co.id",
    purchaseDate: "2025-11-10",
    expirationDate: "2026-11-10",
    purchaseCostIdr: 14800000,
    maintained: false,
    reassignable: true,
    notes: "Subscription expired last month — awaiting engineering renewal sign-off.",
    seats: buildSeatList("def-lic-dev-001", 4, [
      {
        assignedType: "user",
        assignedTargetId: "u-arief",
        assignedName: "Arief Nugroho",
        assignedMeta: "arief@ptdef.co.id · ENG",
        assignedAt: "2025-11-12",
        notes: "IntelliJ IDEA & DataGrip.",
      },
      {
        assignedType: "user",
        assignedTargetId: "u-maya",
        assignedName: "Maya Lin",
        assignedMeta: "maya@ptdef.co.id · ENG",
        assignedAt: "2025-11-14",
        notes: "WebStorm seat.",
      },
    ]),
  },
];
