"use client";

import {
  Building2Icon,
  LaptopIcon,
  KeyRoundIcon,
  MailIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UserCheckIcon,
  UserRoundIcon,
  UsersIcon,
  XIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAppAbility } from "@/components/ability-context";
import { useTenantHref } from "@/components/tenant-context";
import { cn } from "@/lib/utils";
import {
  toggleRolePermissionInStore,
  updateIamCollection,
  useIamDataset,
} from "@/modules/iam/iam-store";
import type {
  IamGroupRecord,
  IamRoleRecord,
  IamUserRecord,
} from "@/modules/iam/mock-iam";
import { RBAC_PERMISSION_CATALOG } from "@/modules/iam/mock-iam";
import {
  AssetStatusBadge,
  CodeTagBadge,
} from "@/modules/itam/components/asset-badges";
import {
  ItamKpiCard,
  ItamTablePagination,
} from "@/modules/itam/components/itam-section-header";
import { useAssets } from "@/modules/itam/asset-store";
import { MasterSectionHeader } from "@/modules/master/components/master-section-header";

type IamTab = "users" | "roles" | "groups";

export function IamRbacView() {
  const iam = useIamDataset();
  const router = useRouter();
  const {
    previewRoleSlug,
    setPreviewRoleSlug,
    roleSlug: activeSessionRoleSlug,
  } = useAppAbility();
  const [activeTab, setActiveTab] = useState<IamTab>("users");
  const [userSearch, setUserSearch] = useState("");
  const [userEntityFilter, setUserEntityFilter] = useState("all");
  const [userAccessFilter, setUserAccessFilter] = useState("all");
  const [usersPageIndex, setUsersPageIndex] = useState(0);
  const [detailUserId, setDetailUserId] = useState<string | null>(null);
  const assets = useAssets();
  const tenantHref = useTenantHref();
  const userPageSize = 8;
  const [selectedRoleId, setSelectedRoleId] = useState<string>(
    iam.roles[0]?.id ?? "role-super-admin",
  );

  // Add Role modal
  const [roleOpen, setRoleOpen] = useState(false);
  const [roleName, setRoleName] = useState("");
  const [roleSlug, setRoleSlug] = useState("");
  const [roleDesc, setRoleDesc] = useState("");

  // Edit dialogs
  const [userEditOpen, setUserEditOpen] = useState(false);
  const [editUserId, setEditUserId] = useState("");
  const [editUserName, setEditUserName] = useState("");
  const [editUserEmail, setEditUserEmail] = useState("");
  const [editUserEmployeeNo, setEditUserEmployeeNo] = useState("");
  const [editUserEntity, setEditUserEntity] = useState<
    "GRPA" | "DB" | "ABC" | "DEF"
  >("DB");
  const [editUserDept, setEditUserDept] = useState("IT");
  const [editUserPosition, setEditUserPosition] = useState("Staff");
  const [editUserRoleSlug, setEditUserRoleSlug] = useState("it_technician");
  const [editUserRecursive, setEditUserRecursive] = useState(false);
  const [editUserActive, setEditUserActive] = useState(true);
  const [editUserCanLogin, setEditUserCanLogin] = useState(true);

  const [roleEditOpen, setRoleEditOpen] = useState(false);
  const [editRoleId, setEditRoleId] = useState("");
  const [editRoleName, setEditRoleName] = useState("");
  const [editRoleSlug, setEditRoleSlug] = useState("");
  const [editRoleDesc, setEditRoleDesc] = useState("");
  const [editRoleIsSystem, setEditRoleIsSystem] = useState(false);

  const [groupEditOpen, setGroupEditOpen] = useState(false);
  const [editGroupId, setEditGroupId] = useState("");
  const [editGroupName, setEditGroupName] = useState("");
  const [editGroupEntity, setEditGroupEntity] = useState<
    "GRPA" | "DB" | "ABC" | "DEF"
  >("DB");
  const [editGroupRecursive, setEditGroupRecursive] = useState(false);
  const [editGroupRequester, setEditGroupRequester] = useState(false);
  const [editGroupAssignable, setEditGroupAssignable] = useState(false);
  const [editGroupApprover, setEditGroupApprover] = useState(false);
  const [editGroupMembers, setEditGroupMembers] = useState("");

  function openEditUser(user: IamUserRecord) {
    setEditUserId(user.id);
    setEditUserName(user.fullName);
    setEditUserEmail(user.email);
    setEditUserEmployeeNo(user.employeeNumber);
    setEditUserEntity(user.entityCode);
    setEditUserDept(user.departmentCode);
    setEditUserPosition(user.positionName);
    setEditUserRoleSlug(user.roleSlug);
    setEditUserRecursive(user.scopeRecursive);
    setEditUserActive(user.isActive);
    setEditUserCanLogin(user.canLogin);
    setUserEditOpen(true);
  }

  function handleEditUser(event: React.FormEvent) {
    event.preventDefault();
    if (!editUserName.trim() || !editUserEmail.trim()) {
      toast.error("Full name and corporate email are required.");
      return;
    }
    updateIamCollection("users", (prev) =>
      prev.map((row) =>
        row.id === editUserId
          ? {
              ...row,
              fullName: editUserName.trim(),
              email: editUserEmail.trim().toLowerCase(),
              employeeNumber: editUserEmployeeNo.trim() || row.employeeNumber,
              entityCode: editUserEntity,
              departmentCode: editUserDept.toUpperCase() || "IT",
              positionName: editUserPosition.trim() || "Staff",
              roleSlug: editUserRoleSlug,
              scopeRecursive: editUserRecursive,
              isActive: editUserActive,
              canLogin: editUserCanLogin,
            }
          : row,
      ),
    );
    toast.success(`User "${editUserName.trim()}" updated.`);
    setUserEditOpen(false);
  }

  function openEditRole(role: IamRoleRecord) {
    setEditRoleId(role.id);
    setEditRoleName(role.name);
    setEditRoleSlug(role.slug);
    setEditRoleDesc(role.description);
    setEditRoleIsSystem(role.isSystem);
    setRoleEditOpen(true);
  }

  function handleEditRole(event: React.FormEvent) {
    event.preventDefault();
    if (!editRoleName.trim()) {
      toast.error("Role name is required.");
      return;
    }
    const slug = (
      editRoleSlug.trim() ||
      editRoleName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_")
    ).replace(/^_+|_+$/g, "");
    updateIamCollection("roles", (prev) =>
      prev.map((row) =>
        row.id === editRoleId
          ? {
              ...row,
              name: editRoleName.trim(),
              slug,
              description: editRoleDesc.trim() || row.description,
            }
          : row,
      ),
    );
    toast.success(`Role "${editRoleName.trim()}" updated.`);
    setRoleEditOpen(false);
  }

  function openEditGroup(group: IamGroupRecord) {
    setEditGroupId(group.id);
    setEditGroupName(group.name);
    setEditGroupEntity(group.entityCode);
    setEditGroupRecursive(group.isRecursive);
    setEditGroupRequester(group.isRequester);
    setEditGroupAssignable(group.isAssignable);
    setEditGroupApprover(group.isApprover);
    setEditGroupMembers(group.members.join(", "));
    setGroupEditOpen(true);
  }

  function handleEditGroup(event: React.FormEvent) {
    event.preventDefault();
    if (!editGroupName.trim()) {
      toast.error("Group name is required.");
      return;
    }
    updateIamCollection("groups", (prev) =>
      prev.map((row) =>
        row.id === editGroupId
          ? {
              ...row,
              name: editGroupName.trim(),
              entityCode: editGroupEntity,
              isRecursive: editGroupRecursive,
              isRequester: editGroupRequester,
              isAssignable: editGroupAssignable,
              isApprover: editGroupApprover,
              members: editGroupMembers
                .split(",")
                .map((m) => m.trim())
                .filter(Boolean),
            }
          : row,
      ),
    );
    toast.success(`Group "${editGroupName.trim()}" updated.`);
    setGroupEditOpen(false);
  }

  const activeRole =
    iam.roles.find((r) => r.id === selectedRoleId) ?? iam.roles[0];

  const totalCatalogPermissions = RBAC_PERMISSION_CATALOG.reduce(
    (sum, g) => sum + g.permissions.length,
    0,
  );

  const filteredUsers = useMemo(() => {
    const query = userSearch.trim().toLowerCase();
    return iam.users.filter((user) => {
      if (userEntityFilter !== "all" && user.entityCode !== userEntityFilter) {
        return false;
      }
      if (userAccessFilter === "active" && !user.isActive) return false;
      if (userAccessFilter === "disabled" && user.canLogin) return false;
      if (!query) return true;
      return [
        user.fullName,
        user.username,
        user.email,
        user.employeeNumber,
        user.positionName,
        user.departmentCode,
        user.roleSlug,
      ].some((value) => value.toLowerCase().includes(query));
    });
  }, [iam.users, userAccessFilter, userEntityFilter, userSearch]);
  const pageUsers = filteredUsers.slice(
    usersPageIndex * userPageSize,
    (usersPageIndex + 1) * userPageSize,
  );
  const detailUser = iam.users.find((user) => user.id === detailUserId) ?? null;
  const detailRole = detailUser
    ? iam.roles.find((role) => role.slug === detailUser.roleSlug) ?? null
    : null;
  const detailAssets = detailUser
    ? assets.filter(
        (asset) =>
          asset.entityCode === detailUser.entityCode &&
          (asset.assignedUser === detailUser.fullName ||
            asset.assignedEmail?.toLowerCase() === detailUser.email.toLowerCase()),
      )
    : [];
  const detailGroups = detailUser
    ? iam.groups.filter((group) => group.members.includes(detailUser.fullName))
    : [];

  function handleCreateRole(event: React.FormEvent) {
    event.preventDefault();
    if (!roleName.trim()) {
      toast.error("Role name is required.");
      return;
    }
    const slug = (
      roleSlug.trim() ||
      roleName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_")
    ).replace(/^_+|_+$/g, "");
    const newId = `role-${Date.now()}`;
    updateIamCollection("roles", (prev) => [
      ...prev,
      {
        id: newId,
        slug,
        name: roleName.trim(),
        description:
          roleDesc.trim() || "Custom RBAC role configured from Master IAM.",
        isSystem: false,
        permissions: ["assets:read", "portal:read"],
      },
    ]);
    setSelectedRoleId(newId);
    toast.success(`Created role "${roleName.trim()}".`);
    setRoleOpen(false);
    setRoleName("");
    setRoleSlug("");
    setRoleDesc("");
  }

  return (
    <div className="flex flex-col gap-5">
      <MasterSectionHeader
        title="Master Data — IAM & RBAC Matrix"
        description="Control employee accounts, multi-entity role scopes (Group vs PT), technician groups, and per-module permissions."
        actions={
          activeTab === "roles" ? (
            <Button type="button" size="sm" onClick={() => setRoleOpen(true)}>
              <PlusIcon data-icon="inline-start" />
              Create Custom Role
            </Button>
          ) : activeTab === "users" ? (
            <Button
              type="button"
              size="sm"
              onClick={() => router.push(tenantHref("/master/iam/users/new"))}
            >
              <PlusIcon data-icon="inline-start" />
              Add User
            </Button>
          ) : null
        }
      />

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <ItamKpiCard
          label="Active Users"
          value={iam.users.filter((u) => u.isActive).length}
          hint={`${iam.users.length} total accounts`}
          tone="lavender"
          icon={<UserCheckIcon className="size-4" />}
        />
        <ItamKpiCard
          label="RBAC Roles"
          value={iam.roles.length}
          hint="System & custom policy profiles"
          tone="mint"
          icon={<ShieldCheckIcon className="size-4" />}
        />
        <ItamKpiCard
          label="Operational Groups"
          value={iam.groups.length}
          hint="Service Desk & Approver pools"
          tone="peach"
          icon={<UsersIcon className="size-4" />}
        />
        <ItamKpiCard
          label="Permission Scopes"
          value={totalCatalogPermissions}
          hint="Across ITAM, Master & Portal"
          tone="blush"
          icon={<KeyRoundIcon className="size-4" />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Identity & Access Governance</CardTitle>
          <CardDescription>
            Every module checks permissions such as `assets:checkout` or `licenses:view_keys` within the user&apos;s entity scope.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as IamTab)}
            className="flex flex-col gap-4"
          >
            <TabsList>
              <TabsTrigger value="roles">
                Roles & Permission Matrix ({iam.roles.length})
              </TabsTrigger>
              <TabsTrigger value="users">
                Users & Role Scope ({iam.users.length})
              </TabsTrigger>
              <TabsTrigger value="groups">
                Groups ({iam.groups.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="roles" className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2">
                {iam.roles.map((role) => {
                  const isSelected = role.id === activeRole?.id;
                  return (
                    <Button
                      key={role.id}
                      type="button"
                      size="sm"
                      variant={isSelected ? "default" : "outline"}
                      onClick={() => setSelectedRoleId(role.id)}
                      className="gap-2"
                    >
                      <span>{role.name}</span>
                      <Badge
                        variant={isSelected ? "secondary" : "outline"}
                        className="px-1.5 py-0 text-[11px] tabular-nums"
                      >
                        {role.permissions.length}/{totalCatalogPermissions}
                      </Badge>
                    </Button>
                  );
                })}
              </div>

              {activeRole ? (
                <div className="flex flex-col gap-4 rounded-lg border border-border p-4">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-foreground">
                          {activeRole.name}
                        </h3>
                        <CodeTagBadge code={activeRole.slug} />
                        {activeRole.isSystem ? (
                          <Badge variant="secondary">System Role</Badge>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {activeRole.description}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="w-fit tabular-nums">
                        {activeRole.permissions.length} active permissions
                      </Badge>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openEditRole(activeRole)}
                      >
                        <PencilIcon data-icon="inline-start" />
                        Edit Role
                      </Button>
                      {!activeRole.isSystem ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            updateIamCollection("roles", (prev) =>
                              prev.filter((row) => row.id !== activeRole.id),
                            );
                            toast.success(`Role "${activeRole.name}" removed.`);
                          }}
                        >
                          <Trash2Icon
                            data-icon="inline-start"
                            className="text-destructive"
                          />
                          Delete
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        size="sm"
                        variant={
                          previewRoleSlug === activeRole.slug
                            ? "secondary"
                            : "outline"
                        }
                        onClick={() => {
                          if (previewRoleSlug === activeRole.slug) {
                            setPreviewRoleSlug(null);
                            toast.info("Restored default CASL session role");
                          } else {
                            setPreviewRoleSlug(activeRole.slug);
                            toast.success(
                              `CASL preview active: ${activeRole.name}`,
                              {
                                description:
                                  "UI guards across Licenses, Assets, Components & Consumables now enforce this role's permissions.",
                              },
                            );
                          }
                        }}
                      >
                        <ShieldCheckIcon data-icon="inline-start" />
                        {previewRoleSlug === activeRole.slug
                          ? "Exit CASL Preview"
                          : activeSessionRoleSlug === activeRole.slug &&
                              !previewRoleSlug
                            ? "Current Session Role"
                            : "Preview UI as Role"}
                      </Button>
                    </div>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                    {RBAC_PERMISSION_CATALOG.map((group) => (
                      <div
                        key={group.moduleId}
                        className="flex flex-col gap-2.5 rounded-lg border border-border/80 bg-muted/20 p-3.5"
                      >
                        <div className="flex items-center justify-between border-b border-border/60 pb-2">
                          <span className="text-sm font-semibold text-foreground">
                            {group.moduleLabel}
                          </span>
                          <Badge variant="outline" className="text-[11px] tabular-nums">
                            {
                              group.permissions.filter((p) =>
                                activeRole.permissions.includes(p.key),
                              ).length
                            }
                            /{group.permissions.length}
                          </Badge>
                        </div>

                        <div className="flex flex-col gap-2">
                          {group.permissions.map((perm) => {
                            const checked = activeRole.permissions.includes(
                              perm.key,
                            );
                            const checkboxId = `${activeRole.id}-${perm.key}`;
                            return (
                              <label
                                key={perm.key}
                                htmlFor={checkboxId}
                                className={cn(
                                  "flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-1.5 text-xs transition-colors hover:bg-muted/60",
                                  checked && "bg-primary/5",
                                )}
                              >
                                <Checkbox
                                  id={checkboxId}
                                  checked={checked}
                                  onCheckedChange={() => {
                                    toggleRolePermissionInStore(
                                      activeRole.id,
                                      perm.key,
                                    );
                                    toast.success(
                                      `${checked ? "Revoked" : "Granted"} ${perm.key} for ${activeRole.name}`,
                                    );
                                  }}
                                />
                                <div className="flex flex-col gap-0.5">
                                  <span className="font-medium text-foreground">
                                    {perm.label}
                                  </span>
                                  <span className="font-mono text-[11px] text-muted-foreground">
                                    {perm.key}
                                  </span>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </TabsContent>

            <TabsContent value="users">
              <div className="flex flex-col overflow-hidden rounded-lg border border-border">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card p-4">
                  <div className="w-full sm:max-w-sm">
                    <InputGroup>
                      <InputGroupAddon align="inline-start">
                        <SearchIcon />
                      </InputGroupAddon>
                      <InputGroupInput
                        placeholder="Search name, username, email, or employee no."
                        value={userSearch}
                        onChange={(event) => {
                          setUsersPageIndex(0);
                          setUserSearch(event.target.value);
                        }}
                      />
                      {userSearch ? (
                        <InputGroupAddon align="inline-end">
                          <InputGroupButton
                            size="icon-xs"
                            aria-label="Clear user search"
                            onClick={() => {
                              setUsersPageIndex(0);
                              setUserSearch("");
                            }}
                          >
                            <XIcon />
                          </InputGroupButton>
                        </InputGroupAddon>
                      ) : null}
                    </InputGroup>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Select
                      value={userEntityFilter}
                      onValueChange={(value) => {
                        setUsersPageIndex(0);
                        setUserEntityFilter(value);
                      }}
                    >
                      <SelectTrigger className="w-40">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="all">All entities</SelectItem>
                          <SelectItem value="GRPA">Group A</SelectItem>
                          <SelectItem value="DB">PT Daya Buana</SelectItem>
                          <SelectItem value="ABC">PT ABC</SelectItem>
                          <SelectItem value="DEF">PT DEF</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    <Select
                      value={userAccessFilter}
                      onValueChange={(value) => {
                        setUsersPageIndex(0);
                        setUserAccessFilter(value);
                      }}
                    >
                      <SelectTrigger className="w-40">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="all">All access states</SelectItem>
                          <SelectItem value="active">Active users</SelectItem>
                          <SelectItem value="disabled">Login disabled</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Table>
                  <TableHeader className="bg-muted/40">
                    <TableRow>
                      <TableHead className="px-4">User</TableHead>
                      <TableHead className="px-4">Department &amp; Entity</TableHead>
                      <TableHead className="px-4">Assigned Role</TableHead>
                      <TableHead className="px-4">Assets</TableHead>
                      <TableHead className="px-4">Account</TableHead>
                      <TableHead className="px-4 text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pageUsers.length ? pageUsers.map((user) => {
                      const userAssets = assets.filter(
                        (asset) =>
                          asset.entityCode === user.entityCode &&
                          (asset.assignedUser === user.fullName ||
                            asset.assignedEmail?.toLowerCase() === user.email.toLowerCase()),
                      );
                      return (
                      <TableRow key={user.id}>
                        <TableCell className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar size="sm">
                              <AvatarFallback>
                                {user.fullName.split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex min-w-0 flex-col gap-0.5">
                              <button
                                type="button"
                                onClick={() => setDetailUserId(user.id)}
                                className="w-fit truncate text-left text-sm font-semibold text-primary hover:underline"
                              >
                                {user.fullName}
                              </button>
                              <span className="truncate text-xs text-muted-foreground">
                                @{user.username} · {user.employeeNumber}
                              </span>
                              <span className="truncate text-xs text-muted-foreground">
                                {user.email}
                              </span>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-3">
                          <div className="flex flex-col gap-1">
                            <span className="text-sm font-medium text-foreground">
                              {user.positionName}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {user.departmentCode} · {user.entityCode}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-3">
                          <Badge variant="secondary">
                            {iam.roles.find((role) => role.slug === user.roleSlug)?.name ?? user.roleSlug}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-4 py-3">
                          {userAssets.length ? (
                            <button
                              type="button"
                              onClick={() => setDetailUserId(user.id)}
                              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                            >
                              <LaptopIcon className="size-3.5" />
                              {userAssets.length} assigned
                            </button>
                          ) : (
                            <span className="text-xs text-muted-foreground">No assets</span>
                          )}
                        </TableCell>
                        <TableCell className="px-4 py-3">
                          <div className="flex flex-col items-start gap-1.5">
                            <Badge variant={user.isActive ? "outline" : "secondary"}>
                              {user.isActive ? "Active" : "Inactive"}
                            </Badge>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <Switch
                                checked={user.canLogin}
                                aria-label={`Login access ${user.fullName}`}
                                onCheckedChange={(checked) =>
                                  updateIamCollection("users", (prev) =>
                                    prev.map((row) =>
                                      row.id === user.id
                                        ? { ...row, canLogin: checked }
                                        : row,
                                    ),
                                  )
                                }
                              />
                              Login {user.canLogin ? "enabled" : "disabled"}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-3 text-right">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              variant="ghost"
                              size="xs"
                              onClick={() => setDetailUserId(user.id)}
                            >
                              View
                            </Button>
                            <Select
                              value={user.roleSlug}
                              onValueChange={(nextSlug) => {
                                updateIamCollection("users", (prev) =>
                                  prev.map((row) =>
                                    row.id === user.id
                                      ? { ...row, roleSlug: nextSlug }
                                      : row,
                                  ),
                                );
                                toast.success(
                                  `Updated ${user.fullName} role to ${nextSlug}.`,
                                );
                              }}
                            >
                              <SelectTrigger className="h-8 w-36">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectGroup>
                                  {iam.roles.map((r) => (
                                    <SelectItem key={r.id} value={r.slug}>
                                      {r.name}
                                    </SelectItem>
                                  ))}
                                </SelectGroup>
                              </SelectContent>
                            </Select>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Edit ${user.fullName}`}
                              onClick={() => openEditUser(user)}
                            >
                              <PencilIcon className="size-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Remove ${user.fullName}`}
                              onClick={() =>
                                updateIamCollection("users", (prev) =>
                                  prev.filter((row) => row.id !== user.id),
                                )
                              }
                            >
                              <Trash2Icon className="size-3.5 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                    }) : (
                      <TableRow>
                        <TableCell colSpan={6} className="h-32 text-center text-sm text-muted-foreground">
                          No users match the current search or filters.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
                <ItamTablePagination
                  count={filteredUsers.length}
                  pageIndex={usersPageIndex}
                  pageSize={userPageSize}
                  onPageChange={setUsersPageIndex}
                />
              </div>
            </TabsContent>

            <TabsContent value="groups">
              <div className="rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Group Name</TableHead>
                      <TableHead>Entity</TableHead>
                      <TableHead>Members</TableHead>
                      <TableHead>Assignable (Tech)</TableHead>
                      <TableHead>Approver</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {iam.groups.map((grp) => (
                      <TableRow key={grp.id}>
                        <TableCell className="font-medium">{grp.name}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{grp.entityCode}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {grp.members.map((m) => (
                              <Badge key={m} variant="outline">
                                {m}
                              </Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Switch
                            checked={grp.isAssignable}
                            aria-label={`Assignable ${grp.name}`}
                            onCheckedChange={(checked) =>
                              updateIamCollection("groups", (prev) =>
                                prev.map((row) =>
                                  row.id === grp.id
                                    ? { ...row, isAssignable: checked }
                                    : row,
                                ),
                              )
                            }
                          />
                        </TableCell>
                        <TableCell>
                          <Switch
                            checked={grp.isApprover}
                            aria-label={`Approver ${grp.name}`}
                            onCheckedChange={(checked) =>
                              updateIamCollection("groups", (prev) =>
                                prev.map((row) =>
                                  row.id === grp.id
                                    ? { ...row, isApprover: checked }
                                    : row,
                                ),
                              )
                            }
                          />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Edit ${grp.name}`}
                              onClick={() => openEditGroup(grp)}
                            >
                              <PencilIcon className="size-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Remove ${grp.name}`}
                              onClick={() =>
                                updateIamCollection("groups", (prev) =>
                                  prev.filter((row) => row.id !== grp.id),
                                )
                              }
                            >
                              <Trash2Icon className="size-3.5 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(detailUser)}
        onOpenChange={(open) => {
          if (!open) setDetailUserId(null);
        }}
      >
        {detailUser ? (
          <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
            <DialogHeader>
              <DialogTitle>User profile</DialogTitle>
              <DialogDescription>
                Identity, access scope, and assigned equipment for this account.
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-muted/30 p-4">
                <Avatar size="lg">
                  <AvatarFallback>
                    {detailUser.fullName
                      .split(/\s+/)
                      .map((part) => part[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-semibold">{detailUser.fullName}</h3>
                  <p className="text-sm text-muted-foreground">
                    {detailUser.positionName} · @{detailUser.username}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Badge variant={detailUser.isActive ? "outline" : "secondary"}>
                    {detailUser.isActive ? "Active" : "Inactive"}
                  </Badge>
                  <Badge variant={detailUser.canLogin ? "outline" : "destructive"}>
                    Login {detailUser.canLogin ? "enabled" : "disabled"}
                  </Badge>
                </div>
              </div>
              <Tabs defaultValue="profile" className="gap-4">
                <TabsList className="w-full justify-start overflow-x-auto">
                  <TabsTrigger value="profile">Profile</TabsTrigger>
                  <TabsTrigger value="access">Access</TabsTrigger>
                  <TabsTrigger value="assets">Assets ({detailAssets.length})</TabsTrigger>
                </TabsList>
                <TabsContent value="profile">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-border p-4">
                      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                        <MailIcon className="size-4" /> Corporate email
                      </div>
                      <p className="break-all font-medium">{detailUser.email}</p>
                    </div>
                    <div className="rounded-lg border border-border p-4">
                      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                        <UserRoundIcon className="size-4" /> Employee number
                      </div>
                      <p className="font-medium">{detailUser.employeeNumber || "—"}</p>
                    </div>
                    <div className="rounded-lg border border-border p-4">
                      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                        <Building2Icon className="size-4" /> Department
                      </div>
                      <p className="font-medium">{detailUser.departmentCode || "—"}</p>
                    </div>
                    <div className="rounded-lg border border-border p-4">
                      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                        <Building2Icon className="size-4" /> Entity
                      </div>
                      <p className="font-medium">{detailUser.entityCode}</p>
                    </div>
                  </div>
                </TabsContent>
                <TabsContent value="access">
                  <div className="flex flex-col gap-4 rounded-lg border border-border p-4">
                    <div>
                      <div className="mb-1 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                        <ShieldCheckIcon className="size-4" /> Assigned role
                      </div>
                      <p className="font-semibold">{detailRole?.name ?? detailUser.roleSlug}</p>
                      {detailRole?.description ? (
                        <p className="mt-1 text-sm text-muted-foreground">{detailRole.description}</p>
                      ) : null}
                    </div>
                    <Separator />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <p className="mb-1 text-xs text-muted-foreground">Entity scope</p>
                        <Badge variant="secondary">{detailUser.entityCode}</Badge>
                        {detailUser.scopeRecursive ? (
                          <p className="mt-1 text-xs text-muted-foreground">Includes subsidiary entities</p>
                        ) : null}
                      </div>
                      <div>
                        <p className="mb-1 text-xs text-muted-foreground">Groups</p>
                        {detailGroups.length ? (
                          <div className="flex flex-wrap gap-1.5">
                            {detailGroups.map((group) => (
                              <Badge key={group.id} variant="outline">{group.name}</Badge>
                            ))}
                          </div>
                        ) : <span className="text-sm">No groups assigned</span>}
                      </div>
                    </div>
                  </div>
                </TabsContent>
                <TabsContent value="assets">
                  <div className="overflow-hidden rounded-lg border border-border">
                    {detailAssets.length ? detailAssets.map((asset) => (
                      <a
                        key={asset.id}
                        href={tenantHref(`/assets/${asset.id}`)}
                        className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4 last:border-b-0 hover:bg-muted/40"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
                            <LaptopIcon className="size-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-medium">{asset.assetTag}</p>
                            <p className="truncate text-xs text-muted-foreground">{asset.productName}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <CodeTagBadge code={asset.assetTag} />
                          <AssetStatusBadge status={asset.status} />
                        </div>
                      </a>
                    )) : (
                      <div className="p-8 text-center text-sm text-muted-foreground">
                        No assets are currently assigned to this user.
                      </div>
                    )}
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          </DialogContent>
        ) : null}
      </Dialog>

      <Dialog open={roleOpen} onOpenChange={setRoleOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Custom RBAC Role</DialogTitle>
            <DialogDescription>
              Define a new role profile and configure its per-module permissions in the matrix.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateRole} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="role-name">Role Name *</Label>
              <Input
                id="role-name"
                required
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
                placeholder="e.g. Finance Auditor"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="role-slug">Slug</Label>
              <Input
                id="role-slug"
                value={roleSlug}
                onChange={(e) => setRoleSlug(e.target.value)}
                placeholder="e.g. finance_auditor"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="role-desc">Description</Label>
              <Input
                id="role-desc"
                value={roleDesc}
                onChange={(e) => setRoleDesc(e.target.value)}
                placeholder="Read-only audit access to CapEx and license costs"
              />
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRoleOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Create Role</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={userEditOpen} onOpenChange={setUserEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Employee / IAM User</DialogTitle>
            <DialogDescription>
              Update profile, entity scope, role assignment, and access flags.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditUser} className="flex flex-col gap-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-user-name">Full Name *</Label>
                <Input
                  id="edit-user-name"
                  required
                  value={editUserName}
                  onChange={(e) => setEditUserName(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-user-email">Corporate Email *</Label>
                <Input
                  id="edit-user-email"
                  type="email"
                  required
                  value={editUserEmail}
                  onChange={(e) => setEditUserEmail(e.target.value)}
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-user-emp">Employee Number</Label>
                <Input
                  id="edit-user-emp"
                  value={editUserEmployeeNo}
                  onChange={(e) => setEditUserEmployeeNo(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Entity</Label>
                <Select
                  value={editUserEntity}
                  onValueChange={(v) =>
                    setEditUserEntity(v as "GRPA" | "DB" | "ABC" | "DEF")
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="GRPA">GRPA — Group A</SelectItem>
                      <SelectItem value="DB">DB — PT Daya Buana</SelectItem>
                      <SelectItem value="ABC">ABC — PT ABC</SelectItem>
                      <SelectItem value="DEF">DEF — PT DEF</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-user-dept">Department Code</Label>
                <Input
                  id="edit-user-dept"
                  value={editUserDept}
                  onChange={(e) => setEditUserDept(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-user-pos">Position</Label>
                <Input
                  id="edit-user-pos"
                  value={editUserPosition}
                  onChange={(e) => setEditUserPosition(e.target.value)}
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Assigned RBAC Role</Label>
              <Select
                value={editUserRoleSlug}
                onValueChange={setEditUserRoleSlug}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {iam.roles.map((role) => (
                      <SelectItem key={role.id} value={role.slug}>
                        {role.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                <Label className="text-xs font-normal">Recursive</Label>
                <Switch
                  checked={editUserRecursive}
                  onCheckedChange={setEditUserRecursive}
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                <Label className="text-xs font-normal">Active</Label>
                <Switch
                  checked={editUserActive}
                  onCheckedChange={setEditUserActive}
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                <Label className="text-xs font-normal">Can Login</Label>
                <Switch
                  checked={editUserCanLogin}
                  onCheckedChange={setEditUserCanLogin}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setUserEditOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={roleEditOpen} onOpenChange={setRoleEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit RBAC Role</DialogTitle>
            <DialogDescription>
              Update role metadata. Manage permissions in the matrix after saving.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditRole} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-role-name">Role Name *</Label>
              <Input
                id="edit-role-name"
                required
                value={editRoleName}
                onChange={(e) => setEditRoleName(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-role-slug">Slug</Label>
              <Input
                id="edit-role-slug"
                value={editRoleSlug}
                disabled={editRoleIsSystem}
                onChange={(e) => setEditRoleSlug(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-role-desc">Description</Label>
              <Input
                id="edit-role-desc"
                value={editRoleDesc}
                onChange={(e) => setEditRoleDesc(e.target.value)}
              />
            </div>
            {editRoleIsSystem ? (
              <p className="text-xs text-muted-foreground">
                This is a system role. Its slug is locked, but name and
                description can be updated.
              </p>
            ) : null}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRoleEditOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={groupEditOpen} onOpenChange={setGroupEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Operational Group</DialogTitle>
            <DialogDescription>
              Update group scope, member list, and assignment/approver flags.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditGroup} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-group-name">Group Name *</Label>
              <Input
                id="edit-group-name"
                required
                value={editGroupName}
                onChange={(e) => setEditGroupName(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Entity</Label>
              <Select
                value={editGroupEntity}
                onValueChange={(v) =>
                  setEditGroupEntity(v as "GRPA" | "DB" | "ABC" | "DEF")
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="GRPA">GRPA — Group A</SelectItem>
                    <SelectItem value="DB">DB — PT Daya Buana</SelectItem>
                    <SelectItem value="ABC">ABC — PT ABC</SelectItem>
                    <SelectItem value="DEF">DEF — PT DEF</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-group-members">Members</Label>
              <Input
                id="edit-group-members"
                value={editGroupMembers}
                onChange={(e) => setEditGroupMembers(e.target.value)}
                placeholder="Comma-separated, e.g. Alex Pratama, Nadia Putri"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                <Label className="text-xs font-normal">Recursive</Label>
                <Switch
                  checked={editGroupRecursive}
                  onCheckedChange={setEditGroupRecursive}
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                <Label className="text-xs font-normal">Requester</Label>
                <Switch
                  checked={editGroupRequester}
                  onCheckedChange={setEditGroupRequester}
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                <Label className="text-xs font-normal">Assignable</Label>
                <Switch
                  checked={editGroupAssignable}
                  onCheckedChange={setEditGroupAssignable}
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                <Label className="text-xs font-normal">Approver</Label>
                <Switch
                  checked={editGroupApprover}
                  onCheckedChange={setEditGroupApprover}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setGroupEditOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
