"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  CopyPlusIcon,
  CpuIcon,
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
  createComponentInStore,
  getComponentCategoryCode,
  getNextComponentPartCode,
  toComponentSlug,
  updateComponentInStore,
  useComponents,
} from "@/modules/components/component-store";
import {
  createComponentFromUiAction,
  updateComponentFromUiAction,
} from "@/modules/components/ui-actions";
import {
  type ComponentCategory,
  type ComponentRecord,
  getComponentInstalledQty,
} from "@/modules/components/mock-components";
import { CodeChip } from "@/components/ds/code-chip";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
import { getTodayIsoDate } from "@/modules/itam/asset-store";
import { formatIdr } from "@/modules/itam/mock-assets";

const ENTITY_OPTIONS: Array<{
  code: ComponentRecord["entityCode"];
  name: string;
}> = [
  { code: "DB", name: "PT Daya Buana" },
  { code: "ABC", name: "PT ABC" },
  { code: "DEF", name: "PT DEF" },
];

const CATEGORIES: ComponentCategory[] = [
  "Memory (RAM)",
  "Storage (SSD/NVMe)",
  "Battery & Power",
  "Input & Display",
  "Networking & Card",
];

const LOCATIONS = [
  "IT Storage Room A",
  "Jakarta HQ - Floor 2",
  "Jakarta HQ - Floor 4",
  "PT ABC - Floor 7",
  "Surabaya Plant - Server Desk",
];

export function ComponentForm({
  mode = "create",
  editItem,
}: {
  mode?: "create" | "edit";
  editItem?: ComponentRecord;
}) {
  const router = useRouter();
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const existing = useComponents();

  const [entityCode, setEntityCode] = useState<ComponentRecord["entityCode"]>(
    editItem?.entityCode ?? tenant.companyCode ?? "DB",
  );
  const [category, setCategory] = useState<ComponentCategory>(
    editItem?.category ?? "Memory (RAM)",
  );
  const [name, setName] = useState(editItem?.name ?? "");
  const [serialOrBatch, setSerialOrBatch] = useState(
    editItem?.serialOrBatch ?? "",
  );
  const [manufacturer, setManufacturer] = useState(
    editItem?.manufacturer ?? "Kingston",
  );
  const [locationName, setLocationName] = useState(
    editItem?.locationName ?? "IT Storage Room A",
  );
  const [qtyTotal, setQtyTotal] = useState(
    editItem ? String(editItem.qtyTotal) : "4",
  );
  const [minAmt, setMinAmt] = useState(editItem ? String(editItem.minAmt) : "1");
  const [purchaseCost, setPurchaseCost] = useState(
    editItem ? String(editItem.purchaseCostIdr) : "685000",
  );
  const [purchaseDate, setPurchaseDate] = useState(
    editItem?.purchaseDate ?? getTodayIsoDate(),
  );
  const [notes, setNotes] = useState(editItem?.notes ?? "");
  const [overrideCode, setOverrideCode] = useState(Boolean(editItem));
  const [manualCode, setManualCode] = useState(editItem?.partCode ?? "");

  const catCode = getComponentCategoryCode(category);
  const autoCode = useMemo(
    () => getNextComponentPartCode(existing, entityCode, catCode),
    [catCode, entityCode, existing],
  );
  const effectiveCode =
    overrideCode && manualCode.trim()
      ? manualCode.trim().toUpperCase()
      : autoCode;

  const installedCount = editItem ? getComponentInstalledQty(editItem) : 0;
  const parsedTotal = Math.max(installedCount, Number(qtyTotal) || 0);
  const parsedMin = Math.max(0, Number(minAmt) || 0);
  const parsedCost = Math.max(0, Number(purchaseCost) || 0);

  async function handleSave(actionType: "save" | "another") {
    if (!name.trim()) {
      toast.error("Component name is required");
      return;
    }

    const entityName =
      ENTITY_OPTIONS.find((e) => e.code === entityCode)?.name ?? "PT Daya Buana";

    if (mode === "edit" && editItem) {
      const dbRes = await updateComponentFromUiAction({
        id: editItem.id,
        patch: {
          entityCode,
          partCode: effectiveCode,
          serialOrBatch: serialOrBatch.trim() || effectiveCode,
          name: name.trim(),
          category,
          manufacturer: manufacturer.trim() || "Generic",
          locationName,
          qtyTotal: parsedTotal,
          minAmt: parsedMin,
          purchaseCostIdr: parsedCost,
          purchaseDate,
          notes: notes.trim() || null,
        },
      });
      if (!dbRes.ok) {
        toast.error("Update failed", { description: dbRes.error });
        return;
      }
      updateComponentInStore(editItem.id, {
        partCode: effectiveCode,
        serialOrBatch: serialOrBatch.trim() || effectiveCode,
        name: name.trim(),
        category,
        manufacturer: manufacturer.trim() || "Generic",
        entityCode,
        entityName,
        locationName,
        qtyTotal: parsedTotal,
        minAmt: parsedMin,
        purchaseCostIdr: parsedCost,
        purchaseDate,
        notes: notes.trim() || null,
      });
      if (dbRes.persisted) router.refresh();
      toast.success(`Updated ${effectiveCode}`);
      router.push(tenantHref(`/components/${editItem.id}`));
      return;
    }

    const dbRes = await createComponentFromUiAction({
      entityCode,
      partCode: effectiveCode,
      serialOrBatch: serialOrBatch.trim() || effectiveCode,
      name: name.trim(),
      category,
      manufacturer: manufacturer.trim() || "Generic",
      locationName,
      qtyTotal: parsedTotal,
      minAmt: parsedMin,
      purchaseCostIdr: parsedCost,
      purchaseDate,
      notes: notes.trim() || null,
    });
    if (!dbRes.ok) {
      toast.error("Registration failed", { description: dbRes.error });
      return;
    }

    const finalCode = dbRes.persisted ? dbRes.partCode : effectiveCode;
    const id = dbRes.persisted ? dbRes.id : toComponentSlug(finalCode);
    const record: ComponentRecord = {
      id,
      partCode: finalCode,
      serialOrBatch: serialOrBatch.trim() || finalCode,
      name: name.trim(),
      category,
      manufacturer: manufacturer.trim() || "Generic",
      entityCode,
      entityName,
      locationName,
      qtyTotal: parsedTotal,
      minAmt: parsedMin,
      purchaseCostIdr: parsedCost,
      purchaseDate,
      notes: notes.trim() || null,
      installations: [],
    };

    createComponentInStore(record);
    if (dbRes.persisted) router.refresh();
    toast.success(`Registered ${finalCode}`);
    if (actionType === "another") {
      setName("");
      setSerialOrBatch("");
      setManualCode("");
      return;
    }
    router.push(tenantHref(`/components/${record.id}`));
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
                <Link href={tenantHref("/components")}>Components</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>
                {mode === "edit" ? "Edit Component" : "Register Component"}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <Button variant="ghost" size="sm" asChild>
          <Link
            href={
              mode === "edit" && editItem
                ? tenantHref(`/components/${editItem.id}`)
                : tenantHref("/components")
            }
          >
            <ArrowLeftIcon data-icon="inline-start" />
            Back
          </Link>
        </Button>
      </div>

      <section className="flex flex-wrap items-center gap-3.5 rounded-2xl border border-border bg-(--pastel-lavender) px-6 py-5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-border bg-card text-foreground">
          <CpuIcon className="size-5" />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {mode === "edit" && editItem
              ? `Edit Component ${editItem.partCode}`
              : "Register Hardware Component"}
          </h1>
          <p className="text-sm text-muted-foreground">
            Add internal memory, storage, battery, or replacement modules that
            can be mounted into tracked IT assets.
          </p>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Component Identification</CardTitle>
              <CardDescription>
                Part metadata, owning entity, and storage rack
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="cmp-name">Component Name *</FieldLabel>
                    <Input
                      id="cmp-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Kingston 16GB DDR4 3200MHz SODIMM"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="cmp-serial">
                      Part / Batch Serial
                    </FieldLabel>
                    <Input
                      id="cmp-serial"
                      value={serialOrBatch}
                      onChange={(e) => setSerialOrBatch(e.target.value)}
                      placeholder="e.g. KVR32S22S8/16"
                      className="font-mono"
                    />
                  </Field>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="cmp-entity">Company Entity</FieldLabel>
                    <Select
                      value={entityCode}
                      onValueChange={(v) =>
                        setEntityCode(v as ComponentRecord["entityCode"])
                      }
                    >
                      <SelectTrigger id="cmp-entity">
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
                    <FieldLabel htmlFor="cmp-cat">Category</FieldLabel>
                    <Select
                      value={category}
                      onValueChange={(v) => setCategory(v as ComponentCategory)}
                    >
                      <SelectTrigger id="cmp-cat">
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
                    <FieldLabel htmlFor="cmp-mfg">Manufacturer</FieldLabel>
                    <Input
                      id="cmp-mfg"
                      value={manufacturer}
                      onChange={(e) => setManufacturer(e.target.value)}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="cmp-loc">Storage Location</FieldLabel>
                    <Select
                      value={locationName}
                      onValueChange={setLocationName}
                    >
                      <SelectTrigger id="cmp-loc">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {LOCATIONS.map((loc) => (
                            <SelectItem key={loc} value={loc}>
                              {loc}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                </div>

                <Separator />

                <div className="flex flex-col gap-3 rounded-xl border border-border bg-(--pastel-mint) p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                      <SparklesIcon className="size-4" />
                      Atomic Part Code ({autoCode})
                    </span>
                    <Field orientation="horizontal" className="w-auto">
                      <Switch
                        id="override-cmp"
                        checked={overrideCode}
                        onCheckedChange={setOverrideCode}
                      />
                      <FieldLabel
                        htmlFor="override-cmp"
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
              <CardTitle>Pool Quantity &amp; Valuation</CardTitle>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <div className="grid gap-4 sm:grid-cols-4">
                  <Field>
                    <FieldLabel htmlFor="cmp-qty">Total Quantity</FieldLabel>
                    <Input
                      id="cmp-qty"
                      type="number"
                      min={installedCount}
                      value={qtyTotal}
                      onChange={(e) => setQtyTotal(e.target.value)}
                      className="font-mono tabular-nums"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="cmp-min">Min Spare Alert</FieldLabel>
                    <Input
                      id="cmp-min"
                      type="number"
                      min={0}
                      value={minAmt}
                      onChange={(e) => setMinAmt(e.target.value)}
                      className="font-mono tabular-nums"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="cmp-cost">Unit Cost (IDR)</FieldLabel>
                    <Input
                      id="cmp-cost"
                      type="number"
                      min={0}
                      step={10000}
                      value={purchaseCost}
                      onChange={(e) => setPurchaseCost(e.target.value)}
                      className="font-mono tabular-nums"
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="cmp-date">Purchase Date</FieldLabel>
                    <Input
                      id="cmp-date"
                      type="date"
                      value={purchaseDate}
                      onChange={(e) => setPurchaseDate(e.target.value)}
                      className="font-mono tabular-nums"
                    />
                  </Field>
                </div>

                <Field>
                  <FieldLabel htmlFor="cmp-notes">Compatibility Notes</FieldLabel>
                  <Textarea
                    id="cmp-notes"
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
              <CardTitle className="truncate">
                {name.trim() || "Untitled Component"}
              </CardTitle>
              <CardDescription>
                {manufacturer} Â· {category}
              </CardDescription>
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
                <span className="text-muted-foreground">Spare / Total</span>
                <span className="font-mono font-semibold tabular-nums text-foreground">
                  {parsedTotal - installedCount} / {parsedTotal}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Location</span>
                <span className="text-foreground">{locationName}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Total Pool Value</span>
                <span className="font-mono font-bold tabular-nums text-foreground">
                  {formatIdr(parsedTotal * parsedCost)}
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
                {mode === "edit" ? "Save Changes" : "Save Component"}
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
                      ? tenantHref(`/components/${editItem.id}`)
                      : tenantHref("/components")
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
