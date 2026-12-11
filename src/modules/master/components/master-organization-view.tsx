"use client";

import {
  BriefcaseIcon,
  Building2Icon,
  EditIcon,
  FolderTreeIcon,
  MapPinIcon,
  PlusIcon,
  SearchIcon,
  Trash2Icon,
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
  updateMasterCollection,
  useMasterDataset,
} from "@/modules/master/master-store";
import { MasterSectionHeader } from "./master-section-header";

type OrgTab = "entities" | "locations" | "departments" | "positions";

type OrgEntity = {
  id: string;
  code: string;
  name: string;
  entityKind: string;
  parentCode: string | null;
  path: string;
  email: string;
  address: string;
  isActive: boolean;
};

type OrgLocation = {
  id: string;
  code: string;
  name: string;
  entityCode: string;
  path: string;
  city: string;
  country: string;
  postalCode: string;
  address?: string;
  isRecursive: boolean;
};

type OrgDepartment = {
  id: string;
  code: string;
  name: string;
  entityCode: string;
  locationName: string;
  managerName: string;
};

type OrgPosition = {
  id: string;
  name: string;
  entityCode: string;
  isRecursive: boolean;
};

export function MasterOrganizationView() {
  const data = useMasterDataset();
  const [activeTab, setActiveTab] = useState<OrgTab>("entities");
  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{
    collection: OrgTab;
    id: string;
    label: string;
  } | null>(null);

  // Create form states
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [entityScope, setEntityScope] = useState<"GRPA" | "DB" | "ABC" | "DEF">("DB");
  const [extraText, setExtraText] = useState("");
  const [isRecursive, setIsRecursive] = useState(true);
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("Indonesia");
  const [postalCode, setPostalCode] = useState("");
  const [locationName, setLocationName] = useState("");

  // Edit form states
  const [editId, setEditId] = useState("");
  const [editCode, setEditCode] = useState("");
  const [editName, setEditName] = useState("");
  const [editEntityScope, setEditEntityScope] = useState<"GRPA" | "DB" | "ABC" | "DEF">("DB");
  const [editExtraText, setEditExtraText] = useState("");
  const [editIsRecursive, setEditIsRecursive] = useState(true);
  const [editAddress, setEditAddress] = useState("");
  const [editCity, setEditCity] = useState("");
  const [editCountry, setEditCountry] = useState("Indonesia");
  const [editPostalCode, setEditPostalCode] = useState("");
  const [editIsActive, setEditIsActive] = useState(true);
  const [editLocationName, setEditLocationName] = useState("");
  const [editManagerName, setEditManagerName] = useState("");

  const normalizedQuery = query.trim().toLowerCase();

  function openCreateDialog() {
    setCode("");
    setName("");
    setExtraText("");
    setEntityScope("DB");
    setIsRecursive(true);
    setAddress("");
    setCity("");
    setCountry("Indonesia");
    setPostalCode("");
    setLocationName("");
    setCreateOpen(true);
  }

  function openEditDialog(item: OrgEntity | OrgLocation | OrgDepartment | OrgPosition) {
    setEditId(item.id);
    setEditCode((item as { code?: string }).code || "");
    setEditName(item.name);
    setEditIsActive((item as OrgEntity).isActive ?? true);

    if (activeTab === "entities") {
      const entity = item as OrgEntity;
      setEditEntityScope(entity.parentCode === null ? "GRPA" : entity.parentCode as "DB" | "ABC" | "DEF");
      setEditExtraText(entity.email);
      setEditAddress(entity.address);
    } else if (activeTab === "locations") {
      const loc = item as OrgLocation;
      setEditEntityScope(loc.entityCode as "DB" | "ABC" | "DEF");
      setEditExtraText(loc.city);
      setEditCity(loc.city);
      setEditCountry(loc.country ?? "Indonesia");
      setEditPostalCode(loc.postalCode || "");
      setEditAddress(loc.address ?? "");
      setEditIsRecursive(loc.isRecursive);
    } else if (activeTab === "departments") {
      const dept = item as OrgDepartment;
      setEditEntityScope(dept.entityCode as "DB" | "ABC" | "DEF");
      setEditExtraText(dept.managerName);
      setEditLocationName(dept.locationName);
      setEditManagerName(dept.managerName);
    } else {
      const pos = item as OrgPosition;
      setEditEntityScope(pos.entityCode as "GRPA" | "DB" | "ABC" | "DEF");
      setEditIsRecursive(pos.isRecursive);
    }
    setEditOpen(true);
  }

  function handleCreateSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) {
      toast.error("Name is required.");
      return;
    }

    const uid = `${activeTab}-${Date.now()}`;
    if (activeTab === "entities") {
      const cleanCode = (code.trim() || "SUB").toUpperCase();
      updateMasterCollection("entities", (prev) => [
        ...prev,
        {
          id: uid,
          code: cleanCode,
          name: name.trim(),
          entityKind: "company",
          parentCode: "GRPA",
          path: `grpa.${cleanCode.toLowerCase()}`,
          email: extraText.trim() || `it@${cleanCode.toLowerCase()}.local`,
          address: address.trim() || "Jakarta Operations Office",
          isActive: true,
        },
      ]);
      toast.success(`Entity ${cleanCode} added.`);
    } else if (activeTab === "locations") {
      const cleanCode = (code.trim() || `${entityScope}-LOC`).toUpperCase();
      const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_");
      updateMasterCollection("locations", (prev) => [
        ...prev,
        {
          id: uid,
          code: cleanCode,
          name: name.trim(),
          entityCode: entityScope,
          path: `grpa.${entityScope.toLowerCase()}.${slug}`,
          city: city.trim() || extraText.trim() || "Jakarta",
          country: country.trim() || "Indonesia",
          postalCode: postalCode.trim(),
          address: address.trim(),
          isRecursive,
        },
      ]);
      toast.success(`Location "${name.trim()}" added.`);
    } else if (activeTab === "departments") {
      const cleanCode = (code.trim() || "DEPT").toUpperCase();
      const company = entityScope === "GRPA" ? "DB" : entityScope;
      updateMasterCollection("departments", (prev) => [
        ...prev,
        {
          id: uid,
          code: cleanCode,
          name: name.trim(),
          entityCode: company,
          locationName: locationName || "Jakarta HQ - Floor 2",
          managerName: extraText.trim() || "Alex Pratama",
        },
      ]);
      toast.success(`Department ${cleanCode} added.`);
    } else {
      updateMasterCollection("positions", (prev) => [
        ...prev,
        {
          id: uid,
          name: name.trim(),
          entityCode: entityScope,
          isRecursive,
        },
      ]);
      toast.success(`Position "${name.trim()}" added.`);
    }

    setCreateOpen(false);
  }

  function handleEditSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!editName.trim()) {
      toast.error("Name is required.");
      return;
    }

    if (activeTab === "entities") {
      const cleanCode = (editCode.trim() || "SUB").toUpperCase();
      updateMasterCollection("entities", (prev) =>
        prev.map((row) =>
          row.id === editId
            ? {
                ...row,
                code: cleanCode,
                name: editName.trim(),
                email: editExtraText.trim() || `it@${cleanCode.toLowerCase()}.local`,
                address: editAddress.trim() || "Jakarta Operations Office",
                isActive: editIsActive,
              }
            : row,
        ),
      );
      toast.success(`Entity ${cleanCode} updated.`);
    } else if (activeTab === "locations") {
      const cleanCode = (editCode.trim() || `${editEntityScope}-LOC`).toUpperCase();
      const slug = editName.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_");
      updateMasterCollection("locations", (prev) =>
        prev.map((row) =>
          row.id === editId
            ? {
                ...row,
                code: cleanCode,
                name: editName.trim(),
                entityCode: editEntityScope,
                path: `grpa.${editEntityScope.toLowerCase()}.${slug}`,
                city: editCity.trim() || "Jakarta",
                country: editCountry.trim() || "Indonesia",
                postalCode: editPostalCode.trim(),
                address: editAddress.trim(),
                isRecursive: editIsRecursive,
              }
            : row,
        ),
      );
      toast.success(`Location "${editName.trim()}" updated.`);
    } else if (activeTab === "departments") {
      const cleanCode = (editCode.trim() || "DEPT").toUpperCase();
      const company = editEntityScope === "GRPA" ? "DB" : editEntityScope;
      updateMasterCollection("departments", (prev) =>
        prev.map((row) =>
          row.id === editId
            ? {
                ...row,
                code: cleanCode,
                name: editName.trim(),
                entityCode: company,
                locationName: editLocationName || "Jakarta HQ - Floor 2",
                managerName: editManagerName || "Alex Pratama",
              }
            : row,
        ),
      );
      toast.success(`Department ${cleanCode} updated.`);
    } else {
      updateMasterCollection("positions", (prev) =>
        prev.map((row) =>
          row.id === editId
            ? {
                ...row,
                name: editName.trim(),
                entityCode: editEntityScope,
                isRecursive: editIsRecursive,
              }
            : row,
        ),
      );
      toast.success(`Position "${editName.trim()}" updated.`);
    }

    setEditOpen(false);
  }

  function handleConfirmDelete() {
    if (!deleteTarget) return;
    updateMasterCollection(deleteTarget.collection, (prev) =>
      prev.filter((item) => item.id !== deleteTarget.id) as never,
    );
    toast.success(`Removed "${deleteTarget.label}".`);
    setDeleteTarget(null);
  }

  const filteredEntities = data.entities.filter(
    (e) =>
      !normalizedQuery ||
      `${e.code} ${e.name} ${e.path}`.toLowerCase().includes(normalizedQuery),
  );
  const filteredLocations = data.locations.filter(
    (l) =>
      !normalizedQuery ||
      `${l.code} ${l.name} ${l.entityCode} ${l.city}`.toLowerCase().includes(normalizedQuery),
  );
  const filteredDepartments = data.departments.filter(
    (d) =>
      !normalizedQuery ||
      `${d.code} ${d.name} ${d.entityCode} ${d.managerName}`
        .toLowerCase()
        .includes(normalizedQuery),
  );
  const filteredPositions = data.positions.filter(
    (p) =>
      !normalizedQuery || `${p.name} ${p.entityCode}`.toLowerCase().includes(normalizedQuery),
  );

  return (
    <div className="flex flex-col gap-5">
      <MasterSectionHeader
        title="Master Data — Organization"
        description="Manage Group-to-PT tenant hierarchy, physical locations, department codes for Device Names, and staff positions."
        actions={
          <Button type="button" size="sm" onClick={openCreateDialog}>
            <PlusIcon data-icon="inline-start" />
            Add {activeTab === "entities"
              ? "Entity"
              : activeTab === "locations"
                ? "Location"
                : activeTab === "departments"
                  ? "Department"
                  : "Position"}
          </Button>
        }
      />

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <ItamKpiCard
          label="Entities (Group → PT)"
          value={data.entities.length}
          hint="Holding + active subsidiaries"
          tone="lavender"
          icon={<Building2Icon className="size-4" />}
        />
        <ItamKpiCard
          label="Physical Locations"
          value={data.locations.length}
          hint="Warehouses, floors & service hubs"
          tone="mint"
          icon={<MapPinIcon className="size-4" />}
        />
        <ItamKpiCard
          label="Departments"
          value={data.departments.length}
          hint="Linked to Device Name rules"
          tone="peach"
          icon={<FolderTreeIcon className="size-4" />}
        />
        <ItamKpiCard
          label="Positions / Titles"
          value={data.positions.length}
          hint="Handover signatory roles"
          tone="blush"
          icon={<BriefcaseIcon className="size-4" />}
        />
      </div>

      <Card>
        <CardHeader className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Organization Hierarchy & Placement</CardTitle>
            <CardDescription>
              All asset tags, RLS entity paths, and equipment handover forms reference these master records.
            </CardDescription>
          </div>
          <div className="relative w-full sm:w-64">
            <SearchIcon className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search code, name, path..."
              className="pl-8"
            />
          </div>
        </CardHeader>

        <CardContent>
          <Tabs
            value={activeTab}
            onValueChange={(val) => setActiveTab(val as OrgTab)}
            className="flex flex-col gap-4"
          >
            <TabsList>
              <TabsTrigger value="entities">
                Entities ({filteredEntities.length})
              </TabsTrigger>
              <TabsTrigger value="locations">
                Locations ({filteredLocations.length})
              </TabsTrigger>
              <TabsTrigger value="departments">
                Departments ({filteredDepartments.length})
              </TabsTrigger>
              <TabsTrigger value="positions">
                Positions ({filteredPositions.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="entities">
              <div className="rounded-xl border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Entity Name</TableHead>
                      <TableHead>Kind</TableHead>
                      <TableHead>ltree Path</TableHead>
                      <TableHead>Contact Email</TableHead>
                      <TableHead>Address</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredEntities.map((entity) => (
                      <TableRow key={entity.id}>
                        <TableCell>
                          <CodeTagBadge code={entity.code} copyable />
                        </TableCell>
                        <TableCell className="font-medium">
                          {entity.parentCode ? (
                            <span className="text-muted-foreground">└ </span>
                          ) : null}
                          {entity.name}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="capitalize">
                            {entity.entityKind}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {entity.path}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                          {entity.email}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground max-w-[200px] truncate">
                          {entity.address}
                        </TableCell>
                        <TableCell>
                          <Switch
                            checked={entity.isActive}
                            aria-label={`Toggle ${entity.name} active`}
                            onCheckedChange={(checked) =>
                              updateMasterCollection("entities", (prev) =>
                                prev.map((row) =>
                                  row.id === entity.id
                                    ? { ...row, isActive: checked }
                                    : row,
                                ),
                              )
                            }
                          />
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Edit ${entity.name}`}
                              onClick={() => openEditDialog(entity)}
                            >
                              <EditIcon className="size-3.5" />
                            </Button>
                            {entity.parentCode ? (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                aria-label={`Delete ${entity.name}`}
                                onClick={() =>
                                  setDeleteTarget({
                                    collection: "entities",
                                    id: entity.id,
                                    label: entity.name,
                                  })
                                }
                              >
                                <Trash2Icon className="size-3.5 text-destructive" />
                              </Button>
                            ) : (
                              <span className="text-xs text-muted-foreground">Root</span>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="locations">
              <div className="rounded-xl border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Location Name</TableHead>
                      <TableHead>Entity</TableHead>
                      <TableHead>City</TableHead>
                      <TableHead>Country</TableHead>
                      <TableHead>Postal Code</TableHead>
                      <TableHead>ltree Path</TableHead>
                      <TableHead>Recursive</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLocations.map((loc) => (
                      <TableRow key={loc.id}>
                        <TableCell>
                          <CodeTagBadge code={loc.code} />
                        </TableCell>
                        <TableCell className="font-medium">{loc.name}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{loc.entityCode}</Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground">{loc.city}</TableCell>
                        <TableCell className="text-muted-foreground">{loc.country}</TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {loc.postalCode || "-"}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {loc.path}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {loc.isRecursive ? "Shared" : "Scoped"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Edit ${loc.name}`}
                              onClick={() => openEditDialog(loc)}
                            >
                              <EditIcon className="size-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Delete ${loc.name}`}
                              onClick={() =>
                                setDeleteTarget({
                                  collection: "locations",
                                  id: loc.id,
                                  label: loc.name,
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

            <TabsContent value="departments">
              <div className="rounded-xl border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Dept Code</TableHead>
                      <TableHead>Department Name</TableHead>
                      <TableHead>Entity</TableHead>
                      <TableHead>Home Location</TableHead>
                      <TableHead>Manager</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredDepartments.map((dept) => (
                      <TableRow key={dept.id}>
                        <TableCell>
                          <CodeTagBadge code={dept.code} copyable />
                        </TableCell>
                        <TableCell className="font-medium">{dept.name}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{dept.entityCode}</Badge>
                        </TableCell>
                        <TableCell className="text-muted-foreground max-w-[200px] truncate">
                          {dept.locationName}
                        </TableCell>
                        <TableCell>{dept.managerName}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Edit ${dept.name}`}
                              onClick={() => openEditDialog(dept)}
                            >
                              <EditIcon className="size-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Delete ${dept.name}`}
                              onClick={() =>
                                setDeleteTarget({
                                  collection: "departments",
                                  id: dept.id,
                                  label: dept.name,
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

            <TabsContent value="positions">
              <div className="rounded-xl border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Position Title</TableHead>
                      <TableHead>Entity Scope</TableHead>
                      <TableHead>Child Entities Inherit</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPositions.map((pos) => (
                      <TableRow key={pos.id}>
                        <TableCell className="font-medium">{pos.name}</TableCell>
                        <TableCell>
                          <Badge variant="secondary">{pos.entityCode}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {pos.isRecursive ? "Recursive (Group-wide)" : "PT Only"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Edit ${pos.name}`}
                              onClick={() => openEditDialog(pos)}
                            >
                              <EditIcon className="size-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Delete ${pos.name}`}
                              onClick={() =>
                                setDeleteTarget({
                                  collection: "positions",
                                  id: pos.id,
                                  label: pos.name,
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

      {/* Create Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Add{" "}
              {activeTab === "entities"
                ? "Company / Entity"
                : activeTab === "locations"
                  ? "Location"
                  : activeTab === "departments"
                    ? "Department"
                    : "Position"}
            </DialogTitle>
            <DialogDescription>
              Create a new master organization record persisted to local demo storage.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="flex flex-col gap-4">
            {activeTab !== "positions" ? (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="org-code">Short Code</Label>
                <Input
                  id="org-code"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder={
                    activeTab === "entities"
                      ? "e.g. GHI"
                      : activeTab === "locations"
                        ? "e.g. DB-WH-02"
                        : "e.g. OPS"
                  }
                />
              </div>
            ) : null}

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="org-name">Name *</Label>
              <Input
                id="org-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter display name"
              />
            </div>

            {activeTab !== "entities" ? (
              <div className="flex flex-col gap-1.5">
                <Label>Entity Scope</Label>
                <Select
                  value={entityScope}
                  onValueChange={(v) =>
                    setEntityScope(v as "GRPA" | "DB" | "ABC" | "DEF")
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
            ) : null}

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="org-extra">
                {activeTab === "entities"
                  ? "Contact Email"
                  : activeTab === "locations"
                    ? "City"
                    : activeTab === "departments"
                      ? "Department Manager"
                      : "Notes"}
              </Label>
              <Input
                id="org-extra"
                value={extraText}
                onChange={(e) => setExtraText(e.target.value)}
                placeholder="Optional"
              />
            </div>

            {activeTab === "locations" ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="org-address">Address</Label>
                  <Input
                    id="org-address"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Street address"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="org-country">Country</Label>
                  <Input
                    id="org-country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="Indonesia"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="org-postal">Postal Code</Label>
                  <Input
                    id="org-postal"
                    value={postalCode}
                    onChange={(e) => setPostalCode(e.target.value)}
                    placeholder="12345"
                  />
                </div>
              </div>
            ) : null}

            {activeTab === "departments" ? (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="org-location">Home Location</Label>
                <Input
                  id="org-location"
                  value={locationName}
                  onChange={(e) => setLocationName(e.target.value)}
                  placeholder="e.g. Jakarta HQ - Floor 4"
                />
              </div>
            ) : null}

            {activeTab === "locations" || activeTab === "positions" ? (
              <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                <Label htmlFor="org-recursive" className="text-sm font-normal">
                  Recursive across child entities
                </Label>
                <Switch
                  id="org-recursive"
                  checked={isRecursive}
                  onCheckedChange={setIsRecursive}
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
              <Button type="submit">Save Record</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Edit{" "}
              {activeTab === "entities"
                ? "Company / Entity"
                : activeTab === "locations"
                  ? "Location"
                  : activeTab === "departments"
                    ? "Department"
                    : "Position"}
            </DialogTitle>
            <DialogDescription>
              Update master organization record.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleEditSubmit} className="flex flex-col gap-4">
            {activeTab !== "positions" ? (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-org-code">Short Code</Label>
                <Input
                  id="edit-org-code"
                  value={editCode}
                  onChange={(e) => setEditCode(e.target.value)}
                  placeholder="Short code"
                />
              </div>
            ) : null}

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-org-name">Name *</Label>
              <Input
                id="edit-org-name"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Display name"
              />
            </div>

            {activeTab !== "entities" ? (
              <div className="flex flex-col gap-1.5">
                <Label>Entity Scope</Label>
                <Select
                  value={editEntityScope}
                  onValueChange={(v) =>
                    setEditEntityScope(v as "GRPA" | "DB" | "ABC" | "DEF")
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
            ) : null}

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-org-extra">
                {activeTab === "entities"
                  ? "Contact Email"
                  : activeTab === "locations"
                    ? "City"
                    : activeTab === "departments"
                      ? "Department Manager"
                      : "Notes"}
              </Label>
              <Input
                id="edit-org-extra"
                value={editExtraText}
                onChange={(e) => setEditExtraText(e.target.value)}
                placeholder="Optional"
              />
            </div>

            {activeTab === "entities" ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="edit-org-address">Address</Label>
                  <Input
                    id="edit-org-address"
                    value={editAddress}
                    onChange={(e) => setEditAddress(e.target.value)}
                    placeholder="Street address"
                  />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                  <Label htmlFor="edit-org-active" className="text-sm font-normal">
                    Active
                  </Label>
                  <Switch
                    id="edit-org-active"
                    checked={editIsActive}
                    onCheckedChange={setEditIsActive}
                  />
                </div>
              </div>
            ) : null}

            {activeTab === "locations" ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <Label htmlFor="edit-org-address">Address</Label>
                  <Input
                    id="edit-org-address"
                    value={editAddress}
                    onChange={(e) => setEditAddress(e.target.value)}
                    placeholder="Street address"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="edit-org-city">City</Label>
                  <Input
                    id="edit-org-city"
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    placeholder="Jakarta"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="edit-org-country">Country</Label>
                  <Input
                    id="edit-org-country"
                    value={editCountry}
                    onChange={(e) => setEditCountry(e.target.value)}
                    placeholder="Indonesia"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="edit-org-postal">Postal Code</Label>
                  <Input
                    id="edit-org-postal"
                    value={editPostalCode}
                    onChange={(e) => setEditPostalCode(e.target.value)}
                    placeholder="12345"
                  />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                  <Label htmlFor="edit-org-recursive" className="text-sm font-normal">
                    Recursive across child entities
                  </Label>
                  <Switch
                    id="edit-org-recursive"
                    checked={editIsRecursive}
                    onCheckedChange={setEditIsRecursive}
                  />
                </div>
              </div>
            ) : null}

            {activeTab === "departments" ? (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-org-location">Home Location</Label>
                <Input
                  id="edit-org-location"
                  value={editLocationName}
                  onChange={(e) => setEditLocationName(e.target.value)}
                  placeholder="e.g. Jakarta HQ - Floor 4"
                />
              </div>
            ) : null}

            {activeTab === "positions" ? (
              <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                <Label htmlFor="edit-pos-recursive" className="text-sm font-normal">
                  Recursive across child entities
                </Label>
                <Switch
                  id="edit-pos-recursive"
                  checked={editIsRecursive}
                  onCheckedChange={setEditIsRecursive}
                />
              </div>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Update Record</Button>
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
            <AlertDialogTitle>Delete Master Record?</AlertDialogTitle>
            <AlertDialogDescription>
              Remove <strong>{deleteTarget?.label}</strong> from this local master catalog.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}