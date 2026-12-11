"use client";

import {
  CalculatorIcon,
  FileCode2Icon,
  GaugeIcon,
  HashIcon,
  PencilIcon,
  PlusIcon,
  SlidersHorizontalIcon,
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
import { CodeChip } from "@/components/ds/code-chip";
import { IconPicker } from "@/components/ds/icon-picker";
import { KpiMetricCard } from "@/components/ds/module-section-header";
import { useTenantScope } from "@/components/tenant-context";
import type { StatusTone } from "@/lib/design-system";
import {
  formatNumberingPreview,
  updateMasterCollection,
  useMasterDataset,
} from "@/modules/master/master-store";
import type {
  MasterCustomFieldsetRecord,
  MasterDepreciationRuleRecord,
  MasterNumberingRuleRecord,
  MasterPriorityRecord,
  MasterStatusLabelRecord,
} from "@/modules/master/mock-master";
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

const NUMBERING_BUILDER_TOKENS = [
  "{ENTITY_CODE}",
  "{PRODUCT_CODE}",
  "{DEPT_CODE}",
  "{CAT_CODE}",
  "{handover_TYPE}",
  "{YY}",
  "{MM}",
  "{DD}",
  "{YYMM}",
  "{SEQ:3}",
  "{SEQ:4}",
] as const;

export function MasterRulesView() {
  const tenant = useTenantScope();
  const data = useMasterDataset();
  const [activeTab, setActiveTab] = useState<RulesTab>("statuses");

  // Numbering live simulator inputs
  const [simEntity, setSimEntity] = useState<string>(
    tenant.companyCode ?? "DB",
  );
  const [simProduct, setSimProduct] = useState("NB");
  const [simDept, setSimDept] = useState("FAT");
  const [simhandoverType, setSimhandoverType] = useState("HO");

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

  // Edit dialog (shared across statuses / priorities / numbering / depreciation / fieldsets)
  const [editOpen, setEditOpen] = useState(false);
  const [editKind, setEditKind] = useState<
    "statuses" | "priorities" | "numbering" | "depreciation" | "fieldsets"
  >("statuses");
  const [editId, setEditId] = useState("");
  const [editCode, setEditCode] = useState("");
  const [editName, setEditName] = useState("");
  const [editDomain, setEditDomain] = useState<"it_asset" | "ticket">("it_asset");
  const [editIcon, setEditIcon] = useState("sparkles");
  const [editTone, setEditTone] = useState<StatusTone>("purple");
  const [editActive, setEditActive] = useState(true);
  const [editSortOrder, setEditSortOrder] = useState(1);
  const [editTto, setEditTto] = useState(60);
  const [editTtr, setEditTtr] = useState(240);
  const [editTargetField, setEditTargetField] = useState("ticket_code");
  const [editPattern, setEditPattern] = useState("");
  const [editReset, setEditReset] = useState<
    "per_day" | "per_month" | "per_year" | "never"
  >("per_month");
  const [editNextSeq, setEditNextSeq] = useState(1);
  const [editMonths, setEditMonths] = useState(36);
  const [editMethod, setEditMethod] = useState<
    "straight_line" | "declining_balance"
  >("straight_line");
  const [editMinValue, setEditMinValue] = useState(0);
  const [editDescription, setEditDescription] = useState("");

  function openEditStatus(item: MasterStatusLabelRecord) {
    setEditKind("statuses");
    setEditId(item.id);
    setEditCode(item.code);
    setEditName(item.name);
    setEditDomain(item.domain);
    setEditIcon(item.icon);
    setEditTone(item.colorTone);
    setEditOpen(true);
  }

  function openEditPriority(item: MasterPriorityRecord) {
    setEditKind("priorities");
    setEditId(item.id);
    setEditCode(item.code);
    setEditName(item.name);
    setEditIcon(item.icon);
    setEditTone(item.colorTone);
    setEditSortOrder(item.sortOrder);
    setEditTto(item.defaultTtoMinutes);
    setEditTtr(item.defaultTtrMinutes);
    setEditActive(item.isActive);
    setEditOpen(true);
  }

  function openEditNumbering(item: MasterNumberingRuleRecord) {
    setEditKind("numbering");
    setEditId(item.id);
    setEditName(item.label);
    setEditTargetField(item.targetField);
    setEditPattern(item.pattern);
    setEditReset(item.resetScope);
    setEditNextSeq(item.nextSeq);
    setEditActive(item.isActive);
    setEditOpen(true);
  }

  function openEditDepreciation(item: MasterDepreciationRuleRecord) {
    setEditKind("depreciation");
    setEditId(item.id);
    setEditName(item.name);
    setEditMonths(item.months);
    setEditMethod(item.method);
    setEditMinValue(item.minimumValueIdr);
    setEditOpen(true);
  }

  function openEditFieldset(item: MasterCustomFieldsetRecord) {
    setEditKind("fieldsets");
    setEditId(item.id);
    setEditName(item.name);
    setEditDescription(item.description);
    setEditOpen(true);
  }

  function handleEditSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!editName.trim()) {
      toast.error("Name is required.");
      return;
    }

    if (editKind === "statuses") {
      updateMasterCollection("statusLabels", (prev) =>
        prev.map((row) =>
          row.id === editId
            ? {
                ...row,
                code: editCode.trim().toUpperCase(),
                name: editName.trim(),
                domain: editDomain,
                icon: editIcon,
                colorTone: editTone,
              }
            : row,
        ),
      );
    } else if (editKind === "priorities") {
      updateMasterCollection("priorities", (prev) =>
        prev.map((row) =>
          row.id === editId
            ? {
                ...row,
                code: editCode.trim().toUpperCase(),
                name: editName.trim(),
                icon: editIcon,
                colorTone: editTone,
                sortOrder: editSortOrder,
                defaultTtoMinutes: editTto,
                defaultTtrMinutes: editTtr,
                isActive: editActive,
              }
            : row,
        ),
      );
    } else if (editKind === "numbering") {
      updateMasterCollection("numberingRules", (prev) =>
        prev.map((row) =>
          row.id === editId
            ? {
                ...row,
                label: editName.trim(),
                targetField: editTargetField.trim(),
                pattern: editPattern.trim(),
                resetScope: editReset,
                nextSeq: editNextSeq,
                isActive: editActive,
              }
            : row,
        ),
      );
    } else if (editKind === "depreciation") {
      updateMasterCollection("depreciationRules", (prev) =>
        prev.map((row) =>
          row.id === editId
            ? {
                ...row,
                name: editName.trim(),
                months: editMonths,
                method: editMethod,
                minimumValueIdr: editMinValue,
              }
            : row,
        ),
      );
    } else {
      updateMasterCollection("customFieldsets", (prev) =>
        prev.map((row) =>
          row.id === editId
            ? {
                ...row,
                name: editName.trim(),
                description: editDescription.trim(),
              }
            : row,
        ),
      );
    }

    toast.success(`"${editName.trim()}" updated.`);
    setEditOpen(false);
  }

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
    <div className="flex flex-col gap-5">
      <MasterSectionHeader
        title="Master Data — Statuses, Priorities & Rules"
        description="Zero-Enum behavioral lookups, SLA priorities, atomic numbering templates, depreciation schedules, and JSONB custom fieldsets."
        actions={
          activeTab === "numbering" ? (
            <Button type="button" size="sm" onClick={() => setRuleOpen(true)}>
              <PlusIcon data-icon="inline-start" />
              Add Numbering Rule
            </Button>
          ) : activeTab === "statuses" ? (
            <Button type="button" size="sm" onClick={() => setStatusOpen(true)}>
              <PlusIcon data-icon="inline-start" />
              Add Status Label
            </Button>
          ) : null
        }
      />

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiMetricCard
          label="Zero-Enum Statuses"
          value={data.statusLabels.length}
          hint="ITAM & Service Desk behavioral flags"
          tone="lavender"
          icon={<SlidersHorizontalIcon className="size-4" />}
        />
        <KpiMetricCard
          label="SLA Priorities"
          value={data.priorities.length}
          hint="TTO / TTR escalation baselines"
          tone="mint"
          icon={<GaugeIcon className="size-4" />}
        />
        <KpiMetricCard
          label="Numbering Rules"
          value={data.numberingRules.length}
          hint="Atomic sequence generators"
          tone="peach"
          icon={<HashIcon className="size-4" />}
        />
        <KpiMetricCard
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
              <div className="rounded-lg border border-border">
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
                          <CodeChip code={st.code} />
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
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Edit ${st.name}`}
                              onClick={() => openEditStatus(st)}
                            >
                              <PencilIcon className="size-3.5" />
                            </Button>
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
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </TabsContent>

            <TabsContent value="priorities">
              <div className="rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Badge Preview</TableHead>
                      <TableHead>Code</TableHead>
                      <TableHead>Sort</TableHead>
                      <TableHead>Default TTO</TableHead>
                      <TableHead>Default TTR</TableHead>
                      <TableHead>Active</TableHead>
                      <TableHead className="text-right">Action</TableHead>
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
                          <CodeChip code={pri.code} />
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
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Edit ${pri.name}`}
                              onClick={() => openEditPriority(pri)}
                            >
                              <PencilIcon className="size-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Remove ${pri.name}`}
                              onClick={() =>
                                updateMasterCollection("priorities", (prev) =>
                                  prev.filter((row) => row.id !== pri.id),
                                )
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

            <TabsContent value="numbering" className="flex flex-col gap-4">
              <div className="grid gap-3 rounded-lg border border-border bg-muted/35 p-4 sm:grid-cols-4">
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
                    Handover Type (HO/RET/TRF)
                  </Label>
                  <Input
                    value={simhandoverType}
                    onChange={(e) => setSimhandoverType(e.target.value)}
                    placeholder="HO"
                  />
                </div>
              </div>

              <div className="rounded-lg border border-border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Target Field</TableHead>
                      <TableHead>Pattern Template</TableHead>
                      <TableHead>Live Preview</TableHead>
                      <TableHead>Reset Scope</TableHead>
                      <TableHead>Next Seq</TableHead>
                      <TableHead>Active</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.numberingRules.map((rule) => {
                      const preview = formatNumberingPreview(rule.pattern, {
                        entityCode: simEntity,
                        productCode: simProduct,
                        deptCode: simDept,
                        catCode: "MOU",
                        handoverTypeCode: simhandoverType,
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
                            <CodeChip code={preview} copyable />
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
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                aria-label={`Edit ${rule.label}`}
                                onClick={() => openEditNumbering(rule)}
                              >
                                <PencilIcon className="size-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                aria-label={`Remove ${rule.label}`}
                                onClick={() =>
                                  updateMasterCollection("numberingRules", (prev) =>
                                    prev.filter((row) => row.id !== rule.id),
                                  )
                                }
                              >
                                <Trash2Icon className="size-3.5 text-destructive" />
                              </Button>
                            </div>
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
                <div className="rounded-lg border border-border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Rule Name</TableHead>
                        <TableHead>Method</TableHead>
                        <TableHead>Useful Life</TableHead>
                        <TableHead>Residual / Minimum Value</TableHead>
                        <TableHead className="text-right">Action</TableHead>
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
                          <TableCell className="text-right">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Edit ${dep.name}`}
                              onClick={() => openEditDepreciation(dep)}
                            >
                              <PencilIcon className="size-3.5" />
                            </Button>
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
                      className="flex flex-col gap-3 rounded-lg border border-border bg-muted/20 p-4"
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
                        <div className="flex items-center gap-1.5">
                          <Badge variant="secondary">
                            {fs.fields.length} fields
                          </Badge>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label={`Edit ${fs.name}`}
                            onClick={() => openEditFieldset(fs)}
                          >
                            <PencilIcon className="size-3.5" />
                          </Button>
                        </div>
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

            <div className="flex flex-col gap-1.5">
              <Label>Icon &amp; Semantic Tone</Label>
              <IconPicker
                icon={newIcon}
                tone={newTone}
                previewLabel={newName.trim() || "Preview Status"}
                onChange={(next) => {
                  setNewIcon(next.icon);
                  setNewTone(next.tone);
                }}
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
            <div className="flex flex-col gap-2">
              <Label htmlFor="nr-pattern">Pattern *</Label>
              <Input
                id="nr-pattern"
                required
                value={rulePattern}
                onChange={(e) => setRulePattern(e.target.value)}
                className="font-mono text-xs"
              />
              <div className="flex flex-wrap gap-1.5">
                {NUMBERING_BUILDER_TOKENS.map((token) => (
                  <button
                    key={token}
                    type="button"
                    onClick={() => setRulePattern((prev) => `${prev}${token}`)}
                    className="rounded-md border border-border bg-secondary px-1.5 py-0.5 font-mono text-[11px] text-foreground transition-colors hover:bg-accent"
                  >
                    + {token}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/35 px-3 py-2 text-xs">
                <span className="text-muted-foreground">Live preview:</span>
                <CodeChip
                  code={formatNumberingPreview(rulePattern, {
                    entityCode: simEntity,
                    productCode: simProduct,
                    deptCode: simDept,
                    catCode: "MOU",
                    handoverTypeCode: simhandoverType,
                    nextSeq: 1,
                  })}
                  copyable={false}
                />
              </div>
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

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Edit{" "}
              {editKind === "statuses"
                ? "Status Label"
                : editKind === "priorities"
                  ? "SLA Priority"
                  : editKind === "numbering"
                    ? "Numbering Rule"
                    : editKind === "depreciation"
                      ? "Depreciation Rule"
                      : "Custom Fieldset"}
            </DialogTitle>
            <DialogDescription>
              Update this master governance record in place.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleEditSubmit} className="flex flex-col gap-4">
            {editKind === "statuses" || editKind === "priorities" ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="edit-rules-code">Code *</Label>
                  <Input
                    id="edit-rules-code"
                    required
                    value={editCode}
                    onChange={(e) => setEditCode(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="edit-rules-name">Display Label *</Label>
                  <Input
                    id="edit-rules-name"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                  />
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-rules-name">Name *</Label>
                <Input
                  id="edit-rules-name"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </div>
            )}

            {editKind === "statuses" ? (
              <div className="flex flex-col gap-1.5">
                <Label>Domain</Label>
                <Select
                  value={editDomain}
                  onValueChange={(v) => setEditDomain(v as "it_asset" | "ticket")}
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
            ) : null}

            {editKind === "statuses" || editKind === "priorities" ? (
              <div className="flex flex-col gap-1.5">
                <Label>Icon &amp; Semantic Tone</Label>
                <IconPicker
                  icon={editIcon}
                  tone={editTone}
                  previewLabel={editName.trim() || "Preview"}
                  onChange={(next) => {
                    setEditIcon(next.icon);
                    setEditTone(next.tone);
                  }}
                />
              </div>
            ) : null}

            {editKind === "priorities" ? (
              <>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="edit-rules-sort">Sort Order</Label>
                    <Input
                      id="edit-rules-sort"
                      type="number"
                      value={editSortOrder}
                      onChange={(e) => setEditSortOrder(Number(e.target.value))}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="edit-rules-tto">TTO (min)</Label>
                    <Input
                      id="edit-rules-tto"
                      type="number"
                      value={editTto}
                      onChange={(e) => setEditTto(Number(e.target.value))}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="edit-rules-ttr">TTR (min)</Label>
                    <Input
                      id="edit-rules-ttr"
                      type="number"
                      value={editTtr}
                      onChange={(e) => setEditTtr(Number(e.target.value))}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                  <Label className="text-sm font-normal">Active</Label>
                  <Switch
                    checked={editActive}
                    onCheckedChange={setEditActive}
                  />
                </div>
              </>
            ) : null}

            {editKind === "numbering" ? (
              <>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="edit-rules-field">Target Field Key</Label>
                  <Input
                    id="edit-rules-field"
                    value={editTargetField}
                    onChange={(e) => setEditTargetField(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="edit-rules-pattern">Pattern *</Label>
                  <Input
                    id="edit-rules-pattern"
                    required
                    value={editPattern}
                    onChange={(e) => setEditPattern(e.target.value)}
                    className="font-mono text-xs"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5">
                    <Label>Reset Scope</Label>
                    <Select
                      value={editReset}
                      onValueChange={(v) =>
                        setEditReset(
                          v as "per_day" | "per_month" | "per_year" | "never",
                        )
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
                          <SelectItem value="never">Never</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="edit-rules-seq">Next Sequence</Label>
                    <Input
                      id="edit-rules-seq"
                      type="number"
                      value={editNextSeq}
                      onChange={(e) => setEditNextSeq(Number(e.target.value))}
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                  <Label className="text-sm font-normal">Active</Label>
                  <Switch
                    checked={editActive}
                    onCheckedChange={setEditActive}
                  />
                </div>
              </>
            ) : null}

            {editKind === "depreciation" ? (
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="edit-rules-months">Useful Life (months)</Label>
                  <Input
                    id="edit-rules-months"
                    type="number"
                    value={editMonths}
                    onChange={(e) => setEditMonths(Number(e.target.value))}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <Label>Method</Label>
                  <Select
                    value={editMethod}
                    onValueChange={(v) =>
                      setEditMethod(
                        v as "straight_line" | "declining_balance",
                      )
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="straight_line">
                          Straight Line
                        </SelectItem>
                        <SelectItem value="declining_balance">
                          Declining Balance
                        </SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <Label htmlFor="edit-rules-min">
                    Residual / Minimum Value (IDR)
                  </Label>
                  <Input
                    id="edit-rules-min"
                    type="number"
                    value={editMinValue}
                    onChange={(e) => setEditMinValue(Number(e.target.value))}
                  />
                </div>
              </div>
            ) : null}

            {editKind === "fieldsets" ? (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="edit-rules-desc">Description</Label>
                <Input
                  id="edit-rules-desc"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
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
              <Button type="submit">Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
