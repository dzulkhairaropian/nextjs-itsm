import type { StatusTone } from "@/modules/itam/mock-assets";

export type MasterEntityRecord = {
  id: string;
  code: string;
  name: string;
  entityKind: "group" | "company" | "branch";
  parentCode: string | null;
  path: string;
  email: string;
  address: string;
  isActive: boolean;
};

export type MasterLocationRecord = {
  id: string;
  code: string;
  name: string;
  entityCode: "GRPA" | "DB" | "ABC" | "DEF";
  path: string;
  city: string;
  country?: string;
  postalCode?: string;
  address?: string;
  isRecursive: boolean;
};

export type MasterDepartmentRecord = {
  id: string;
  code: string;
  name: string;
  entityCode: "DB" | "ABC" | "DEF";
  locationName: string;
  managerName: string;
};

export type MasterPositionRecord = {
  id: string;
  name: string;
  entityCode: "GRPA" | "DB" | "ABC" | "DEF";
  isRecursive: boolean;
};

export type MasterAssetDefinitionRecord = {
  id: string;
  code: string;
  systemName: string;
  label: string;
  icon: string;
  checkoutable: boolean;
  auditable: boolean;
  itsmLinkable: boolean;
  isActive: boolean;
};

export type MasterProductModelRecord = {
  id: string;
  productCode: string;
  name: string;
  definitionCode: string;
  brand: string;
  category: string;
  eolMonths: number;
  requestable: boolean;
};

export type MasterCategoryRecord = {
  id: string;
  code: string;
  name: string;
  categoryType: "asset" | "consumable" | "component" | "license" | "ticket";
  requireAcceptance: boolean;
  checkinEmail: boolean;
};

const KNOWN_CATEGORY_CODES: Record<string, string> = {
  notebook: "NB",
  desktop: "PC",
  monitor: "MON",
  printer: "PRN",
  keyboard: "KEY",
  server: "SVR",
  networking: "NET",
  peripherals: "PER",
  "memory (ram)": "RAM",
  "storage (ssd/nvme)": "SSD",
  "productivity suite": "PRD",
  "security & endpoint": "SEC",
};

/**
 * Derive a short uppercase category prefix from a category name.
 */
export function deriveCategoryCode(name: string): string {
  const normalized = name.trim().toLowerCase();
  if (!normalized) return "GEN";
  if (KNOWN_CATEGORY_CODES[normalized]) {
    return KNOWN_CATEGORY_CODES[normalized];
  }
  const cleaned = name.replace(/[^A-Za-z0-9\s]/g, " ").trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return words
      .slice(0, 4)
      .map((w) => w[0])
      .join("")
      .toUpperCase();
  }
  const single = (words[0] ?? "GEN").replace(/[^A-Za-z0-9]/g, "");
  return (single.slice(0, 3) || "GEN").toUpperCase();
}

export type MasterBrandRecord = {
  id: string;
  name: string;
  supportUrl: string;
  supportEmail: string;
};

export type MasterVendorRecord = {
  id: string;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  entityScope: string;
};

export type MasterStatusLabelRecord = {
  id: string;
  domain: "it_asset" | "ticket";
  code: string;
  name: string;
  icon: string;
  colorTone: StatusTone;
  isInitial: boolean;
  isDeployable: boolean;
  isDeployed: boolean;
  isInRepair: boolean;
  isBroken: boolean;
  isPaused: boolean;
  isClosed: boolean;
  isTerminal: boolean;
};

export type MasterPriorityRecord = {
  id: string;
  code: string;
  name: string;
  icon: string;
  colorTone: StatusTone;
  sortOrder: number;
  defaultTtoMinutes: number;
  defaultTtrMinutes: number;
  isActive: boolean;
};

export type MasterNumberingRuleRecord = {
  id: string;
  targetField: string;
  label: string;
  pattern: string;
  resetScope: "per_day" | "per_month" | "per_year" | "never";
  entityScope: "GRPA" | "DB" | "ABC" | "DEF";
  nextSeq: number;
  isActive: boolean;
};

export type MasterDepreciationRuleRecord = {
  id: string;
  name: string;
  months: number;
  method: "straight_line" | "declining_balance";
  minimumValueIdr: number;
};

export type MasterCustomFieldsetRecord = {
  id: string;
  name: string;
  description: string;
  fields: Array<{ key: string; label: string; type: string; required: boolean }>;
};

export type MasterDataset = {
  entities: MasterEntityRecord[];
  locations: MasterLocationRecord[];
  departments: MasterDepartmentRecord[];
  positions: MasterPositionRecord[];
  assetDefinitions: MasterAssetDefinitionRecord[];
  productModels: MasterProductModelRecord[];
  categories: MasterCategoryRecord[];
  brands: MasterBrandRecord[];
  vendors: MasterVendorRecord[];
  statusLabels: MasterStatusLabelRecord[];
  priorities: MasterPriorityRecord[];
  numberingRules: MasterNumberingRuleRecord[];
  depreciationRules: MasterDepreciationRuleRecord[];
  customFieldsets: MasterCustomFieldsetRecord[];
};

export const EMPTY_MASTER_DATASET: MasterDataset = {
  entities: [],
  locations: [],
  departments: [],
  positions: [],
  assetDefinitions: [],
  productModels: [],
  categories: [],
  brands: [],
  vendors: [],
  statusLabels: [],
  priorities: [],
  numberingRules: [],
  depreciationRules: [],
  customFieldsets: [],
};

export const INITIAL_MASTER_DATASET: MasterDataset = {
  entities: [
    {
      id: "ent-grpa",
      code: "GRPA",
      name: "Group A Holding",
      entityKind: "group",
      parentCode: null,
      path: "grpa",
      email: "it-group@group-a.local",
      address: "Menara Group A Lt. 18, Jakarta Selatan",
      isActive: true,
    },
    {
      id: "ent-db",
      code: "DB",
      name: "PT Daya Buana",
      entityKind: "company",
      parentCode: "GRPA",
      path: "grpa.db",
      email: "it@dayabuana.co.id",
      address: "Jl. Rawa Gelam IV No. 12, Jakarta Timur",
      isActive: true,
    },
    {
      id: "ent-abc",
      code: "ABC",
      name: "PT ABC",
      entityKind: "company",
      parentCode: "GRPA",
      path: "grpa.abc",
      email: "it@pt-abc.local",
      address: "Jl. Jend. Sudirman Kav. 52, Jakarta Selatan",
      isActive: true,
    },
    {
      id: "ent-def",
      code: "DEF",
      name: "PT DEF",
      entityKind: "company",
      parentCode: "GRPA",
      path: "grpa.def",
      email: "it@pt-def.local",
      address: "Kawasan Industri Rungkut Blok C-4, Surabaya",
      isActive: true,
    },
  ],
  locations: [
    {
      id: "loc-1",
      code: "DB-STR-A",
      name: "IT Storage Room A",
      entityCode: "DB",
      path: "grpa.db.it_storage_a",
      city: "Jakarta Timur",
      isRecursive: true,
    },
    {
      id: "loc-2",
      code: "DB-HQ-2F",
      name: "Jakarta HQ - Floor 2",
      entityCode: "DB",
      path: "grpa.db.jakarta_hq_2f",
      city: "Jakarta Timur",
      isRecursive: false,
    },
    {
      id: "loc-3",
      code: "DB-HQ-4F",
      name: "Jakarta HQ - Floor 4",
      entityCode: "DB",
      path: "grpa.db.jakarta_hq_4f",
      city: "Jakarta Timur",
      isRecursive: false,
    },
    {
      id: "loc-4",
      code: "ABC-FL7",
      name: "PT ABC - Floor 7",
      entityCode: "ABC",
      path: "grpa.abc.floor_7",
      city: "Jakarta Selatan",
      isRecursive: false,
    },
    {
      id: "loc-5",
      code: "DEF-SVR",
      name: "Surabaya Plant - Server Desk",
      entityCode: "DEF",
      path: "grpa.def.server_desk",
      city: "Surabaya",
      isRecursive: false,
    },
    {
      id: "loc-6",
      code: "DB-SVC",
      name: "Vendor Service Center",
      entityCode: "DB",
      path: "grpa.db.vendor_service",
      city: "Jakarta Pusat",
      isRecursive: true,
    },
  ],
  departments: [
    {
      id: "dept-db-it",
      code: "IT",
      name: "Information Technology",
      entityCode: "DB",
      locationName: "IT Storage Room A",
      managerName: "Alex Pratama",
    },
    {
      id: "dept-db-fat",
      code: "FAT",
      name: "Finance Accounting & Tax",
      entityCode: "DB",
      locationName: "Jakarta HQ - Floor 2",
      managerName: "Dina Kusuma",
    },
    {
      id: "dept-db-sls",
      code: "SLS",
      name: "Sales & Commercial",
      entityCode: "DB",
      locationName: "Jakarta HQ - Floor 2",
      managerName: "Sahat",
    },
    {
      id: "dept-db-ts",
      code: "TS",
      name: "Technical Support",
      entityCode: "DB",
      locationName: "Jakarta HQ - Floor 4",
      managerName: "Bramasta",
    },
    {
      id: "dept-db-hrd",
      code: "HRD",
      name: "Human Resources",
      entityCode: "DB",
      locationName: "Jakarta HQ - Floor 2",
      managerName: "Maya Lestari",
    },
    {
      id: "dept-abc-it",
      code: "IT",
      name: "Information Technology",
      entityCode: "ABC",
      locationName: "PT ABC - Floor 7",
      managerName: "Alex Pratama",
    },
    {
      id: "dept-def-ops",
      code: "OPS",
      name: "Plant Operations",
      entityCode: "DEF",
      locationName: "Surabaya Plant - Server Desk",
      managerName: "Hendra Wijaya",
    },
  ],
  positions: [
    { id: "pos-1", name: "Group IT Admin", entityCode: "GRPA", isRecursive: true },
    { id: "pos-2", name: "IT Support Engineer", entityCode: "DB", isRecursive: true },
    { id: "pos-3", name: "Finance & Tax Officer", entityCode: "DB", isRecursive: false },
    { id: "pos-4", name: "Field Engineer", entityCode: "DB", isRecursive: false },
    { id: "pos-5", name: "Sales Executive", entityCode: "DB", isRecursive: true },
  ],
  assetDefinitions: [
    {
      id: "def-nb",
      code: "NB",
      systemName: "notebook",
      label: "Notebook / Laptop",
      icon: "laptop",
      checkoutable: true,
      auditable: true,
      itsmLinkable: true,
      isActive: true,
    },
    {
      id: "def-pc",
      code: "PC",
      systemName: "desktop",
      label: "Desktop Workstation",
      icon: "monitor-speaker",
      checkoutable: true,
      auditable: true,
      itsmLinkable: true,
      isActive: true,
    },
    {
      id: "def-mon",
      code: "MON",
      systemName: "monitor",
      label: "Monitor Display",
      icon: "monitor",
      checkoutable: true,
      auditable: true,
      itsmLinkable: true,
      isActive: true,
    },
    {
      id: "def-prn",
      code: "PRN",
      systemName: "printer",
      label: "Printer & Scanner",
      icon: "printer",
      checkoutable: true,
      auditable: true,
      itsmLinkable: true,
      isActive: true,
    },
  ],
  productModels: [
    {
      id: "mdl-1",
      productCode: "NB",
      name: "Lenovo ThinkPad L14 Gen 4",
      definitionCode: "NB",
      brand: "Lenovo",
      category: "Notebook",
      eolMonths: 48,
      requestable: true,
    },
    {
      id: "mdl-2",
      productCode: "NB",
      name: "Acer Nitro V15",
      definitionCode: "NB",
      brand: "Acer",
      category: "Notebook",
      eolMonths: 48,
      requestable: false,
    },
    {
      id: "mdl-3",
      productCode: "NB",
      name: "ASUS Vivobook Pro 14 OLED",
      definitionCode: "NB",
      brand: "ASUS",
      category: "Notebook",
      eolMonths: 48,
      requestable: true,
    },
    {
      id: "mdl-4",
      productCode: "PC",
      name: "Dell OptiPlex 7010 SFF",
      definitionCode: "PC",
      brand: "Dell",
      category: "Desktop",
      eolMonths: 60,
      requestable: false,
    },
    {
      id: "mdl-5",
      productCode: "MON",
      name: "Dell UltraSharp U2422H 24\"",
      definitionCode: "MON",
      brand: "Dell",
      category: "Monitor",
      eolMonths: 60,
      requestable: true,
    },
    {
      id: "mdl-6",
      productCode: "PRN",
      name: "Epson EcoTank L3250",
      definitionCode: "PRN",
      brand: "Epson",
      category: "Printer",
      eolMonths: 48,
      requestable: false,
    },
  ],
  categories: [
    { id: "cat-1", code: "NB", name: "Notebook", categoryType: "asset", requireAcceptance: true, checkinEmail: true },
    { id: "cat-2", code: "PC", name: "Desktop", categoryType: "asset", requireAcceptance: true, checkinEmail: false },
    { id: "cat-3", code: "MON", name: "Monitor", categoryType: "asset", requireAcceptance: false, checkinEmail: false },
    { id: "cat-9", code: "PRN", name: "Printer", categoryType: "asset", requireAcceptance: false, checkinEmail: false },
    { id: "cat-4", code: "PER", name: "Peripherals", categoryType: "consumable", requireAcceptance: false, checkinEmail: false },
    { id: "cat-5", code: "RAM", name: "Memory (RAM)", categoryType: "component", requireAcceptance: false, checkinEmail: false },
    { id: "cat-6", code: "SSD", name: "Storage (SSD/NVMe)", categoryType: "component", requireAcceptance: false, checkinEmail: false },
    { id: "cat-7", code: "PRD", name: "Productivity Suite", categoryType: "license", requireAcceptance: true, checkinEmail: false },
    { id: "cat-8", code: "SEC", name: "Security & Endpoint", categoryType: "license", requireAcceptance: false, checkinEmail: false },
  ],
  brands: [
    { id: "mfg-1", name: "Lenovo", supportUrl: "https://support.lenovo.com", supportEmail: "support-id@lenovo.com" },
    { id: "mfg-2", name: "Dell", supportUrl: "https://www.dell.com/support", supportEmail: "prosupport-id@dell.com" },
    { id: "mfg-3", name: "Acer", supportUrl: "https://www.acer.com/id-id/support", supportEmail: "support.id@acer.com" },
    { id: "mfg-4", name: "ASUS", supportUrl: "https://www.asus.com/id/support", supportEmail: "service@asus.co.id" },
    { id: "mfg-5", name: "Logitech", supportUrl: "https://support.logi.com", supportEmail: "b2b-id@logitech.com" },
    { id: "mfg-6", name: "Microsoft", supportUrl: "https://admin.microsoft.com", supportEmail: "csp-support@microsoft.com" },
    { id: "mfg-7", name: "Epson", supportUrl: "https://www.epson.co.id/support", supportEmail: "support@epson.co.id" },
  ],
  vendors: [
    {
      id: "ven-1",
      name: "PT Bhinneka Mentari Dimensi",
      contactName: "Rizky Darmawan",
      email: "enterprise@bhinneka.com",
      phone: "+62-21-2929-2828",
      entityScope: "Group A (All PT)",
    },
    {
      id: "ven-2",
      name: "PT Mastersystem Infotama",
      contactName: "Nadia Putri",
      email: "licensing@mastersystem.co.id",
      phone: "+62-21-5790-1122",
      entityScope: "PT Daya Buana",
    },
    {
      id: "ven-3",
      name: "ASUS Authorized Service Center",
      contactName: "Service Desk Mangga Dua",
      email: "asc-jakarta@asus-service.id",
      phone: "+62-21-6120-8899",
      entityScope: "Group A (All PT)",
    },
  ],
  statusLabels: [
    {
      id: "st-rtd",
      domain: "it_asset",
      code: "RTD",
      name: "Ready to Deploy",
      icon: "check-circle-2",
      colorTone: "emerald",
      isInitial: true,
      isDeployable: true,
      isDeployed: false,
      isInRepair: false,
      isBroken: false,
      isPaused: false,
      isClosed: false,
      isTerminal: false,
    },
    {
      id: "st-dep",
      domain: "it_asset",
      code: "DEPLOYED",
      name: "Deployed",
      icon: "user-check",
      colorTone: "sky",
      isInitial: false,
      isDeployable: false,
      isDeployed: true,
      isInRepair: false,
      isBroken: false,
      isPaused: false,
      isClosed: false,
      isTerminal: false,
    },
    {
      id: "st-rep",
      domain: "it_asset",
      code: "REPAIR",
      name: "In Repair",
      icon: "wrench",
      colorTone: "amber",
      isInitial: false,
      isDeployable: false,
      isDeployed: false,
      isInRepair: true,
      isBroken: false,
      isPaused: false,
      isClosed: false,
      isTerminal: false,
    },
    {
      id: "st-brk",
      domain: "it_asset",
      code: "BROKEN",
      name: "Broken",
      icon: "alert-octagon",
      colorTone: "rose",
      isInitial: false,
      isDeployable: false,
      isDeployed: false,
      isInRepair: false,
      isBroken: true,
      isPaused: false,
      isClosed: false,
      isTerminal: false,
    },
    {
      id: "st-dis",
      domain: "it_asset",
      code: "DISPOSED",
      name: "Disposed",
      icon: "archive",
      colorTone: "stone",
      isInitial: false,
      isDeployable: false,
      isDeployed: false,
      isInRepair: false,
      isBroken: false,
      isPaused: false,
      isClosed: false,
      isTerminal: true,
    },
    {
      id: "st-tnew",
      domain: "ticket",
      code: "NEW",
      name: "New",
      icon: "sparkles",
      colorTone: "sky",
      isInitial: true,
      isDeployable: false,
      isDeployed: false,
      isInRepair: false,
      isBroken: false,
      isPaused: false,
      isClosed: false,
      isTerminal: false,
    },
    {
      id: "st-tpend",
      domain: "ticket",
      code: "PENDING",
      name: "Pending User",
      icon: "pause-circle",
      colorTone: "amber",
      isInitial: false,
      isDeployable: false,
      isDeployed: false,
      isInRepair: false,
      isBroken: false,
      isPaused: true,
      isClosed: false,
      isTerminal: false,
    },
    {
      id: "st-tcls",
      domain: "ticket",
      code: "CLOSED",
      name: "Closed",
      icon: "lock",
      colorTone: "emerald",
      isInitial: false,
      isDeployable: false,
      isDeployed: false,
      isInRepair: false,
      isBroken: false,
      isPaused: false,
      isClosed: true,
      isTerminal: true,
    },
  ],
  priorities: [
    {
      id: "pri-1",
      code: "P1_CRIT",
      name: "Critical",
      icon: "flame",
      colorTone: "rose",
      sortOrder: 1,
      defaultTtoMinutes: 15,
      defaultTtrMinutes: 240,
      isActive: true,
    },
    {
      id: "pri-2",
      code: "P2_HIGH",
      name: "High",
      icon: "arrow-up",
      colorTone: "amber",
      sortOrder: 2,
      defaultTtoMinutes: 30,
      defaultTtrMinutes: 480,
      isActive: true,
    },
    {
      id: "pri-3",
      code: "P3_MED",
      name: "Medium",
      icon: "minus",
      colorTone: "sky",
      sortOrder: 3,
      defaultTtoMinutes: 60,
      defaultTtrMinutes: 1440,
      isActive: true,
    },
    {
      id: "pri-4",
      code: "P4_LOW",
      name: "Low",
      icon: "arrow-down",
      colorTone: "stone",
      sortOrder: 4,
      defaultTtoMinutes: 120,
      defaultTtrMinutes: 2880,
      isActive: true,
    },
  ],
  numberingRules: [
    {
      id: "num-1",
      targetField: "asset_tag",
      label: "Asset Tag",
      pattern: "{ENTITY_CODE}/{PRODUCT_CODE}/{YYMMDD}/{SEQ:3}",
      resetScope: "per_day",
      entityScope: "GRPA",
      nextSeq: 8,
      isActive: true,
    },
    {
      id: "num-2",
      targetField: "device_name",
      label: "Device Hostname",
      pattern: "{ENTITY_CODE}{PRODUCT_CODE}{DEPT_CODE}-{SEQ:3}",
      resetScope: "never",
      entityScope: "GRPA",
      nextSeq: 2,
      isActive: true,
    },
    {
      id: "num-3",
      targetField: "handover_number",
      label: "handover Document",
      pattern: "HANDOVER/{ENTITY_CODE}/{handover_TYPE_CODE}/{YYMM}/{SEQ:4}",
      resetScope: "per_month",
      entityScope: "GRPA",
      nextSeq: 3,
      isActive: true,
    },
    {
      id: "num-4",
      targetField: "consumable_sku",
      label: "Consumable SKU",
      pattern: "{ENTITY_CODE}-CON-{CAT}-{SEQ:3}",
      resetScope: "never",
      entityScope: "GRPA",
      nextSeq: 7,
      isActive: true,
    },
    {
      id: "num-5",
      targetField: "component_code",
      label: "Component Code",
      pattern: "{ENTITY_CODE}-CMP-{CAT}-{SEQ:3}",
      resetScope: "never",
      entityScope: "GRPA",
      nextSeq: 7,
      isActive: true,
    },
    {
      id: "num-6",
      targetField: "license_code",
      label: "License Pool Code",
      pattern: "{ENTITY_CODE}-LIC-{CAT}-{SEQ:3}",
      resetScope: "never",
      entityScope: "GRPA",
      nextSeq: 6,
      isActive: true,
    },
  ],
  depreciationRules: [
    {
      id: "dep-1",
      name: "Workstations & Laptops (4-Year)",
      months: 48,
      method: "straight_line",
      minimumValueIdr: 500000,
    },
    {
      id: "dep-2",
      name: "Infrastructure & Printers (5-Year)",
      months: 60,
      method: "straight_line",
      minimumValueIdr: 1000000,
    },
    {
      id: "dep-3",
      name: "Displays & Peripherals (3-Year)",
      months: 36,
      method: "declining_balance",
      minimumValueIdr: 250000,
    },
  ],
  customFieldsets: [
    {
      id: "fs-1",
      name: "Notebook & Desktop Hardware Specs",
      description: "Core compute specifications stored in asset JSONB custom_values.",
      fields: [
        { key: "processor", label: "Processor / CPU", type: "text", required: true },
        { key: "memory", label: "Memory (RAM)", type: "text", required: true },
        { key: "storage", label: "Storage Drive", type: "text", required: true },
        { key: "os", label: "Operating System", type: "text", required: false },
      ],
    },
    {
      id: "fs-2",
      name: "Display & Peripheral Specs",
      description: "Panel resolution, interface ports, and mounting details.",
      fields: [
        { key: "panel_size", label: "Panel Size", type: "text", required: true },
        { key: "resolution", label: "Resolution", type: "text", required: false },
        { key: "connectivity", label: "Video Ports", type: "text", required: false },
      ],
    },
  ],
};
