"use client";

import {
  CalculatorIcon,
  FileCode2Icon,
  GaugeIcon,
  HashIcon,
  PlusIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
  Trash2Icon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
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
import type { StatusTone } from "@/modules/itam/mock-assets";
import {
  formatNumberingPreview,
  resetMasterStore,
  updateMasterCollection,
  useMasterDataset,
} from "@/modules/master/master-store";
import type { MasterStatusLabelRecord } from "@/modules/master/mock-master";
import { MasterSectionHeader, MasterToneBadge } from "./master-section-header";

type RulesTab = "statuses" | "priorities" | "numbering" | "depreciation";

type StatusFlagKey =
  | "isInitial"
  | "isDeployable"
  | "isDeployed"
  | "isInRepair"
  | "isBroken"
  | "isPaused"
  | "isClosed"
  | "isTerminal";

const BEHAVIORAL_FLAGS: Array<{ key: StatusFlagKey; label: string }> = [
  { key: "isInitial", label: "Initial" },
  { key: "isDeployable", label: "Deployable" },
  { key: "isDeployed", label: "Deployed" },
  { key: "isInRepair", label: "Repair" },
  { key: "isBroken", label: "Broken" },
  { key: "isPaused", label: "SLA Pause" },
  { key: "isClosed", label: "Closed" },
  { key: "isTerminal", label: "Terminal" },
];

export function MasterRulesView() {
  const data = useMasterDataset();
  const [activeTab, setActiveTab] = useState<RulesTab>("statuses");

  // Numbering live simulator inputs
  const [simEntity, setSimEntity] = useState("DB");
  const [simProduct, setSimProduct] = useState("NB");
  const [simDept, setSimDept] = useState("FAT");
  const [simBastType, setSimBastType] = useState("HO");

  // Add status dialog
  const [statusOpen, setStatusOpen] = useState(false);
  const [newDomain, setNewDomain] = useState<"it_asset" | "ticket">("it_asset");
  const [newCode, setNewCode] = useState("");
  const [newName, setNewName] = useState("");
  const [newTone, setNewTone] = useState<StatusTone>("purple");
  const [newIcon, setNewIcon] = useState("sparkles");

  // Add numbering dialog
  const [ruleOpen, setRuleOpen] = useState(false);
  const [ruleLabel, setRuleLabel] = useState("");
  const [ruleField, setRuleField] = useState("ticket_code");
  const [rulePattern, setRulePattern] = useState("TKT/{ENTITY_CODE}/{YYMM}/{SEQ:4}");
  const [ruleReset, setRuleReset] = useState<"per_day" | "per_month" | "per_year" | "never">("per_month");

  function toggleStatusFlag(id: string, key: StatusFlagKey, nextVal: boolean) {
    updateMasterCollection("statusLabels", (prev) =>
      prev.map((row) => (row.id === id ? { ...row, [key]: nextVal } : row)),
    );
  }

  function handleAddStatus(event: React.FormEvent) {
    event.preventDefault();
    if (!newCode.trim() || !newName.trim()) {
      toast.error("Code and Name are required.");
      return;
    }
    const created: MasterStatusLabelRecord = {
      id: `st-${Date.now()}`,
      domain: newDomain,
      code: newCode.trim().toUpperCase(),
      name: newName.trim(),
      icon: newIcon,
      colorTone: newTone,
      isInitial: false,
      isDeployable: false,
      isDeployed: false,
      isInRepair: false,
      isBroken: false,
      isPaused: false,
      isClosed: false,
      isTerminal: false,
    };
    updateMasterCollection("statusLabels", (prev) => [...prev, created]);
    toast.success(`Status "${created.name}" added without DB migration.`);
    setStatusOpen(false);
    setNewCode("");
    setNewName("");
  }

  function handleAddNumberingRule(event: React.FormEvent) {
    event.preventDefault();
    if (!ruleLabel.trim() || !rulePattern.trim()) {
      toast.error("Label and Pattern are required.");
      return;
    }
    updateMasterCollection("numberingRules", (prev) => [
      ...prev,
      {
        id: `num-${Date.now()}`,
        targetField: ruleField.trim() || "custom_code",
        label: ruleLabel.trim(),
        pattern: rulePattern.trim(),
        resetScope: ruleReset,
        entityScope: "GRPA",
        nextSeq: 1,
        isActive: true,
      },
    ]);
    toast.success(`Numbering rule "${ruleLabel.trim()}" added.`);
    setRuleOpen(false);
    setRuleLabel("");
  }

  return (
    <div className="flex flex-col gap-6">
      <MasterSectionHeader
        title="Master Data — Statuses, Priorities & Rules"
        description="Zero-Enum behavioral lookups, SLA priorities, atomic numbering templates, depreciation schedules, and JSONB custom fieldsets."
        onResetDemo={() => {
          resetMasterStore();
          toast.success("Statuses & rules reset to baseline demo records.");
        }}
        actions={
          activeTab === "numbering" ? (
            <Button type="button" size="sm" onClick={() => setRuleOpen(true)}>
              <PlusIcon data-icon="inline-start" />
              Add Numbering Rule
            </Button>
          ) : (
            <Button type="button" size="sm" onClick={() => setStatusOpen(true)}>
              <PlusIcon data-icon="inline-start" />
              Add Status Label
            </Button>
          )
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <ItamKpiCard
          label="Zero-Enum Statuses"
          value={data.statusLabels.length}
          hint="ITAM & Service Desk behavioral flags"
          tone="lavender"
          icon={<SlidersHorizontalIcon className="size-4" />}
        />
        <ItamKpiCard
          label="SLA Priorities"
          value={data.priorities.length}
          hint="TTO / TTR escalation baselines"
          tone="mint"
          icon={<GaugeIcon className="size-4" />}
        />
        <ItamKpiCard
          label="Numbering Rules"
          value={data.numberingRules.length}
          hint="Atomic sequence generators"
          tone="peach"
          icon={<HashIcon className="size-4" />}
        />
        <ItamKpiCard
          label="Depreciation & Fieldsets"
          value={`${data.depreciationRules.length} / ${data.customFieldsets.length}`}
          hint="Valuation & JSONB schemas"
          tone="blush"
          icon={<CalculatorIcon className="size-4" />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Dynamic Governance & Behavioral Configuration</CardTitle>
          <CardDescription>
            Every status uses behavioral booleans instead of database enums, allowing safe live edits.
          </CardDescription>
        </CardHeader>

        <CardContent>
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as RulesTab)}
            className="flex flex-col gap-4"
          >
            <TabsList>
              <TabsTrigger value="statuses">
                Status Labels ({data.statusLabels.length})
              </TabsTrigger>
              <TabsTrigger value="priorities">
                Priorities ({data.priorities.length})
              </TabsTrigger>
              <TabsTrigger value="numbering">
                Numbering Rules ({data.numberingRules.length})
              </TabsTrigger>
              <TabsTrigger value="depreciation">
                Depreciation & Fieldsets
              </TabsTrigger>
            </TabsList>

            <TabsContent value="statuses">
              <div className="rounded-xl border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Preview</TableHead>
                      <TableHead>Code</TableHead>
                      <TableHead>Domain</TableHead>
                      {BEHAVIORAL_FLAGS.map((flag) => (
                        <TableHead key={flag.key} className="text-center text-xs">
                          {flag.label}
                        </TableHead>
                      ))}
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.statusLabels.map((st) => (
                      <TableRow key={st.id}>
                        <TableCell>
                          <MasterToneBadge
                            label={st.name}
                            icon={st.icon}
                            tone={st.colorTone}
                          />
                        </TableCell>
                        <TableCell>
                          <CodeTagBadge code={st.code} />
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">
                            {st.domain === "it_asset" ? "IT Asset" : "Ticket"}
                          </Badge>
                        </TableCell>
                        {BEHAVIORAL_FLAGS.map((flag) => (
                          <TableCell key={flag.key} className="text-center">
                            <Checkbox
                              checked={st[flag.key]}
                              aria-label={`${st.name} ${flag.label}`}
                              onCheckedChange={(checked) =>
                                toggleStatusFlag(st.id, flag.key, Boolean(checked))
                              }
                            />
                          </TableCell>
                        ))}
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label={`Remove ${st.name}`}
                            onClick={() =>
                              updateMasterCollection("statusLabels", (prev) =>
                                prev.filter((row) => row.id !== st.id),
                              )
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

            <TabsContent value="priorities">
              <div className="rounded-xl border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Badge Preview</TableHead>
                      <TableHead>Code</TableHead>
                      <TableHead>Sort</TableHead>
                      <TableHead>Default TTO</TableHead>
                      <TableHead>Default TTR</TableHead>
                      <TableHead>Active</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.priorities.map((pri) => (
                      <TableRow key={pri.id}>
                        <TableCell>
                          <MasterToneBadge
                            label={pri.name}
                            icon={pri.icon}
                            tone={pri.colorTone}
                          />
                        </TableCell>
                        <TableCell>
                          <CodeTagBadge code={pri.code} />
                        </TableCell>
                        <TableCell className="tabular-nums">{pri.sortOrder}</TableCell>
                        <TableCell className="tabular-nums">
                          {pri.defaultTtoMinutes} min
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {pri.defaultTtrMinutes} min ({Math.round(pri.defaultTtrMinutes / 60)}h)
                        </TableCell>
                        <TableCell>
                          <Switch
                            checked={pri.isActive}
                            aria-label={`Toggle ${pri.name}`}
                            onCheckedChange={(checked) =>
                              updateMasterCollection("priorities", (prev) =>
                                prev.map((row) =>
                                  row.id === pri.id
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

            <TabsContent value="numbering" className="flex flex-col gap-4">
              <div className="grid gap-3 rounded-xl border border-border bg-muted/35 p-4 sm:grid-cols-4">
                <div className="flex flex-col gap-1">
                  <Label className="text-xs text-muted-foreground">
                    Simulator Entity
                  </Label>
                  <Input
                    value={simEntity}
                    onChange={(e) => setSimEntity(e.target.value)}
                    placeholder="DB"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label className="text-xs text-muted-foreground">
                    Product Code
                  </Label>
                  <Input
                    value={simProduct}
                    onChange={(e) => setSimProduct(e.target.value)}
                    placeholder="NB"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label className="text-xs text-muted-foreground">
                    Department Code
                  </Label>
                  <Input
                    value={simDept}
                    onChange={(e) => setSimDept(e.target.value)}
                    placeholder="FAT"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <Label className="text-xs text-muted-foreground">
                    BAST Type (HO/RET/TRF)
                  </Label>
                  <Input
                    value={simBastType}
                    onChange={(e) => setSimBastType(e.target.value)}
                    placeholder="HO"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Target Field</TableHead>
                      <TableHead>Pattern Template</TableHead>
                      <TableHead>Live Preview</TableHead>
                      <TableHead>Reset Scope</TableHead>
                      <TableHead>Next Seq</TableHead>
                      <TableHead>Active</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.numberingRules.map((rule) => {
                      const preview = formatNumberingPreview(rule.pattern, {
                        entityCode: simEntity,
                        productCode: simProduct,
                        deptCode: simDept,
                        catCode: "MOU",
                        bastTypeCode: simBastType,
                        nextSeq: rule.nextSeq,
                      });
                      return (
                        <TableRow key={rule.id}>
                          <TableCell className="font-medium">
                            {rule.label}
                            <div className="font-mono text-xs text-muted-foreground">
                              {rule.targetField}
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {rule.pattern}
                          </TableCell>
                          <TableCell>
                            <CodeTagBadge code={preview} copyable />
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{rule.resetScope}</Badge>
                          </TableCell>
                          <TableCell className="tabular-nums">
                            #{rule.nextSeq}
                          </TableCell>
                          <TableCell>
                            <Switch
                              checked={rule.isActive}
                              aria-label={`Toggle ${rule.label}`}
                              onCheckedChange={(checked) =>
                                updateMasterCollection("numberingRules", (prev) =>
                                  prev.map((row) =>
                                    row.id === rule.id
                                      ? { ...row, isActive: checked }
                                      : row,
                                  ),
                                )
                              }
                            />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="depreciation" className="flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <h3 className="text-sm font-semibold text-foreground">
                  Asset Depreciation Schedules
                </h3>
                <div className="rounded-xl border border-border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Rule Name</TableHead>
                        <TableHead>Method</TableHead>
                        <TableHead>Useful Life</TableHead>
                        <TableHead>Residual / Minimum Value</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.depreciationRules.map((dep) => (
                        <TableRow key={dep.id}>
                          <TableCell className="font-medium">{dep.name}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{dep.method}</Badge>
                          </TableCell>
                          <TableCell className="tabular-nums">
                            {dep.months} months ({Math.round(dep.months / 12)} yrs)
                          </TableCell>
                          <TableCell className="tabular-nums">
                            Rp {dep.minimumValueIdr.toLocaleString("id-ID")}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <h3 className="text-sm font-semibold text-foreground">
                  Custom JSONB Fieldsets
                </h3>
                <div className="grid gap-3 md:grid-cols-2">
                  {data.customFieldsets.map((fs) => (
                    <div
                      key={fs.id}
                      className="flex flex-col gap-3 rounded-xl border border-border bg-muted/20 p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 font-medium text-foreground">
                            <FileCode2Icon className="size-4 text-muted-foreground" />
                            {fs.name}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {fs.description}
                          </p>
                        </div>
                        <Badge variant="secondary">
                          {fs.fields.length} fields
                        </Badge>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {fs.fields.map((field) => (
                          <Badge key={field.key} variant="outline" className="font-mono text-xs">
                            {field.key} ({field.type})
                            {field.required ? " *" : ""}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Dialog open={statusOpen} onOpenChange={setStatusOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Zero-Enum Status Label</DialogTitle>
            <DialogDescription>
              Create a custom lifecycle status with Lucide icon, pastel tone, and behavioral flags.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddStatus} className="flex flex-col gap-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label>Domain</Label>
                <Select
                  value={newDomain}
                  onValueChange={(v) => setNewDomain(v as "it_asset" | "ticket")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="it_asset">IT Asset</SelectItem>
                      <SelectItem value="ticket">Service Ticket</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="st-code">Code *</Label>
                <Input
                  id="st-code"
                  required
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  placeholder="e.g. LOANER"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="st-name">Display Label *</Label>
              <Input
                id="st-name"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Loaner Pool"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label>Color Tone</Label>
                <Select
                  value={newTone}
                  onValueChange={(v) => setNewTone(v as StatusTone)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="emerald">Emerald</SelectItem>
                      <SelectItem value="sky">Sky</SelectItem>
                      <SelectItem value="amber">Amber</SelectItem>
                      <SelectItem value="rose">Rose</SelectItem>
                      <SelectItem value="purple">Purple</SelectItem>
                      <SelectItem value="stone">Stone</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label>Lucide Icon</Label>
                <Select value={newIcon} onValueChange={setNewIcon}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="sparkles">Sparkles</SelectItem>
                      <SelectItem value="check-circle-2">Check Circle</SelectItem>
                      <SelectItem value="user-check">User Check</SelectItem>
                      <SelectItem value="wrench">Wrench</SelectItem>
                      <SelectItem value="pause-circle">Pause Circle</SelectItem>
                      <SelectItem value="alert-octagon">Alert Octagon</SelectItem>
                      <SelectItem value="archive">Archive</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/30 px-3 py-2">
              <SparklesIcon className="size-4 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">Preview:</span>
              <MasterToneBadge
                label={newName.trim() || "Preview Status"}
                icon={newIcon}
                tone={newTone}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setStatusOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Create Status</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={ruleOpen} onOpenChange={setRuleOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Numbering Rule</DialogTitle>
            <DialogDescription>
              Define an atomic sequence template for document or inventory codes.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddNumberingRule} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="nr-label">Rule Label *</Label>
              <Input
                id="nr-label"
                required
                value={ruleLabel}
                onChange={(e) => setRuleLabel(e.target.value)}
                placeholder="e.g. Service Ticket Code"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="nr-field">Target Field Key</Label>
              <Input
                id="nr-field"
                value={ruleField}
                onChange={(e) => setRuleField(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="nr-pattern">Pattern *</Label>
              <Input
                id="nr-pattern"
                required
                value={rulePattern}
                onChange={(e) => setRulePattern(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Reset Scope</Label>
              <Select
                value={ruleReset}
                onValueChange={(v) =>
                  setRuleReset(v as "per_day" | "per_month" | "per_year" | "never")
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="per_day">Per Day</SelectItem>
                    <SelectItem value="per_month">Per Month</SelectItem>
                    <SelectItem value="per_year">Per Year</SelectItem>
                    <SelectItem value="never">Never (Continuous)</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRuleOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Save Rule</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
