"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  CalendarIcon,
  CheckCircle2Icon,
  FileCheck2Icon,
  LaptopIcon,
  PackageIcon,
  SparklesIcon,
  UserCheckIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
  FieldDescription,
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
import {
  type handoverLineItem,
  downloadhandoverDocument,
} from "@/modules/handover/handover-document-export";
import {
  issueConsumableInStore,
  useConsumables,
} from "@/modules/consumables/consumable-store";
import { useTenantHref } from "@/components/tenant-context";
import {
  checkoutAssetInStore,
  getNexthandoverNumber,
  getNextDeviceSequence,
  getTodayIsoDate,
  useAssets,
} from "@/modules/itam/asset-store";
import { checkoutAssetFromUiAction } from "@/modules/itam/ui-actions";
import type { AssetRecord } from "@/modules/itam/mock-assets";
import { cn } from "@/lib/utils";
import { AssetStatusBadge, CodeTagBadge } from "./asset-badges";

const RECIPIENT_DIRECTORY = [
  {
    name: "Dina Kusuma",
    email: "dina.kusuma@dayabuana.co.id",
    entityCode: "DB",
    deptCode: "FAT",
    location: "Jakarta HQ - Floor 4",
  },
  {
    name: "Rafi Pratama",
    email: "rafi.pratama@dayabuana.co.id",
    entityCode: "DB",
    deptCode: "IT",
    location: "Jakarta HQ - Floor 2",
  },
  {
    name: "Nadia Putri",
    email: "nadia.putri@ptabc.co.id",
    entityCode: "ABC",
    deptCode: "SLS",
    location: "PT ABC - Floor 7",
  },
  {
    name: "Budi Santoso",
    email: "budi.santoso@dayabuana.co.id",
    entityCode: "DB",
    deptCode: "SCL",
    location: "Surabaya Plant - Server Desk",
  },
];

const DEPT_OPTIONS: Array<{ code: string; name: string }> = [
  { code: "FAT", name: "Finance, Accounting & Tax" },
  { code: "IT", name: "Information Technology" },
  { code: "TS", name: "Technical Support" },
  { code: "SCL", name: "Supply Chain & Logistics" },
  { code: "SLS", name: "Sales" },
];

const LOCATION_OPTIONS = [
  "Jakarta HQ - Floor 4",
  "Jakarta HQ - Floor 2",
  "IT Storage Room A",
  "PT ABC - Floor 7",
  "Surabaya Plant - Server Desk",
];

const SUPERVISOR_OPTIONS = [
  { value: "none", label: "None / Direct Handover" },
  { value: "Hendra Wijaya (Head of IT)", label: "Hendra Wijaya — Head of IT" },
  {
    value: "Ratna Sari (Finance Controller)",
    label: "Ratna Sari — Finance Controller",
  },
  {
    value: "Agus Prasetyo (Operations Director)",
    label: "Agus Prasetyo — Operations Director",
  },
];

const HANDOVER_CHECKS = [
  { id: "adapter", label: "Original Power Adapter Included" },
  { id: "sleeve", label: "Protective Bag / Sleeve Included" },
  { id: "baseline", label: "OS, BitLocker & Endpoint Agent Ready" },
];

export function AssetCheckoutView({ asset }: { asset: AssetRecord }) {
  const router = useRouter();
  const tenantHref = useTenantHref();
  const allAssets = useAssets();
  const consumables = useConsumables();
  const previewhandover = getNexthandoverNumber(allAssets, asset.entityCode, "HO");

  const entityDefaultUser =
    RECIPIENT_DIRECTORY.find((u) => u.entityCode === asset.entityCode) ??
    RECIPIENT_DIRECTORY[0];

  const [recipientName, setRecipientName] = useState(entityDefaultUser.name);
  const [recipientEmail, setRecipientEmail] = useState(entityDefaultUser.email);
  const [deptCode, setDeptCode] = useState(
    asset.departmentCode || entityDefaultUser.deptCode,
  );
  const [locationName, setLocationName] = useState(
    asset.locationName.includes("Storage")
      ? entityDefaultUser.location
      : asset.locationName,
  );
  const [supervisor, setSupervisor] = useState("none");
  const [checkoutDate, setCheckoutDate] = useState(getTodayIsoDate());
  const [expectedReturnDate, setExpectedReturnDate] = useState("");
  const [syncDeviceName, setSyncDeviceName] = useState(
    deptCode !== asset.departmentCode,
  );
  const [checkedItems, setCheckedItems] = useState<string[]>([
    "adapter",
    "baseline",
  ]);
  const [bundledQty, setBundledQty] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState(
    "Standard workstation handover verified prior to dispatch.",
  );
  const [requireEula, setRequireEula] = useState(true);

  const locationOptions = useMemo(
    () =>
      LOCATION_OPTIONS.includes(locationName)
        ? LOCATION_OPTIONS
        : [locationName, ...LOCATION_OPTIONS],
    [locationName],
  );

  const eligibleConsumables = useMemo(
    () =>
      consumables.filter(
        (c) => c.entityCode === asset.entityCode && c.qtyAvailable > 0,
      ),
    [asset.entityCode, consumables],
  );

  const nextDeviceName = useMemo(() => {
    const seq = getNextDeviceSequence(
      allAssets,
      asset.entityCode,
      asset.productCode,
      deptCode,
    );
    return `${asset.entityCode}${asset.productCode}${deptCode}-${String(seq).padStart(3, "0")}`;
  }, [allAssets, asset.entityCode, asset.productCode, deptCode]);

  const effectiveDeviceName = syncDeviceName ? nextDeviceName : asset.deviceName;
  const selectedDeptName =
    DEPT_OPTIONS.find((d) => d.code === deptCode)?.name ?? deptCode;
  const isDeployable = asset.status.isDeployable;
  const isTemporaryLoan = Boolean(expectedReturnDate.trim());

  const selectedBundles = useMemo(
    () =>
      eligibleConsumables
        .filter((c) => (bundledQty[c.id] ?? 0) > 0)
        .map((c) => ({ item: c, qty: bundledQty[c.id]! })),
    [bundledQty, eligibleConsumables],
  );

  function applyDirectoryEmployee(user: (typeof RECIPIENT_DIRECTORY)[number]) {
    setRecipientName(user.name);
    setRecipientEmail(user.email);
    setDeptCode(user.deptCode);
    setLocationName(user.location);
    setSyncDeviceName(user.deptCode !== asset.departmentCode);
  }

  function toggleChecklist(id: string) {
    setCheckedItems((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function toggleBundleConsumable(id: string) {
    setBundledQty((prev) => {
      if ((prev[id] ?? 0) > 0) {
        const next = { ...prev };
        delete next[id];
        return next;
      }
      return { ...prev, [id]: 1 };
    });
  }

  async function handleConfirmCheckout(e: React.FormEvent) {
    e.preventDefault();
    if (!isDeployable) {
      toast.error("Asset is not deployable", {
        description: `Current status is ${asset.status.label}. Return or repair first.`,
      });
      return;
    }
    if (!recipientName.trim()) {
      toast.error("Checkout to User (Recipient) is required");
      return;
    }
    if (!requireEula) {
      toast.error("Confirm EULA & handover acknowledgement first");
      return;
    }

    for (const bundle of selectedBundles) {
      if (bundle.qty > bundle.item.qtyAvailable) {
        toast.error(`Insufficient stock for ${bundle.item.sku}`, {
          description: `Only ${bundle.item.qtyAvailable} ${bundle.item.unit} available.`,
        });
        return;
      }
    }

    const supervisorName = supervisor === "none" ? null : supervisor;
    const checklistLabels = HANDOVER_CHECKS.filter((c) =>
      checkedItems.includes(c.id),
    ).map((c) => c.label);
    const bundledSummary = selectedBundles
      .map((b) => `${b.qty} ${b.item.unit} ${b.item.name}`)
      .join(", ");
    const combinedNotes = checklistLabels.length
      ? `${notes.trim()} · Verified: ${checklistLabels.join(", ")}`
      : notes.trim();

    const dbRes = await checkoutAssetFromUiAction({
      assetIdOrTag: asset.id,
      recipientEmail: recipientEmail.trim() || undefined,
      recipientName: recipientName.trim(),
      departmentCode: deptCode,
      locationName,
      expectedReturnDate: expectedReturnDate.trim() || undefined,
      notes: combinedNotes || undefined,
    });

    if (!dbRes.ok) {
      toast.error("PostgreSQL Checkout Failed", {
        description: dbRes.error,
      });
      return;
    }

    const effectivehandoverNumber = dbRes.persisted ? dbRes.handoverNumber : previewhandover;

    for (const bundle of selectedBundles) {
      issueConsumableInStore(bundle.item.id, {
        quantity: bundle.qty,
        recipient: `${recipientName.trim()} (${deptCode})`,
        referenceNo: effectivehandoverNumber,
        notes: `Bundled with ${asset.assetTag} checkout.`,
      });
    }

    checkoutAssetInStore(asset.id, {
      assignedUser: recipientName.trim(),
      assignedEmail:
        recipientEmail.trim() ||
        `${recipientName.trim().toLowerCase().replace(/\s+/g, ".")}@company.co.id`,
      departmentCode: deptCode,
      departmentName: selectedDeptName,
      locationName,
      handoverNumber: effectivehandoverNumber,
      notes: combinedNotes,
      nextDeviceName: syncDeviceName ? nextDeviceName : null,
      supervisorName,
      checkoutDate,
      expectedReturnDate: expectedReturnDate.trim() || undefined,
      bundledSummary: bundledSummary || null,
    });
    if (dbRes.persisted) {
      router.refresh();
    }

    const extraItems: handoverLineItem[] = selectedBundles.map((b) => ({
      itemCode: b.item.sku,
      secondaryCode: b.item.itemCode,
      itemName: b.item.name,
      serialOrUnit: `Consumable (${b.item.unit})`,
      qtyLabel: `${b.qty} ${b.item.unit}`,
    }));

    toast.success(`Checked out ${asset.assetTag}`, {
      description: `Handed over to ${recipientName.trim()} (${effectivehandoverNumber}).`,
      action: {
        label: "Download Handover",
        onClick: () =>
          void downloadhandoverDocument({
            handoverNumber: effectivehandoverNumber,
            docTypeLabel: isTemporaryLoan
              ? "Equipment Loan Handover Note"
              : "Equipment Handover Note",
            date: checkoutDate,
            entityCode: asset.entityCode,
            entityName: asset.entityName,
            actor: "Admin Demo",
            recipientOrTarget: `${recipientName.trim()} (${deptCode})`,
            supervisorName,
            recipientEmail: recipientEmail.trim(),
            department: selectedDeptName,
            location: locationName,
            expectedReturnDate: expectedReturnDate.trim() || null,
            condition: asset.status.label,
            specifications: [asset.specs.processor, asset.specs.memory, asset.specs.storage, asset.specs.os].filter(Boolean).join(" · "),
            itemCode: asset.assetTag,
            secondaryCode: effectiveDeviceName,
            itemName: `${asset.brand} ${asset.productName}`,
            serialOrUnit: asset.serialNumber,
            qtyLabel: "1 Unit",
            extraItems,
            notes: combinedNotes,
          }),
      },
    });

    router.push(tenantHref(`/assets/${asset.id}`));
  }

  return (
    <form onSubmit={handleConfirmCheckout} className="flex flex-col gap-6">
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
              <BreadcrumbPage>Checkout</BreadcrumbPage>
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

      <section className="flex flex-wrap items-center justify-between gap-5 rounded-lg border border-border bg-gradient-to-br from-(--pastel-lavender) via-card to-card px-6 py-7 shadow-sm sm:px-8">
        <div className="flex min-w-0 items-start gap-3.5">
          <span className="flex size-14 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-primary shadow-sm">
            <UserCheckIcon className="size-7" />
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Asset custody · Issue</span>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Asset Checkout &amp; Handover
              </h1>
              <CodeTagBadge code={asset.assetTag} className="bg-card" />
            </div>
            <p className="text-sm text-muted-foreground">
              Assign custody of {asset.brand} {asset.productName}, optionally
              bundle consumables, and issue an atomic handover note.
            </p>
          </div>
        </div>

        <Badge variant="outline" className="bg-card font-mono">
          {previewhandover}
        </Badge>
      </section>

      <div className="grid gap-2 rounded-lg border border-border bg-card p-3 text-xs sm:grid-cols-3" aria-label="Checkout sections">
        <div className="rounded-lg bg-(--pastel-lavender) px-4 py-3"><span className="font-mono font-bold text-primary">01</span><p className="mt-1 font-semibold">Recipient</p><p className="text-muted-foreground">Choose the new holder</p></div>
        <div className="rounded-lg bg-(--pastel-mint) px-4 py-3"><span className="font-mono font-bold text-primary">02</span><p className="mt-1 font-semibold">Equipment &amp; terms</p><p className="text-muted-foreground">Supplies, dates, and condition</p></div>
        <div className="rounded-lg bg-(--pastel-peach) px-4 py-3"><span className="font-mono font-bold text-primary">03</span><p className="mt-1 font-semibold">Confirm handover</p><p className="text-muted-foreground">Review the issue summary</p></div>
      </div>

      {!isDeployable ? (
        <Alert variant="destructive">
          <AlertTriangleIcon />
          <AlertTitle>
            Asset currently marked as {asset.status.label}
          </AlertTitle>
          <AlertDescription>
            Only assets with <strong>Ready to Deploy</strong> status can be
            checked out. Check-in or repair this unit first.
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>Assignment Target</CardTitle>
              <CardDescription>
                Recipient employee, operating department, and office location
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">
                  Quick Fill from Employee Directory
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {RECIPIENT_DIRECTORY.map((u) => {
                    const active = recipientEmail === u.email;
                    return (
                      <Button
                        key={u.email}
                        type="button"
                        size="xs"
                        variant={active ? "default" : "outline"}
                        onClick={() => applyDirectoryEmployee(u)}
                      >
                        {u.name} ({u.entityCode}/{u.deptCode})
                      </Button>
                    );
                  })}
                </div>
              </div>

              <FieldGroup>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="co-recipient-name">
                      Checkout to User (Recipient) *
                    </FieldLabel>
                    <Input
                      id="co-recipient-name"
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      placeholder="Employee full name"
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="co-recipient-email">
                      Recipient Work Email
                    </FieldLabel>
                    <Input
                      id="co-recipient-email"
                      type="email"
                      value={recipientEmail}
                      onChange={(e) => setRecipientEmail(e.target.value)}
                      placeholder="employee@company.co.id"
                    />
                  </Field>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="co-dept">Department *</FieldLabel>
                    <Select
                      value={deptCode}
                      onValueChange={(nextDept) => {
                        setDeptCode(nextDept);
                        setSyncDeviceName(nextDept !== asset.departmentCode);
                      }}
                    >
                      <SelectTrigger id="co-dept">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {DEPT_OPTIONS.map((d) => (
                            <SelectItem key={d.code} value={d.code}>
                              {d.name} ({d.code})
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="co-location">
                      Physical Location *
                    </FieldLabel>
                    <Select value={locationName} onValueChange={setLocationName}>
                      <SelectTrigger id="co-location">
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
                </div>

                <Field>
                  <FieldLabel htmlFor="co-supervisor">
                    Supervisor / Knowing Party (Optional)
                  </FieldLabel>
                  <Select value={supervisor} onValueChange={setSupervisor}>
                    <SelectTrigger id="co-supervisor">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {SUPERVISOR_OPTIONS.map((sup) => (
                          <SelectItem key={sup.value} value={sup.value}>
                            {sup.label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-(--pastel-mint) p-3.5">
                  <div className="flex flex-col gap-0.5">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                      <SparklesIcon className="size-3.5" />
                      Re-allocate Device Hostname for {deptCode}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground tabular-nums">
                      {syncDeviceName
                        ? `${asset.deviceName} -> ${nextDeviceName}`
                        : `Keeping ${asset.deviceName}`}
                    </span>
                  </div>
                  <Switch
                    checked={syncDeviceName}
                    onCheckedChange={setSyncDeviceName}
                  />
                </div>
              </FieldGroup>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle>Bundle Consumable Supplies (Same Handover)</CardTitle>
                  <CardDescription>
                    Optional supplies from {asset.entityName} warehouse included
                    in {previewhandover}
                  </CardDescription>
                </div>
                <Badge variant="secondary" className="font-mono">
                  {selectedBundles.length} bundled
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-2.5">
              {eligibleConsumables.length ? (
                eligibleConsumables.map((item) => {
                  const qty = bundledQty[item.id] ?? 0;
                  const selected = qty > 0;
                  return (
                    <div
                      key={item.id}
                      className={cn(
                        "flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 transition-colors",
                        selected
                          ? "border-primary bg-(--pastel-lavender)"
                          : "border-border bg-card",
                      )}
                    >
                      <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                        <Checkbox
                          checked={selected}
                          onCheckedChange={() =>
                            toggleBundleConsumable(item.id)
                          }
                        />
                        <PackageIcon className="size-4 shrink-0 text-muted-foreground" />
                        <div className="flex min-w-0 flex-col">
                          <span className="truncate text-sm font-medium text-foreground">
                            {item.name}
                          </span>
                          <span className="font-mono text-xs text-muted-foreground tabular-nums">
                            {item.sku} · Avail: {item.qtyAvailable} {item.unit}
                          </span>
                        </div>
                      </label>

                      {selected ? (
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-muted-foreground">
                            Qty:
                          </span>
                          <Input
                            type="number"
                            min={1}
                            max={item.qtyAvailable}
                            value={qty}
                            onChange={(e) => {
                              const val = Math.max(
                                1,
                                Math.min(
                                  item.qtyAvailable,
                                  Number(e.target.value) || 1,
                                ),
                              );
                              setBundledQty((prev) => ({
                                ...prev,
                                [item.id]: val,
                              }));
                            }}
                            className="h-8 w-20 bg-card font-mono tabular-nums"
                          />
                        </div>
                      ) : null}
                    </div>
                  );
                })
              ) : (
                <p className="text-xs text-muted-foreground">
                  No in-stock consumables available for {asset.entityName}.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Dates, Completeness &amp; Handover Notes</CardTitle>
              <CardDescription>
                Schedule timeline, accessory checklist, and handover acceptance
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="co-date">
                      Checkout / Handover Date
                    </FieldLabel>
                    <Input
                      id="co-date"
                      type="date"
                      value={checkoutDate}
                      onChange={(e) => setCheckoutDate(e.target.value)}
                      className="font-mono tabular-nums"
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="co-expected-return">
                      Expected Return Date (Temporary Loan)
                    </FieldLabel>
                    <Input
                      id="co-expected-return"
                      type="date"
                      value={expectedReturnDate}
                      onChange={(e) => setExpectedReturnDate(e.target.value)}
                      className="font-mono tabular-nums"
                    />
                    <FieldDescription>
                      Leave blank for permanent assignment; set to mark Loaner.
                    </FieldDescription>
                  </Field>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-xs font-medium text-foreground">
                    Hardware Readiness Checklist
                  </span>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {HANDOVER_CHECKS.map((chk) => (
                      <label
                        key={chk.id}
                        className="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-secondary px-3 py-2 text-xs text-foreground"
                      >
                        <Checkbox
                          checked={checkedItems.includes(chk.id)}
                          onCheckedChange={() => toggleChecklist(chk.id)}
                        />
                        <span>{chk.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <Field>
                  <FieldLabel htmlFor="co-notes">
                    Handover Notes / Equipment Completeness
                  </FieldLabel>
                  <Textarea
                    id="co-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Charger, sleeve, wireless mouse, physical condition..."
                  />
                </Field>

                <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-secondary p-3.5 text-xs">
                  <Checkbox
                    checked={requireEula}
                    onCheckedChange={(checked) =>
                      setRequireEula(Boolean(checked))
                    }
                  />
                  <span className="leading-relaxed text-muted-foreground">
                    Generate handover note{" "}
                    <strong className="font-mono text-foreground">
                      {previewhandover}
                    </strong>{" "}
                    with IT acceptable-use &amp; digital custody acceptance.
                  </span>
                </label>
              </FieldGroup>
            </CardContent>
          </Card>
        </div>

        <aside className="flex flex-col gap-6 xl:sticky xl:top-20 xl:self-start">
          <Card className="overflow-hidden pt-0">
            <CardHeader className="border-b border-border bg-(--pastel-lavender) pt-4 pb-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-foreground">
                    <LaptopIcon className="size-4" />
                  </span>
                  <div className="flex min-w-0 flex-col">
                    <CardTitle className="truncate">Hardware Info</CardTitle>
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
                  code={effectiveDeviceName}
                  copyable={false}
                  className="bg-card"
                />
              </div>
            </CardHeader>

            <CardContent className="flex flex-col gap-3 pt-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Serial Number</span>
                <span className="font-mono font-medium text-foreground tabular-nums">
                  {asset.serialNumber}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Owning Company</span>
                <span className="font-medium text-foreground">
                  {asset.entityName} ({asset.entityCode})
                </span>
              </div>
              <Separator />
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Recipient</span>
                <span className="truncate font-semibold text-foreground">
                  {recipientName.trim() || "Unassigned"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Target Dept</span>
                <span className="font-medium text-foreground">
                  {selectedDeptName} ({deptCode})
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Target Location</span>
                <span className="truncate text-foreground">{locationName}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Bundled Supplies</span>
                <span className="font-mono font-medium text-foreground tabular-nums">
                  {selectedBundles.length} SKU(s)
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Assignment Mode</span>
                <Badge
                  variant="outline"
                  className={
                    isTemporaryLoan
                      ? "border-(--status-purple-border) bg-(--status-purple-bg) text-(--status-purple-fg)"
                      : "border-(--status-sky-border) bg-(--status-sky-bg) text-(--status-sky-fg)"
                  }
                >
                  <CalendarIcon data-icon="inline-start" />
                  {isTemporaryLoan ? "Temporary Loan" : "Standard Deployment"}
                </Badge>
              </div>
            </CardContent>

            <CardFooter className="flex flex-col gap-2">
              <Button
                type="submit"
                className="h-11 w-full"
                disabled={!isDeployable}
              >
                <CheckCircle2Icon data-icon="inline-start" />
                Confirm &amp; Checkout Asset
              </Button>
              <Button type="button" variant="ghost" className="w-full" asChild>
                <Link href={tenantHref(`/assets/${asset.id}`)}>
                  <FileCheck2Icon data-icon="inline-start" />
                  Cancel
                </Link>
              </Button>
            </CardFooter>
          </Card>
        </aside>
      </div>
    </form>
  );
}
