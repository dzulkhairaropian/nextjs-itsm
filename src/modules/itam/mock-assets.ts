export type StatusTone =
  | "emerald"
  | "sky"
  | "amber"
  | "rose"
  | "purple"
  | "stone";

export type AssetStatusDef = {
  code:
    | "RTD"
    | "DEPLOYED"
    | "REPAIR"
    | "BROKEN"
    | "DISPOSED"
    | "LOANER"
    | "DRAFT"
    | "FOR_SALE";
  label: string;
  tone: StatusTone;
  isDeployable: boolean;
  isDeployed: boolean;
  isInRepair: boolean;
  isBroken: boolean;
  isTerminal: boolean;
};

export type AssetCustodyRecord = {
  id: string;
  eventType: "Handover" | "Return" | "Transfer" | "Audit";
  handoverNumber: string | null;
  actor: string;
  target: string;
  date: string;
  notes: string;
};

export type AssetMaintenanceRecord = {
  id: string;
  type: string;
  vendor: string;
  costIdr: number;
  date: string;
  summary: string;
};

export type AssetComponentRecord = {
  code: string;
  name: string;
  category: string;
  installedAt: string;
};

export type AssetTicketRecord = {
  code: string;
  subject: string;
  priority: "Critical" | "High" | "Medium" | "Low";
  status: string;
  updatedAt: string;
};

export type AssetAuditRecord = {
  id: string;
  action: string;
  actor: string;
  timestamp: string;
  detail: string;
};

export type AssetRecord = {
  id: string;
  assetTag: string;
  deviceName: string;
  serialNumber: string;
  entityCode: "DB" | "ABC" | "DEF";
  entityName: string;
  productCode: string;
  productName: string;
  category: "Notebook" | "Printer" | "Desktop" | "Monitor";
  brand: string;
  departmentCode: string;
  departmentName: string;
  locationName: string;
  assignedUser: string | null;
  assignedEmail: string | null;
  expectedReturnDate?: string | null;
  notes: string | null;
  addedToday?: boolean;
  status: AssetStatusDef;
  purchaseDate: string;
  purchaseCostIdr: number;
  warrantyUntil: string;
  lastAuditAt: string;
  specs: {
    processor: string;
    memory: string;
    storage: string;
    os: string;
  };
  custodyHistory: AssetCustodyRecord[];
  maintenanceHistory: AssetMaintenanceRecord[];
  installedComponents: AssetComponentRecord[];
  linkedTickets: AssetTicketRecord[];
  auditTrail: AssetAuditRecord[];
};

export const ASSET_STATUS_MAP: Record<AssetStatusDef["code"], AssetStatusDef> = {
  RTD: {
    code: "RTD",
    label: "Ready to Deploy",
    tone: "emerald",
    isDeployable: true,
    isDeployed: false,
    isInRepair: false,
    isBroken: false,
    isTerminal: false,
  },
  DEPLOYED: {
    code: "DEPLOYED",
    label: "Deployed",
    tone: "sky",
    isDeployable: false,
    isDeployed: true,
    isInRepair: false,
    isBroken: false,
    isTerminal: false,
  },
  REPAIR: {
    code: "REPAIR",
    label: "Service & Repair",
    tone: "amber",
    isDeployable: false,
    isDeployed: false,
    isInRepair: true,
    isBroken: false,
    isTerminal: false,
  },
  BROKEN: {
    code: "BROKEN",
    label: "Broken",
    tone: "rose",
    isDeployable: false,
    isDeployed: false,
    isInRepair: false,
    isBroken: true,
    isTerminal: false,
  },
  DISPOSED: {
    code: "DISPOSED",
    label: "Retired",
    tone: "stone",
    isDeployable: false,
    isDeployed: false,
    isInRepair: false,
    isBroken: false,
    isTerminal: true,
  },
  LOANER: {
    code: "LOANER",
    label: "Loaner",
    tone: "purple",
    isDeployable: false,
    isDeployed: true,
    isInRepair: false,
    isBroken: false,
    isTerminal: false,
  },
  DRAFT: {
    code: "DRAFT",
    label: "Draft",
    tone: "stone",
    isDeployable: false,
    isDeployed: false,
    isInRepair: false,
    isBroken: false,
    isTerminal: false,
  },
  FOR_SALE: {
    code: "FOR_SALE",
    label: "Sold / For Sale",
    tone: "purple",
    isDeployable: false,
    isDeployed: false,
    isInRepair: false,
    isBroken: false,
    isTerminal: true,
  },
};

const REFERENCE_YEAR = 2026;
const REFERENCE_MONTH = 12;

export function getAssetAgeYears(purchaseDate: string): number {
  const [yStr, mStr] = purchaseDate.split("-");
  const y = Number(yStr) || REFERENCE_YEAR;
  const m = Number(mStr) || 1;
  const months = Math.max(0, (REFERENCE_YEAR - y) * 12 + (REFERENCE_MONTH - m));
  return Number((months / 12).toFixed(1));
}

export function getWarrantyState(
  warrantyUntil: string,
): "Active" | "Expiring Soon" | "Expired" {
  const [yStr, mStr] = warrantyUntil.split("-");
  const y = Number(yStr) || REFERENCE_YEAR;
  const m = Number(mStr) || 1;
  const diffMonths = (y - REFERENCE_YEAR) * 12 + (m - REFERENCE_MONTH);
  if (diffMonths < 0) return "Expired";
  if (diffMonths <= 3) return "Expiring Soon";
  return "Active";
}

export function formatAcquisitionLabel(purchaseDate: string): string {
  const [yStr, mStr] = purchaseDate.split("-");
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const monthLabel = months[(Number(mStr) || 1) - 1] ?? "Jan";
  return `${monthLabel} ${yStr}`;
}

export const MOCK_ASSETS: AssetRecord[] = [
  {
    id: "db-nb-261207-007",
    assetTag: "DB/NB/261207/007",
    deviceName: "DBNBFAT-001",
    serialNumber: "PF4K9X21",
    entityCode: "DB",
    entityName: "PT Daya Buana",
    productCode: "NB",
    productName: "ThinkPad L14 Gen 4",
    category: "Notebook",
    brand: "Lenovo",
    departmentCode: "FAT",
    departmentName: "Finance, Accounting & Tax",
    locationName: "Jakarta HQ - Floor 4",
    assignedUser: "Dina Kusuma",
    assignedEmail: "dina.kusuma@pt-db.local",
    notes: "Onboarding batch Dec 2026",
    addedToday: true,
    status: ASSET_STATUS_MAP.DEPLOYED,
    purchaseDate: "2026-12-01",
    purchaseCostIdr: 18500000,
    warrantyUntil: "2029-12-01",
    lastAuditAt: "2026-12-07",
    specs: {
      processor: "Intel Core i5-1335U",
      memory: "16 GB DDR4",
      storage: "512 GB NVMe SSD",
      os: "Windows 11 Pro 24H2",
    },
    custodyHistory: [
      {
        id: "c-1",
        eventType: "Handover",
        handoverNumber: "HANDOVER/DB/HO/2612/0001",
        actor: "Alex Pratama",
        target: "Dina Kusuma",
        date: "2026-12-07 09:30",
        notes: "Onboarding handover with wireless mouse and laptop backpack.",
      },
    ],
    maintenanceHistory: [],
    installedComponents: [],
    linkedTickets: [
      {
        code: "TKT/DB/2612/0001",
        subject: "Onboarding Kit (FAT Dept)",
        priority: "Medium",
        status: "In Progress",
        updatedAt: "2026-12-07 09:15",
      },
    ],
    auditTrail: [
      {
        id: "a-1",
        action: "asset.checked_out",
        actor: "Alex Pratama",
        timestamp: "2026-12-07 09:30",
        detail: "Assigned to Dina Kusuma via HANDOVER/DB/HO/2612/0001",
      },
      {
        id: "a-2",
        action: "asset.created",
        actor: "Alex Pratama",
        timestamp: "2026-12-07 08:45",
        detail: "Registered with atomic Asset Tag DB/NB/261207/007",
      },
    ],
  },
  {
    id: "db-nb-240209-008",
    assetTag: "DB/NB/240209/008",
    deviceName: "DBNBTS-008",
    serialNumber: "NHQMMAA002",
    entityCode: "DB",
    entityName: "PT Daya Buana",
    productCode: "NB",
    productName: "Nitro V15",
    category: "Notebook",
    brand: "Acer",
    departmentCode: "TS",
    departmentName: "Technical Support",
    locationName: "Jakarta HQ - Floor 2",
    assignedUser: "Bramasta",
    assignedEmail: "bramasta@pt-db.local",
    expectedReturnDate: "2026-12-18",
    notes: "Field diagnostic workstation",
    status: ASSET_STATUS_MAP.DEPLOYED,
    purchaseDate: "2024-02-09",
    purchaseCostIdr: 15900000,
    warrantyUntil: "2027-02-09",
    lastAuditAt: "2026-11-20",
    specs: {
      processor: "Intel Core i5-13420H",
      memory: "16 GB DDR5",
      storage: "512 GB NVMe SSD",
      os: "Windows 11 Pro",
    },
    custodyHistory: [
      {
        id: "c-2",
        eventType: "Handover",
        handoverNumber: "HANDOVER/DB/HO/2612/0002",
        actor: "Alex Pratama",
        target: "Bramasta",
        date: "2026-12-07 00:00",
        notes: "Field engineering laptop deployment.",
      },
    ],
    maintenanceHistory: [],
    installedComponents: [],
    linkedTickets: [],
    auditTrail: [
      {
        id: "a-3",
        action: "asset.checked_out",
        actor: "Alex Pratama",
        timestamp: "2026-12-07 00:00",
        detail: "Checked out to Bramasta (Technical Support)",
      },
    ],
  },
  {
    id: "db-nb-210401-023",
    assetTag: "DB/NB/210401/023",
    deviceName: "DBNBTS-023",
    serialNumber: "DL3410X882",
    entityCode: "DB",
    entityName: "PT Daya Buana",
    productCode: "NB",
    productName: "Latitude 3410",
    category: "Notebook",
    brand: "Dell",
    departmentCode: "TS",
    departmentName: "Technical Support",
    locationName: "Jakarta HQ - Floor 2",
    assignedUser: "Sahat",
    assignedEmail: "sahat@pt-db.local",
    notes: "Keyboard replaced Oct 2026",
    status: ASSET_STATUS_MAP.DEPLOYED,
    purchaseDate: "2021-04-01",
    purchaseCostIdr: 13200000,
    warrantyUntil: "2024-04-01",
    lastAuditAt: "2026-10-22",
    specs: {
      processor: "Intel Core i5-10210U",
      memory: "16 GB DDR4",
      storage: "512 GB SSD",
      os: "Windows 11 Pro",
    },
    custodyHistory: [
      {
        id: "c-3",
        eventType: "Handover",
        handoverNumber: "HANDOVER/DB/HO/2104/0011",
        actor: "IT Admin",
        target: "Sahat",
        date: "2021-04-05 10:00",
        notes: "Standard workstation allocation.",
      },
    ],
    maintenanceHistory: [
      {
        id: "m-1",
        type: "Hardware Upgrade",
        vendor: "Internal IT",
        costIdr: 850000,
        date: "2026-10-06",
        summary: "Replaced keyboard assembly (DB/KEY/261006/001).",
      },
    ],
    installedComponents: [
      {
        code: "DB/KEY/261006/001",
        name: "Keyboard Latitude 3410",
        category: "Keyboard",
        installedAt: "2026-10-06",
      },
    ],
    linkedTickets: [],
    auditTrail: [
      {
        id: "a-4",
        action: "component.installed",
        actor: "Alex Pratama",
        timestamp: "2026-10-06 14:20",
        detail: "Installed DB/KEY/261006/001 Keyboard Latitude 3410",
      },
    ],
  },
  {
    id: "db-nb-210901-004",
    assetTag: "DB/NB/210901/004",
    deviceName: "DBNBSCL-004",
    serialNumber: "DL3410R004",
    entityCode: "DB",
    entityName: "PT Daya Buana",
    productCode: "NB",
    productName: "Latitude 3410",
    category: "Notebook",
    brand: "Dell",
    departmentCode: "SCL",
    departmentName: "Supply Chain & Logistics",
    locationName: "IT Storage Room A",
    assignedUser: null,
    assignedEmail: null,
    notes: "Re-imaged & ready",
    status: ASSET_STATUS_MAP.RTD,
    purchaseDate: "2021-09-01",
    purchaseCostIdr: 13200000,
    warrantyUntil: "2024-09-01",
    lastAuditAt: "2026-11-30",
    specs: {
      processor: "Intel Core i5-10210U",
      memory: "8 GB DDR4",
      storage: "256 GB SSD",
      os: "Windows 11 Pro",
    },
    custodyHistory: [
      {
        id: "c-4",
        eventType: "Return",
        handoverNumber: "HANDOVER/DB/RET/2611/0003",
        actor: "Alex Pratama",
        target: "IT Storage Room A (from Budi Santoso)",
        date: "2026-11-30 16:00",
        notes: "Returned, wiped, and re-imaged for next deployment.",
      },
    ],
    maintenanceHistory: [],
    installedComponents: [],
    linkedTickets: [],
    auditTrail: [
      {
        id: "a-5",
        action: "asset.checked_in",
        actor: "Alex Pratama",
        timestamp: "2026-11-30 16:00",
        detail: "Checked in to IT Storage Room A (Ready to Deploy)",
      },
    ],
  },
  {
    id: "db-nb-220301-003",
    assetTag: "DB/NB/220301/003",
    deviceName: "DBNBSLS-003",
    serialNumber: "DV3400S003",
    entityCode: "DB",
    entityName: "PT Daya Buana",
    productCode: "NB",
    productName: "Vostro 3400",
    category: "Notebook",
    brand: "Dell",
    departmentCode: "SLS",
    departmentName: "Sales",
    locationName: "IT Storage Room A",
    assignedUser: null,
    assignedEmail: null,
    notes: null,
    status: ASSET_STATUS_MAP.RTD,
    purchaseDate: "2022-03-01",
    purchaseCostIdr: 11800000,
    warrantyUntil: "2025-03-01",
    lastAuditAt: "2026-11-15",
    specs: {
      processor: "Intel Core i5-1135G7",
      memory: "8 GB DDR4",
      storage: "512 GB SSD",
      os: "Windows 11 Pro",
    },
    custodyHistory: [],
    maintenanceHistory: [],
    installedComponents: [],
    linkedTickets: [],
    auditTrail: [],
  },
  {
    id: "db-nb-220401-004",
    assetTag: "DB/NB/220401/004",
    deviceName: "DBNBFAT-004",
    serialNumber: "ASN4OLED04",
    entityCode: "DB",
    entityName: "PT Daya Buana",
    productCode: "NB",
    productName: "Vivobook Pro 14 OLED",
    category: "Notebook",
    brand: "ASUS",
    departmentCode: "FAT",
    departmentName: "Finance, Accounting & Tax",
    locationName: "Vendor Service Center",
    assignedUser: null,
    assignedEmail: null,
    notes: "Hinge & ribbon repair",
    status: ASSET_STATUS_MAP.REPAIR,
    purchaseDate: "2022-04-01",
    purchaseCostIdr: 16400000,
    warrantyUntil: "2024-04-01",
    lastAuditAt: "2026-10-12",
    specs: {
      processor: "AMD Ryzen 7 5800H",
      memory: "16 GB DDR4",
      storage: "512 GB SSD",
      os: "Windows 11 Pro",
    },
    custodyHistory: [
      {
        id: "c-repair-004",
        eventType: "Return",
        handoverNumber: "HANDOVER/DB/RT/2612/0002",
        actor: "Rafi Pratama",
        target: "Vendor Service Center (from Rina Oktaviani)",
        date: "2026-12-02 10:30",
        notes: "Checked in for display hinge repair from previous holder.",
      },
    ],
    maintenanceHistory: [
      {
        id: "m-2",
        type: "Display Repair",
        vendor: "ASUS Authorized Service",
        costIdr: 2450000,
        date: "2026-12-02",
        summary: "OLED hinge and display ribbon replacement in progress.",
      },
    ],
    installedComponents: [],
    linkedTickets: [
      {
        code: "TKT/DB/2612/0004",
        subject: "Display flickering on Vivobook Pro 14",
        priority: "High",
        status: "Pending",
        updatedAt: "2026-12-02 11:00",
      },
    ],
    auditTrail: [],
  },
  {
    id: "db-nb-201201-033",
    assetTag: "DB/NB/201201/033",
    deviceName: "DBNBPRC-033",
    serialNumber: "DI3000B033",
    entityCode: "DB",
    entityName: "PT Daya Buana",
    productCode: "NB",
    productName: "Inspiron 3000",
    category: "Notebook",
    brand: "Dell",
    departmentCode: "PRC",
    departmentName: "Purchasing",
    locationName: "Decommission Vault",
    assignedUser: null,
    assignedEmail: null,
    notes: "Motherboard fault",
    status: ASSET_STATUS_MAP.BROKEN,
    purchaseDate: "2020-12-01",
    purchaseCostIdr: 9500000,
    warrantyUntil: "2023-12-01",
    lastAuditAt: "2026-09-10",
    specs: {
      processor: "Intel Core i3-1005G1",
      memory: "8 GB DDR4",
      storage: "256 GB SSD",
      os: "Windows 10 Pro",
    },
    custodyHistory: [
      {
        id: "c-broken-033",
        eventType: "Return",
        handoverNumber: "HANDOVER/DB/RT/2609/0011",
        actor: "Rafi Pratama",
        target: "Decommission Vault (from Hendra Wijaya)",
        date: "2026-09-10 15:20",
        notes: "Returned due to motherboard fault.",
      },
    ],
    maintenanceHistory: [],
    installedComponents: [],
    linkedTickets: [],
    auditTrail: [],
  },
  {
    id: "db-nb-190401-002",
    assetTag: "DB/NB/190401/002",
    deviceName: "DBNBTS-002",
    serialNumber: "LNV407UA02",
    entityCode: "DB",
    entityName: "PT Daya Buana",
    productCode: "NB",
    productName: "A407UA",
    category: "Notebook",
    brand: "Lenovo",
    departmentCode: "TS",
    departmentName: "Technical Support",
    locationName: "Archive Storage",
    assignedUser: null,
    assignedEmail: null,
    notes: "End of life write-off",
    status: ASSET_STATUS_MAP.DISPOSED,
    purchaseDate: "2019-04-01",
    purchaseCostIdr: 7900000,
    warrantyUntil: "2021-04-01",
    lastAuditAt: "2026-08-01",
    specs: {
      processor: "Intel Core i3-7020U",
      memory: "4 GB DDR4",
      storage: "1 TB HDD",
      os: "Windows 10 Pro",
    },
    custodyHistory: [],
    maintenanceHistory: [],
    installedComponents: [],
    linkedTickets: [],
    auditTrail: [],
  },
  {
    id: "db-pr-061101-001",
    assetTag: "DB/PR/061101/001",
    deviceName: "DBPRSC-006",
    serialNumber: "G8QY140328",
    entityCode: "DB",
    entityName: "PT Daya Buana",
    productCode: "PR",
    productName: "DotMatrix LX - 300 + II",
    category: "Printer",
    brand: "Epson",
    departmentCode: "SCL",
    departmentName: "Supply Chain & Logistics",
    locationName: "Warehouse Dispatch Desk",
    assignedUser: "Abdul Jamil",
    assignedEmail: "abdul.jamil@pt-db.local",
    notes: null,
    status: ASSET_STATUS_MAP.DEPLOYED,
    purchaseDate: "2006-11-01",
    purchaseCostIdr: 3450000,
    warrantyUntil: "2008-11-01",
    lastAuditAt: "2026-11-19",
    specs: {
      processor: "N/A",
      memory: "128 KB Buffer",
      storage: "N/A",
      os: "Embedded Firmware",
    },
    custodyHistory: [],
    maintenanceHistory: [],
    installedComponents: [],
    linkedTickets: [],
    auditTrail: [],
  },
  {
    id: "abc-nb-261114-003",
    assetTag: "ABC/NB/261114/003",
    deviceName: "ABCNBFAT-003",
    serialNumber: "PF5ABC003",
    entityCode: "ABC",
    entityName: "PT ABC",
    productCode: "NB",
    productName: "ThinkPad X1 Carbon Gen 11",
    category: "Notebook",
    brand: "Lenovo",
    departmentCode: "FAT",
    departmentName: "Finance, Accounting & Tax",
    locationName: "PT ABC - Floor 7",
    assignedUser: "Nadia Permata",
    assignedEmail: "nadia@pt-abc.local",
    notes: "Executive finance unit",
    status: ASSET_STATUS_MAP.DEPLOYED,
    purchaseDate: "2026-11-14",
    purchaseCostIdr: 26800000,
    warrantyUntil: "2029-11-14",
    lastAuditAt: "2026-11-28",
    specs: {
      processor: "Intel Core i7-1365U",
      memory: "32 GB LPDDR5",
      storage: "1 TB NVMe SSD",
      os: "Windows 11 Pro",
    },
    custodyHistory: [],
    maintenanceHistory: [],
    installedComponents: [],
    linkedTickets: [],
    auditTrail: [],
  },
  {
    id: "abc-mon-261202-001",
    assetTag: "ABC/MON/261202/001",
    deviceName: "ABCMONIT-001",
    serialNumber: "CN0P2422H1",
    entityCode: "ABC",
    entityName: "PT ABC",
    productCode: "MON",
    productName: "P2422H 24-inch IPS",
    category: "Monitor",
    brand: "Dell",
    departmentCode: "IT",
    departmentName: "Information Technology",
    locationName: "PT ABC - IT Rack",
    assignedUser: null,
    assignedEmail: null,
    notes: "New spare unit",
    addedToday: true,
    status: ASSET_STATUS_MAP.RTD,
    purchaseDate: "2026-12-02",
    purchaseCostIdr: 3250000,
    warrantyUntil: "2027-02-02",
    lastAuditAt: "2026-12-05",
    specs: {
      processor: "N/A",
      memory: "N/A",
      storage: "N/A",
      os: "1920x1080 60Hz",
    },
    custodyHistory: [],
    maintenanceHistory: [],
    installedComponents: [],
    linkedTickets: [],
    auditTrail: [],
  },
  {
    id: "def-pc-261005-002",
    assetTag: "DEF/PC/261005/002",
    deviceName: "DEFPCIT-002",
    serialNumber: "OP7010DEF2",
    entityCode: "DEF",
    entityName: "PT DEF",
    productCode: "PC",
    productName: "OptiPlex 7010 SFF",
    category: "Desktop",
    brand: "Dell",
    departmentCode: "IT",
    departmentName: "Information Technology",
    locationName: "Surabaya Plant - Server Desk",
    assignedUser: "Rizky Darmawan",
    assignedEmail: "rizky@pt-def.local",
    notes: null,
    status: ASSET_STATUS_MAP.DEPLOYED,
    purchaseDate: "2026-10-05",
    purchaseCostIdr: 14200000,
    warrantyUntil: "2029-10-05",
    lastAuditAt: "2026-11-18",
    specs: {
      processor: "Intel Core i5-13500",
      memory: "16 GB DDR4",
      storage: "512 GB NVMe SSD",
      os: "Windows 11 Pro",
    },
    custodyHistory: [],
    maintenanceHistory: [],
    installedComponents: [],
    linkedTickets: [],
    auditTrail: [],
  },
];

export function formatIdr(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export type PreviousAssetHolderInfo = {
  name: string;
  handoverNumber: string | null;
  date: string;
  eventType: AssetCustodyRecord["eventType"];
  notes: string;
};

const STORAGE_TARGET_HINT =
  /storage|warehouse|vault|room|floor|plant|service center|archive|rack/i;

/**
 * Derive the most recent previous human holder from an asset's custody history.
 */
export function getPreviousAssetHolder(
  asset: Pick<AssetRecord, "assignedUser" | "custodyHistory">,
): PreviousAssetHolderInfo | null {
  const currentLower = asset.assignedUser?.trim().toLowerCase() ?? null;

  for (const event of asset.custodyHistory) {
    if (event.eventType === "Return") {
      const match = event.target.match(/\(from\s+([^)]+)\)/i);
      const fromName = match?.[1]?.trim();
      if (
        fromName &&
        fromName.toLowerCase() !== "previous holder" &&
        fromName.toLowerCase() !== currentLower
      ) {
        return {
          name: fromName,
          handoverNumber: event.handoverNumber,
          date: event.date,
          eventType: event.eventType,
          notes: event.notes,
        };
      }
      const plainTarget = event.target.replace(/\s*\([^)]+\)\s*$/, "").trim();
      if (
        plainTarget &&
        !STORAGE_TARGET_HINT.test(plainTarget) &&
        plainTarget.toLowerCase() !== currentLower
      ) {
        return {
          name: plainTarget,
          handoverNumber: event.handoverNumber,
          date: event.date,
          eventType: event.eventType,
          notes: event.notes,
        };
      }
    }

    if (event.eventType === "Handover" || event.eventType === "Transfer") {
      const candidate = event.target.replace(/\s*\([^)]+\)\s*$/, "").trim();
      if (
        candidate &&
        !STORAGE_TARGET_HINT.test(candidate) &&
        candidate.toLowerCase() !== currentLower
      ) {
        return {
          name: candidate,
          handoverNumber: event.handoverNumber,
          date: event.date,
          eventType: event.eventType,
          notes: event.notes,
        };
      }
    }
  }

  return null;
}
