export type PermissionGroup = {
  moduleId: string;
  moduleLabel: string;
  permissions: Array<{ key: string; label: string }>;
};

export const RBAC_PERMISSION_CATALOG: PermissionGroup[] = [
  {
    moduleId: "itam",
    moduleLabel: "IT Assets",
    permissions: [
      { key: "assets:read", label: "View inventory & asset specs" },
      { key: "assets:write", label: "Create, edit & retire assets" },
      { key: "assets:checkout", label: "Checkout & issue handover" },
      { key: "assets:checkin", label: "Check-in & return to storage" },
      { key: "assets:transfer", label: "Approve entity/location transfers" },
    ],
  },
  {
    moduleId: "consumables",
    moduleLabel: "Consumables",
    permissions: [
      { key: "consumables:read", label: "View stock & movement ledger" },
      { key: "consumables:write", label: "Restock, issue & adjust stock" },
    ],
  },
  {
    moduleId: "components",
    moduleLabel: "Components",
    permissions: [
      { key: "components:read", label: "View spare parts & mounted list" },
      { key: "components:write", label: "Install & detach parts from assets" },
    ],
  },
  {
    moduleId: "licenses",
    moduleLabel: "Licenses & Seats",
    permissions: [
      { key: "licenses:read", label: "View license pools & seats" },
      { key: "licenses:write", label: "Allocate, revoke & renew seats" },
      { key: "licenses:view_keys", label: "Reveal decrypted product keys" },
    ],
  },
  {
    moduleId: "master_iam",
    moduleLabel: "Master Data & IAM",
    permissions: [
      { key: "master:read", label: "View Master Data catalogs" },
      { key: "master:manage", label: "Edit Entities, Statuses & Numbering" },
      { key: "iam:manage", label: "Manage Users, Roles & RBAC matrix" },
    ],
  },
  {
    moduleId: "portal",
    moduleLabel: "Employee Portal",
    permissions: [
      { key: "portal:read", label: "Access self-service portal" },
      { key: "handover:sign_own", label: "Digitally sign own handover handovers" },
    ],
  },
];

export type IamUserRecord = {
  id: string;
  username: string;
  fullName: string;
  email: string;
  employeeNumber: string;
  entityCode: "GRPA" | "DB" | "ABC" | "DEF";
  departmentCode: string;
  positionName: string;
  roleSlug: string;
  scopeRecursive: boolean;
  isActive: boolean;
  canLogin: boolean;
};

export type IamRoleRecord = {
  id: string;
  slug: string;
  name: string;
  description: string;
  isSystem: boolean;
  permissions: string[];
};

export type IamGroupRecord = {
  id: string;
  name: string;
  entityCode: "GRPA" | "DB" | "ABC" | "DEF";
  isRecursive: boolean;
  isRequester: boolean;
  isAssignable: boolean;
  isApprover: boolean;
  members: string[];
};

export type IamDataset = {
  users: IamUserRecord[];
  roles: IamRoleRecord[];
  groups: IamGroupRecord[];
};

const ALL_PERMISSIONS = RBAC_PERMISSION_CATALOG.flatMap((g) =>
  g.permissions.map((p) => p.key),
);

export const EMPTY_IAM_DATASET: IamDataset = {
  users: [],
  roles: [],
  groups: [],
};

export const INITIAL_IAM_DATASET: IamDataset = {
  users: [
    {
      id: "u-alex",
      username: "alex.pratama",
      fullName: "Alex Pratama",
      email: "admin@group-a.local",
      employeeNumber: "EMP-GRPA-001",
      entityCode: "GRPA",
      departmentCode: "IT",
      positionName: "Group IT Admin",
      roleSlug: "super_admin",
      scopeRecursive: true,
      isActive: true,
      canLogin: true,
    },
    {
      id: "u-dina",
      username: "dina.kusuma",
      fullName: "Dina Kusuma",
      email: "dina.kusuma@pt-db.local",
      employeeNumber: "EMP-DB-014",
      entityCode: "DB",
      departmentCode: "FAT",
      positionName: "Finance & Tax Officer",
      roleSlug: "employee",
      scopeRecursive: false,
      isActive: true,
      canLogin: true,
    },
    {
      id: "u-bramasta",
      username: "bramasta",
      fullName: "Bramasta",
      email: "bramasta@pt-db.local",
      employeeNumber: "EMP-DB-021",
      entityCode: "DB",
      departmentCode: "TS",
      positionName: "Field Engineer",
      roleSlug: "employee",
      scopeRecursive: false,
      isActive: true,
      canLogin: true,
    },
    {
      id: "u-rafi",
      username: "rafi.pratama",
      fullName: "Rafi Pratama",
      email: "rafi.pratama@pt-db.local",
      employeeNumber: "EMP-DB-005",
      entityCode: "DB",
      departmentCode: "IT",
      positionName: "IT Support Engineer",
      roleSlug: "it_technician",
      scopeRecursive: false,
      isActive: true,
      canLogin: true,
    },
    {
      id: "u-sahat",
      username: "sahat",
      fullName: "Sahat",
      email: "sahat@pt-db.local",
      employeeNumber: "EMP-DB-009",
      entityCode: "DB",
      departmentCode: "SLS",
      positionName: "Sales Executive",
      roleSlug: "employee",
      scopeRecursive: false,
      isActive: true,
      canLogin: true,
    },
  ],
  roles: [
    {
      id: "role-super-admin",
      slug: "super_admin",
      name: "Group Super Admin",
      description:
        "Unrestricted governance across Group A holding and all PT subsidiaries, including license key reveal and IAM.",
      isSystem: true,
      permissions: ALL_PERMISSIONS,
    },
    {
      id: "role-entity-admin",
      slug: "entity_it_admin",
      name: "Entity IT Admin",
      description:
        "Full ITAM, Consumables, Components, Licenses, and Master Data administration scoped to assigned PT.",
      isSystem: true,
      permissions: ALL_PERMISSIONS.filter((p) => p !== "iam:manage"),
    },
    {
      id: "role-tech",
      slug: "it_technician",
      name: "IT Technician / Service Desk",
      description:
        "Daily asset custody, consumables issue, part installation, and seat allocation without product key decryption.",
      isSystem: true,
      permissions: [
        "assets:read",
        "assets:checkout",
        "assets:checkin",
        "consumables:read",
        "consumables:write",
        "components:read",
        "components:write",
        "licenses:read",
        "master:read",
        "portal:read",
      ],
    },
    {
      id: "role-employee",
      slug: "employee",
      name: "Employee (Self-Service)",
      description:
        "Self-service portal access to view assigned hardware and digitally sign handover handovers.",
      isSystem: true,
      permissions: ["portal:read", "handover:sign_own"],
    },
  ],
  groups: [
    {
      id: "grp-1",
      name: "L1 IT Service Desk (PT DB)",
      entityCode: "DB",
      isRecursive: false,
      isRequester: true,
      isAssignable: true,
      isApprover: false,
      members: ["Alex Pratama", "Rafi Pratama"],
    },
    {
      id: "grp-2",
      name: "Group A Asset & Transfer Approvers",
      entityCode: "GRPA",
      isRecursive: true,
      isRequester: false,
      isAssignable: false,
      isApprover: true,
      members: ["Alex Pratama"],
    },
    {
      id: "grp-3",
      name: "Procurement & Storage Custodians",
      entityCode: "DB",
      isRecursive: false,
      isRequester: true,
      isAssignable: true,
      isApprover: true,
      members: ["Rafi Pratama", "Dina Kusuma"],
    },
  ],
};
