"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangleIcon,
  ArchiveIcon,
  CalendarClockIcon,
  CheckCircle2Icon,
  CopyPlusIcon,
  FlameIcon,
  RefreshCwIcon,
  SearchIcon,
  WalletIcon,
  XIcon,
} from "lucide-react";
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
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { ExportMenuButton } from "@/components/ds/export-menu-button";
import {
  downloadFormulaSafeCsv,
  downloadFormulaSafeXlsx,
  getTodayIsoDate,
  retireAssetInStore,
  useAssets,
} from "@/modules/itam/asset-store";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
import {
  type AssetRecord,
  formatIdr,
  getAssetAgeYears,
  getWarrantyState,
} from "@/modules/itam/mock-assets";
import { AssetStatusBadge, CodeTagBadge, WarrantyBadge } from "./asset-badges";
import {
  ItamKpiCard,
  ItamSectionHeader,
  ItamTablePagination,
} from "./itam-section-header";

type UrgencyTier = "critical" | "due" | "upcoming" | "healthy";
type TierFilter = "all" | UrgencyTier;

type PlannedAssetRow = {
  asset: AssetRecord;
  ageYears: number;
  warrantyState: ReturnType<typeof getWarrantyState>;
  maintenanceSpendIdr: number;
  estimatedReplacementIdr: number;
  tier: UrgencyTier;
  reason: string;
};

const TIER_META: Record<
  UrgencyTier,
  { label: string; className: string }
> = {
  critical: {
    label: "Critical / EOL",
    className:
      "border-(--status-rose-border) bg-(--status-rose-bg) text-(--status-rose-fg)",
  },
  due: {
    label: "Due This Cycle",
    className:
      "border-(--status-amber-border) bg-(--status-amber-bg) text-(--status-amber-fg)",
  },
  upcoming: {
    label: "Watchlist (Next 12m)",
    className:
      "border-(--status-sky-border) bg-(--status-sky-bg) text-(--status-sky-fg)",
  },
  healthy: {
    label: "Within Policy",
    className:
      "border-(--status-emerald-border) bg-(--status-emerald-bg) text-(--status-emerald-fg)",
  },
};

function estimateReplacementCost(asset: AssetRecord): number {
  const base = asset.purchaseCostIdr > 0 ? asset.purchaseCostIdr : 15000000;
  // Standard ~8% hardware refresh inflation buffer rounded to nearest 100k
  return Math.round((base * 1.08) / 100000) * 100000;
}

export function ReplacementsPlannerView() {
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const assets = useAssets();
  const [thresholdYears, setThresholdYears] = useState<number>(4);
  const [includeBroken, setIncludeBroken] = useState(true);
  const [entityFilter, setEntityFilter] = useState(tenant.companyCode ?? "all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [tierFilter, setTierFilter] = useState<TierFilter>("all");
  const [search, setSearch] = useState("");
  const [pageIndex, setPageIndex] = useState(0);
  const pageSize = 8;
  const [retireTarget, setRetireTarget] = useState<AssetRecord | null>(null);

  const plannedRows = useMemo<PlannedAssetRow[]>(() => {
    const active = assets.filter((a) => !a.status.isTerminal);
    return active
      .map((asset) => {
        const ageYears = getAssetAgeYears(asset.purchaseDate);
        const warrantyState = getWarrantyState(asset.warrantyUntil);
        const maintenanceSpendIdr = asset.maintenanceHistory.reduce(
          (sum, m) => sum + m.costIdr,
          0,
        );
        const estimatedReplacementIdr = estimateReplacementCost(asset);

        let tier: UrgencyTier = "healthy";
        let reason = "Warranty active & under age threshold";

        if (
          (includeBroken && asset.status.isBroken) ||
          ageYears >= thresholdYears + 1
        ) {
          tier = "critical";
          reason = asset.status.isBroken
            ? "Hardware marked Broken — immediate unit replacement"
            : `Aged ${ageYears.toFixed(1)}y (exceeds ${thresholdYears + 1}y EOL ceiling)`;
        } else if (
          ageYears >= thresholdYears ||
          warrantyState === "Expired"
        ) {
          tier = "due";
          reason =
            ageYears >= thresholdYears
              ? `Reached ${thresholdYears}y lifecycle refresh policy`
              : "Manufacturer warranty expired";
        } else if (
          ageYears >= thresholdYears - 1 ||
          warrantyState === "Expiring Soon"
        ) {
          tier = "upcoming";
          reason =
            warrantyState === "Expiring Soon"
              ? "Warranty expiring within 90 days"
              : "Approaching refresh window within 12 months";
        }

        return {
          asset,
          ageYears,
          warrantyState,
          maintenanceSpendIdr,
          estimatedReplacementIdr,
          tier,
          reason,
        };
      })
      .sort((a, b) => {
        const rank: Record<UrgencyTier, number> = {
          critical: 0,
          due: 1,
          upcoming: 2,
          healthy: 3,
        };
        if (rank[a.tier] !== rank[b.tier]) {
          return rank[a.tier] - rank[b.tier];
        }
        return b.ageYears - a.ageYears;
      });
  }, [assets, includeBroken, thresholdYears]);

  const scopedByOrg = useMemo(
    () =>
      plannedRows.filter((row) => {
        if (entityFilter !== "all" && row.asset.entityCode !== entityFilter) {
          return false;
        }
        if (
          categoryFilter !== "all" &&
          row.asset.category !== categoryFilter
        ) {
          return false;
        }
        return true;
      }),
    [categoryFilter, entityFilter, plannedRows],
  );

  const visibleRows = useMemo(
    () => {
      const query = search.trim().toLowerCase();
      return scopedByOrg.filter((row) => {
        if (tierFilter !== "all" && row.tier !== tierFilter) return false;
        if (!query) return true;
        return [
          row.asset.assetTag,
          row.asset.deviceName,
          row.asset.serialNumber,
          row.asset.brand,
          row.asset.productName,
          row.asset.assignedUser ?? "",
          row.reason,
        ].some((value) => value.toLowerCase().includes(query));
      });
    },
    [scopedByOrg, search, tierFilter],
  );

  const pageRows = visibleRows.slice(
    pageIndex * pageSize,
    (pageIndex + 1) * pageSize,
  );

  const summary = useMemo(() => {
    const critical = scopedByOrg.filter((r) => r.tier === "critical");
    const due = scopedByOrg.filter((r) => r.tier === "due");
    const upcoming = scopedByOrg.filter((r) => r.tier === "upcoming");
    const actionBudgetIdr = [...critical, ...due].reduce(
      (sum, r) => sum + r.estimatedReplacementIdr,
      0,
    );
    return {
      criticalCount: critical.length,
      dueCount: due.length,
      upcomingCount: upcoming.length,
      actionBudgetIdr,
    };
  }, [scopedByOrg]);

  function handleExportPlan() {
    downloadFormulaSafeCsv(
      `asset-replacements-plan-${getTodayIsoDate()}.csv`,
      [
        "Urgency Tier",
        "Asset Tag",
        "Model",
        "Entity",
        "Department",
        "Holder",
        "Age (Years)",
        "Warranty Until",
        "Current Status",
        "Est. Replacement Cost (IDR)",
        "Recommendation Reason",
      ],
      visibleRows.map((row) => [
        TIER_META[row.tier].label,
        row.asset.assetTag,
        `${row.asset.brand} ${row.asset.productName}`,
        row.asset.entityName,
        row.asset.departmentName,
        row.asset.assignedUser ?? "Unassigned",
        row.ageYears.toFixed(1),
        row.asset.warrantyUntil,
        row.asset.status.label,
        row.estimatedReplacementIdr,
        row.reason,
      ]),
    );
    toast.success(`Exported ${visibleRows.length} planned item(s)`, {
      description: "Formula-safe CapEx replacement schedule CSV downloaded.",
    });
  }

  async function handleExportPlanXlsx() {
    await downloadFormulaSafeXlsx(
      `asset-replacements-plan-${getTodayIsoDate()}.xlsx`,
      {
        sheetName: "Replacements Plan",
        columns: [
          { header: "Urgency Tier" },
          { header: "Asset Tag", isTextCode: true },
          { header: "Entity Code", isTextCode: true },
          { header: "Dept Code", isTextCode: true },
          { header: "Model" },
          { header: "Entity" },
          { header: "Department" },
          { header: "Holder" },
          { header: "Age (Years)", numFmt: "0.0" },
          { header: "Warranty Until", isTextCode: true },
          { header: "Current Status" },
          { header: "Est. Replacement Cost (IDR)", numFmt: "#,##0" },
          { header: "Recommendation Reason" },
        ],
        rows: visibleRows.map((row) => [
          TIER_META[row.tier].label,
          row.asset.assetTag,
          row.asset.entityCode,
          row.asset.departmentCode,
          `${row.asset.brand} ${row.asset.productName}`,
          row.asset.entityName,
          row.asset.departmentName,
          row.asset.assignedUser ?? "Unassigned",
          Number(row.ageYears.toFixed(1)),
          row.asset.warrantyUntil,
          row.asset.status.label,
          row.estimatedReplacementIdr,
          row.reason,
        ]),
      },
    );
    toast.success(`Exported ${visibleRows.length} planned item(s) to XLSX`);
  }

  function confirmRetire() {
    if (!retireTarget) return;
    const tag = retireTarget.assetTag;
    retireAssetInStore(retireTarget.id);
    setRetireTarget(null);
    setPageIndex(0);
    toast.success(`Retired ${tag}`, {
      description: "Asset moved to Retired status and removed from refresh queue.",
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <ItamSectionHeader
        activeSection="replacements"
        title="Asset Replacements Planner"
        description="Forecast upcoming hardware refreshes and replacement spend from asset age, condition, and warranty coverage."
        actions={
          <>
            <ExportMenuButton
              label="Export Plan"
              onExportCsv={handleExportPlan}
              onExportXlsx={handleExportPlanXlsx}
            />
            <Button size="sm" asChild>
              <Link href={tenantHref("/assets/new")}>
                <RefreshCwIcon data-icon="inline-start" />
                Procure Replacement
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <ItamKpiCard
          tone="blush"
          label="Critical / End-of-Life"
          value={summary.criticalCount}
          hint={`>=${thresholdYears + 1}y or broken units`}
          icon={<FlameIcon className="size-4 text-(--status-rose-fg)" />}
        />
        <ItamKpiCard
          tone="peach"
          label="Due This Refresh Cycle"
          value={summary.dueCount}
          hint={`>=${thresholdYears}y or expired warranty`}
          icon={<AlertTriangleIcon className="size-4 text-(--status-amber-fg)" />}
        />
        <ItamKpiCard
          tone="lavender"
          label="Watchlist (Next 12m)"
          value={summary.upcomingCount}
          hint="Approaching policy horizon"
          icon={<CalendarClockIcon className="size-4 text-primary" />}
        />
        <ItamKpiCard
          tone="mint"
          label="Est. Refresh CapEx"
          value={formatIdr(summary.actionBudgetIdr)}
          monoValue
          hint="Critical + Due units (+8% buffer)"
          icon={<WalletIcon className="size-4 text-(--status-emerald-fg)" />}
        />
      </div>

      <Card className="min-w-0">
        <CardHeader className="flex flex-col items-stretch gap-4 border-b border-border pb-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 flex-col gap-0.5">
              <CardTitle>Refresh Policy &amp; Replacement Queue</CardTitle>
              <CardDescription>
                Tune lifecycle policy thresholds or queue successor hardware
                directly with cloned specs.
              </CardDescription>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-3 self-start rounded-lg border border-border bg-muted/40 px-3.5 py-2 text-xs lg:self-auto">
              <div className="flex items-center gap-2">
                <span className="font-medium text-foreground">
                  Refresh Threshold:
                </span>
                <Select
                  value={String(thresholdYears)}
                  onValueChange={(v) => {
                    setPageIndex(0);
                    setThresholdYears(Number(v));
                  }}
                >
                  <SelectTrigger className="h-7 w-24 bg-background text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="3">3 Years</SelectItem>
                      <SelectItem value="4">4 Years</SelectItem>
                      <SelectItem value="5">5 Years</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div
                className="hidden h-4 w-px bg-border sm:block"
                aria-hidden="true"
              />

              <label className="flex cursor-pointer items-center gap-2">
                <Switch
                  checked={includeBroken}
                  onCheckedChange={setIncludeBroken}
                />
                <span className="font-medium text-foreground">
                  Prioritize Broken Units
                </span>
              </label>
            </div>
          </div>

          <Separator />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Tabs
              value={tierFilter}
              onValueChange={(v) => {
                setPageIndex(0);
                setTierFilter(v as TierFilter);
              }}
            >
              <TabsList className="flex h-auto flex-wrap justify-start gap-1">
                <TabsTrigger value="all">All ({scopedByOrg.length})</TabsTrigger>
                <TabsTrigger value="critical">
                  Critical ({summary.criticalCount})
                </TabsTrigger>
                <TabsTrigger value="due">
                  Due Now ({summary.dueCount})
                </TabsTrigger>
                <TabsTrigger value="upcoming">
                  Upcoming ({summary.upcomingCount})
                </TabsTrigger>
                <TabsTrigger value="healthy">
                  Healthy (
                  {scopedByOrg.filter((r) => r.tier === "healthy").length})
                </TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="flex flex-wrap items-center gap-2">
              <div className="w-full sm:w-64">
                <InputGroup>
                  <InputGroupAddon align="inline-start">
                    <SearchIcon />
                  </InputGroupAddon>
                  <InputGroupInput
                    placeholder="Search tag, model, holder..."
                    value={search}
                    onChange={(event) => {
                      setPageIndex(0);
                      setSearch(event.target.value);
                    }}
                  />
                  {search ? (
                    <InputGroupAddon align="inline-end">
                      <InputGroupButton
                        size="icon-xs"
                        aria-label="Clear search"
                        onClick={() => {
                          setPageIndex(0);
                          setSearch("");
                        }}
                      >
                        <XIcon />
                      </InputGroupButton>
                    </InputGroupAddon>
                  ) : null}
                </InputGroup>
              </div>
              <Select
                value={entityFilter}
                onValueChange={(value) => {
                  setPageIndex(0);
                  setEntityFilter(value);
                }}
              >
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">All Entities</SelectItem>
                    <SelectItem value="DB">PT Daya Buana</SelectItem>
                    <SelectItem value="ABC">PT ABC</SelectItem>
                    <SelectItem value="DEF">PT DEF</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>

              <Select
                value={categoryFilter}
                onValueChange={(value) => {
                  setPageIndex(0);
                  setCategoryFilter(value);
                }}
              >
                <SelectTrigger className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="all">All Categories</SelectItem>
                    <SelectItem value="Notebook">Notebook</SelectItem>
                    <SelectItem value="Desktop">Desktop</SelectItem>
                    <SelectItem value="Printer">Printer</SelectItem>
                    <SelectItem value="Monitor">Monitor</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent className="px-0">
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead className="px-4">Asset &amp; Holder</TableHead>
                <TableHead className="px-4">Urgency</TableHead>
                <TableHead className="px-4">Age &amp; Warranty</TableHead>
                <TableHead className="px-4">Current Status</TableHead>
                <TableHead className="px-4 text-right">Est. Refresh</TableHead>
                <TableHead className="px-4 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pageRows.length ? (
                pageRows.map((row) => (
                  <TableRow key={row.asset.id}>
                    <TableCell className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={tenantHref(`/assets/${row.asset.id}`)}
                            className="font-mono text-xs font-semibold text-primary hover:underline tabular-nums"
                          >
                            {row.asset.assetTag}
                          </Link>
                          <CodeTagBadge
                            code={row.asset.entityCode}
                            copyable={false}
                          />
                        </div>
                        <span className="text-sm font-medium text-foreground">
                          {row.asset.brand} {row.asset.productName}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {row.asset.assignedUser
                            ? `${row.asset.assignedUser} · ${row.asset.departmentName}`
                            : `${row.asset.locationName} · ${row.asset.departmentName}`}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <Badge
                          variant="outline"
                          className={TIER_META[row.tier].className}
                        >
                          {TIER_META[row.tier].label}
                        </Badge>
                        <span className="max-w-56 text-xs text-muted-foreground">
                          {row.reason}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3">
                      <div className="flex flex-col items-start gap-1">
                        <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                          {row.ageYears.toFixed(1)} years old
                        </span>
                        <WarrantyBadge state={row.warrantyState} />
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3">
                      <AssetStatusBadge status={row.asset.status} />
                    </TableCell>

                    <TableCell className="px-4 py-3 text-right">
                      <div className="flex flex-col items-end gap-0.5">
                        <span className="font-mono text-xs font-semibold tabular-nums text-foreground">
                          {formatIdr(row.estimatedReplacementIdr)}
                        </span>
                        {row.maintenanceSpendIdr > 0 ? (
                          <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                            Maint: {formatIdr(row.maintenanceSpendIdr)}
                          </span>
                        ) : null}
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button size="xs" variant="outline" asChild>
                          <Link href={tenantHref(`/assets/new?clone=${row.asset.id}`)}>
                            <CopyPlusIcon data-icon="inline-start" />
                            Order Replacement
                          </Link>
                        </Button>
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() => setRetireTarget(row.asset)}
                          title="Retire / Dispose unit"
                        >
                          <ArchiveIcon data-icon="inline-start" />
                          Retire
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-32 text-center text-sm text-muted-foreground"
                  >
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <CheckCircle2Icon className="size-5 text-(--status-emerald-fg)" />
                      <span>
                        No assets match this replacement filter criteria.
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
        <ItamTablePagination
          count={visibleRows.length}
          pageIndex={pageIndex}
          pageSize={pageSize}
          onPageChange={setPageIndex}
        />
      </Card>

      <AlertDialog
        open={Boolean(retireTarget)}
        onOpenChange={(open) => {
          if (!open) setRetireTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Retire {retireTarget?.assetTag} from active fleet?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This marks {retireTarget?.brand} {retireTarget?.productName} as{" "}
              <strong>Retired (Disposed)</strong>, clears any active holder
              assignment, and logs an immutable retirement event in the audit
              trail.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmRetire}>
              Confirm Retirement
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
