"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import QRCode from "qrcode";
import {
  ArrowLeftIcon,
  EyeIcon,
  EyeOffIcon,
  LaptopIcon,
  LayersIcon,
  ShuffleIcon,
  SparklesIcon,
} from "lucide-react";
import { toast } from "sonner";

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
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  createAssetsInStore,
  getFormattedTimestamp,
  getNextDeviceSequence,
  getNextTagSequence,
  getTodayIsoDate,
  toAssetIdSlug,
  updateAssetInStore,
  useAssets,
} from "@/modules/itam/asset-store";
import { createAssetsFromUiAction } from "@/modules/itam/ui-actions";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
import {
  ASSET_STATUS_MAP,
  type AssetRecord,
  type AssetStatusDef,
} from "@/modules/itam/mock-assets";
import { AssetCreatePreviewSidebar } from "./asset-create-preview-sidebar";

const ENTITY_OPTIONS = [
  { code: "DB", name: "PT Daya Buana (DB)" },
  { code: "ABC", name: "PT ABC (ABC)" },
  { code: "DEF", name: "PT DEF (DEF)" },
];

const PRODUCT_OPTIONS = [
  {
    code: "NB",
    name: "Lenovo ThinkPad L14 Gen 4",
    brand: "Lenovo",
    category: "Notebook",
    defaultCost: "18500000",
  },
  {
    code: "PC",
    name: "Dell OptiPlex 7010 SFF",
    brand: "Dell",
    category: "Desktop",
    defaultCost: "14200000",
  },
  {
    code: "MON",
    name: "Dell P2422H 24-inch IPS",
    brand: "Dell",
    category: "Monitor",
    defaultCost: "3250000",
  },
  {
    code: "PR",
    name: "Epson DotMatrix LX-300+II",
    brand: "Epson",
    category: "Printer",
    defaultCost: "3450000",
  },
];

const DEPT_OPTIONS = [
  { code: "FAT", name: "Finance, Accounting & Tax (FAT)" },
  { code: "IT", name: "Information Technology (IT)" },
  { code: "TS", name: "Technical Support (TS)" },
  { code: "SCL", name: "Supply Chain & Logistics (SCL)" },
  { code: "SLS", name: "Sales (SLS)" },
];

const LOCATION_OPTIONS = [
  "Jakarta HQ - Floor 4",
  "Jakarta HQ - Floor 2",
  "IT Storage Room A",
  "PT ABC - Floor 7",
  "Surabaya Plant - Server Desk",
];

const OS_OPTIONS = [
  "Windows 11 Pro 24H2",
  "Windows 11 Pro",
  "Ubuntu 24.04 LTS",
  "macOS Sequoia",
  "Embedded Firmware",
];

const VENDOR_OPTIONS = [
  "PT Bhinneka Mentari Dimensi",
  "PT Ingram Micro Indonesia",
  "PT Astra Graphia",
  "Direct OEM Procurement",
];

const DEPRECIATION_OPTIONS = [
  "Straight-Line 4 Years (IT Notebook)",
  "Straight-Line 5 Years (Desktop / Server)",
  "Straight-Line 3 Years (Peripherals)",
  "Non-Depreciable",
];

export function AssetCreateForm({
  mode = "create",
  editAsset,
}: {
  mode?: "create" | "edit";
  editAsset?: AssetRecord;
}) {
  const router = useRouter();
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const searchParams = useSearchParams();
  const existingAssets = useAssets();
  const cloneId = mode === "create" ? searchParams.get("clone") : null;
  const clonedAsset = cloneId
    ? existingAssets.find((a) => a.id === cloneId) ?? null
    : null;
  const seedAsset = editAsset ?? clonedAsset;

  const [intakeMode, setIntakeMode] = useState<"single" | "bulk">("single");
  const [entityCode, setEntityCode] = useState<string>(
    seedAsset?.entityCode ?? tenant.companyCode ?? "DB",
  );
  const [productCode, setProductCode] = useState<string>(
    seedAsset?.productCode ?? "NB",
  );
  const [statusCode, setStatusCode] = useState<AssetStatusDef["code"]>(
    editAsset
      ? editAsset.status.code
      : seedAsset?.status.code === "REPAIR" || seedAsset?.status.code === "DRAFT"
        ? seedAsset.status.code
        : "RTD",
  );
  const [deptCode, setDeptCode] = useState<string>(
    seedAsset?.departmentCode ?? "FAT",
  );
  const [locationName, setLocationName] = useState<string>(
    seedAsset?.locationName ?? "IT Storage Room A",
  );
  const [serialNumber, setSerialNumber] = useState(
    editAsset?.serialNumber ?? "",
  );

  const [quantity, setQuantity] = useState(1);
  const [overrideManual, setOverrideManual] = useState(Boolean(editAsset));
  const [manualTag, setManualTag] = useState(editAsset?.assetTag ?? "");
  const [manualDevice, setManualDevice] = useState(
    editAsset?.deviceName ?? "",
  );

  const [processor, setProcessor] = useState(
    seedAsset?.specs.processor ?? "Intel Core i5-1335U",
  );
  const [memory, setMemory] = useState(
    seedAsset?.specs.memory ?? "16 GB DDR4",
  );
  const [storage, setStorage] = useState(
    seedAsset?.specs.storage ?? "512 GB NVMe SSD",
  );
  const [osName, setOsName] = useState(
    seedAsset?.specs.os ?? "Windows 11 Pro 24H2",
  );
  const [vendorName, setVendorName] = useState(VENDOR_OPTIONS[0]);
  const [windowsKey, setWindowsKey] = useState("");
  const [officeKey, setOfficeKey] = useState("");
  const [showWinKey, setShowWinKey] = useState(false);
  const [showOfficeKey, setShowOfficeKey] = useState(false);
  const [accessories, setAccessories] = useState(
    "Original 65W USB-C Adapter, Sleeve",
  );
  const [isSkeletonUnit, setIsSkeletonUnit] = useState(false);
  const [notes, setNotes] = useState(seedAsset?.notes ?? "");

  const [purchaseDate, setPurchaseDate] = useState(
    editAsset?.purchaseDate ?? getTodayIsoDate(),
  );
  const [purchaseCost, setPurchaseCost] = useState(
    seedAsset ? String(seedAsset.purchaseCostIdr) : "18500000",
  );
  const [depreciationProfile, setDepreciationProfile] = useState(
    DEPRECIATION_OPTIONS[0],
  );
  const [warrantyExpiry, setWarrantyExpiry] = useState(
    editAsset?.warrantyUntil ?? "2029-12-07",
  );

  const [previewQrUrl, setPreviewQrUrl] = useState("");

  const safeQty =
    mode === "edit" || intakeMode === "single"
      ? 1
      : Math.min(50, Math.max(2, Number.isFinite(quantity) ? quantity : 2));
  const dateStamp = getTodayIsoDate().replaceAll("-", "").slice(2, 8);
  const baseSeq = getNextTagSequence(
    existingAssets,
    entityCode,
    productCode,
    dateStamp,
  );
  const devBaseSeq = getNextDeviceSequence(
    existingAssets,
    entityCode,
    productCode,
    deptCode,
  );

  const selectedProduct =
    PRODUCT_OPTIONS.find((p) => p.code === productCode) ?? PRODUCT_OPTIONS[0];
  const selectedStatus = ASSET_STATUS_MAP[statusCode] ?? ASSET_STATUS_MAP.RTD;

  const locationOptions = useMemo(
    () =>
      LOCATION_OPTIONS.includes(locationName)
        ? LOCATION_OPTIONS
        : [locationName, ...LOCATION_OPTIONS],
    [locationName],
  );

  const osOptions = useMemo(
    () => (OS_OPTIONS.includes(osName) ? OS_OPTIONS : [osName, ...OS_OPTIONS]),
    [osName],
  );

  const previews = useMemo(() => {
    const startSeq = String(baseSeq).padStart(3, "0");
    const endSeq = String(baseSeq + safeQty - 1).padStart(3, "0");
    const firstTag = `${entityCode}/${productCode}/${dateStamp}/${startSeq}`;
    const lastTag = `${entityCode}/${productCode}/${dateStamp}/${endSeq}`;

    const devStart = String(devBaseSeq).padStart(3, "0");
    const devEnd = String(devBaseSeq + safeQty - 1).padStart(3, "0");
    const firstDevice = `${entityCode}${productCode}${deptCode}-${devStart}`;
    const lastDevice = `${entityCode}${productCode}${deptCode}-${devEnd}`;

    return {
      tagRange: safeQty === 1 ? firstTag : `${firstTag} to ${lastTag}`,
      deviceRange: safeQty === 1 ? firstDevice : `${firstDevice} to ${lastDevice}`,
      firstTag: overrideManual && manualTag.trim() ? manualTag.trim() : firstTag,
      firstDevice:
        overrideManual && manualDevice.trim()
          ? manualDevice.trim()
          : firstDevice,
    };
  }, [
    baseSeq,
    dateStamp,
    deptCode,
    devBaseSeq,
    entityCode,
    manualDevice,
    manualTag,
    overrideManual,
    productCode,
    safeQty,
  ]);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(`https://itsm.local/assets/${previews.firstTag}`, {
      width: 144,
      margin: 1,
      color: {
        dark: "#1e1b2e",
        light: "#ffffff",
      },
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
  }, [previews.firstTag]);

  const parsedCost = Number(purchaseCost) || 0;

  function handleRandomizeSerial() {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let token = "";
    const bytes = new Uint8Array(8);
    if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
      window.crypto.getRandomValues(bytes);
      for (const byte of bytes) {
        token += alphabet[byte % alphabet.length];
      }
    } else {
      token = Math.random().toString(36).slice(2, 10).toUpperCase();
    }
    setSerialNumber(`dummy_sn_${token}`);
  }

  async function handleSave(actionType: "save" | "another" | "draft") {
    const isSingle = mode === "edit" || intakeMode === "single";
    if (isSingle && !serialNumber.trim() && actionType !== "draft") {
      toast.error("Serial Number (S/N) is required", {
        description: "Enter the hardware serial number or save as Draft.",
      });
      return;
    }

    const entityObj =
      ENTITY_OPTIONS.find((e) => e.code === entityCode) ?? ENTITY_OPTIONS[0];
    const deptObj =
      DEPT_OPTIONS.find((d) => d.code === deptCode) ?? DEPT_OPTIONS[0];
    const cleanDeptName = deptObj.name.replace(/\s*\([^)]*\)\s*$/, "");

    if (mode === "edit" && editAsset) {
      updateAssetInStore(editAsset.id, {
        entityCode: entityCode as AssetRecord["entityCode"],
        entityName: entityObj.name.replace(/\s*\([^)]*\)\s*$/, ""),
        productCode,
        productName: selectedProduct.name,
        brand: selectedProduct.brand,
        category: selectedProduct.category as AssetRecord["category"],
        statusCode,
        serialNumber: serialNumber.trim() || editAsset.serialNumber,
        assetTag: previews.firstTag,
        deviceName: previews.firstDevice,
        departmentCode: deptCode,
        departmentName: cleanDeptName,
        locationName,
        notes: notes.trim() ? notes.trim() : null,
        purchaseDate,
        purchaseCostIdr: parsedCost,
        warrantyUntil: warrantyExpiry,
        specs: {
          processor,
          memory,
          storage,
          os: osName,
        },
      });
      toast.success(`Updated ${previews.firstTag}`, {
        description: "Asset specifications and placement saved.",
      });
      router.push(tenantHref(`/assets/${editAsset.id}`));
      return;
    }

    const effectiveStatusCode: AssetStatusDef["code"] =
      actionType === "draft" ? "DRAFT" : statusCode;
    const effectiveStatus =
      ASSET_STATUS_MAP[effectiveStatusCode] ?? ASSET_STATUS_MAP.RTD;
    const today = getTodayIsoDate();
    const timestamp = getFormattedTimestamp();

    const recordsToCreate: AssetRecord[] = Array.from(
      { length: safeQty },
      (_, idx) => {
        const tagSeq = String(baseSeq + idx).padStart(3, "0");
        const devSeq = String(devBaseSeq + idx).padStart(3, "0");
        const generatedTag = `${entityCode}/${productCode}/${dateStamp}/${tagSeq}`;
        const generatedDevice = `${entityCode}${productCode}${deptCode}-${devSeq}`;
        const finalTag =
          safeQty === 1 && overrideManual && manualTag.trim()
            ? manualTag.trim()
            : generatedTag;
        const finalDevice =
          safeQty === 1 && overrideManual && manualDevice.trim()
            ? manualDevice.trim()
            : generatedDevice;
        const finalSerial =
          safeQty === 1
            ? serialNumber.trim() || `DRAFT-${dateStamp}-${tagSeq}`
            : serialNumber.trim()
              ? `${serialNumber.trim()}-${tagSeq}`
              : `SN-${entityCode}-${dateStamp}-${tagSeq}`;

        return {
          id: toAssetIdSlug(finalTag),
          assetTag: finalTag,
          deviceName: finalDevice,
          serialNumber: finalSerial,
          entityCode: entityCode as AssetRecord["entityCode"],
          entityName: entityObj.name.replace(/\s*\([^)]*\)\s*$/, ""),
          productCode,
          productName: selectedProduct.name,
          category: selectedProduct.category as AssetRecord["category"],
          brand: selectedProduct.brand,
          departmentCode: deptCode,
          departmentName: cleanDeptName,
          locationName,
          assignedUser: null,
          assignedEmail: null,
          notes: isSkeletonUnit
            ? `Skeleton unit (${accessories}). ${notes}`.trim()
            : notes.trim() || null,
          addedToday: true,
          status: effectiveStatus,
          purchaseDate,
          purchaseCostIdr: parsedCost,
          warrantyUntil: warrantyExpiry,
          lastAuditAt: today,
          specs: {
            processor,
            memory,
            storage,
            os: osName,
          },
          custodyHistory: [],
          maintenanceHistory: [],
          installedComponents: [],
          linkedTickets: [],
          auditTrail: [
            {
              id: `AUD-${Date.now()}-${idx}`,
              action:
                actionType === "draft"
                  ? "Draft created"
                  : "Asset registered",
              actor: "Admin Demo",
              timestamp,
              detail: `Registered ${finalTag} (${selectedProduct.name}) at ${locationName} via ${vendorName}.`,
            },
          ],
        };
      },
    );

    const dbRes = await createAssetsFromUiAction({
      entityCode,
      productCode,
      departmentCode: deptCode,
      locationName,
      statusCode: effectiveStatusCode,
      purchaseDate,
      purchaseCostIdr: parsedCost,
      warrantyMonths: 36,
      specs: {
        processor,
        memory,
        storage,
        os: osName,
      },
      items: recordsToCreate.map((rec) => ({
        serialNumber: rec.serialNumber,
        notes: rec.notes,
      })),
    });

    if (!dbRes.ok) {
      toast.error("Failed to save asset to PostgreSQL", {
        description: dbRes.error,
      });
      return;
    }

    if (dbRes.persisted) {
      recordsToCreate.forEach((rec, idx) => {
        if (dbRes.assetIds[idx]) rec.id = dbRes.assetIds[idx];
        if (dbRes.assetTags[idx]) rec.assetTag = dbRes.assetTags[idx];
      });
    }

    createAssetsInStore(recordsToCreate);
    if (dbRes.persisted) {
      router.refresh();
    }

    const label =
      actionType === "draft"
        ? `Saved draft for ${recordsToCreate[0].assetTag}`
        : safeQty === 1
          ? `Registered ${recordsToCreate[0].assetTag}`
          : `Registered ${safeQty} assets (${recordsToCreate[0].assetTag} to ${recordsToCreate[safeQty - 1].assetTag})`;

    toast.success(label, {
      description:
        actionType === "another"
          ? "Saved to Asset Registry. Ready to scan the next unit."
          : "Added to Asset Registry.",
    });

    if (actionType === "another") {
      setSerialNumber("");
      setWindowsKey("");
      setOfficeKey("");
      setManualTag("");
      setManualDevice("");
      return;
    }

    if (safeQty === 1) {
      router.push(tenantHref(`/assets/${recordsToCreate[0].id}`));
    } else {
      router.push(tenantHref("/assets"));
    }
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
                <Link href={tenantHref("/assets")}>Asset Registry</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            {mode === "edit" && editAsset ? (
              <>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link href={tenantHref(`/assets/${editAsset.id}`)}>
                      {editAsset.assetTag}
                    </Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>Edit Asset</BreadcrumbPage>
                </BreadcrumbItem>
              </>
            ) : (
              <BreadcrumbItem>
                <BreadcrumbPage>Register IT Asset</BreadcrumbPage>
              </BreadcrumbItem>
            )}
          </BreadcrumbList>
        </Breadcrumb>

        <Button variant="ghost" size="sm" asChild>
          <Link
            href={
              mode === "edit" && editAsset
                ? tenantHref(`/assets/${editAsset.id}`)
                : tenantHref("/assets")
            }
          >
            <ArrowLeftIcon data-icon="inline-start" />
            {mode === "edit" ? "Back to Asset Detail" : "Back to Inventory"}
          </Link>
        </Button>
      </div>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-(--pastel-lavender) px-6 py-5">
        <div className="flex min-w-0 items-start gap-3.5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-border bg-card text-foreground">
            <LaptopIcon className="size-5" />
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {mode === "edit" && editAsset
                ? `Edit Asset ${editAsset.assetTag}`
                : clonedAsset
                  ? `Clone Asset from ${clonedAsset.assetTag}`
                  : "Register & Receive IT Asset"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {mode === "edit"
                ? "Update organizational placement, lifecycle status, hardware specs, and procurement valuation."
                : "Assign company placement, preview atomic tag sequences, and capture hardware & procurement value."}
            </p>
          </div>
        </div>

        {mode === "create" ? (
          <Tabs
            value={intakeMode}
            onValueChange={(next) => {
              const nextMode = next as "single" | "bulk";
              setIntakeMode(nextMode);
              if (nextMode === "bulk" && quantity < 2) {
                setQuantity(5);
              }
            }}
          >
            <TabsList>
              <TabsTrigger value="single">Single Unit</TabsTrigger>
              <TabsTrigger value="bulk" className="gap-1.5">
                <LayersIcon data-icon="inline-start" />
                Bulk Receive
              </TabsTrigger>
            </TabsList>
          </Tabs>
        ) : null}
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Identification & Assignment</CardTitle>
              <CardDescription>
                Product model, serial number, and organizational placement
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="create-entity">
                      Company Entity
                    </FieldLabel>
                    <Select value={entityCode} onValueChange={setEntityCode}>
                      <SelectTrigger id="create-entity">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {ENTITY_OPTIONS.map((opt) => (
                            <SelectItem key={opt.code} value={opt.code}>
                              {opt.name}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="create-product">
                      Product Model
                    </FieldLabel>
                    <Select
                      value={productCode}
                      onValueChange={(val) => {
                        setProductCode(val);
                        const found = PRODUCT_OPTIONS.find(
                          (p) => p.code === val,
                        );
                        if (found) setPurchaseCost(found.defaultCost);
                      }}
                    >
                      <SelectTrigger id="create-product">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {PRODUCT_OPTIONS.map((opt) => (
                            <SelectItem key={opt.code} value={opt.code}>
                              {opt.name} ({opt.code})
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="create-status">
                      Initial Status
                    </FieldLabel>
                    <Select
                      value={statusCode}
                      onValueChange={(val) =>
                        setStatusCode(val as AssetStatusDef["code"])
                      }
                    >
                      <SelectTrigger id="create-status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="RTD">Ready to Deploy</SelectItem>
                          {mode === "edit" ? (
                            <SelectItem value="DEPLOYED">Deployed</SelectItem>
                          ) : null}
                          <SelectItem value="REPAIR">
                            Service &amp; Repair
                          </SelectItem>
                          {mode === "edit" ? (
                            <>
                              <SelectItem value="BROKEN">Broken</SelectItem>
                              <SelectItem value="DISPOSED">Retired</SelectItem>
                            </>
                          ) : null}
                          <SelectItem value="DRAFT">Draft</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="create-dept">Department</FieldLabel>
                    <Select value={deptCode} onValueChange={setDeptCode}>
                      <SelectTrigger id="create-dept">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {DEPT_OPTIONS.map((opt) => (
                            <SelectItem key={opt.code} value={opt.code}>
                              {opt.name}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="create-location">
                      Physical Location
                    </FieldLabel>
                    <Select
                      value={locationName}
                      onValueChange={setLocationName}
                    >
                      <SelectTrigger id="create-location">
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

                  {intakeMode === "bulk" ? (
                    <Field>
                      <FieldLabel htmlFor="create-qty">
                        Batch Quantity (Units)
                      </FieldLabel>
                      <Input
                        id="create-qty"
                        type="number"
                        min={2}
                        max={50}
                        value={quantity}
                        onChange={(e) => setQuantity(Number(e.target.value))}
                        className="font-mono tabular-nums"
                      />
                      <FieldDescription>
                        Allocates 2 to 50 sequential asset tags atomically.
                      </FieldDescription>
                    </Field>
                  ) : (
                    <Field>
                      <FieldLabel htmlFor="create-serial">
                        Serial Number (S/N)
                      </FieldLabel>
                      <InputGroup>
                        <InputGroupInput
                          id="create-serial"
                          value={serialNumber}
                          onChange={(e) => setSerialNumber(e.target.value)}
                          placeholder="e.g. PF4K9X21 or dummy_sn_..."
                          className="font-mono"
                        />
                        <InputGroupAddon align="inline-end">
                          <InputGroupButton
                            type="button"
                            size="xs"
                            variant="secondary"
                            onClick={handleRandomizeSerial}
                            aria-label="Randomize dummy serial number"
                          >
                            <ShuffleIcon />
                            Randomize
                          </InputGroupButton>
                        </InputGroupAddon>
                      </InputGroup>
                      <FieldDescription>
                        Generate a placeholder <code className="font-mono">dummy_sn_...</code> if hardware label is unreadable.
                      </FieldDescription>
                    </Field>
                  )}
                </div>

                <Separator />

                <div className="flex flex-col gap-4 rounded-xl border border-border bg-(--pastel-mint) p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-col gap-0.5">
                      <span className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                        <SparklesIcon className="size-4" />
                        Atomic Code Generator
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Tags & hostnames are reserved transactionally on save.
                      </span>
                    </div>

                    <Field orientation="horizontal" className="w-auto">
                      <Switch
                        id="override-codes"
                        checked={overrideManual}
                        onCheckedChange={setOverrideManual}
                      />
                      <FieldLabel
                        htmlFor="override-codes"
                        className="text-xs font-normal"
                      >
                        Override manually
                      </FieldLabel>
                    </Field>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field>
                      <FieldLabel htmlFor="preview-asset-tag">
                        Asset Tag
                      </FieldLabel>
                      <Input
                        id="preview-asset-tag"
                        value={overrideManual ? manualTag : previews.tagRange}
                        onChange={(e) => setManualTag(e.target.value)}
                        readOnly={!overrideManual}
                        placeholder={previews.firstTag}
                        className="bg-card font-mono tabular-nums"
                      />
                    </Field>
                    <Field>
                      <FieldLabel htmlFor="preview-device-name">
                        Device Name
                      </FieldLabel>
                      <Input
                        id="preview-device-name"
                        value={
                          overrideManual ? manualDevice : previews.deviceRange
                        }
                        onChange={(e) => setManualDevice(e.target.value)}
                        readOnly={!overrideManual}
                        placeholder={previews.firstDevice}
                        className="bg-card font-mono tabular-nums"
                      />
                    </Field>
                  </div>
                </div>
              </FieldGroup>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Technical Specs & Software</CardTitle>
              <CardDescription>
                Hardware configuration, installed OS, and encrypted license keys
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="spec-cpu">Processor</FieldLabel>
                    <Input
                      id="spec-cpu"
                      value={processor}
                      onChange={(e) => setProcessor(e.target.value)}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="spec-ram">Memory (RAM)</FieldLabel>
                    <Input
                      id="spec-ram"
                      value={memory}
                      onChange={(e) => setMemory(e.target.value)}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="spec-storage">Storage</FieldLabel>
                    <Input
                      id="spec-storage"
                      value={storage}
                      onChange={(e) => setStorage(e.target.value)}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor="spec-os">Operating System</FieldLabel>
                    <Select value={osName} onValueChange={setOsName}>
                      <SelectTrigger id="spec-os">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {osOptions.map((os) => (
                            <SelectItem key={os} value={os}>
                              {os}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="win-key">
                      Windows License Key
                    </FieldLabel>
                    <InputGroup>
                      <InputGroupInput
                        id="win-key"
                        type={showWinKey ? "text" : "password"}
                        value={windowsKey}
                        onChange={(e) => setWindowsKey(e.target.value)}
                        placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX"
                        className="font-mono"
                      />
                      <InputGroupAddon align="inline-end">
                        <InputGroupButton
                          size="icon-xs"
                          onClick={() => setShowWinKey((p) => !p)}
                          aria-label={
                            showWinKey ? "Hide Windows key" : "Show Windows key"
                          }
                        >
                          {showWinKey ? <EyeOffIcon /> : <EyeIcon />}
                        </InputGroupButton>
                      </InputGroupAddon>
                    </InputGroup>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="office-key">
                      Office License Key
                    </FieldLabel>
                    <InputGroup>
                      <InputGroupInput
                        id="office-key"
                        type={showOfficeKey ? "text" : "password"}
                        value={officeKey}
                        onChange={(e) => setOfficeKey(e.target.value)}
                        placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX"
                        className="font-mono"
                      />
                      <InputGroupAddon align="inline-end">
                        <InputGroupButton
                          size="icon-xs"
                          onClick={() => setShowOfficeKey((p) => !p)}
                          aria-label={
                            showOfficeKey
                              ? "Hide Office key"
                              : "Show Office key"
                          }
                        >
                          {showOfficeKey ? <EyeOffIcon /> : <EyeIcon />}
                        </InputGroupButton>
                      </InputGroupAddon>
                    </InputGroup>
                  </Field>
                </div>

                <Field>
                  <FieldLabel htmlFor="included-acc">
                    Included Accessories
                  </FieldLabel>
                  <Input
                    id="included-acc"
                    value={accessories}
                    onChange={(e) => setAccessories(e.target.value)}
                    placeholder="Charger, sleeve, docking dongle..."
                  />
                </Field>

                <Field
                  orientation="horizontal"
                  className="rounded-xl border border-border bg-(--pastel-peach) p-3.5"
                >
                  <Checkbox
                    id="skeleton-unit"
                    checked={isSkeletonUnit}
                    onCheckedChange={(checked) =>
                      setIsSkeletonUnit(checked === true)
                    }
                  />
                  <div className="flex flex-col gap-0.5">
                    <FieldLabel htmlFor="skeleton-unit">
                      Components Stripped / Skeleton Unit
                    </FieldLabel>
                    <FieldDescription>
                      Mark this device if stored without internal RAM or SSD for
                      maintenance or donor parts.
                    </FieldDescription>
                  </div>
                </Field>

                <Field>
                  <FieldLabel htmlFor="internal-notes">
                    Internal Remarks / Notes
                  </FieldLabel>
                  <Textarea
                    id="internal-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Add intake condition notes, PO reference, or special assignment remarks..."
                  />
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Procurement & Value</CardTitle>
              <CardDescription>
                Vendor source, acquisition cost, depreciation, and warranty
                coverage
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="proc-vendor">
                      Procurement Vendor
                    </FieldLabel>
                    <Select value={vendorName} onValueChange={setVendorName}>
                      <SelectTrigger id="proc-vendor">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {VENDOR_OPTIONS.map((v) => (
                            <SelectItem key={v} value={v}>
                              {v}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="dep-profile">
                      Depreciation Profile
                    </FieldLabel>
                    <Select
                      value={depreciationProfile}
                      onValueChange={setDepreciationProfile}
                    >
                      <SelectTrigger id="dep-profile">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {DEPRECIATION_OPTIONS.map((profile) => (
                            <SelectItem key={profile} value={profile}>
                              {profile}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <Field>
                    <FieldLabel htmlFor="proc-date">Purchase Date</FieldLabel>
                    <Input
                      id="proc-date"
                      type="date"
                      value={purchaseDate}
                      onChange={(e) => setPurchaseDate(e.target.value)}
                      className="font-mono tabular-nums"
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="proc-cost">
                      Unit Purchase Cost
                    </FieldLabel>
                    <InputGroup>
                      <InputGroupAddon align="inline-start">
                        <InputGroupText>Rp</InputGroupText>
                      </InputGroupAddon>
                      <InputGroupInput
                        id="proc-cost"
                        type="number"
                        value={purchaseCost}
                        onChange={(e) => setPurchaseCost(e.target.value)}
                        className="font-mono tabular-nums"
                      />
                    </InputGroup>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="warranty-date">
                      Warranty Expiry Date
                    </FieldLabel>
                    <Input
                      id="warranty-date"
                      type="date"
                      value={warrantyExpiry}
                      onChange={(e) => setWarrantyExpiry(e.target.value)}
                      className="font-mono tabular-nums"
                    />
                  </Field>
                </div>
              </FieldGroup>
            </CardContent>
          </Card>
        </div>

        <AssetCreatePreviewSidebar
          mode={mode}
          editAsset={editAsset}
          productName={selectedProduct.name}
          productBrand={selectedProduct.brand}
          productCategory={selectedProduct.category}
          selectedStatus={selectedStatus}
          firstTag={previews.firstTag}
          firstDevice={previews.firstDevice}
          tagRange={previews.tagRange}
          previewQrUrl={previewQrUrl}
          safeQty={safeQty}
          entityCode={entityCode}
          deptCode={deptCode}
          locationName={locationName}
          totalValueIdr={parsedCost * safeQty}
          onSave={handleSave}
        />
      </div>
    </div>
  );
}
