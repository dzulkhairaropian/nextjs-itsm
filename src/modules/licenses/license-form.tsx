"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  CopyPlusIcon,
  EyeIcon,
  EyeOffIcon,
  KeyRoundIcon,
  SparklesIcon,
} from "lucide-react";
import { toast } from "sonner";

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
import {
  Field,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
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
import { CodeChip } from "@/components/ds/code-chip";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
import { getTodayIsoDate } from "@/modules/itam/asset-store";
import { formatIdr } from "@/modules/itam/mock-assets";
import {
  createLicenseInStore,
  getLicenseCategoryCode,
  getNextLicenseCode,
  toLicenseSlug,
  updateLicenseInStore,
  useLicenses,
} from "@/modules/licenses/license-store";
import {
  createLicenseFromUiAction,
  updateLicenseFromUiAction,
} from "@/modules/licenses/ui-actions";
import {
  getAllocatedSeatsCount,
  type LicenseCategory,
  type LicenseRecord,
} from "@/modules/licenses/mock-licenses";
import { LicenseExpirationBadge } from "./license-badges";

const ENTITY_OPTIONS: Array<{
  code: LicenseRecord["entityCode"];
  name: string;
}> = [
  { code: "DB", name: "PT Daya Buana" },
  { code: "ABC", name: "PT ABC" },
  { code: "DEF", name: "PT DEF" },
];

const CATEGORIES: LicenseCategory[] = [
  "Productivity Suite",
  "Operating System",
  "Design & CAD",
  "Developer Tools",
  "Security & Endpoint",
];

export function LicenseForm({
  mode = "create",
  editItem,
}: {
  mode?: "create" | "edit";
  editItem?: LicenseRecord;
}) {
  const router = useRouter();
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const existing = useLicenses();

  const [entityCode, setEntityCode] = useState<LicenseRecord["entityCode"]>(
    editItem?.entityCode ?? tenant.companyCode ?? "DB",
  );
  const [category, setCategory] = useState<LicenseCategory>(
    editItem?.category ?? "Productivity Suite",
  );
  const [name, setName] = useState(editItem?.name ?? "");
  const [manufacturer, setManufacturer] = useState(
    editItem?.manufacturer ?? "Microsoft",
  );
  const [supplier, setSupplier] = useState(
    editItem?.supplier ?? "PT Bhinneka Mentari Dimensi",
  );
  const [productKey, setProductKey] = useState(editItem?.productKey ?? "");
  const [showKey, setShowKey] = useState(false);
  const [totalSeats, setTotalSeats] = useState(
    editItem ? String(editItem.totalSeats) : "5",
  );
  const [licensedToName, setLicensedToName] = useState(
    editItem?.licensedToName ?? "PT Daya Buana IT Operations",
  );
  const [licensedToEmail, setLicensedToEmail] = useState(
    editItem?.licensedToEmail ?? "it-licensing@dayabuana.co.id",
  );
  const [purchaseDate, setPurchaseDate] = useState(
    editItem?.purchaseDate ?? getTodayIsoDate(),
  );
  const [isPerpetual, setIsPerpetual] = useState(
    editItem ? editItem.expirationDate === null : false,
  );
  const [expirationDate, setExpirationDate] = useState(
    editItem?.expirationDate ?? "2027-12-07",
  );
  const [purchaseCost, setPurchaseCost] = useState(
    editItem ? String(editItem.purchaseCostIdr) : "12000000",
  );
  const [maintained, setMaintained] = useState(editItem?.maintained ?? true);
  const [reassignable, setReassignable] = useState(
    editItem?.reassignable ?? true,
  );
  const [notes, setNotes] = useState(editItem?.notes ?? "");
  const [overrideCode, setOverrideCode] = useState(Boolean(editItem));
  const [manualCode, setManualCode] = useState(editItem?.licenseCode ?? "");

  const catCode = getLicenseCategoryCode(category);
  const autoCode = useMemo(
    () => getNextLicenseCode(existing, entityCode, catCode),
    [catCode, entityCode, existing],
  );
  const effectiveCode =
    overrideCode && manualCode.trim()
      ? manualCode.trim().toUpperCase()
      : autoCode;

  const minSeats = editItem ? Math.max(1, getAllocatedSeatsCount(editItem)) : 1;
  const parsedSeats = Math.max(minSeats, Number(totalSeats) || 1);
  const parsedCost = Math.max(0, Number(purchaseCost) || 0);
  const effectiveExpiration = isPerpetual ? null : expirationDate || null;

  async function handleSave(actionType: "save" | "another") {
    if (!name.trim()) {
      toast.error("Software license name is required");
      return;
    }

    const entityName =
      ENTITY_OPTIONS.find((e) => e.code === entityCode)?.name ?? "PT Daya Buana";

    if (mode === "edit" && editItem) {
      const resolvedKey = productKey.trim() || editItem.productKey;
      const dbRes = await updateLicenseFromUiAction({
        id: editItem.id,
        patch: {
          entityCode,
          licenseCode: effectiveCode,
          name: name.trim(),
          category,
          manufacturer: manufacturer.trim() || "Vendor",
          supplier: supplier.trim() || "Direct Vendor",
          productKey: resolvedKey,
          totalSeats: parsedSeats,
          licensedToName: licensedToName.trim() || entityName,
          licensedToEmail: licensedToEmail.trim() || "it@company.co.id",
          purchaseDate,
          expirationDate: effectiveExpiration,
          purchaseCostIdr: parsedCost,
          maintained,
          reassignable,
          notes: notes.trim() || null,
        },
      });
      if (!dbRes.ok) {
        toast.error("Update failed", { description: dbRes.error });
        return;
      }
      updateLicenseInStore(editItem.id, {
        licenseCode: effectiveCode,
        name: name.trim(),
        category,
        manufacturer: manufacturer.trim() || "Vendor",
        supplier: supplier.trim() || "Direct Vendor",
        entityCode,
        entityName,
        productKey: resolvedKey,
        totalSeats: parsedSeats,
        licensedToName: licensedToName.trim() || entityName,
        licensedToEmail: licensedToEmail.trim() || "it@company.co.id",
        purchaseDate,
        expirationDate: effectiveExpiration,
        purchaseCostIdr: parsedCost,
        maintained,
        reassignable,
        notes: notes.trim() || null,
      });
      if (dbRes.persisted) router.refresh();
      toast.success(`Updated ${effectiveCode}`);
      router.push(tenantHref(`/licenses/${editItem.id}`));
      return;
    }

    const generatedKey =
      productKey.trim() ||
      `KEY-${entityCode}-${Math.random().toString(36).slice(2, 6).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

    const dbRes = await createLicenseFromUiAction({
      entityCode,
      licenseCode: effectiveCode,
      name: name.trim(),
      category,
      manufacturer: manufacturer.trim() || "Vendor",
      supplier: supplier.trim() || "Direct Vendor",
      productKey: generatedKey,
      totalSeats: parsedSeats,
      licensedToName: licensedToName.trim() || entityName,
      licensedToEmail: licensedToEmail.trim() || "it@company.co.id",
      purchaseDate,
      expirationDate: effectiveExpiration,
      purchaseCostIdr: parsedCost,
      maintained,
      reassignable,
      notes: notes.trim() || null,
    });
    if (!dbRes.ok) {
      toast.error("Registration failed", { description: dbRes.error });
      return;
    }

    const finalCode = dbRes.persisted ? dbRes.licenseCode : effectiveCode;
    const id = dbRes.persisted ? dbRes.id : toLicenseSlug(finalCode);
    const record: LicenseRecord = {
      id,
      licenseCode: finalCode,
      name: name.trim(),
      category,
      manufacturer: manufacturer.trim() || "Vendor",
      supplier: supplier.trim() || "Direct Vendor",
      entityCode,
      entityName,
      productKey: generatedKey,
      totalSeats: parsedSeats,
      licensedToName: licensedToName.trim() || entityName,
      licensedToEmail: licensedToEmail.trim() || "it@company.co.id",
      purchaseDate,
      expirationDate: effectiveExpiration,
      purchaseCostIdr: parsedCost,
      maintained,
      reassignable,
      notes: notes.trim() || null,
      seats: Array.from({ length: parsedSeats }, (_, idx) => ({
        id: `${id}-seat-${idx + 1}`,
        seatNumber: idx + 1,
        assignedType: null,
        assignedTargetId: null,
        assignedName: null,
        assignedMeta: null,
        assignedAt: null,
        notes: null,
      })),
    };

    createLicenseInStore(record);
    if (dbRes.persisted) router.refresh();
    toast.success(`Registered ${finalCode} (${parsedSeats} seats)`);
    if (actionType === "another") {
      setName("");
      setProductKey("");
      setManualCode("");
      return;
    }
    router.push(tenantHref(`/licenses/${record.id}`));
  }

  return (
    <div className="flex flex-col gap-6">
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
                <Link href={tenantHref("/licenses")}>Licenses &amp; Seats</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>
                {mode === "edit" ? "Edit License" : "Register License"}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <Button variant="ghost" size="sm" asChild>
          <Link
            href={
              mode === "edit" && editItem
                ? tenantHref(`/licenses/${editItem.id}`)
                : tenantHref("/licenses")
            }
          >
            <ArrowLeftIcon data-icon="inline-start" />
            Back
          </Link>
        </Button>
      </div>

      <section className="flex flex-wrap items-center gap-3.5 rounded-2xl border border-border bg-(--pastel-lavender) px-6 py-5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-border bg-card text-foreground">
          <KeyRoundIcon className="size-5" />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {mode === "edit" && editItem
              ? `Edit License ${editItem.licenseCode}`
              : "Register Software License Pool"}
          </h1>
          <p className="text-sm text-muted-foreground">
            Define total seat capacity, encrypted product key, renewal schedule,
            and reassignability rules.
          </p>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>License Pool Details</CardTitle>
              <CardDescription>
                Software title, seat allocation capacity, and product key
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="lic-name">
                      Software / Product Name *
                    </FieldLabel>
                    <Input
                      id="lic-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Microsoft 365 Business Premium"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="lic-seats">Total Seats *</FieldLabel>
                    <Input
                      id="lic-seats"
                      type="number"
                      min={minSeats}
                      max={500}
                      value={totalSeats}
                      onChange={(e) => setTotalSeats(e.target.value)}
                      className="font-mono tabular-nums"
                    />
                  </Field>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="lic-entity">Owning Entity</FieldLabel>
                    <Select
                      value={entityCode}
                      onValueChange={(v) =>
                        setEntityCode(v as LicenseRecord["entityCode"])
                      }
                    >
                      <SelectTrigger id="lic-entity">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {ENTITY_OPTIONS.map((opt) => (
                            <SelectItem key={opt.code} value={opt.code}>
                              {opt.name} ({opt.code})
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="lic-cat">Category</FieldLabel>
                    <Select
                      value={category}
                      onValueChange={(v) => setCategory(v as LicenseCategory)}
                    >
                      <SelectTrigger id="lic-cat">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {CATEGORIES.map((c) => (
                            <SelectItem key={c} value={c}>
                              {c}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="lic-mfg">Publisher / Vendor</FieldLabel>
                    <Input
                      id="lic-mfg"
                      value={manufacturer}
                      onChange={(e) => setManufacturer(e.target.value)}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="lic-supplier">
                      Procurement Supplier
                    </FieldLabel>
                    <Input
                      id="lic-supplier"
                      value={supplier}
                      onChange={(e) => setSupplier(e.target.value)}
                    />
                  </Field>
                </div>

                <Field>
                  <FieldLabel htmlFor="lic-key">
                    Product / Tenant Key (Encrypted)
                  </FieldLabel>
                  <InputGroup>
                    <InputGroupInput
                      id="lic-key"
                      type={showKey ? "text" : "password"}
                      value={productKey}
                      onChange={(e) => setProductKey(e.target.value)}
                      placeholder="XXXXX-XXXXX-XXXXX-XXXXX"
                      className="font-mono"
                    />
                    <InputGroupAddon align="inline-end">
                      <InputGroupButton
                        size="icon-xs"
                        type="button"
                        onClick={() => setShowKey((p) => !p)}
                        aria-label={showKey ? "Hide key" : "Show key"}
                      >
                        {showKey ? <EyeOffIcon /> : <EyeIcon />}
                      </InputGroupButton>
                    </InputGroupAddon>
                  </InputGroup>
                </Field>

                <Separator />

                <div className="flex flex-col gap-3 rounded-xl border border-border bg-(--pastel-mint) p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                      <SparklesIcon className="size-4" />
                      Atomic License Code ({autoCode})
                    </span>
                    <Field orientation="horizontal" className="w-auto">
                      <Switch
                        id="override-lic"
                        checked={overrideCode}
                        onCheckedChange={setOverrideCode}
                      />
                      <FieldLabel
                        htmlFor="override-lic"
                        className="text-xs font-normal"
                      >
                        Custom Code
                      </FieldLabel>
                    </Field>
                  </div>
                  {overrideCode ? (
                    <Input
                      value={manualCode}
                      onChange={(e) => setManualCode(e.target.value)}
                      placeholder={autoCode}
                      className="bg-card font-mono"
                    />
                  ) : null}
                </div>
              </FieldGroup>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Contract Validity &amp; Compliance Rules</CardTitle>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="lic-owner">Licensed To Name</FieldLabel>
                    <Input
                      id="lic-owner"
                      value={licensedToName}
                      onChange={(e) => setLicensedToName(e.target.value)}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="lic-email">
                      Licensed To Email
                    </FieldLabel>
                    <Input
                      id="lic-email"
                      type="email"
                      value={licensedToEmail}
                      onChange={(e) => setLicensedToEmail(e.target.value)}
                    />
                  </Field>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <Field>
                    <FieldLabel htmlFor="lic-pdate">Purchase Date</FieldLabel>
                    <Input
                      id="lic-pdate"
                      type="date"
                      value={purchaseDate}
                      onChange={(e) => setPurchaseDate(e.target.value)}
                      className="font-mono tabular-nums"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="lic-edate">Expiration Date</FieldLabel>
                    <Input
                      id="lic-edate"
                      type="date"
                      disabled={isPerpetual}
                      value={expirationDate}
                      onChange={(e) => setExpirationDate(e.target.value)}
                      className="font-mono tabular-nums"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="lic-cost">
                      Total Cost (IDR)
                    </FieldLabel>
                    <Input
                      id="lic-cost"
                      type="number"
                      min={0}
                      step={50000}
                      value={purchaseCost}
                      onChange={(e) => setPurchaseCost(e.target.value)}
                      className="font-mono tabular-nums"
                    />
                  </Field>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="flex items-center justify-between gap-2 rounded-xl border border-border bg-secondary p-3 text-xs">
                    <span className="font-medium text-foreground">
                      Perpetual License
                    </span>
                    <Switch
                      checked={isPerpetual}
                      onCheckedChange={setIsPerpetual}
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 rounded-xl border border-border bg-secondary p-3 text-xs">
                    <span className="font-medium text-foreground">
                      Reassignable Seats
                    </span>
                    <Switch
                      checked={reassignable}
                      onCheckedChange={setReassignable}
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 rounded-xl border border-border bg-secondary p-3 text-xs">
                    <span className="font-medium text-foreground">
                      Under Maintenance
                    </span>
                    <Switch
                      checked={maintained}
                      onCheckedChange={setMaintained}
                    />
                  </label>
                </div>

                <Field>
                  <FieldLabel htmlFor="lic-notes">Notes</FieldLabel>
                  <Textarea
                    id="lic-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>
        </div>

        <aside className="flex flex-col gap-6 xl:sticky xl:top-20 xl:self-start">
          <Card className="overflow-hidden pt-0">
            <CardHeader className="border-b border-border bg-(--pastel-lavender) pt-4 pb-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <CardTitle className="truncate">
                    {name.trim() || "Untitled License"}
                  </CardTitle>
                  <CardDescription>
                    {manufacturer} Â· {category}
                  </CardDescription>
                </div>
                <LicenseExpirationBadge expirationDate={effectiveExpiration} />
              </div>
              <div className="flex flex-wrap gap-1.5 pt-2">
                <CodeChip
                  code={effectiveCode}
                  copyable={false}
                  className="bg-card"
                />
                <Badge variant="outline" className="bg-card font-mono">
                  {entityCode}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-2.5 pt-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Seat Capacity</span>
                <span className="font-mono font-semibold tabular-nums text-foreground">
                  {parsedSeats} seats
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Reassignable</span>
                <span className="text-foreground">
                  {reassignable ? "Yes" : "Hardware Bound"}
                </span>
              </div>
              <Separator />
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Contract Value</span>
                <span className="font-mono font-bold tabular-nums text-foreground">
                  {formatIdr(parsedCost)}
                </span>
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-2">
              <Button
                type="button"
                className="h-11 w-full"
                onClick={() => handleSave("save")}
              >
                <CheckCircle2Icon data-icon="inline-start" />
                {mode === "edit" ? "Save Changes" : "Save License Pool"}
              </Button>
              {mode === "create" ? (
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  onClick={() => handleSave("another")}
                >
                  <CopyPlusIcon data-icon="inline-start" />
                  Save &amp; Add Another
                </Button>
              ) : null}
              <Button type="button" variant="ghost" className="w-full" asChild>
                <Link
                  href={
                    mode === "edit" && editItem
                      ? tenantHref(`/licenses/${editItem.id}`)
                      : tenantHref("/licenses")
                  }
                >
                  Cancel
                </Link>
              </Button>
            </CardFooter>
          </Card>
        </aside>
      </div>
    </div>
  );
}
