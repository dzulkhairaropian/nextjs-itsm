"use client";

import {
  KeyRoundIcon,
  PencilIcon,
  PlusIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UserCheckIcon,
  UsersIcon,
} from "lucide-react";
import { useState } from "react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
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
import { CodeTagBadge } from "@/modules/itam/components/asset-badges";
import { ItamKpiCard } from "@/modules/itam/components/itam-section-header";
import { MasterSectionHeader } from "@/modules/master/components/master-section-header";

type IamTab = "users" | "roles" | "groups";

export function IamRbacView() {
  const iam = useIamDataset();
  const {
    previewRoleSlug,
    setPreviewRoleSlug,
    roleSlug: activeSessionRoleSlug,
  } = useAppAbility();
  const [activeTab, setActiveTab] = useState<IamTab>("roles");
  const [selectedRoleId, setSelectedRoleId] = useState<string>(
    iam.roles[0]?.id ?? "role-super-admin",
  );

  // Add User modal
  const [userOpen, setUserOpen] = useState(false);
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [userEntity, setUserEntity] = useState<"GRPA" | "DB" | "ABC" | "DEF">("DB");
  const [userDept, setUserDept] = useState("IT");
  const [userRoleSlug, setUserRoleSlug] = useState("it_technician");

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

  function handleCreateUser(event: React.FormEvent) {
    event.preventDefault();
    if (!userName.trim() || !userEmail.trim()) {
      toast.error("Full name and corporate email are required.");
      return;
    }
    const username = userEmail.split("@")[0].toLowerCase().replace(/[^a-z0-9._-]/g, "");
    updateIamCollection("users", (prev) => [
      ...prev,
      {
        id: `u-${Date.now()}`,
        username,
        fullName: userName.trim(),
        email: userEmail.trim().toLowerCase(),
        employeeNumber: `EMP-${userEntity}-${String(prev.length + 10).padStart(3, "0")}`,
        entityCode: userEntity,
        departmentCode: userDept.toUpperCase() || "IT",
        positionName: "Staff",
        roleSlug: userRoleSlug,
        scopeRecursive: userEntity === "GRPA",
        isActive: true,
        canLogin: true,
      },
    ]);
    toast.success(`User "${userName.trim()}" created and scoped to ${userEntity}.`);
    setUserOpen(false);
    setUserName("");
    setUserEmail("");
  }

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
            <Button type="button" size="sm" onClick={() => setUserOpen(true)}>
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
              <div className="rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee</TableHead>
                      <TableHead>Emp No</TableHead>
                      <TableHead>Entity & Dept</TableHead>
                      <TableHead>Assigned Role</TableHead>
                      <TableHead>Tenant Scope</TableHead>
                      <TableHead>Can Login</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {iam.users.map((user) => (
                      <TableRow key={user.id}>
                        <TableCell>
                          <div className="font-medium text-foreground">
                            {user.fullName}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {user.email}
                          </div>
                        </TableCell>
                        <TableCell>
                          <CodeTagBadge code={user.employeeNumber} />
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">
                            {user.entityCode} · {user.departmentCode}
                          </Badge>
                        </TableCell>
                        <TableCell>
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
                            <SelectTrigger className="h-8 w-44">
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
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {user.scopeRecursive ? "Recursive (Group)" : `${user.entityCode} Only`}
                          </Badge>
                        </TableCell>
                        <TableCell>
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
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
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
                    ))}
                  </TableBody>
                </Table>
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

      <Dialog open={userOpen} onOpenChange={setUserOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Employee / IAM User</DialogTitle>
            <DialogDescription>
              Provision a user with initial entity scope and RBAC role assignment.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateUser} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="iam-fullname">Full Name *</Label>
              <Input
                id="iam-fullname"
                required
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="e.g. Nadia Putri"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="iam-email">Corporate Email *</Label>
              <Input
                id="iam-email"
                type="email"
                required
                value={userEmail}
                onChange={(e) => setUserEmail(e.target.value)}
                placeholder="nadia.putri@pt-db.local"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label>Entity</Label>
                <Select
                  value={userEntity}
                  onValueChange={(v) =>
                    setUserEntity(v as "GRPA" | "DB" | "ABC" | "DEF")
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
                <Label htmlFor="iam-dept">Department Code</Label>
                <Input
                  id="iam-dept"
                  value={userDept}
                  onChange={(e) => setUserDept(e.target.value)}
                  placeholder="IT / FAT / SLS"
                />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Assigned RBAC Role</Label>
              <Select value={userRoleSlug} onValueChange={setUserRoleSlug}>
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
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setUserOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Create User</Button>
            </DialogFooter>
          </form>
        </DialogContent>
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
