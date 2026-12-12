"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon, UserRoundPlusIcon } from "lucide-react";
import { toast } from "sonner";

import { useTenantHref, useTenantScope } from "@/components/tenant-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { MasterSectionHeader } from "@/modules/master/components/master-section-header";
import { updateIamCollection, useIamDataset } from "@/modules/iam/iam-store";
import type { IamUserRecord } from "@/modules/iam/mock-iam";

type EntityCode = IamUserRecord["entityCode"];
const ENTITIES: Array<{ code: EntityCode; name: string }> = [
  { code: "GRPA", name: "Group A" },
  { code: "DB", name: "PT Daya Buana" },
  { code: "ABC", name: "PT ABC" },
  { code: "DEF", name: "PT DEF" },
];

export function IamUserCreatePage() {
  const iam = useIamDataset();
  const router = useRouter();
  const tenantHref = useTenantHref();
  const { scopeCode, isGroupMode } = useTenantScope();
  const initialEntity = ENTITIES.some((entity) => entity.code === scopeCode)
    ? (scopeCode as EntityCode)
    : "DB";
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [employeeNumber, setEmployeeNumber] = useState("");
  const [entityCode, setEntityCode] = useState<EntityCode>(initialEntity);
  const [departmentCode, setDepartmentCode] = useState("IT");
  const [positionName, setPositionName] = useState("Staff");
  const [roleSlug, setRoleSlug] = useState("it_technician");
  const [scopeRecursive, setScopeRecursive] = useState(initialEntity === "GRPA");
  const [isActive, setIsActive] = useState(true);
  const [canLogin, setCanLogin] = useState(true);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (iam.users.some((user) => user.email.toLowerCase() === normalizedEmail)) {
      toast.error("A user with this email address already exists.");
      return;
    }

    const username = normalizedEmail
      .split("@")[0]
      .replace(/[^a-z0-9._-]/g, "");
    const user: IamUserRecord = {
      id: `u-${Date.now()}`,
      username,
      fullName: fullName.trim(),
      email: normalizedEmail,
      employeeNumber:
        employeeNumber.trim() ||
        `EMP-${entityCode}-${String(iam.users.length + 10).padStart(3, "0")}`,
      entityCode,
      departmentCode: departmentCode.trim().toUpperCase() || "IT",
      positionName: positionName.trim() || "Staff",
      roleSlug,
      scopeRecursive,
      isActive,
      canLogin,
    };

    updateIamCollection("users", (users) => [...users, user]);
    toast.success(`${user.fullName} was added to ${entityCode}.`);
    router.push(tenantHref("/master/iam"));
  }

  return (
    <div className="flex flex-col gap-5">
      <MasterSectionHeader
        title="Add IAM User"
        description="Create an employee account and configure its entity scope and access role."
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push(tenantHref("/master/iam"))}
          >
            <ArrowLeftIcon data-icon="inline-start" />
            Back to users
          </Button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Employee details</CardTitle>
              <CardDescription>Basic identity and organization information.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <Label htmlFor="new-user-name">Full name *</Label>
                <Input id="new-user-name" required autoFocus value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder="e.g. Nadia Putri" />
              </div>
              <div className="flex flex-col gap-1.5 sm:col-span-2">
                <Label htmlFor="new-user-email">Corporate email *</Label>
                <Input id="new-user-email" required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nadia.putri@company.com" />
                <p className="text-xs text-muted-foreground">Username is generated from the email address.</p>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="new-user-employee-number">Employee number</Label>
                <Input id="new-user-employee-number" value={employeeNumber} onChange={(event) => setEmployeeNumber(event.target.value)} placeholder={`EMP-${entityCode}-010`} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="new-user-position">Job title</Label>
                <Input id="new-user-position" value={positionName} onChange={(event) => setPositionName(event.target.value)} placeholder="Staff" />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Entity *</Label>
                <Select
                  value={entityCode}
                  onValueChange={(value) => {
                    const nextEntity = value as EntityCode;
                    setEntityCode(nextEntity);
                    if (nextEntity !== "GRPA") setScopeRecursive(false);
                    else setScopeRecursive(true);
                  }}
                  disabled={!isGroupMode}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {ENTITIES.map((entity) => (
                        <SelectItem key={entity.code} value={entity.code}>{entity.code} — {entity.name}</SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                {!isGroupMode ? <p className="text-xs text-muted-foreground">Scoped to the current company workspace.</p> : null}
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="new-user-department">Department code</Label>
                <Input id="new-user-department" value={departmentCode} onChange={(event) => setDepartmentCode(event.target.value)} placeholder="IT / FAT / SLS" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Access and account status</CardTitle>
              <CardDescription>Set the initial RBAC role and sign-in access.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <Label>Assigned role *</Label>
                <Select value={roleSlug} onValueChange={setRoleSlug}>
                  <SelectTrigger><SelectValue placeholder="Choose a role" /></SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {iam.roles.map((role) => <SelectItem key={role.id} value={role.slug}>{role.name}</SelectItem>)}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <SettingSwitch label="Active account" description="Account can be managed and used." checked={isActive} onCheckedChange={setIsActive} />
                <SettingSwitch label="Allow sign-in" description="User can authenticate to the workspace." checked={canLogin} onCheckedChange={setCanLogin} />
                <SettingSwitch label="Include subsidiary entities" description="Extend access scope below the selected entity." checked={scopeRecursive} onCheckedChange={setScopeRecursive} disabled={entityCode !== "GRPA"} />
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => router.push(tenantHref("/master/iam"))}>Cancel</Button>
            <Button type="submit"><UserRoundPlusIcon data-icon="inline-start" />Create user</Button>
          </div>
        </form>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Account preview</CardTitle>
            <CardDescription>Review the initial identity and access scope.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div>
              <p className="text-xs text-muted-foreground">User</p>
              <p className="font-medium">{fullName.trim() || "New employee"}</p>
              <p className="break-all text-sm text-muted-foreground">{email.trim() || "name@company.com"}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">{entityCode}</Badge>
              <Badge variant="outline">{iam.roles.find((role) => role.slug === roleSlug)?.name ?? roleSlug}</Badge>
              <Badge variant={isActive ? "outline" : "secondary"}>{isActive ? "Active" : "Inactive"}</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {scopeRecursive ? "Scope includes subsidiary entities." : "Access is limited to the selected entity."}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function SettingSwitch({
  label,
  description,
  checked,
  onCheckedChange,
  disabled = false,
}: {
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border border-border p-3">
      <div className="space-y-1">
        <Label>{label}</Label>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch checked={checked} disabled={disabled} onCheckedChange={onCheckedChange} aria-label={label} />
    </div>
  );
}
