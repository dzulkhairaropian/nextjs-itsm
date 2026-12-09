"use client";

import {
  KeyRoundIcon,
  PlusIcon,
  ShieldCheckIcon,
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
  resetIamStore,
  toggleRolePermissionInStore,
  updateIamCollection,
  useIamDataset,
} from "@/modules/iam/iam-store";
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
        onResetDemo={() => {
          resetIamStore();
          toast.success("IAM & RBAC permissions reset to baseline demo state.");
        }}
        actions={
          activeTab === "roles" ? (
            <Button type="button" size="sm" onClick={() => setRoleOpen(true)}>
              <PlusIcon data-icon="inline-start" />
              Create Custom Role
            </Button>
          ) : (
            <Button type="button" size="sm" onClick={() => setUserOpen(true)}>
              <PlusIcon data-icon="inline-start" />
              Add User
            </Button>
          )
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
                <div className="flex flex-col gap-4 rounded-xl border border-border p-4">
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
                        className="flex flex-col gap-2.5 rounded-xl border border-border/80 bg-muted/20 p-3.5"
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
              <div className="rounded-xl border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Employee</TableHead>
                      <TableHead>Emp No</TableHead>
                      <TableHead>Entity & Dept</TableHead>
                      <TableHead>Assigned Role</TableHead>
                      <TableHead>Tenant Scope</TableHead>
                      <TableHead>Can Login</TableHead>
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
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="groups">
              <div className="rounded-xl border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Group Name</TableHead>
                      <TableHead>Entity</TableHead>
                      <TableHead>Members</TableHead>
                      <TableHead>Assignable (Tech)</TableHead>
                      <TableHead>Approver</TableHead>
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
    </div>
  );
}
