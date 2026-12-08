"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRightIcon,
  FileCheck2Icon,
  KeyRoundIcon,
  LayersIcon,
  LifeBuoyIcon,
  PackageIcon,
  PlusIcon,
} from "lucide-react";

import { useCan } from "@/components/ability-context";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getTenantEntity } from "@/lib/design-system";
import { buildSwitchScopeHref } from "@/lib/tenant-routes";
import {
  ActionRequiredRadar,
  ItamFocusTabContent,
  ItsmFocusTabContent,
  UnifiedKpiStrip,
} from "./dashboard-sections";
import {
  AssetHealthOverviewCard,
  WorkspaceThroughputCard,
} from "./fleet-charts";
import { WorkspaceOperationsQueueCard } from "./fleet-tables";
import {
  type DashboardScopeCode,
  useLiveDashboardMetrics,
} from "./use-live-dashboard-metrics";

type FocusTab = "all" | "itam" | "itsm";

export function DashboardOverview({ userEmail }: { userEmail: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const [focusTab, setFocusTab] = useState<FocusTab>("all");

  const canWriteAssets = useCan("assets:write");
  const canReadAssets = useCan("assets:read");
  const canReadTickets = useCan("tickets:read");
  const canWriteTickets = useCan("tickets:write");
  const canIssueBast = useCan("bast:issue");

  const scope = (
    tenant.isGroupMode ? "GRPA" : tenant.companyCode ?? "DB"
  ) as DashboardScopeCode;
  const entityName =
    scope === "GRPA" ? "All Group A Entities" : getTenantEntity(scope).name;
  const metrics = useLiveDashboardMetrics(scope);

  const assetHealthSummary = {
    deployed: metrics.deployedAssets,
    ready: metrics.readyAssets,
    service: metrics.repairAssets,
    attention: metrics.brokenOrRetiredAssets,
    allocationPercent: metrics.utilizationPct,
    departmentBreakdown: metrics.departmentBreakdown,
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Operations Command Center
            </h1>
            <p className="text-sm text-muted-foreground">
              Unified live workspace for {entityName} · signed in as {userEmail}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={scope}
              onValueChange={(value) =>
                router.push(buildSwitchScopeHref(pathname, value))
              }
            >
              <SelectTrigger
                className="w-[215px]"
                aria-label="Filter entity scope"
              >
                <SelectValue placeholder="Select entity" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="GRPA">All Group A (GRPA)</SelectItem>
                  <SelectItem value="DB">PT Daya Buana (DB)</SelectItem>
                  <SelectItem value="ABC">PT ABC (ABC)</SelectItem>
                  <SelectItem value="DEF">PT DEF (DEF)</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>

            {canWriteTickets ? (
              <Button variant="outline" asChild>
                <Link href={tenantHref("/tickets/new")}>
                  <LifeBuoyIcon data-icon="inline-start" />
                  New Ticket
                </Link>
              </Button>
            ) : null}

            {canIssueBast ? (
              <Button variant="outline" asChild>
                <Link href={tenantHref("/bast/new")}>
                  <FileCheck2Icon data-icon="inline-start" />
                  New Handover
                </Link>
              </Button>
            ) : null}

            {canWriteAssets ? (
              <Button asChild>
                <Link href={tenantHref("/assets/new")}>
                  <PlusIcon data-icon="inline-start" />
                  Register Asset
                </Link>
              </Button>
            ) : null}
          </div>
        </div>

        <Separator />

        <UnifiedKpiStrip metrics={metrics} />
      </section>

      <ActionRequiredRadar metrics={metrics} />

      <Tabs
        value={focusTab}
        onValueChange={(v) => setFocusTab(v as FocusTab)}
        className="flex flex-col gap-6"
      >
        <TabsList className="flex h-auto w-fit flex-wrap justify-start gap-1">
          <TabsTrigger value="all">All Operations Overview</TabsTrigger>
          {canReadAssets ? (
            <TabsTrigger value="itam">
              Assets &amp; Inventory ({metrics.assets.length})
            </TabsTrigger>
          ) : null}
          {canReadTickets ? (
            <TabsTrigger value="itsm">
              Service Desk &amp; Handovers ({metrics.openTickets.length})
            </TabsTrigger>
          ) : null}
        </TabsList>

        <TabsContent value="all" className="flex flex-col gap-6">
          <div className="grid gap-6 lg:grid-cols-12">
            <WorkspaceThroughputCard />
            <AssetHealthOverviewCard summary={assetHealthSummary} />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            <WorkspaceOperationsQueueCard scopeCode={scope} />

            <Card className="min-w-0 lg:col-span-5">
              <CardHeader>
                <CardTitle>Inventory Radar &amp; Quick Workflows</CardTitle>
                <CardDescription>
                  Live stock thresholds, renewals, refresh alerts, and shortcuts
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3.5">
                <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-(--pastel-peach) p-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <PackageIcon className="size-4 shrink-0 text-(--status-amber-fg)" />
                    <div className="flex min-w-0 flex-col">
                      <span className="text-xs font-semibold text-foreground">
                        Low Stock Consumables &amp; Parts
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {metrics.lowStockConsumables.length} SKUs ·{" "}
                        {metrics.lowStockComponents.length} component pools below min
                      </span>
                    </div>
                  </div>
                  <Badge variant="outline" className="font-mono tabular-nums">
                    {metrics.totalConsumableUnits} units
                  </Badge>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-(--pastel-sky) p-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <KeyRoundIcon className="size-4 shrink-0 text-(--status-sky-fg)" />
                    <div className="flex min-w-0 flex-col">
                      <span className="text-xs font-semibold text-foreground">
                        License Seat Capacity
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        {metrics.usedSeats} allocated of {metrics.totalSeats} seats
                      </span>
                    </div>
                  </div>
                  <Badge variant="outline" className="font-mono tabular-nums">
                    {metrics.expiringLicenses.length} expiring
                  </Badge>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-(--pastel-lavender) p-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <LayersIcon className="size-4 shrink-0 text-(--status-purple-fg)" />
                    <div className="flex min-w-0 flex-col">
                      <span className="text-xs font-semibold text-foreground">
                        Hardware Refresh Candidates
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        Assets past 4-year lifecycle threshold
                      </span>
                    </div>
                  </div>
                  <Badge variant="outline" className="font-mono tabular-nums">
                    {metrics.agingAssets.length} units
                  </Badge>
                </div>

                <Separator />

                <div className="flex flex-col gap-2">
                  <Button variant="outline" className="justify-between" asChild>
                    <Link href={tenantHref("/assets")}>
                      <span>Open Asset Registry &amp; Custody</span>
                      <ArrowRightIcon data-icon="inline-end" />
                    </Link>
                  </Button>
                  <Button variant="outline" className="justify-between" asChild>
                    <Link href={tenantHref("/tickets")}>
                      <span>Open Service Desk &amp; SLA Queue</span>
                      <ArrowRightIcon data-icon="inline-end" />
                    </Link>
                  </Button>
                  <Button variant="outline" className="justify-between" asChild>
                    <Link href={tenantHref("/stock-counts")}>
                      <span>Open Stock Opname Sessions</span>
                      <ArrowRightIcon data-icon="inline-end" />
                    </Link>
                  </Button>
                  <Button variant="outline" className="justify-between" asChild>
                    <Link href="/portal">
                      <span>Switch to Employee Portal Preview</span>
                      <ArrowRightIcon data-icon="inline-end" />
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {canReadAssets ? (
          <TabsContent value="itam">
            <ItamFocusTabContent metrics={metrics} />
          </TabsContent>
        ) : null}

        {canReadTickets ? (
          <TabsContent value="itsm">
            <ItsmFocusTabContent metrics={metrics} />
          </TabsContent>
        ) : null}
      </Tabs>
    </div>
  );
}
