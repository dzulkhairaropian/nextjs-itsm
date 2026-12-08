"use client";

import {
  BoxesIcon,
  CpuIcon,
  FactoryIcon,
  LayersIcon,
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
import { MasterSectionHeader } from "./master-section-header";

type CatalogTab =
  | "productModels"
  | "assetDefinitions"
  | "categories"
  | "brands"
  | "vendors";

export function MasterCatalogView() {
  const data = useMasterDataset();
  const [activeTab, setActiveTab] = useState<CatalogTab>("productModels");
  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    collection: CatalogTab;
    id: string;
    label: string;
  } | null>(null);

  const [code, setCode] = useState("NB");
  const [name, setName] = useState("");
  const [brandOrType, setBrandOrType] = useState("Lenovo");
  const [extraField, setExtraField] = useState("");
  const [flagToggle, setFlagToggle] = useState(true);

  const q = query.trim().toLowerCase();

  function openCreate() {
    setCode(activeTab === "assetDefinitions" ? "SVR" : "NB");
    setName("");
    setBrandOrType(activeTab === "categories" ? "asset" : "Lenovo");
    setExtraField("");
    setFlagToggle(true);
    setCreateOpen(true);
  }

  function handleSave(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      toast.error("Name is required.");
      return;
    }
    const uid = `${activeTab}-${Date.now()}`;

    if (activeTab === "productModels") {
      updateMasterCollection("productModels", (prev) => [
        ...prev,
        {
          id: uid,
          productCode: (code.trim() || "NB").toUpperCase(),
          name: name.trim(),
          definitionCode: (code.trim() || "NB").toUpperCase(),
          brand: brandOrType || "Lenovo",
          category: extraField.trim() || "Notebook",
          eolMonths: 48,
          requestable: flagToggle,
        },
      ]);
    } else if (activeTab === "assetDefinitions") {
      const cleanCode = (code.trim() || "SVR").toUpperCase();
      updateMasterCollection("assetDefinitions", (prev) => [
        ...prev,
        {
          id: uid,
          code: cleanCode,
          systemName: name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_"),
          label: name.trim(),
          icon: "cpu",
          checkoutable: flagToggle,
          auditable: true,
          itsmLinkable: true,
          isActive: true,
        },
      ]);
    } else if (activeTab === "categories") {
      updateMasterCollection("categories", (prev) => [
        ...prev,
        {
          id: uid,
          name: name.trim(),
          categoryType: (brandOrType as "asset" | "consumable" | "component" | "license" | "ticket") || "asset",
          requireAcceptance: flagToggle,
          checkinEmail: false,
        },
      ]);
    } else if (activeTab === "brands") {
      updateMasterCollection("brands", (prev) => [
        ...prev,
        {
          id: uid,
          name: name.trim(),
          supportUrl: extraField.trim() || "https://support.example.com",
          supportEmail: brandOrType.includes("@")
            ? brandOrType
            : "support@vendor.local",
        },
      ]);
    } else {
      updateMasterCollection("vendors", (prev) => [
        ...prev,
        {
          id: uid,
          name: name.trim(),
          contactName: brandOrType || "Enterprise Account Desk",
          email: extraField.trim() || "sales@vendor.co.id",
          phone: "+62-21-5550-1000",
          entityScope: "Group A (All PT)",
        },
      ]);
    }

    toast.success(`Added "${name.trim()}".`);
    setCreateOpen(false);
  }

  function handleDelete() {
    if (!deleteTarget) return;
    updateMasterCollection(deleteTarget.collection, (prev) =>
      prev.filter((item) => item.id !== deleteTarget.id) as never,
    );
    toast.success(`Removed "${deleteTarget.label}".`);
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
    (c) => !q || `${c.name} ${c.categoryType}`.toLowerCase().includes(q),
  );
  const brands = data.brands.filter(
    (b) => !q || `${b.name} ${b.supportEmail}`.toLowerCase().includes(q),
  );
  const vendors = data.vendors.filter(
    (v) => !q || `${v.name} ${v.contactName} ${v.email}`.toLowerCase().includes(q),
  );

  return (
    <div className="flex flex-col gap-6">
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

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
            <SearchIcon className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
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
                              updateMasterCollection("productModels", (prev) =>
                                prev.map((row) =>
                                  row.id === m.id
                                    ? { ...row, requestable: checked }
                                    : row,
                                ),
                              )
                            }
                          />
                        </TableCell>
                        <TableCell className="text-right">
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
                              updateMasterCollection("assetDefinitions", (prev) =>
                                prev.map((row) =>
                                  row.id === d.id
                                    ? { ...row, isActive: checked }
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

            <TabsContent value="categories">
              <div className="rounded-xl border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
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
                              updateMasterCollection("categories", (prev) =>
                                prev.map((row) =>
                                  row.id === c.id
                                    ? { ...row, requireAcceptance: checked }
                                    : row,
                                ),
                              )
                            }
                          />
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">
                            {c.checkinEmail ? "Enabled" : "Off"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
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

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Catalog Entry</DialogTitle>
            <DialogDescription>
              Create a new item in the active catalog tab ({activeTab}).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="flex flex-col gap-4">
            {activeTab === "productModels" || activeTab === "assetDefinitions" ? (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="cat-code">Short Product / CI Code</Label>
                <Input
                  id="cat-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="e.g. NB, PC, SVR"
                />
              </div>
            ) : null}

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

            {activeTab === "categories" ? (
              <div className="flex flex-col gap-1.5">
                <Label>Category Domain</Label>
                <Select value={brandOrType} onValueChange={setBrandOrType}>
                  <SelectTrigger>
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
            ) : (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="cat-sub">
                  {activeTab === "productModels"
                    ? "Brand"
                    : activeTab === "brands"
                      ? "Support Email"
                      : "Contact Person"}
                </Label>
                <Input
                  id="cat-sub"
                  value={brandOrType}
                  onChange={(e) => setBrandOrType(e.target.value)}
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="cat-extra">
                {activeTab === "productModels"
                  ? "Category"
                  : activeTab === "brands"
                    ? "Support URL"
                    : "Email / Notes"}
              </Label>
              <Input
                id="cat-extra"
                value={extraField}
                onChange={(e) => setExtraField(e.target.value)}
                placeholder="Optional"
              />
            </div>

            {activeTab === "productModels" ||
            activeTab === "categories" ||
            activeTab === "assetDefinitions" ? (
              <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                <Label htmlFor="cat-flag" className="text-sm font-normal">
                  {activeTab === "categories"
                    ? "Require EULA acceptance on checkout"
                    : activeTab === "assetDefinitions"
                      ? "Checkoutable to users"
                      : "Requestable in Employee Portal"}
                </Label>
                <Switch
                  id="cat-flag"
                  checked={flagToggle}
                  onCheckedChange={setFlagToggle}
                />
              </div>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Save Entry</Button>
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
              Remove <strong>{deleteTarget?.label}</strong> from this local catalog.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
