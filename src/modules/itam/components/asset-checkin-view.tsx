"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertOctagonIcon,
  AlertTriangleIcon,
  ArrowLeftIcon,
  CheckCircle2Icon,
  LaptopIcon,
  RotateCcwIcon,
  WrenchIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useTenantHref } from "@/components/tenant-context";
import { downloadhandoverDocument } from "@/modules/handover/handover-document-export";
import {
  checkinAssetInStore,
  getNexthandoverNumber,
  getTodayIsoDate,
  useAssets,
} from "@/modules/itam/asset-store";
import { checkinAssetFromUiAction } from "@/modules/itam/ui-actions";
import type { AssetRecord } from "@/modules/itam/mock-assets";
import { cn } from "@/lib/utils";
import { AssetStatusBadge, CodeTagBadge } from "./asset-badges";

const LOCATION_OPTIONS = [
  "IT Storage Room A",
  "Jakarta HQ - Floor 2",
  "Jakarta HQ - Floor 4",
  "PT ABC - Floor 7",
  "Surabaya Plant - Server Desk",
];

const DEPT_POOLS = [
  { code: "IT", name: "Information Technology" },
  { code: "TS", name: "Technical Support" },
  { code: "KEEP", name: "Keep Current Department" },
];

const INSPECTION_CHECKS = [
  { id: "adapter", label: "Power Adapter & Cable Returned" },
  { id: "wiped", label: "Storage Wiped / Factory Reset" },
  { id: "chassis", label: "Display, Keyboard & Chassis Checked" },
  { id: "accessories", label: "Sleeve / Included Accessories Verified" },
];

const RETURN_CONDITIONS: Array<{
  code: "RTD" | "REPAIR" | "BROKEN";
  title: string;
  description: string;
  toneClass: string;
}> = [
  {
    code: "RTD",
    title: "Ready to Deploy",
    description: "Passed inspection; immediately available for next handover.",
    toneClass: "border-(--status-emerald-border) bg-(--pastel-mint)",
  },
  {
    code: "REPAIR",
    title: "Service & Repair",
    description: "Requires diagnostics, thermal service, or part swap.",
    toneClass: "border-(--status-amber-border) bg-(--pastel-peach)",
  },
  {
    code: "BROKEN",
    title: "Broken / Damaged",
    description: "Hardware defective; quarantine for write-off / RMA.",
    toneClass: "border-(--status-rose-border) bg-(--pastel-blush)",
  },
];

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function AssetCheckinView({ asset }: { asset: AssetRecord }) {
  const router = useRouter();
  const tenantHref = useTenantHref();
  const allAssets = useAssets();
  const previewReturnhandover = getNexthandoverNumber(allAssets, asset.entityCode, "RT");

  const [returnLocation, setReturnLocation] = useState("IT Storage Room A");
  const [returnDeptPool, setReturnDeptPool] = useState("IT");
  const [nextStatusCode, setNextStatusCode] = useState<
    "RTD" | "REPAIR" | "BROKEN"
  >("RTD");
  const [checkinDate, setCheckinDate] = useState(getTodayIsoDate());
  const [checkedItems, setCheckedItems] = useState<string[]>([
    "adapter",
    "wiped",
    "chassis",
  ]);
  const [notes, setNotes] = useState(
    "Hardware inspected, user profile wiped, and returned to IT storage.",
  );
  const [autoLogMaint, setAutoLogMaint] = useState(false);
  const [maintType, setMaintType] = useState("Hardware Repair / Diagnostics");
  const [maintVendor, setMaintVendor] = useState("Internal IT Workshop");
  const [maintCost, setMaintCost] = useState("350000");

  const isDeployed = asset.status.isDeployed;
  const previousHolder = asset.assignedUser ?? "Active Holder";
  const latestHandoverhandover =
    asset.custodyHistory.find((c) => c.eventType === "Handover")?.handoverNumber ??
    "N/A";

  const locationOptions = useMemo(
    () =>
      LOCATION_OPTIONS.includes(returnLocation)
        ? LOCATION_OPTIONS
        : [returnLocation, ...LOCATION_OPTIONS],
    [returnLocation],
  );

  function toggleInspection(id: string) {
    setCheckedItems((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function handleConditionChange(code: "RTD" | "REPAIR" | "BROKEN") {
    setNextStatusCode(code);
    if (code === "REPAIR" || code === "BROKEN") {
      setAutoLogMaint(true);
    } else {
      setAutoLogMaint(false);
    }
  }

  async function handleConfirmCheckin(e: React.FormEvent) {
    e.preventDefault();
    if (!isDeployed) {
      toast.error("Asset is not currently checked out", {
        description: `Current status is ${asset.status.label}.`,
      });
      return;
    }

    const inspectionSummary = INSPECTION_CHECKS.filter((c) =>
      checkedItems.includes(c.id),
    ).map((c) => c.label);
    const fullNotes = inspectionSummary.length
      ? `${notes.trim()} · Inspection: ${inspectionSummary.join(", ")}`
      : notes.trim();

    const dbRes = await checkinAssetFromUiAction({
      assetIdOrTag: asset.id,
      returnLocationName: returnLocation,
      nextStatusCode,
      notes: fullNotes || undefined,
    });

    if (!dbRes.ok) {
      toast.error("PostgreSQL Check-in Failed", {
        description: dbRes.error,
      });
      return;
    }

    const deptObj = DEPT_POOLS.find((d) => d.code === returnDeptPool);
    const returnDeptCode =
      returnDeptPool === "KEEP" ? undefined : returnDeptPool;
    const returnDeptName =
      returnDeptPool === "KEEP" ? undefined : deptObj?.name;

    const issuedhandover = checkinAssetInStore(asset.id, {
      returnLocation,
      nextStatusCode,
      notes: fullNotes,
      returnDepartmentCode: returnDeptCode,
      returnDepartmentName: returnDeptName,
      checkinDate,
      handoverNumber: previewReturnhandover,
      maintenanceTicket:
        autoLogMaint && nextStatusCode !== "RTD"
          ? {
              type: maintType,
              vendor: maintVendor.trim() || "Internal IT Workshop",
              costIdr: Math.max(0, Number(maintCost) || 0),
              summary: fullNotes,
            }
          : null,
    });
    if (dbRes.persisted) {
      router.refresh();
    }

    toast.success(`Checked in ${asset.assetTag}`, {
      description: `Returned by ${previousHolder} to ${returnLocation} (${issuedhandover}).`,
      action: {
        label: "Download Return Note",
        onClick: () =>
          void downloadhandoverDocument({
            handoverNumber: issuedhandover,
            docTypeLabel: "Return / Check-in Handover Note",
            date: checkinDate,
            entityCode: asset.entityCode,
            entityName: asset.entityName,
            actor: previousHolder,
            recipientOrTarget: `IT Asset Pool (${returnLocation})`,
            department: returnDeptName ?? asset.departmentName,
            location: returnLocation,
            condition: RETURN_CONDITIONS.find((condition) => condition.code === nextStatusCode)?.title ?? nextStatusCode,
            specifications: [asset.specs.processor, asset.specs.memory, asset.specs.storage, asset.specs.os].filter(Boolean).join(" · "),
            itemCode: asset.assetTag,
            secondaryCode: asset.deviceName,
            itemName: `${asset.brand} ${asset.productName}`,
            serialOrUnit: asset.serialNumber,
            qtyLabel: "1 Unit",
            notes: fullNotes,
          }),
      },
    });

    router.push(tenantHref(`/assets/${asset.id}`));
  }

  return (
    <form onSubmit={handleConfirmCheckin} className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href={tenantHref("/dashboard")}>Dashboard</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href={tenantHref("/assets")}>IT Assets</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href={tenantHref(`/assets/${asset.id}`)} className="font-mono">
                  {asset.assetTag}
                </Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Check-in</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <Button variant="ghost" size="sm" asChild>
          <Link href={tenantHref(`/assets/${asset.id}`)}>
            <ArrowLeftIcon data-icon="inline-start" />
            Back to Asset
          </Link>
        </Button>
      </div>

      <section className="flex flex-wrap items-center justify-between gap-5 rounded-lg border border-border bg-gradient-to-br from-(--pastel-mint) via-card to-card px-6 py-7 shadow-sm sm:px-8">
        <div className="flex min-w-0 items-start gap-3.5">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-primary shadow-sm">
            <RotateCcwIcon className="size-7" />
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Asset custody · Return</span>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Asset Check-in &amp; Return Inspection
              </h1>
              <CodeTagBadge code={asset.assetTag} className="bg-card" />
            </div>
            <p className="text-sm text-muted-foreground">
              Release active custody from {previousHolder}, inspect hardware
              condition, and generate a Return Handover Note.
            </p>
          </div>
        </div>

        <Badge variant="outline" className="bg-card font-mono">
          {previewReturnhandover}
        </Badge>
      </section>

      <div className="grid gap-2 rounded-lg border border-border bg-card p-3 text-xs sm:grid-cols-3" aria-label="Return sections">
        <div className="rounded-lg bg-(--pastel-mint) px-4 py-3"><span className="font-mono font-bold text-primary">01</span><p className="mt-1 font-semibold">Destination</p><p className="text-muted-foreground">Choose storage and next status</p></div>
        <div className="rounded-lg bg-(--pastel-lavender) px-4 py-3"><span className="font-mono font-bold text-primary">02</span><p className="mt-1 font-semibold">Inspect condition</p><p className="text-muted-foreground">Record checks and remarks</p></div>
        <div className="rounded-lg bg-(--pastel-peach) px-4 py-3"><span className="font-mono font-bold text-primary">03</span><p className="mt-1 font-semibold">Confirm return</p><p className="text-muted-foreground">Review the custody release</p></div>
      </div>

      {!isDeployed ? (
        <Alert variant="destructive">
          <AlertTriangleIcon />
          <AlertTitle>
            Asset currently marked as {asset.status.label}
          </AlertTitle>
          <AlertDescription>
            Check-in is only applicable for assets currently{" "}
            <strong>Deployed</strong> or on <strong>Loan</strong>.
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Return Destination &amp; Post-Return Status</CardTitle>
              <CardDescription>
                Warehouse storage location, department pool, and assessed
                condition
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-5">
              <div className="grid gap-3 sm:grid-cols-3">
                {RETURN_CONDITIONS.map((cond) => {
                  const active = nextStatusCode === cond.code;
                  return (
                    <button
                      key={cond.code}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleConditionChange(cond.code)}
                      className={cn(
                        "flex flex-col items-start gap-1.5 rounded-lg border p-3.5 text-left transition-colors",
                        active
                          ? `${cond.toneClass} ring-1 ring-ring`
                          : "border-border bg-card hover:bg-secondary",
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          {cond.title}
                        </span>
                        {cond.code === "RTD" ? (
                          <CheckCircle2Icon className="size-4 text-(--status-emerald-fg)" />
                        ) : cond.code === "REPAIR" ? (
                          <WrenchIcon className="size-4 text-(--status-amber-fg)" />
                        ) : (
                          <AlertOctagonIcon className="size-4 text-(--status-rose-fg)" />
                        )}
                      </div>
                      <span className="text-xs leading-relaxed text-muted-foreground">
                        {cond.description}
                      </span>
                    </button>
                  );
                })}
              </div>

              <FieldGroup>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field>
                    <FieldLabel htmlFor="ci-location">
                      Return Storage Location *
                    </FieldLabel>
                    <Select
                      value={returnLocation}
                      onValueChange={setReturnLocation}
                    >
                      <SelectTrigger id="ci-location">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {locationOptions.map((loc) => (
                            <SelectItem key={loc} value={loc}>
                              {loc}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="ci-dept">
                      Return Department Pool
                    </FieldLabel>
                    <Select
                      value={returnDeptPool}
                      onValueChange={setReturnDeptPool}
                    >
                      <SelectTrigger id="ci-dept">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {DEPT_POOLS.map((d) => (
                            <SelectItem key={d.code} value={d.code}>
                              {d.name}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="ci-date">
                      Return / Inspection Date
                    </FieldLabel>
                    <Input
                      id="ci-date"
                      type="date"
                      value={checkinDate}
                      onChange={(e) => setCheckinDate(e.target.value)}
                      className="font-mono tabular-nums"
                    />
                  </Field>
                </div>
              </FieldGroup>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Return Inspection &amp; Handover Notes</CardTitle>
              <CardDescription>
                Verify accessories, data sanitization, and optional repair ticket
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="grid gap-2 sm:grid-cols-2">
                {INSPECTION_CHECKS.map((chk) => (
                  <label
                    key={chk.id}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-secondary px-3 py-2.5 text-xs text-foreground"
                  >
                    <Checkbox
                      checked={checkedItems.includes(chk.id)}
                      onCheckedChange={() => toggleInspection(chk.id)}
                    />
                    <span>{chk.label}</span>
                  </label>
                ))}
              </div>

              <Field>
                <FieldLabel htmlFor="ci-notes">
                  Inspection Remarks &amp; Condition Notes
                </FieldLabel>
                <Textarea
                  id="ci-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Battery health, screen scratches, missing adapter..."
                />
              </Field>

              {nextStatusCode !== "RTD" ? (
                <div className="flex flex-col gap-3 rounded-lg border border-border bg-(--pastel-peach) p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-semibold text-foreground">
                        Auto-create Maintenance / Repair Entry
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Roll estimated servicing cost directly into asset TCO.
                      </span>
                    </div>
                    <Switch
                      checked={autoLogMaint}
                      onCheckedChange={setAutoLogMaint}
                    />
                  </div>

                  {autoLogMaint ? (
                    <div className="grid gap-3 pt-1 sm:grid-cols-3">
                      <Field>
                        <FieldLabel htmlFor="ci-maint-type">
                          Service Type
                        </FieldLabel>
                        <Input
                          id="ci-maint-type"
                          value={maintType}
                          onChange={(e) => setMaintType(e.target.value)}
                          className="bg-card"
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="ci-maint-vendor">
                          Workshop / Vendor
                        </FieldLabel>
                        <Input
                          id="ci-maint-vendor"
                          value={maintVendor}
                          onChange={(e) => setMaintVendor(e.target.value)}
                          className="bg-card"
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="ci-maint-cost">
                          Est. Cost (IDR)
                        </FieldLabel>
                        <Input
                          id="ci-maint-cost"
                          type="number"
                          min={0}
                          step={10000}
                          value={maintCost}
                          onChange={(e) => setMaintCost(e.target.value)}
                          className="bg-card font-mono tabular-nums"
                        />
                      </Field>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>

        <aside className="flex flex-col gap-6 xl:sticky xl:top-20 xl:self-start">
          <Card className="overflow-hidden pt-0">
            <CardHeader className="border-b border-border bg-(--pastel-mint) pt-4 pb-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground">
                    <LaptopIcon className="size-4" />
                  </span>
                  <div className="flex min-w-0 flex-col">
                    <CardTitle className="truncate">Active Custody</CardTitle>
                    <CardDescription className="truncate">
                      {asset.brand} {asset.productName}
                    </CardDescription>
                  </div>
                </div>
                <AssetStatusBadge status={asset.status} />
              </div>

              <div className="flex flex-wrap gap-1.5 pt-2">
                <CodeTagBadge
                  code={asset.assetTag}
                  copyable={false}
                  className="bg-card"
                />
                <CodeTagBadge
                  code={asset.deviceName}
                  copyable={false}
                  className="bg-card"
                />
              </div>
            </CardHeader>

            <CardContent className="flex flex-col gap-3 pt-4 text-xs">
              <div className="flex items-center gap-3 rounded-lg border border-border bg-secondary p-3">
                <Avatar size="default">
                  <AvatarFallback>{getInitials(previousHolder)}</AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-semibold text-foreground">
                    {previousHolder}
                  </span>
                  <span className="truncate text-muted-foreground">
                    {asset.assignedEmail ?? asset.departmentName}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Handover Ref</span>
                <span className="font-mono font-medium text-foreground tabular-nums">
                  {latestHandoverhandover}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Return Location</span>
                <span className="truncate font-medium text-foreground">
                  {returnLocation}
                </span>
              </div>
              <Separator />
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">New Status</span>
                <Badge variant="outline">
                  {RETURN_CONDITIONS.find((c) => c.code === nextStatusCode)
                    ?.title ?? "Ready to Deploy"}
                </Badge>
              </div>
            </CardContent>

            <CardFooter className="flex flex-col gap-2">
              <Button
                type="submit"
                className="h-11 w-full"
                disabled={!isDeployed}
              >
                <RotateCcwIcon data-icon="inline-start" />
                Confirm &amp; Check-in Asset
              </Button>
              <Button type="button" variant="ghost" className="w-full" asChild>
                <Link href={tenantHref(`/assets/${asset.id}`)}>Cancel</Link>
              </Button>
            </CardFooter>
          </Card>
        </aside>
      </div>
    </form>
  );
}
