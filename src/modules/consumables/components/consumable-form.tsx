"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  CopyPlusIcon,
  PackageIcon,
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
  createConsumableInStore,
  getCategorySkuPrefix,
  getNextConsumableSku,
  toConsumableSlug,
  updateConsumableInStore,
  useConsumables,
} from "@/modules/consumables/consumable-store";
import {
  createConsumableFromUiAction,
  updateConsumableFromUiAction,
} from "@/modules/consumables/ui-actions";
import type {
  ConsumableCategory,
  ConsumableRecord,
  ConsumableUnit,
} from "@/modules/consumables/mock-consumables";
import { CodeChip } from "@/components/ds/code-chip";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
import { getTodayIsoDate } from "@/modules/itam/asset-store";
import { formatIdr } from "@/modules/itam/mock-assets";
import { ConsumableHealthBadge } from "./consumable-badges";

const ENTITY_OPTIONS: Array<{
  code: ConsumableRecord["entityCode"];
  name: string;
}> = [
  { code: "DB", name: "PT Daya Buana" },
  { code: "ABC", name: "PT ABC" },
  { code: "DEF", name: "PT DEF" },
];

const CATEGORY_OPTIONS: ConsumableCategory[] = [
  "Peripherals",
  "Cables & Adapters",
  "Printing & Toner",
  "Storage & Media",
  "Networking",
];

const UNIT_OPTIONS: ConsumableUnit[] = ["pcs", "box", "pack", "rim", "roll"];

const LOCATION_OPTIONS = [
  "IT Storage Room A",
  "Jakarta HQ - Floor 2",
  "Jakarta HQ - Floor 4",
  "PT ABC - Floor 7",
  "Surabaya Plant - Server Desk",
];

export function ConsumableForm({
  mode = "create",
  editItem,
}: {
  mode?: "create" | "edit";
  editItem?: ConsumableRecord;
}) {
  const router = useRouter();
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const existingItems = useConsumables();

  const [entityCode, setEntityCode] = useState<ConsumableRecord["entityCode"]>(
    editItem?.entityCode ?? tenant.companyCode ?? "DB",
  );
  const [category, setCategory] = useState<ConsumableCategory>(
    editItem?.category ?? "Peripherals",
  );
  const [name, setName] = useState(editItem?.name ?? "");
  const [itemCode, setItemCode] = useState(editItem?.itemCode ?? "");
  const [manufacturer, setManufacturer] = useState(
    editItem?.manufacturer ?? "Logitech",
  );
  const [locationName, setLocationName] = useState(
    editItem?.locationName ?? "IT Storage Room A",
  );
  const [unit, setUnit] = useState<ConsumableUnit>(editItem?.unit ?? "pcs");
  const [qtyAvailable, setQtyAvailable] = useState(
    editItem ? String(editItem.qtyAvailable) : "10",
  );
  const [minAmt, setMinAmt] = useState(
    editItem ? String(editItem.minAmt) : "5",
  );
  const [unitCost, setUnitCost] = useState(
    editItem ? String(editItem.unitCostIdr) : "250000",
  );
  const [requestable, setRequestable] = useState(editItem?.requestable ?? true);
  const [notes, setNotes] = useState(editItem?.notes ?? "");

  const [overrideSku, setOverrideSku] = useState(Boolean(editItem));
  const [manualSku, setManualSku] = useState(editItem?.sku ?? "");
  const [previewQrUrl, setPreviewQrUrl] = useState("");

  const catPrefix = getCategorySkuPrefix(category);
  const autoSku = useMemo(
    () => getNextConsumableSku(existingItems, entityCode, catPrefix),
    [catPrefix, entityCode, existingItems],
  );
  const effectiveSku =
    overrideSku && manualSku.trim() ? manualSku.trim().toUpperCase() : autoSku;

  const locationOptions = useMemo(
    () =>
      LOCATION_OPTIONS.includes(locationName)
        ? LOCATION_OPTIONS
        : [locationName, ...LOCATION_OPTIONS],
    [locationName],
  );

  const parsedQty = Math.max(0, Number(qtyAvailable) || 0);
  const parsedMin = Math.max(0, Number(minAmt) || 0);
  const parsedCost = Math.max(0, Number(unitCost) || 0);

  useEffect(() => {
    let active = true;
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "http://localhost:3000";
    QRCode.toDataURL(`${origin}/consumables/${toConsumableSlug(effectiveSku)}`, {
      width: 144,
      margin: 1,
      color: { dark: "#1e1b2e", light: "#ffffff" },
    })
      .then((url) => {
        if (active) setPreviewQrUrl(url);
      })
      .catch(() => {
        if (active) setPreviewQrUrl("");
      });
    return () => {
      active = false;
    };
  }, [effectiveSku]);

  async function handleSave(actionType: "save" | "another") {
    if (!name.trim()) {
      toast.error("Consumable name is required");
      return;
    }

    const entityName =
      ENTITY_OPTIONS.find((e) => e.code === entityCode)?.name ?? "PT Daya Buana";

    if (mode === "edit" && editItem) {
      const dbRes = await updateConsumableFromUiAction({
        id: editItem.id,
        patch: {
          entityCode,
          sku: effectiveSku,
          itemCode: itemCode.trim() || editItem.itemCode,
          name: name.trim(),
          category,
          manufacturer: manufacturer.trim() || "Generic",
          locationName,
          unit,
          qtyAvailable: editItem.qtyAvailable,
          minAmt: parsedMin,
          unitCostIdr: parsedCost,
          requestable,
          notes: notes.trim() || null,
        },
      });
      if (!dbRes.ok) {
        toast.error("Update failed", { description: dbRes.error });
        return;
      }
      updateConsumableInStore(editItem.id, {
        sku: effectiveSku,
        itemCode: itemCode.trim() || editItem.itemCode,
        name: name.trim(),
        category,
        manufacturer: manufacturer.trim() || "Generic",
        entityCode,
        entityName,
        locationName,
        unit,
        minAmt: parsedMin,
        unitCostIdr: parsedCost,
        requestable,
        notes: notes.trim() || null,
      });
      if (dbRes.persisted) router.refresh();
      toast.success(`Updated ${effectiveSku}`);
      router.push(tenantHref(`/consumables/${editItem.id}`));
      return;
    }

    const dbRes = await createConsumableFromUiAction({
      entityCode,
      sku: effectiveSku,
      itemCode: itemCode.trim() || effectiveSku,
      name: name.trim(),
      category,
      manufacturer: manufacturer.trim() || "Generic",
      locationName,
      unit,
      qtyAvailable: parsedQty,
      minAmt: parsedMin,
      unitCostIdr: parsedCost,
      requestable,
      notes: notes.trim() || null,
    });
    if (!dbRes.ok) {
      toast.error("Registration failed", { description: dbRes.error });
      return;
    }

    const finalSku = dbRes.persisted ? dbRes.sku : effectiveSku;
    const today = getTodayIsoDate();
    const id = dbRes.persisted ? dbRes.id : toConsumableSlug(finalSku);
    const newRecord: ConsumableRecord = {
      id,
      sku: finalSku,
      itemCode: itemCode.trim() || finalSku,
      name: name.trim(),
      category,
      manufacturer: manufacturer.trim() || "Generic",
      entityCode,
      entityName,
      locationName,
      unit,
      qtyAvailable: parsedQty,
      minAmt: parsedMin,
      unitCostIdr: parsedCost,
      requestable,
      notes: notes.trim() || null,
      lastRestockedAt: today,
      movements:
        parsedQty > 0
          ? [
              {
                id: `mov-${Date.now()}`,
                type: "Restock",
                qtyDelta: parsedQty,
                balanceAfter: parsedQty,
                referenceNo: `INIT-${entityCode}-${today.replaceAll("-", "").slice(2, 8)}`,
                actor: "Admin Demo",
                recipientOrSource: "Initial Warehouse Intake",
                date: today,
                notes: `Registered SKU ${finalSku} with ${parsedQty} ${unit}.`,
              },
            ]
          : [],
    };

    createConsumableInStore(newRecord);
    if (dbRes.persisted) router.refresh();
    toast.success(`Registered ${finalSku}`, {
      description:
        actionType === "another"
          ? "Saved to Consumables inventory. Ready for next SKU."
          : "Added to Consumables inventory.",
    });

    if (actionType === "another") {
      setName("");
      setItemCode("");
      setNotes("");
      setManualSku("");
      return;
    }
    router.push(tenantHref(`/consumables/${newRecord.id}`));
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
                <Link href={tenantHref("/consumables")}>Consumables</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            {mode === "edit" && editItem ? (
              <>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link href={tenantHref(`/consumables/${editItem.id}`)}>
                      {editItem.sku}
                    </Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>Edit SKU</BreadcrumbPage>
                </BreadcrumbItem>
              </>
            ) : (
              <BreadcrumbItem>
                <BreadcrumbPage>Add Consumable</BreadcrumbPage>
              </BreadcrumbItem>
            )}
          </BreadcrumbList>
        </Breadcrumb>

        <Button variant="ghost" size="sm" asChild>
          <Link
            href={
              mode === "edit" && editItem
                ? tenantHref(`/consumables/${editItem.id}`)
                : tenantHref("/consumables")
            }
          >
            <ArrowLeftIcon data-icon="inline-start" />
            {mode === "edit" ? "Back to SKU Detail" : "Back to Consumables"}
          </Link>
        </Button>
      </div>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-(--pastel-lavender) px-6 py-5">
        <div className="flex min-w-0 items-start gap-3.5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-border bg-card text-foreground">
            <PackageIcon className="size-5" />
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {mode === "edit" && editItem
                ? `Edit Consumable ${editItem.sku}`
                : "Register New Consumable SKU"}
            </h1>
            <p className="text-sm text-muted-foreground">
              Configure warehouse unit, safety stock minimum threshold, and
              self-service request availability.
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>SKU Identification &amp; Placement</CardTitle>
              <CardDescription>
                Owning entity, warehouse rack location, and atomic SKU code
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="con-name">
                      Consumable Name *
                    </FieldLabel>
                    <Input
                      id="con-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Logitech M331 Silent Wireless Mouse"
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="con-item-code">
                      Manufacturer Item Code
                    </FieldLabel>
                    <Input
                      id="con-item-code"
                      value={itemCode}
                      onChange={(e) => setItemCode(e.target.value)}
                      placeholder="e.g. LOGI-M331-BLK"
                      className="font-mono"
                    />
                  </Field>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="con-entity">Company Entity</FieldLabel>
                    <Select
                      value={entityCode}
                      onValueChange={(v) =>
                        setEntityCode(v as ConsumableRecord["entityCode"])
                      }
                    >
                      <SelectTrigger id="con-entity">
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
                    <FieldLabel htmlFor="con-category">Category</FieldLabel>
                    <Select
                      value={category}
                      onValueChange={(v) =>
                        setCategory(v as ConsumableCategory)
                      }
                    >
                      <SelectTrigger id="con-category">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {CATEGORY_OPTIONS.map((cat) => (
                            <SelectItem key={cat} value={cat}>
                              {cat}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="con-manufacturer">
                      Manufacturer / Brand
                    </FieldLabel>
                    <Input
                      id="con-manufacturer"
                      value={manufacturer}
                      onChange={(e) => setManufacturer(e.target.value)}
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="con-location">
                      Warehouse / Rack Location
                    </FieldLabel>
                    <Select
                      value={locationName}
                      onValueChange={setLocationName}
                    >
                      <SelectTrigger id="con-location">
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

                <Separator />

                <div className="flex flex-col gap-3 rounded-xl border border-border bg-(--pastel-mint) p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-col gap-0.5">
                      <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                        <SparklesIcon className="size-4" />
                        Atomic SKU Generator
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Pattern:{" "}
                        <code className="font-mono">
                          {"{ENTITY}-CON-{CAT}-{SEQ:3}"}
                        </code>
                      </span>
                    </div>

                    <Field orientation="horizontal" className="w-auto">
                      <Switch
                        id="override-sku"
                        checked={overrideSku}
                        onCheckedChange={setOverrideSku}
                      />
                      <FieldLabel
                        htmlFor="override-sku"
                        className="text-xs font-normal"
                      >
                        Custom SKU
                      </FieldLabel>
                    </Field>
                  </div>

                  {overrideSku ? (
                    <Input
                      value={manualSku}
                      onChange={(e) => setManualSku(e.target.value)}
                      placeholder={autoSku}
                      className="bg-card font-mono"
                    />
                  ) : (
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2 text-xs">
                      <span className="text-muted-foreground">
                        Next Generated SKU
                      </span>
                      <CodeChip code={autoSku} />
                    </div>
                  )}
                </div>
              </FieldGroup>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Stock Levels, Valuation &amp; Portal</CardTitle>
              <CardDescription>
                Minimum alert threshold and unit cost parameters
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <div className="grid gap-4 sm:grid-cols-4">
                  <Field>
                    <FieldLabel htmlFor="con-unit">Unit</FieldLabel>
                    <Select
                      value={unit}
                      onValueChange={(v) => setUnit(v as ConsumableUnit)}
                    >
                      <SelectTrigger id="con-unit">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {UNIT_OPTIONS.map((u) => (
                            <SelectItem key={u} value={u}>
                              {u}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="con-qty">
                      {mode === "edit" ? "Current Qty" : "Initial Qty"}
                    </FieldLabel>
                    <Input
                      id="con-qty"
                      type="number"
                      min={0}
                      disabled={mode === "edit"}
                      value={qtyAvailable}
                      onChange={(e) => setQtyAvailable(e.target.value)}
                      className="font-mono tabular-nums"
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="con-min">Min Alert Qty</FieldLabel>
                    <Input
                      id="con-min"
                      type="number"
                      min={0}
                      value={minAmt}
                      onChange={(e) => setMinAmt(e.target.value)}
                      className="font-mono tabular-nums"
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="con-cost">Unit Cost (IDR)</FieldLabel>
                    <Input
                      id="con-cost"
                      type="number"
                      min={0}
                      step={5000}
                      value={unitCost}
                      onChange={(e) => setUnitCost(e.target.value)}
                      className="font-mono tabular-nums"
                    />
                  </Field>
                </div>

                {mode === "edit" ? (
                  <FieldDescription>
                    Use Restock / Issue / Adjust Stock actions to modify balance
                    with audit movements.
                  </FieldDescription>
                ) : null}

                <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-secondary p-3.5">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-medium text-foreground">
                      Requestable in Employee Portal
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Allow employees to submit self-service requests for this
                      supply.
                    </span>
                  </div>
                  <Switch
                    checked={requestable}
                    onCheckedChange={setRequestable}
                  />
                </div>

                <Field>
                  <FieldLabel htmlFor="con-notes">Notes</FieldLabel>
                  <Textarea
                    id="con-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Compatibility notes, onboarding kit bundling rules..."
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
                    {name.trim() || "Untitled Consumable"}
                  </CardTitle>
                  <CardDescription>
                    {manufacturer} Â· {category}
                  </CardDescription>
                </div>
                <ConsumableHealthBadge
                  qtyAvailable={parsedQty}
                  minAmt={parsedMin}
                />
              </div>

              <div className="flex flex-wrap gap-1.5 pt-2">
                <CodeChip
                  code={effectiveSku}
                  copyable={false}
                  className="bg-card"
                />
                <Badge variant="outline" className="bg-card font-mono">
                  {entityCode}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="flex flex-col gap-4 pt-4 text-xs">
              <div className="flex items-center gap-3 rounded-xl border border-border bg-secondary p-3">
                {previewQrUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewQrUrl}
                    alt={`Preview QR for ${effectiveSku}`}
                    className="size-16 shrink-0 rounded-md border border-border bg-card"
                  />
                ) : (
                  <div className="size-16 shrink-0 rounded-md border border-border bg-muted" />
                )}
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-semibold text-foreground">
                    Live Rack QR Preview
                  </span>
                  <span className="truncate font-mono text-muted-foreground tabular-nums">
                    {effectiveSku}
                  </span>
                  <span className="truncate text-muted-foreground">
                    {locationName}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Stock / Min</span>
                  <span className="font-mono font-medium text-foreground tabular-nums">
                    {parsedQty} / {parsedMin} {unit}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Unit Cost</span>
                  <span className="font-mono text-foreground tabular-nums">
                    {formatIdr(parsedCost)}
                  </span>
                </div>
                <Separator />
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-muted-foreground">Total Value</span>
                  <span className="font-mono font-bold tabular-nums text-foreground">
                    {formatIdr(parsedQty * parsedCost)}
                  </span>
                </div>
              </div>
            </CardContent>

            <CardFooter className="flex flex-col gap-2">
              <Button
                type="button"
                className="h-11 w-full"
                onClick={() => handleSave("save")}
              >
                <CheckCircle2Icon data-icon="inline-start" />
                {mode === "edit" ? "Save Changes" : "Save Consumable SKU"}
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
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                asChild
              >
                <Link
                  href={
                    mode === "edit" && editItem
                      ? tenantHref(`/consumables/${editItem.id}`)
                      : tenantHref("/consumables")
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
