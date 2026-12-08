"use client";

import { useMemo } from "react";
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
import { TENANT_ENTITIES } from "@/lib/design-system";
import { useComponents } from "@/modules/components/component-store";
import { useConsumables } from "@/modules/consumables/consumable-store";
import { useAssets } from "@/modules/itam/asset-store";
import { formatIdr, getAssetAgeYears } from "@/modules/itam/mock-assets";
import { useLicenses } from "@/modules/licenses/license-store";
import { getAllocatedSeatsCount } from "@/modules/licenses/mock-licenses";
import { WorkspaceOperationsQueueCard } from "./fleet-tables";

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
  const assets = useAssets();
  const consumables = useConsumables();
  const components = useComponents();
  const licenses = useLicenses();

  const companyRollups = useMemo(() => {
    return TENANT_ENTITIES.map((entity) => {
      const entityAssets = assets.filter((a) => a.entityCode === entity.code);
      const deployed = entityAssets.filter((a) => a.status.isDeployed).length;
      const ready = entityAssets.filter((a) => a.status.isDeployable).length;
      const attention = entityAssets.filter(
        (a) => a.status.isInRepair || a.status.isBroken,
      ).length;
      const assetCapexIdr = entityAssets.reduce(
        (sum, a) => sum + a.purchaseCostIdr,
        0,
      );
      const agingCount = entityAssets.filter(
        (a) => getAssetAgeYears(a.purchaseDate) >= 4 && !a.status.isTerminal,
      ).length;

      const entityConsumables = consumables.filter(
        (c) => c.entityCode === entity.code,
      );
      const lowStockCount = entityConsumables.filter(
        (c) => c.qtyAvailable <= c.minAmt,
      ).length;

      const entityComponents = components.filter(
        (c) => c.entityCode === entity.code,
      );
      const entityLicenses = licenses.filter(
        (l) => l.entityCode === entity.code,
      );
      const totalSeats = entityLicenses.reduce((s, l) => s + l.totalSeats, 0);
      const usedSeats = entityLicenses.reduce(
        (s, l) => s + getAllocatedSeatsCount(l),
        0,
      );
      const utilizationPct =
        entityAssets.length > 0
          ? Math.round((deployed / entityAssets.length) * 100)
          : 0;

      return {
        entity,
        code: entity.code,
        name: entity.name,
        totalAssets: entityAssets.length,
        deployed,
        ready,
        attention,
        agingCount,
        assetCapexIdr,
        lowStockCount,
        consumableSkus: entityConsumables.length,
        componentPools: entityComponents.length,
        licensePools: entityLicenses.length,
        totalSeats,
        usedSeats,
        utilizationPct,
      };
    });
  }, [assets, components, consumables, licenses]);

  const totals = useMemo(() => {
    const totalAssets = companyRollups.reduce((s, r) => s + r.totalAssets, 0);
    const totalCapex = companyRollups.reduce((s, r) => s + r.assetCapexIdr, 0);
    const totalSeats = companyRollups.reduce((s, r) => s + r.totalSeats, 0);
    const usedSeats = companyRollups.reduce((s, r) => s + r.usedSeats, 0);
    const totalLowStock = companyRollups.reduce(
      (s, r) => s + r.lowStockCount,
      0,
    );
    const totalAging = companyRollups.reduce((s, r) => s + r.agingCount, 0);
    return {
      totalAssets,
      totalCapex,
      totalSeats,
      usedSeats,
      totalLowStock,
      totalAging,
    };
  }, [companyRollups]);

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-border bg-card p-6">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Group Executive Consolidated Dashboard
            </h1>
            <EntityBadge companyCode="GRPA" />
          </div>
          <p className="text-sm text-muted-foreground">
            Live holding rollup across {TENANT_ENTITIES.length} subsidiaries for{" "}
            {userEmail}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiMetricCard
          tone="lavender"
          label="Total Holding Assets"
          value={totals.totalAssets}
          hint={`Across ${TENANT_ENTITIES.length} active subsidiaries`}
          icon={<LaptopIcon className="size-4 text-primary" />}
        />
        <KpiMetricCard
          tone="mint"
          label="Group Asset CapEx"
          value={formatIdr(totals.totalCapex)}
          monoValue
          hint="Combined acquisition valuation"
          icon={<LayersIcon className="size-4 text-(--status-emerald-fg)" />}
        />
        <KpiMetricCard
          tone="peach"
          label="License Seats Allocated"
          value={`${totals.usedSeats}/${totals.totalSeats}`}
          monoValue
          hint={`${licenses.length} software pools tracked`}
          icon={<KeyRoundIcon className="size-4 text-(--status-amber-fg)" />}
        />
        <KpiMetricCard
          tone="blush"
          label="Refresh & Stock Alerts"
          value={totals.totalAging + totals.totalLowStock}
          hint={`${totals.totalAging} aged (4y+) · ${totals.totalLowStock} low SKUs`}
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
              data={companyRollups}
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
        {companyRollups.map((row) => (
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
        <WorkspaceOperationsQueueCard />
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
    </div>
  );
}
