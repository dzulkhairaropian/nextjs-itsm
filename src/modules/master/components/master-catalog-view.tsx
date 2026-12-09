"use client";

import {
  BoxesIcon,
  CpuIcon,
  FactoryIcon,
  LayersIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
  TruckIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { CodeTagBadge } from "@/modules/itam/components/asset-badges";
import { ItamKpiCard } from "@/modules/itam/components/itam-section-header";
import {
  resetMasterStore,
  updateMasterCollection,
  useMasterDataset,
} from "@/modules/master/master-store";
import {
  deriveCategoryCode,
  type MasterAssetDefinitionRecord,
  type MasterBrandRecord,
  type MasterCategoryRecord,
  type MasterDataset,
  type MasterProductModelRecord,
  type MasterVendorRecord,
} from "@/modules/master/mock-master";
import {
  deleteCatalogEntryFromUiAction,
  saveCatalogEntryFromUiAction,
  toggleCatalogFlagFromUiAction,
} from "@/modules/master/ui-actions";
import { MasterSectionHeader } from "./master-section-header";

type CatalogTab =
  | "productModels"
  | "assetDefinitions"
  | "categories"
  | "brands"
  | "vendors";

const TAB_LABELS: Record<CatalogTab, string> = {
  productModels: "Product Model",
  assetDefinitions: "CI Definition",
  categories: "Category",
  brands: "Brand / Manufacturer",
  vendors: "Vendor / Supplier",
};

export function MasterCatalogView() {
  const data = useMasterDataset();
  const [activeTab, setActiveTab] = useState<CatalogTab>("productModels");
  const [query, setQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    collection: CatalogTab;
    id: string;
    label: string;
  } | null>(null);

  const [code, setCode] = useState("NB");
  const [codeTouched, setCodeTouched] = useState(false);
  const [name, setName] = useState("");
  const [definitionCode, setDefinitionCode] = useState("NB");
  const [brandOrType, setBrandOrType] = useState("Lenovo");
  const [extraField, setExtraField] = useState("");
  const [eolMonths, setEolMonths] = useState("48");
  const [flagToggle, setFlagToggle] = useState(true);
  const [secondaryFlag, setSecondaryFlag] = useState(false);

  const q = query.trim().toLowerCase();

  function openCreate() {
    setEditingId(null);
    setName("");
    setCodeTouched(false);
    setEolMonths("48");
    setSecondaryFlag(false);

    if (activeTab === "productModels") {
      const defaultCat =
        data.categories.find((c) => c.categoryType === "asset") ??
        data.categories[0];
      const defaultBrand = data.brands[0];
      const defaultDef =
        data.assetDefinitions.find((d) => d.code === defaultCat?.code) ??
        data.assetDefinitions[0];
      setCode(defaultCat?.code ?? "NB");
      setDefinitionCode(defaultDef?.code ?? "NB");
      setBrandOrType(defaultBrand?.name ?? "Lenovo");
      setExtraField(defaultCat?.name ?? "Notebook");
      setFlagToggle(true);
    } else if (activeTab === "categories") {
      setCode("");
      setBrandOrType("asset");
      setExtraField("");
      setFlagToggle(false);
    } else if (activeTab === "assetDefinitions") {
      setCode("SVR");
      setBrandOrType("");
      setExtraField("");
      setFlagToggle(true);
    } else {
      setCode("");
      setBrandOrType("");
      setExtraField("");
      setFlagToggle(true);
    }
    setDialogOpen(true);
  }

  function openEditProduct(item: MasterProductModelRecord) {
    setActiveTab("productModels");
    setEditingId(item.id);
    setCode(item.productCode);
    setCodeTouched(true);
    setName(item.name);
    setDefinitionCode(item.definitionCode);
    setBrandOrType(item.brand);
    setExtraField(item.category);
    setEolMonths(String(item.eolMonths ?? 48));
    setFlagToggle(item.requestable);
    setDialogOpen(true);
  }

  function openEditCategory(item: MasterCategoryRecord) {
    setActiveTab("categories");
    setEditingId(item.id);
    setCode(item.code);
    setCodeTouched(true);
    setName(item.name);
    setBrandOrType(item.categoryType);
    setFlagToggle(item.requireAcceptance);
    setSecondaryFlag(item.checkinEmail);
    setDialogOpen(true);
  }

  function openEditDefinition(item: MasterAssetDefinitionRecord) {
    setActiveTab("assetDefinitions");
    setEditingId(item.id);
    setCode(item.code);
    setCodeTouched(true);
    setName(item.label);
    setFlagToggle(item.checkoutable);
    setSecondaryFlag(item.isActive);
    setDialogOpen(true);
  }

  function openEditBrand(item: MasterBrandRecord) {
    setActiveTab("brands");
    setEditingId(item.id);
    setName(item.name);
    setBrandOrType(item.supportEmail);
    setExtraField(item.supportUrl);
    setDialogOpen(true);
  }

  function openEditVendor(item: MasterVendorRecord) {
    setActiveTab("vendors");
    setEditingId(item.id);
    setName(item.name);
    setBrandOrType(item.contactName);
    setExtraField(item.email);
    setCode(item.phone);
    setDialogOpen(true);
  }

  function handleCategorySelection(categoryName: string) {
    setExtraField(categoryName);
    const matchedCategory = data.categories.find((c) => c.name === categoryName);
    if (matchedCategory) {
      setCode(matchedCategory.code.toUpperCase());
      const matchingDef = data.assetDefinitions.find(
        (d) =>
          d.code.toUpperCase() === matchedCategory.code.toUpperCase() ||
          d.systemName.toLowerCase() === matchedCategory.name.toLowerCase(),
      );
      if (matchingDef) {
        setDefinitionCode(matchingDef.code);
      }
    }
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      toast.error("Name is required.");
      return;
    }

    setIsSaving(true);
    try {
      const uid = editingId ?? `${activeTab}-${Date.now()}`;

      if (activeTab === "productModels") {
        const cleanProductCode = (code.trim() || "NB").toUpperCase();
        const cleanDefCode = (definitionCode.trim() || cleanProductCode).toUpperCase();
        const cleanBrand = brandOrType.trim() || data.brands[0]?.name || "Generic";
        const cleanCategory =
          extraField.trim() || data.categories[0]?.name || "Notebook";
        const parsedEol = Math.max(1, Number.parseInt(eolMonths, 10) || 48);

        const res = await saveCatalogEntryFromUiAction({
          collection: "productModels",
          id: editingId ?? undefined,
          productCode: cleanProductCode,
          name: trimmedName,
          definitionCode: cleanDefCode,
          brand: cleanBrand,
          category: cleanCategory,
          eolMonths: parsedEol,
          requestable: flagToggle,
        });
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        const finalId = res.persisted ? res.id : uid;
        const nextRow: MasterProductModelRecord = {
          id: finalId,
          productCode: cleanProductCode,
          name: trimmedName,
          definitionCode: cleanDefCode,
          brand: cleanBrand,
          category: cleanCategory,
          eolMonths: parsedEol,
          requestable: flagToggle,
        };
        updateMasterCollection("productModels", (prev) =>
          editingId
            ? prev.map((row) => (row.id === editingId ? nextRow : row))
            : [...prev, nextRow],
        );
      } else if (activeTab === "assetDefinitions") {
        const cleanCode = (code.trim() || "SVR").toUpperCase();
        const isActive = editingId ? secondaryFlag : true;
        const res = await saveCatalogEntryFromUiAction({
          collection: "assetDefinitions",
          id: editingId ?? undefined,
          code: cleanCode,
          label: trimmedName,
          checkoutable: flagToggle,
          isActive,
        });
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        const finalId = res.persisted ? res.id : uid;
        const nextRow: MasterAssetDefinitionRecord = {
          id: finalId,
          code: cleanCode,
          systemName: trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, "_"),
          label: trimmedName,
          icon: "cpu",
          checkoutable: flagToggle,
          auditable: true,
          itsmLinkable: true,
          isActive,
        };
        updateMasterCollection("assetDefinitions", (prev) =>
          editingId
            ? prev.map((row) => (row.id === editingId ? nextRow : row))
            : [...prev, nextRow],
        );
      } else if (activeTab === "categories") {
        const cleanCode = (code.trim() || deriveCategoryCode(trimmedName)).toUpperCase();
        const domain =
          (brandOrType as MasterCategoryRecord["categoryType"]) || "asset";
        const res = await saveCatalogEntryFromUiAction({
          collection: "categories",
          id: editingId ?? undefined,
          code: cleanCode,
          name: trimmedName,
          categoryType: domain,
          requireAcceptance: flagToggle,
          checkinEmail: secondaryFlag,
        });
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        const finalId = res.persisted ? res.id : uid;
        const nextRow: MasterCategoryRecord = {
          id: finalId,
          code: cleanCode,
          name: trimmedName,
          categoryType: domain,
          requireAcceptance: flagToggle,
          checkinEmail: secondaryFlag,
        };
        updateMasterCollection("categories", (prev) =>
          editingId
            ? prev.map((row) => (row.id === editingId ? nextRow : row))
            : [...prev, nextRow],
        );
      } else if (activeTab === "brands") {
        const supportUrl = extraField.trim() || "https://support.example.com";
        const supportEmail = brandOrType.includes("@")
          ? brandOrType.trim()
          : "support@vendor.local";
        const res = await saveCatalogEntryFromUiAction({
          collection: "brands",
          id: editingId ?? undefined,
          name: trimmedName,
          supportUrl,
          supportEmail,
        });
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        const finalId = res.persisted ? res.id : uid;
        const nextRow: MasterBrandRecord = {
          id: finalId,
          name: trimmedName,
          supportUrl,
          supportEmail,
        };
        updateMasterCollection("brands", (prev) =>
          editingId
            ? prev.map((row) => (row.id === editingId ? nextRow : row))
            : [...prev, nextRow],
        );
      } else {
        const contactName = brandOrType.trim() || "Enterprise Account Desk";
        const email = extraField.trim() || "sales@vendor.co.id";
        const phone = code.trim() || "+62-21-5550-1000";
        const res = await saveCatalogEntryFromUiAction({
          collection: "vendors",
          id: editingId ?? undefined,
          name: trimmedName,
          contactName,
          email,
          phone,
        });
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        const finalId = res.persisted ? res.id : uid;
        const nextRow: MasterVendorRecord = {
          id: finalId,
          name: trimmedName,
          contactName,
          email,
          phone,
          entityScope: "GRPA (Shared)",
        };
        updateMasterCollection("vendors", (prev) =>
          editingId
            ? prev.map((row) => (row.id === editingId ? nextRow : row))
            : [...prev, nextRow],
        );
      }

      toast.success(
        editingId
          ? `Updated "${trimmedName}".`
          : `Added "${trimmedName}".`,
      );
      setDialogOpen(false);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleToggleFlag<
    K extends "productModels" | "assetDefinitions" | "categories",
  >(
    collection: K,
    id: string,
    field: "requestable" | "isActive" | "requireAcceptance" | "checkinEmail",
    value: boolean,
  ) {
    updateMasterCollection(
      collection,
      (prev) =>
        prev.map((row) =>
          row.id === id ? { ...row, [field]: value } : row,
        ) as MasterDataset[K],
    );
    const res = await toggleCatalogFlagFromUiAction({
      collection,
      id,
      field,
      value,
    });
    if (!res.ok) {
      toast.error(res.error);
      updateMasterCollection(
        collection,
        (prev) =>
          prev.map((row) =>
            row.id === id ? { ...row, [field]: !value } : row,
          ) as MasterDataset[K],
      );
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const target = deleteTarget;
    const res = await deleteCatalogEntryFromUiAction({
      collection: target.collection,
      id: target.id,
    });
    if (!res.ok) {
      toast.error(res.error);
      setDeleteTarget(null);
      return;
    }
    updateMasterCollection(target.collection, (prev) =>
      prev.filter((item) => item.id !== target.id) as never,
    );
    toast.success(`Removed "${target.label}".`);
    setDeleteTarget(null);
  }

  const models = data.productModels.filter(
    (m) =>
      !q ||
      `${m.productCode} ${m.name} ${m.brand} ${m.category}`
        .toLowerCase()
        .includes(q),
  );
  const defs = data.assetDefinitions.filter(
    (d) => !q || `${d.code} ${d.systemName} ${d.label}`.toLowerCase().includes(q),
  );
  const cats = data.categories.filter(
    (c) =>
      !q || `${c.code} ${c.name} ${c.categoryType}`.toLowerCase().includes(q),
  );
  const brands = data.brands.filter(
    (b) => !q || `${b.name} ${b.supportEmail}`.toLowerCase().includes(q),
  );
  const vendors = data.vendors.filter(
    (v) => !q || `${v.name} ${v.contactName} ${v.email}`.toLowerCase().includes(q),
  );

  return (
    <div className="flex flex-col gap-5">
      <MasterSectionHeader
        title="Master Data — Item Catalog"
        description="Manage product models, extensible CI definitions, EULA categories, manufacturers, and approved vendors."
        onResetDemo={() => {
          resetMasterStore();
          toast.success("Catalog reset to baseline demo records.");
        }}
        actions={
          <Button type="button" size="sm" onClick={openCreate}>
            <PlusIcon data-icon="inline-start" />
            Add Catalog Entry
          </Button>
        }
      />

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <ItamKpiCard
          label="Products & Models"
          value={data.productModels.length}
          hint={`${data.assetDefinitions.length} CI definitions`}
          tone="lavender"
          icon={<BoxesIcon className="size-4" />}
        />
        <ItamKpiCard
          label="Categories"
          value={data.categories.length}
          hint="ITAM, Consumable & License"
          tone="mint"
          icon={<LayersIcon className="size-4" />}
        />
        <ItamKpiCard
          label="Brands / Manufacturers"
          value={data.brands.length}
          hint="Hardware & software OEMs"
          tone="peach"
          icon={<FactoryIcon className="size-4" />}
        />
        <ItamKpiCard
          label="Approved Vendors"
          value={data.vendors.length}
          hint="Procurement & ASC partners"
          tone="blush"
          icon={<TruckIcon className="size-4" />}
        />
      </div>

      <Card>
        <CardHeader className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Catalog Directories</CardTitle>
            <CardDescription>
              Shared lookup definitions consumed by Assets, Consumables, Components, and Licenses forms.
            </CardDescription>
          </div>
          <div className="relative w-full sm:w-64">
            <SearchIcon className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter catalog..."
              className="pl-8"
            />
          </div>
        </CardHeader>

        <CardContent>
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as CatalogTab)}
            className="flex flex-col gap-4"
          >
            <TabsList>
              <TabsTrigger value="productModels">
                Products ({models.length})
              </TabsTrigger>
              <TabsTrigger value="assetDefinitions">
                CI Definitions ({defs.length})
              </TabsTrigger>
              <TabsTrigger value="categories">
                Categories ({cats.length})
              </TabsTrigger>
              <TabsTrigger value="brands">Brands ({brands.length})</TabsTrigger>
              <TabsTrigger value="vendors">Vendors ({vendors.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="productModels">
              <div className="rounded-xl border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product Code</TableHead>
                      <TableHead>Model Name</TableHead>
                      <TableHead>Brand</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>EOL</TableHead>
                      <TableHead>Requestable</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {models.map((m) => (
                      <TableRow key={m.id}>
                        <TableCell>
                          <CodeTagBadge code={m.productCode} />
                        </TableCell>
                        <TableCell className="font-medium">{m.name}</TableCell>
                        <TableCell>{m.brand}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{m.category}</Badge>
                        </TableCell>
                        <TableCell className="tabular-nums text-muted-foreground">
                          {m.eolMonths} mo
                        </TableCell>
                        <TableCell>
                          <Switch
                            checked={m.requestable}
                            aria-label={`Requestable ${m.name}`}
                            onCheckedChange={(checked) =>
                              void handleToggleFlag(
                                "productModels",
                                m.id,
                                "requestable",
                                checked,
                              )
                            }
                          />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Edit ${m.name}`}
                              onClick={() => openEditProduct(m)}
                            >
                              <PencilIcon className="size-3.5 text-muted-foreground" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Delete ${m.name}`}
                              onClick={() =>
                                setDeleteTarget({
                                  collection: "productModels",
                                  id: m.id,
                                  label: m.name,
                                })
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

            <TabsContent value="assetDefinitions">
              <div className="rounded-xl border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>CI Label</TableHead>
                      <TableHead>System Key</TableHead>
                      <TableHead>Capabilities</TableHead>
                      <TableHead>Active</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {defs.map((d) => (
                      <TableRow key={d.id}>
                        <TableCell>
                          <CodeTagBadge code={d.code} />
                        </TableCell>
                        <TableCell className="font-medium">
                          <span className="inline-flex items-center gap-2">
                            <CpuIcon className="size-3.5 text-muted-foreground" />
                            {d.label}
                          </span>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {d.systemName}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {d.checkoutable ? (
                              <Badge variant="secondary">Checkoutable</Badge>
                            ) : null}
                            {d.auditable ? (
                              <Badge variant="secondary">Auditable</Badge>
                            ) : null}
                            {d.itsmLinkable ? (
                              <Badge variant="secondary">ITSM Linkable</Badge>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Switch
                            checked={d.isActive}
                            aria-label={`Toggle ${d.label}`}
                            onCheckedChange={(checked) =>
                              void handleToggleFlag(
                                "assetDefinitions",
                                d.id,
                                "isActive",
                                checked,
                              )
                            }
                          />
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label={`Edit ${d.label}`}
                            onClick={() => openEditDefinition(d)}
                          >
                            <PencilIcon className="size-3.5 text-muted-foreground" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="categories">
              <div className="rounded-xl border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Category Name</TableHead>
                      <TableHead>Domain Type</TableHead>
                      <TableHead>Require EULA / Acceptance</TableHead>
                      <TableHead>Check-in Email</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {cats.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell>
                          <CodeTagBadge code={c.code} />
                        </TableCell>
                        <TableCell className="font-medium">{c.name}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">
                            {c.categoryType}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Switch
                            checked={c.requireAcceptance}
                            aria-label={`Acceptance ${c.name}`}
                            onCheckedChange={(checked) =>
                              void handleToggleFlag(
                                "categories",
                                c.id,
                                "requireAcceptance",
                                checked,
                              )
                            }
                          />
                        </TableCell>
                        <TableCell>
                          <Switch
                            checked={c.checkinEmail}
                            aria-label={`Check-in email ${c.name}`}
                            onCheckedChange={(checked) =>
                              void handleToggleFlag(
                                "categories",
                                c.id,
                                "checkinEmail",
                                checked,
                              )
                            }
                          />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Edit ${c.name}`}
                              onClick={() => openEditCategory(c)}
                            >
                              <PencilIcon className="size-3.5 text-muted-foreground" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Delete ${c.name}`}
                              onClick={() =>
                                setDeleteTarget({
                                  collection: "categories",
                                  id: c.id,
                                  label: c.name,
                                })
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

            <TabsContent value="brands">
              <div className="rounded-xl border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Manufacturer</TableHead>
                      <TableHead>Support Portal</TableHead>
                      <TableHead>Support Email</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {brands.map((b) => (
                      <TableRow key={b.id}>
                        <TableCell className="font-medium">{b.name}</TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {b.supportUrl}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {b.supportEmail}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Edit ${b.name}`}
                              onClick={() => openEditBrand(b)}
                            >
                              <PencilIcon className="size-3.5 text-muted-foreground" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Delete ${b.name}`}
                              onClick={() =>
                                setDeleteTarget({
                                  collection: "brands",
                                  id: b.id,
                                  label: b.name,
                                })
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

            <TabsContent value="vendors">
              <div className="rounded-xl border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Vendor / Supplier</TableHead>
                      <TableHead>Contact Person</TableHead>
                      <TableHead>Email & Phone</TableHead>
                      <TableHead>Entity Scope</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {vendors.map((v) => (
                      <TableRow key={v.id}>
                        <TableCell className="font-medium">{v.name}</TableCell>
                        <TableCell>{v.contactName}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {v.email} · {v.phone}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{v.entityScope}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="inline-flex items-center gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Edit ${v.name}`}
                              onClick={() => openEditVendor(v)}
                            >
                              <PencilIcon className="size-3.5 text-muted-foreground" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Delete ${v.name}`}
                              onClick={() =>
                                setDeleteTarget({
                                  collection: "vendors",
                                  id: v.id,
                                  label: v.name,
                                })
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Edit" : "Add"} {TAB_LABELS[activeTab]}
            </DialogTitle>
            <DialogDescription>
              {editingId
                ? `Update ${TAB_LABELS[activeTab].toLowerCase()} metadata in Master Data.`
                : `Create a new modular ${TAB_LABELS[activeTab].toLowerCase()} entry.`}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-4">
            {activeTab === "productModels" ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="cat-product-category">Category *</Label>
                    <Select
                      value={extraField}
                      onValueChange={handleCategorySelection}
                    >
                      <SelectTrigger id="cat-product-category">
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {data.categories.map((c) => (
                            <SelectItem key={c.id} value={c.name}>
                              [{c.code}] {c.name}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="cat-code">Product Code (Prefix) *</Label>
                    <Input
                      id="cat-code"
                      required
                      value={code}
                      onChange={(e) =>
                        setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))
                      }
                      placeholder="Auto-filled from Category (e.g. NB)"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="cat-name">Model Name *</Label>
                  <Input
                    id="cat-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Lenovo ThinkPad X1 Carbon Gen 12"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="cat-brand">Brand / Manufacturer *</Label>
                    <Select value={brandOrType} onValueChange={setBrandOrType}>
                      <SelectTrigger id="cat-brand">
                        <SelectValue placeholder="Select brand" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {data.brands.map((b) => (
                            <SelectItem key={b.id} value={b.name}>
                              {b.name}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="cat-def">CI Definition Class *</Label>
                    <Select
                      value={definitionCode}
                      onValueChange={setDefinitionCode}
                    >
                      <SelectTrigger id="cat-def">
                        <SelectValue placeholder="Select CI class" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {data.assetDefinitions.map((d) => (
                            <SelectItem key={d.id} value={d.code}>
                              [{d.code}] {d.label}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="cat-eol">EOL Lifecycle (Months)</Label>
                  <Input
                    id="cat-eol"
                    type="number"
                    min={1}
                    max={240}
                    value={eolMonths}
                    onChange={(e) => setEolMonths(e.target.value)}
                  />
                </div>

                <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                  <Label htmlFor="cat-flag" className="text-sm font-normal">
                    Requestable in Employee Portal
                  </Label>
                  <Switch
                    id="cat-flag"
                    checked={flagToggle}
                    onCheckedChange={setFlagToggle}
                  />
                </div>
              </>
            ) : activeTab === "categories" ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="cat-name">Category Name *</Label>
                    <Input
                      id="cat-name"
                      required
                      value={name}
                      onChange={(e) => {
                        const nextName = e.target.value;
                        setName(nextName);
                        if (!editingId && !codeTouched) {
                          setCode(
                            nextName.trim() ? deriveCategoryCode(nextName) : "",
                          );
                        }
                      }}
                      placeholder="e.g. Networking"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="cat-code">Category Code *</Label>
                    <Input
                      id="cat-code"
                      required
                      value={code}
                      onChange={(e) => {
                        setCodeTouched(true);
                        setCode(
                          e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""),
                        );
                      }}
                      placeholder="e.g. NET, SVR, NB"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="cat-domain">Category Domain</Label>
                  <Select value={brandOrType} onValueChange={setBrandOrType}>
                    <SelectTrigger id="cat-domain">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="asset">IT Asset</SelectItem>
                        <SelectItem value="consumable">Consumable</SelectItem>
                        <SelectItem value="component">Component</SelectItem>
                        <SelectItem value="license">License</SelectItem>
                        <SelectItem value="ticket">Service Ticket</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                  <Label htmlFor="cat-flag" className="text-sm font-normal">
                    Require EULA acceptance on checkout
                  </Label>
                  <Switch
                    id="cat-flag"
                    checked={flagToggle}
                    onCheckedChange={setFlagToggle}
                  />
                </div>

                <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                  <Label htmlFor="cat-flag-2" className="text-sm font-normal">
                    Send check-in confirmation email
                  </Label>
                  <Switch
                    id="cat-flag-2"
                    checked={secondaryFlag}
                    onCheckedChange={setSecondaryFlag}
                  />
                </div>
              </>
            ) : activeTab === "assetDefinitions" ? (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="cat-code">Short CI Code *</Label>
                    <Input
                      id="cat-code"
                      required
                      value={code}
                      onChange={(e) =>
                        setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ""))
                      }
                      placeholder="e.g. SVR, NET"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="cat-name">CI Definition Label *</Label>
                    <Input
                      id="cat-name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Rack Server"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                  <Label htmlFor="cat-flag" className="text-sm font-normal">
                    Checkoutable to users
                  </Label>
                  <Switch
                    id="cat-flag"
                    checked={flagToggle}
                    onCheckedChange={setFlagToggle}
                  />
                </div>
              </>
            ) : (
              <>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="cat-name">Name *</Label>
                  <Input
                    id="cat-name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter name"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="cat-sub">
                    {activeTab === "brands" ? "Support Email" : "Contact Person"}
                  </Label>
                  <Input
                    id="cat-sub"
                    value={brandOrType}
                    onChange={(e) => setBrandOrType(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="cat-extra">
                    {activeTab === "brands" ? "Support URL" : "Email"}
                  </Label>
                  <Input
                    id="cat-extra"
                    value={extraField}
                    onChange={(e) => setExtraField(e.target.value)}
                    placeholder="Optional"
                  />
                </div>
                {activeTab === "vendors" ? (
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="cat-phone">Phone</Label>
                    <Input
                      id="cat-phone"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      placeholder="+62-21-5550-1000"
                    />
                  </div>
                ) : null}
              </>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={isSaving}
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? "Saving..." : editingId ? "Save Changes" : "Save Entry"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Catalog Entry?</AlertDialogTitle>
            <AlertDialogDescription>
              Remove <strong>{deleteTarget?.label}</strong> from the catalog.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleDelete()}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
