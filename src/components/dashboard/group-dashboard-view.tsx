"use client";

import Link from "next/link";
import {
  ArrowUpRightIcon,
  KeyRoundIcon,
  LaptopIcon,
  LayersIcon,
  PackageIcon,
  PlusIcon,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { KpiMetricCard } from "@/components/ds/module-section-header";
import { EntityBadge, ToneBadge } from "@/components/ds/tone-badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Separator } from "@/components/ui/separator";
import { useTenantScope } from "@/components/tenant-context";
import { formatIdr } from "@/modules/itam/mock-assets";
import { WorkspaceOperationsQueueCard } from "./fleet-tables";
import { DashboardModuleHeader } from "./module-dashboards";
import { useLiveDashboardMetrics } from "./use-live-dashboard-metrics";

const SUBSIDIARY_CHART_CONFIG = {
  deployed: {
    label: "Deployed",
    color: "var(--chart-1)",
  },
  ready: {
    label: "Ready to Deploy",
    color: "var(--chart-2)",
  },
  attention: {
    label: "Repair / Attention",
    color: "var(--chart-3)",
  },
} satisfies ChartConfig;

export function GroupDashboardView({ userEmail }: { userEmail: string }) {
  const tenant = useTenantScope();
  const metrics = useLiveDashboardMetrics("GRPA");

  return (
    <div className="flex flex-col gap-5">
      <DashboardModuleHeader
        title="Group Executive Consolidated Dashboard"
        description={`Live holding rollup across ${tenant.scopeOptions.length} subsidiaries for ${userEmail}`}
        activeModule="overview"
        primaryAction={
          <>
            <Button variant="outline" size="sm" asChild>
              <Link href="/c/DB/assets">
                <LaptopIcon data-icon="inline-start" />
                PT DB Registry
              </Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/c/DB/assets/new">
                <PlusIcon data-icon="inline-start" />
                Register Asset
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiMetricCard
          tone="lavender"
          label="Total Holding Assets"
          value={metrics.assets.length}
          hint={`Across ${tenant.scopeOptions.length} active subsidiaries`}
          icon={<LaptopIcon className="size-4 text-primary" />}
        />
        <KpiMetricCard
          tone="mint"
          label="Group Asset CapEx"
          value={formatIdr(metrics.totalCapexIdr)}
          monoValue
          hint="Combined acquisition valuation"
          icon={<LayersIcon className="size-4 text-(--status-emerald-fg)" />}
        />
        <KpiMetricCard
          tone="peach"
          label="License Seats Allocated"
          value={`${metrics.usedSeats}/${metrics.totalSeats}`}
          monoValue
          hint={`${metrics.licenses.length} software pools tracked`}
          icon={<KeyRoundIcon className="size-4 text-(--status-amber-fg)" />}
        />
        <KpiMetricCard
          tone="blush"
          label="Refresh & Stock Alerts"
          value={metrics.agingAssets.length + metrics.lowStockConsumables.length}
          hint={`${metrics.agingAssets.length} aged (4y+) · ${metrics.lowStockConsumables.length} low SKUs`}
          icon={<PackageIcon className="size-4 text-(--status-rose-fg)" />}
        />
      </div>

      <Card className="min-w-0">
        <CardHeader>
          <CardTitle>Fleet Distribution by Subsidiary</CardTitle>
          <CardDescription>
            Live asset readiness and service attention across Group A entities
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ChartContainer
            config={SUBSIDIARY_CHART_CONFIG}
            className="h-[260px] w-full"
          >
            <BarChart
              data={metrics.companyRollups}
              margin={{ left: 0, right: 8, top: 8 }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="code"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
              />
              <YAxis tickLine={false} axisLine={false} width={32} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar
                dataKey="deployed"
                fill="var(--color-deployed)"
                radius={[6, 6, 0, 0]}
              />
              <Bar
                dataKey="ready"
                fill="var(--color-ready)"
                radius={[6, 6, 0, 0]}
              />
              <Bar
                dataKey="attention"
                fill="var(--color-attention)"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <div className="grid gap-3.5 md:grid-cols-3">
        {metrics.companyRollups.map((row) => (
          <Card key={row.code} className="flex flex-col justify-between">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <EntityBadge companyCode={row.code} showName />
                <ToneBadge
                  label={`${row.utilizationPct}% used`}
                  tone={row.utilizationPct >= 60 ? "emerald" : "amber"}
                />
              </div>
              <CardTitle className="pt-2 font-mono text-2xl font-bold tabular-nums">
                {row.totalAssets} Assets
              </CardTitle>
              <CardDescription className="font-mono text-xs tabular-nums">
                CapEx {formatIdr(row.assetCapexIdr)}
              </CardDescription>
            </CardHeader>

            <CardContent className="flex flex-col gap-3">
              <div className="grid grid-cols-3 gap-2 rounded-xl bg-secondary p-2.5 text-center text-xs">
                <div>
                  <p className="text-muted-foreground">Tickets</p>
                  <p className="font-mono font-semibold tabular-nums">
                    {row.openTickets} open
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Handovers</p>
                  <p className="font-mono font-semibold tabular-nums">
                    {row.pendinghandovers} pend
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Seats</p>
                  <p className="font-mono font-semibold tabular-nums">
                    {row.usedSeats}/{row.totalSeats}
                  </p>
                </div>
              </div>

              <Separator />

              <div className="flex items-center justify-between gap-2">
                <Button variant="ghost" size="xs" asChild>
                  <Link href={`/c/${row.code}/assets`}>Registry</Link>
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/c/${row.code}/dashboard`}>
                    Open {row.code}
                    <ArrowUpRightIcon data-icon="inline-end" />
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <WorkspaceOperationsQueueCard scopeCode="GRPA" />
        <Card className="min-w-0 lg:col-span-5">
          <CardHeader>
            <CardTitle>Per-Module Dashboards</CardTitle>
            <CardDescription>
              Open focused Group dashboards by operational domain
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Button variant="outline" className="justify-between" asChild>
              <Link href="/g/dashboard/assets">
                <span>IT Assets Dashboard</span>
                <ArrowUpRightIcon data-icon="inline-end" />
              </Link>
            </Button>
            <Button variant="outline" className="justify-between" asChild>
              <Link href="/g/dashboard/inventory">
                <span>Consumables, Parts &amp; Opname</span>
                <ArrowUpRightIcon data-icon="inline-end" />
              </Link>
            </Button>
            <Button variant="outline" className="justify-between" asChild>
              <Link href="/g/dashboard/licenses">
                <span>Licenses &amp; Seats Dashboard</span>
                <ArrowUpRightIcon data-icon="inline-end" />
              </Link>
            </Button>
            <Button variant="outline" className="justify-between" asChild>
              <Link href="/g/dashboard/service-desk">
                <span>Service Desk &amp; Handovers</span>
                <ArrowUpRightIcon data-icon="inline-end" />
              </Link>
            </Button>
            <Button variant="outline" className="justify-between" asChild>
              <Link href="/portal">
                <span>Employee Self-Service Portal</span>
                <ArrowUpRightIcon data-icon="inline-end" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
