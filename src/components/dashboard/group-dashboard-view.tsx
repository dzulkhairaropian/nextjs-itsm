"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowUpRightIcon,
  FileCheck2Icon,
  LaptopIcon,
  LifeBuoyIcon,
  PlusIcon,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { useCan } from "@/components/ability-context";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TENANT_ENTITIES } from "@/lib/design-system";
import { formatIdr } from "@/modules/itam/mock-assets";
import {
  ActionRequiredRadar,
  ItamFocusTabContent,
  ItsmFocusTabContent,
  UnifiedKpiStrip,
} from "./dashboard-sections";
import { WorkspaceOperationsQueueCard } from "./fleet-tables";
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

type GroupFocusTab = "overview" | "itam" | "itsm";

export function GroupDashboardView({ userEmail }: { userEmail: string }) {
  const [focusTab, setFocusTab] = useState<GroupFocusTab>("overview");
  const canReadAssets = useCan("assets:read");
  const canReadTickets = useCan("tickets:read");
  const metrics = useLiveDashboardMetrics("GRPA");

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                Group Executive Command Center
              </h1>
              <EntityBadge companyCode="GRPA" />
            </div>
            <p className="text-sm text-muted-foreground">
              Consolidated live holding rollup across {TENANT_ENTITIES.length}{" "}
              subsidiaries for {userEmail}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" asChild>
              <Link href="/c/DB/tickets">
                <LifeBuoyIcon data-icon="inline-start" />
                Service Desk
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/c/DB/bast">
                <FileCheck2Icon data-icon="inline-start" />
                Handover Notes
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/c/DB/assets">
                <LaptopIcon data-icon="inline-start" />
                PT DB Registry
              </Link>
            </Button>
            <Button asChild>
              <Link href="/c/DB/assets/new">
                <PlusIcon data-icon="inline-start" />
                Register Asset
              </Link>
            </Button>
          </div>
        </div>

        <Separator />

        <UnifiedKpiStrip metrics={metrics} />
      </section>

      <ActionRequiredRadar metrics={metrics} />

      <Tabs
        value={focusTab}
        onValueChange={(v) => setFocusTab(v as GroupFocusTab)}
        className="flex flex-col gap-6"
      >
        <TabsList className="flex h-auto w-fit flex-wrap justify-start gap-1">
          <TabsTrigger value="overview">
            Holding &amp; Subsidiaries Overview
          </TabsTrigger>
          {canReadAssets ? (
            <TabsTrigger value="itam">
              Holding Assets &amp; Inventory ({metrics.assets.length})
            </TabsTrigger>
          ) : null}
          {canReadTickets ? (
            <TabsTrigger value="itsm">
              Holding Service Desk &amp; Handovers ({metrics.openTickets.length})
            </TabsTrigger>
          ) : null}
        </TabsList>

        <TabsContent value="overview" className="flex flex-col gap-6">
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>Fleet Distribution by Subsidiary</CardTitle>
              <CardDescription>
                Live asset readiness and service attention across Group A
                entities (CapEx {formatIdr(metrics.totalCapexIdr)})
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

          <div className="grid gap-4 md:grid-cols-3">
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
                        {row.pendingBasts} pend
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Seats</p>
                      <p className="font-mono font-semibold tabular-nums">
                        {row.usedSeats}/{row.totalSeats}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">SKUs</p>
                      <p className="font-mono font-semibold tabular-nums">
                        {row.consumableSkus}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Low Stock</p>
                      <p className="font-mono font-semibold tabular-nums">
                        {row.lowStockCount}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Parts</p>
                      <p className="font-mono font-semibold tabular-nums">
                        {row.componentPools}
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

          <div className="grid gap-6 lg:grid-cols-12">
            <WorkspaceOperationsQueueCard scopeCode="GRPA" />
            <Card className="min-w-0 lg:col-span-5">
              <CardHeader>
                <CardTitle>Cross-Company Shortcuts</CardTitle>
                <CardDescription>
                  Jump straight to holding governance, transfers, and renewals
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                <Button variant="outline" className="justify-between" asChild>
                  <Link href="/c/DB/assets/transfers">
                    <span>Inter-Company Asset Transfers</span>
                    <ArrowUpRightIcon data-icon="inline-end" />
                  </Link>
                </Button>
                <Button variant="outline" className="justify-between" asChild>
                  <Link href="/c/DB/licenses/expiring">
                    <span>License Renewals &amp; Expirations</span>
                    <ArrowUpRightIcon data-icon="inline-end" />
                  </Link>
                </Button>
                <Button variant="outline" className="justify-between" asChild>
                  <Link href="/c/DB/stock-counts">
                    <span>Group Stock Opname Ledger</span>
                    <ArrowUpRightIcon data-icon="inline-end" />
                  </Link>
                </Button>
                <Button variant="outline" className="justify-between" asChild>
                  <Link href="/c/DB/master">
                    <span>Holding Organization &amp; IAM Matrix</span>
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
