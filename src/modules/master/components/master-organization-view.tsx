"use client";

import {
  BriefcaseIcon,
  Building2Icon,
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
  resetMasterStore,
  updateMasterCollection,
  useMasterDataset,
} from "@/modules/master/master-store";
import { MasterSectionHeader } from "./master-section-header";

type OrgTab = "entities" | "locations" | "departments" | "positions";

export function MasterOrganizationView() {
  const data = useMasterDataset();
  const [activeTab, setActiveTab] = useState<OrgTab>("entities");
  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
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

  const normalizedQuery = query.trim().toLowerCase();

  function openCreateDialog() {
    setCode("");
    setName("");
    setExtraText("");
    setEntityScope("DB");
    setIsRecursive(true);
    setCreateOpen(true);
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
          address: "Jakarta Operations Office",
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
          city: extraText.trim() || "Jakarta",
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
          locationName: "Jakarta HQ - Floor 2",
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
      !normalizedQuery ||
      `${p.name} ${p.entityCode}`.toLowerCase().includes(normalizedQuery),
  );

  return (
    <div className="flex flex-col gap-6">
      <MasterSectionHeader
        title="Master Data — Organization"
        description="Manage Group-to-PT tenant hierarchy, physical locations, department codes for Device Names, and staff positions."
        onResetDemo={() => {
          resetMasterStore();
          toast.success("Master Data reset to baseline demo records.");
        }}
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

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
            <SearchIcon className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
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
                        <TableCell className="text-sm text-muted-foreground">
                          {entity.email}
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
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {loc.path}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {loc.isRecursive ? "Shared" : "Scoped"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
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
                        <TableCell className="text-muted-foreground">
                          {dept.locationName}
                        </TableCell>
                        <TableCell>{dept.managerName}</TableCell>
                        <TableCell className="text-right">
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
