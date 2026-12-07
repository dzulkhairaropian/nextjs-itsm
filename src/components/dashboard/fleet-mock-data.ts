export type EntityScopeKey = "GRPA" | "DB" | "ABC" | "DEF";
export type TimeWindowKey = "12m" | "30d" | "7d" | "24h";

export type FleetMetricSummary = {
  entityName: string;
  totalUnits: number;
  allocationPercent: number;
  deployed: number;
  ready: number;
  service: number;
  broken: number;
  retired: number;
  activeLoans: number;
  componentsInstalled: number;
  componentsInStock: number;
  consumablesStock: number;
  consumablesLowStock: number;
  agingCount: number;
  readyForSale: number;
};

export const FLEET_SUMMARY_BY_ENTITY: Record<EntityScopeKey, FleetMetricSummary> = {
  GRPA: {
    entityName: "Group A (All Companies)",
    totalUnits: 192,
    allocationPercent: 81,
    deployed: 155,
    ready: 4,
    service: 2,
    broken: 24,
    retired: 7,
    activeLoans: 0,
    componentsInstalled: 10,
    componentsInStock: 0,
    consumablesStock: 83,
    consumablesLowStock: 3,
    agingCount: 77,
    readyForSale: 0,
  },
  DB: {
    entityName: "PT Daya Buana (DB)",
    totalUnits: 124,
    allocationPercent: 84,
    deployed: 104,
    ready: 3,
    service: 1,
    broken: 12,
    retired: 4,
    activeLoans: 0,
    componentsInstalled: 7,
    componentsInStock: 0,
    consumablesStock: 52,
    consumablesLowStock: 2,
    agingCount: 49,
    readyForSale: 0,
  },
  ABC: {
    entityName: "PT ABC (ABC)",
    totalUnits: 42,
    allocationPercent: 76,
    deployed: 32,
    ready: 1,
    service: 1,
    broken: 6,
    retired: 2,
    activeLoans: 0,
    componentsInstalled: 2,
    componentsInStock: 0,
    consumablesStock: 19,
    consumablesLowStock: 1,
    agingCount: 18,
    readyForSale: 0,
  },
  DEF: {
    entityName: "PT DEF (DEF)",
    totalUnits: 26,
    allocationPercent: 73,
    deployed: 19,
    ready: 0,
    service: 0,
    broken: 6,
    retired: 1,
    activeLoans: 0,
    componentsInstalled: 1,
    componentsInStock: 0,
    consumablesStock: 12,
    consumablesLowStock: 0,
    agingCount: 10,
    readyForSale: 0,
  },
};

export const STATUS_BREAKDOWN_ITEMS = [
  { key: "ready", label: "Ready to Deploy", count: 4, category: "all" },
  { key: "deployed", label: "Deployed", count: 155, category: "all" },
  { key: "borrowed", label: "Borrowed", count: 0, category: "all" },
  { key: "service", label: "Service", count: 2, category: "all" },
  { key: "broken", label: "Broken", count: 24, category: "all" },
  { key: "retired", label: "Retired", count: 7, category: "all" },
  { key: "draft", label: "Draft", count: 0, category: "all" },
  { key: "checked_out", label: "Checked Out", count: 0, category: "all" },
  { key: "returned", label: "Returned", count: 0, category: "all" },
  { key: "for_sale", label: "For Sale", count: 0, category: "all" },
  { key: "sold", label: "Sold", count: 0, category: "all" },
] as const;

export const DEPARTMENT_ALLOCATION_DATA = [
  { department: "Sales", units: 44 },
  { department: "Finance, Accounting & Tax", units: 25 },
  { department: "Information Technology", units: 23 },
  { department: "Technical Support", units: 22 },
  { department: "Management", units: 19 },
];

export const COMPONENTS_ALLOCATION_DATA = [
  { status: "installed", label: "Installed on Asset", count: 10, fill: "var(--color-installed)" },
  { status: "stock", label: "Ready in Stock", count: 0, fill: "var(--color-stock)" },
  { status: "repair", label: "Under Repair", count: 0, fill: "var(--color-repair)" },
  { status: "retired", label: "Retired / Scrapped", count: 0, fill: "var(--color-retired)" },
];

export const HARDWARE_AGE_BRACKETS = [
  { bracket: "< 1 Yr", units: 24 },
  { bracket: "1-2 Yrs", units: 39 },
  { bracket: "2-3 Yrs", units: 31 },
  { bracket: "3-4 Yrs", units: 21 },
  { bracket: "4+ Yrs", units: 77 },
];

export const TOP_HARDWARE_VENDORS = [
  { vendor: "Dell", units: 82 },
  { vendor: "Lenovo", units: 46 },
  { vendor: "Canon", units: 38 },
  { vendor: "ASUS", units: 11 },
  { vendor: "Epson", units: 9 },
  { vendor: "Acer", units: 6 },
];

export const ACTIVITY_HUB_DATA: Record<
  TimeWindowKey,
  Array<{ label: string; checkouts: number; returns: number; maintenance: number }>
> = {
  "12m": [
    { label: "Jan", checkouts: 14, returns: 4, maintenance: 3 },
    { label: "Feb", checkouts: 18, returns: 6, maintenance: 5 },
    { label: "Mar", checkouts: 12, returns: 5, maintenance: 2 },
    { label: "Apr", checkouts: 21, returns: 7, maintenance: 4 },
    { label: "May", checkouts: 16, returns: 3, maintenance: 6 },
    { label: "Jun", checkouts: 24, returns: 8, maintenance: 4 },
    { label: "Jul", checkouts: 19, returns: 6, maintenance: 3 },
    { label: "Aug", checkouts: 22, returns: 5, maintenance: 5 },
    { label: "Sep", checkouts: 17, returns: 4, maintenance: 7 },
    { label: "Oct", checkouts: 26, returns: 9, maintenance: 4 },
    { label: "Nov", checkouts: 20, returns: 6, maintenance: 3 },
    { label: "Dec", checkouts: 15, returns: 3, maintenance: 2 },
  ],
  "30d": [
    { label: "Week 1", checkouts: 6, returns: 2, maintenance: 1 },
    { label: "Week 2", checkouts: 8, returns: 1, maintenance: 2 },
    { label: "Week 3", checkouts: 5, returns: 3, maintenance: 1 },
    { label: "Week 4", checkouts: 7, returns: 2, maintenance: 0 },
  ],
  "7d": [
    { label: "Mon", checkouts: 2, returns: 0, maintenance: 1 },
    { label: "Tue", checkouts: 1, returns: 1, maintenance: 0 },
    { label: "Wed", checkouts: 3, returns: 0, maintenance: 1 },
    { label: "Thu", checkouts: 1, returns: 1, maintenance: 0 },
    { label: "Fri", checkouts: 2, returns: 0, maintenance: 0 },
    { label: "Sat", checkouts: 0, returns: 0, maintenance: 0 },
    { label: "Sun", checkouts: 1, returns: 0, maintenance: 0 },
  ],
  "24h": [
    { label: "00:00", checkouts: 1, returns: 0, maintenance: 0 },
    { label: "06:00", checkouts: 0, returns: 0, maintenance: 0 },
    { label: "12:00", checkouts: 2, returns: 1, maintenance: 1 },
    { label: "18:00", checkouts: 1, returns: 0, maintenance: 0 },
  ],
};

export const INFLOW_USAGE_DATA: Record<
  TimeWindowKey,
  Array<{ label: string; acquisitions: number; consumables: number }>
> = {
  "12m": [
    { label: "Jan", acquisitions: 8, consumables: 14 },
    { label: "Feb", acquisitions: 12, consumables: 19 },
    { label: "Mar", acquisitions: 6, consumables: 11 },
    { label: "Apr", acquisitions: 15, consumables: 22 },
    { label: "May", acquisitions: 9, consumables: 17 },
    { label: "Jun", acquisitions: 18, consumables: 25 },
    { label: "Jul", acquisitions: 11, consumables: 16 },
    { label: "Aug", acquisitions: 14, consumables: 21 },
    { label: "Sep", acquisitions: 10, consumables: 18 },
    { label: "Oct", acquisitions: 19, consumables: 24 },
    { label: "Nov", acquisitions: 13, consumables: 20 },
    { label: "Dec", acquisitions: 9, consumables: 15 },
  ],
  "30d": [
    { label: "Week 1", acquisitions: 3, consumables: 6 },
    { label: "Week 2", acquisitions: 5, consumables: 9 },
    { label: "Week 3", acquisitions: 2, consumables: 7 },
    { label: "Week 4", acquisitions: 4, consumables: 8 },
  ],
  "7d": [
    { label: "Mon", acquisitions: 1, consumables: 3 },
    { label: "Tue", acquisitions: 0, consumables: 2 },
    { label: "Wed", acquisitions: 2, consumables: 4 },
    { label: "Thu", acquisitions: 1, consumables: 1 },
    { label: "Fri", acquisitions: 0, consumables: 2 },
    { label: "Sat", acquisitions: 0, consumables: 0 },
    { label: "Sun", acquisitions: 0, consumables: 1 },
  ],
  "24h": [
    { label: "00:00", acquisitions: 0, consumables: 1 },
    { label: "06:00", acquisitions: 0, consumables: 0 },
    { label: "12:00", acquisitions: 1, consumables: 3 },
    { label: "18:00", acquisitions: 0, consumables: 1 },
  ],
};

export const RECENT_CHECKOUTS = [
  {
    assetTag: "DB/NB/240209/008",
    brand: "Acer",
    model: "Nitro V15",
    status: "Deployed",
    user: "Bramasta",
    department: "Technical Support",
    date: "Dec 07, 00:00",
  },
  {
    assetTag: "DB/NB/251202/010",
    brand: "Lenovo",
    model: "IdeaPad Slim 3",
    status: "Deployed",
    user: "Stevani",
    department: "Supply Chain & Logistics",
    date: "Dec 04, 00:00",
  },
  {
    assetTag: "DB/NB/201201/001",
    brand: "Dell",
    model: "Inspiron 3000",
    status: "Deployed",
    user: "Reny Juniar",
    department: "Marketing",
    date: "Nov 25, 00:00",
  },
  {
    assetTag: "DB/NB/240318/010",
    brand: "Lenovo",
    model: "IdeaPad Slim 3",
    status: "Deployed",
    user: "Gopindo",
    department: "Human Resources & General Affair",
    date: "Nov 23, 00:00",
  },
  {
    assetTag: "DB/PR/061101/001",
    brand: "Epson",
    model: "DotMatrix LX - 300 + II",
    status: "Deployed",
    user: "Abdul Jamil",
    department: "Supply Chain & Logistics",
    date: "Nov 19, 00:00",
  },
] as const;

export const AGING_ASSETS_PREVIEW = [
  {
    assetTag: "DB/PR/061101/001",
    brand: "Epson",
    model: "DotMatrix LX - 300 + II",
    status: "Deployed",
    user: "Abdul Jamil",
    department: "Supply Chain & Logistics",
    acquisition: "Nov 19, 2026",
  },
  {
    assetTag: "DB/NB/210101/024",
    brand: "Dell",
    model: "Vostro 3400",
    status: "Deployed",
    user: "Marahadi",
    department: "Sales",
    acquisition: "Oct 22, 2026",
  },
  {
    assetTag: "DB/NB/201201/033",
    brand: "Dell",
    model: "Inspiron 3000",
    status: "Broken",
    user: "Unassigned",
    department: "Purchasing",
    acquisition: "Jan 01, 2020",
  },
  {
    assetTag: "DB/NB/190401/002",
    brand: "Lenovo",
    model: "A407UA",
    status: "Retired",
    user: "Unassigned",
    department: "Technical Support",
    acquisition: "Jan 01, 2019",
  },
  {
    assetTag: "DB/NB/220401/004",
    brand: "ASUS",
    model: "Vivobook Pro 14 OLED",
    status: "Service",
    user: "Unassigned",
    department: "Finance, Accounting & Tax",
    acquisition: "Jun 05, 2026",
  },
  {
    assetTag: "DB/NB/210901/004",
    brand: "Dell",
    model: "Latitude 3410",
    status: "Ready to Deploy",
    user: "Unassigned",
    department: "Supply Chain & Logistics",
    acquisition: "Jun 09, 2026",
  },
] as const;

export const INSTALLED_COMPONENTS = [
  {
    componentCode: "DB/KEY/261006/001",
    componentName: "Keyboard Latitude 3410",
    assetTag: "DB/NB/210401/023",
    assetModel: "Latitude 3410",
    category: "Keyboard",
  },
  {
    componentCode: "DB/BATT/261016/009",
    componentName: "Battery Dell 40w",
    assetTag: "DB/NB/210401/016",
    assetModel: "Latitude 3410",
    category: "BATT",
  },
  {
    componentCode: "DB/BATT/260413/003",
    componentName: "Battery Dell 40w",
    assetTag: "DB/NB/210801/022",
    assetModel: "Latitude 3410",
    category: "BATT",
  },
  {
    componentCode: "DB/BATT/260914/004",
    componentName: "Battery Dell 40w",
    assetTag: "DB/NB/210801/017",
    assetModel: "Latitude 3410",
    category: "BATT",
  },
  {
    componentCode: "DB/BATT/260727/006",
    componentName: "Battery Dell 40w",
    assetTag: "DB/NB/210301/018",
    assetModel: "Latitude 3410",
    category: "BATT",
  },
] as const;

export const CONSUMABLE_CHECKOUTS = [
  {
    item: "DB-CON-MOU-001",
    name: "Wireless Mouse Logitech",
    qty: "1 pcs",
    user: "Riani",
    department: "Marketing",
    date: "Nov 24, 00:00",
  },
  {
    item: "DB-CON-HUB-004",
    name: "USB-C Multiport Hub",
    qty: "2 pcs",
    user: "Dzul Khair Aropian",
    department: "Information Technology",
    date: "Nov 24, 00:00",
  },
  {
    item: "DB-CON-BAG-002",
    name: "Laptop Backpack 14\"",
    qty: "2 pcs",
    user: "Divani",
    department: "Finance, Accounting & Tax",
    date: "Nov 24, 00:00",
  },
  {
    item: "DB-CON-CBL-007",
    name: "Cat6 Patch Cord 2m",
    qty: "4 pcs",
    user: "Dzul Khair Aropian",
    department: "Information Technology",
    date: "Nov 24, 00:00",
  },
  {
    item: "DB-CON-INK-003",
    name: "Canon GI-790 Black Ink",
    qty: "1 pcs",
    user: "Dzul Khair Aropian",
    department: "Information Technology",
    date: "Nov 24, 00:00",
  },
] as const;
