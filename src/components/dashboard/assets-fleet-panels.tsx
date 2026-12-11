"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Label,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";

import { useTenantHref } from "@/components/tenant-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { ComponentRecord } from "@/modules/components/mock-components";
import type { ConsumableRecord } from "@/modules/consumables/mock-consumables";
import { formatIdr, type AssetRecord } from "@/modules/itam/mock-assets";

import { cn } from "@/lib/utils";

const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

const STATUS_COLOR: Record<string, string> = {
  DEPLOYED: "var(--chart-1)",
  RTD: "var(--chart-2)",
  REPAIR: "var(--chart-4)",
  LOANER: "var(--chart-5)",
  BROKEN: "var(--chart-3)",
  DISPOSED: "var(--status-stone-fg)",
  FOR_SALE: "var(--chart-5)",
  DRAFT: "var(--status-stone-fg)",
};

function EmptyChartState({ message }: { message: string }) {
  return (
    <div className="flex h-[220px] items-center justify-center rounded-lg border border-dashed border-border text-center text-xs text-muted-foreground">
      {message}
    </div>
  );
}

export function AssetFleetHeroCard({
  totalAssets,
  totalBookValueIdr,
  deployed,
  ready,
  service,
  attention,
  deploymentRate,
  className,
}: {
  totalAssets: number;
  totalBookValueIdr: number;
  deployed: number;
  ready: number;
  service: number;
  attention: number;
  deploymentRate: number;
  className?: string;
}) {
  const tenantHref = useTenantHref();
  const total = Math.max(totalAssets, 1);

  const segments = [
    { key: "deployed", label: "Deployed", count: deployed, color: "var(--chart-1)" },
    { key: "ready", label: "Ready", count: ready, color: "var(--chart-2)" },
    { key: "service", label: "Service", count: service, color: "var(--chart-4)" },
    { key: "attention", label: "Broken", count: attention, color: "var(--chart-3)" },
  ];

  return (
    <Card className={cn("min-w-0 justify-between", className)}>
      <CardHeader>
        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium text-muted-foreground">
            Hardware Fleet
          </span>
          <CardTitle className="text-base">
            Fleet Inventory &amp; Deployment
          </CardTitle>
        </div>
        {totalBookValueIdr > 0 ? (
          <CardAction>
            <Badge variant="outline" className="font-mono tabular-nums">
              Book Value: {formatIdr(totalBookValueIdr)}
            </Badge>
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-end gap-2">
          <span className="font-mono text-4xl font-bold tracking-tight tabular-nums text-foreground">
            {totalAssets.toLocaleString("id-ID")}
          </span>
          <span className="pb-1 text-xs text-muted-foreground">
            total units cataloged
          </span>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-muted-foreground">
              Deployment Ratio
            </span>
            <span className="font-mono font-semibold tabular-nums text-foreground">
              {deploymentRate}% Allocated
            </span>
          </div>
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
            {totalAssets === 0 ? null : (
              segments.map((seg) =>
                seg.count > 0 ? (
                  <div
                    key={seg.key}
                    className="h-full"
                    style={{
                      width: `${(seg.count / total) * 100}%`,
                      backgroundColor: seg.color,
                    }}
                    title={`${seg.label}: ${seg.count}`}
                  />
                ) : null,
              )
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {segments.map((seg) => (
            <Link
              key={seg.key}
              href={tenantHref("/assets")}
              className="flex items-center gap-2 rounded-lg border border-border px-2.5 py-2 transition-colors hover:bg-secondary/60"
            >
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: seg.color }}
              />
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-[11px] text-muted-foreground">
                  {seg.label}
                </span>
                <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
                  {seg.count}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export interface StatusSlice {
  code: string;
  label: string;
  count: number;
}

export function AssetStatusDonutCard({
  assets,
}: {
  assets: AssetRecord[];
}) {
  const [category, setCategory] = useState("all");
  const categories = useMemo(
    () => Array.from(new Set(assets.map((a) => a.category))).sort(),
    [assets],
  );

  const slices = useMemo<StatusSlice[]>(() => {
    const filtered =
      category === "all"
        ? assets
        : assets.filter((a) => a.category === category);
    const map = new Map<string, StatusSlice>();
    for (const asset of filtered) {
      const existing = map.get(asset.status.code);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(asset.status.code, {
          code: asset.status.code,
          label: asset.status.label,
          count: 1,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [assets, category]);

  const total = slices.reduce((sum, s) => sum + s.count, 0);
  const config: ChartConfig = Object.fromEntries(
    slices.map((s) => [
      s.code,
      { label: s.label, color: STATUS_COLOR[s.code] ?? "var(--chart-1)" },
    ]),
  );

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle className="text-base">Status Breakdown</CardTitle>
        <CardDescription>Availability ratio</CardDescription>
        <CardAction>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger size="sm" className="w-[140px]" aria-label="Category">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent>
        {slices.length === 0 ? (
          <EmptyChartState message="No asset status data available" />
        ) : (
          <>
            <ChartContainer
              config={config}
              className="mx-auto h-[190px] w-full max-w-[220px]"
            >
              <PieChart>
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent nameKey="code" hideLabel />}
                />
                <Pie
                  data={slices}
                  dataKey="count"
                  nameKey="code"
                  innerRadius={54}
                  outerRadius={80}
                  strokeWidth={2}
                  isAnimationActive={false}
                >
                  {slices.map((entry) => (
                    <Cell
                      key={entry.code}
                      fill={STATUS_COLOR[entry.code] ?? "var(--chart-1)"}
                    />
                  ))}
                  <Label
                    content={({ viewBox }) => {
                      if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                        return (
                          <text
                            x={viewBox.cx}
                            y={viewBox.cy}
                            textAnchor="middle"
                            dominantBaseline="middle"
                          >
                            <tspan
                              x={viewBox.cx}
                              y={viewBox.cy}
                              className="fill-foreground text-xl font-bold tabular-nums"
                            >
                              {total}
                            </tspan>
                            <tspan
                              x={viewBox.cx}
                              y={(viewBox.cy ?? 0) + 18}
                              className="fill-muted-foreground text-xs"
                            >
                              Units
                            </tspan>
                          </text>
                        );
                      }
                      return null;
                    }}
                  />
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5">
              {slices.map((slice) => (
                <span
                  key={slice.code}
                  className="flex items-center gap-1.5 text-xs text-muted-foreground"
                >
                  <span
                    className="size-2.5 rounded-full"
                    style={{
                      backgroundColor: STATUS_COLOR[slice.code] ?? "var(--chart-1)",
                    }}
                  />
                  {slice.label} ({slice.count})
                </span>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function DepartmentDonutCard({
  departmentBreakdown,
}: {
  departmentBreakdown: Array<{ department: string; units: number }>;
}) {
  const tenantHref = useTenantHref();
  const top = departmentBreakdown.slice(0, 5);
  const config: ChartConfig = Object.fromEntries(
    top.map((d, i) => [d.department, { label: d.department, color: CHART_COLORS[i % CHART_COLORS.length] }]),
  );
  const total = departmentBreakdown.reduce((sum, d) => sum + d.units, 0);

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle className="text-base">Assets by Department</CardTitle>
        <CardDescription>Top allocated departments</CardDescription>
        <CardAction>
          <Button variant="ghost" size="sm" asChild>
            <Link href={tenantHref("/master")}>View All</Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {top.length === 0 ? (
          <EmptyChartState message="No department asset data available" />
        ) : (
          <>
            <ChartContainer
              config={config}
              className="mx-auto h-[190px] w-full max-w-[220px]"
            >
              <PieChart>
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent nameKey="department" hideLabel />}
                />
                <Pie
                  data={top}
                  dataKey="units"
                  nameKey="department"
                  innerRadius={54}
                  outerRadius={80}
                  strokeWidth={2}
                  isAnimationActive={false}
                >
                  {top.map((entry, i) => (
                    <Cell
                      key={entry.department}
                      fill={CHART_COLORS[i % CHART_COLORS.length]}
                    />
                  ))}
                  <Label
                    content={({ viewBox }) => {
                      if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                        return (
                          <text
                            x={viewBox.cx}
                            y={viewBox.cy}
                            textAnchor="middle"
                            dominantBaseline="middle"
                          >
                            <tspan
                              x={viewBox.cx}
                              y={viewBox.cy}
                              className="fill-foreground text-xl font-bold tabular-nums"
                            >
                              {total}
                            </tspan>
                            <tspan
                              x={viewBox.cx}
                              y={(viewBox.cy ?? 0) + 18}
                              className="fill-muted-foreground text-xs"
                            >
                              Units
                            </tspan>
                          </text>
                        );
                      }
                      return null;
                    }}
                  />
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className="mt-2 flex flex-col gap-1.5">
              {top.map((dept, i) => (
                <div
                  key={dept.department}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
                    <span
                      className="size-2.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: CHART_COLORS[i % CHART_COLORS.length],
                      }}
                    />
                    <span className="truncate">{dept.department}</span>
                  </span>
                  <span className="font-mono font-medium tabular-nums text-foreground">
                    {dept.units}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function ComponentAllocationDonutCard({
  readyUnits,
  installedUnits,
}: {
  readyUnits: number;
  installedUnits: number;
}) {
  const tenantHref = useTenantHref();
  const slices = [
    { key: "ready", label: "Ready in Stock", count: readyUnits, fill: "var(--chart-2)" },
    {
      key: "installed",
      label: "Installed on Asset",
      count: installedUnits,
      fill: "var(--chart-1)",
    },
  ];
  const total = readyUnits + installedUnits;
  const config: ChartConfig = {
    ready: { label: "Ready in Stock", color: "var(--chart-2)" },
    installed: { label: "Installed on Asset", color: "var(--chart-1)" },
  };

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle className="text-base">Components Allocation</CardTitle>
        <CardDescription>Stock &amp; installation status ratio</CardDescription>
        <CardAction>
          <Button variant="ghost" size="sm" asChild>
            <Link href={tenantHref("/components")}>View All</Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <EmptyChartState message="No component unit data available" />
        ) : (
          <>
            <ChartContainer
              config={config}
              className="mx-auto h-[190px] w-full max-w-[220px]"
            >
              <PieChart>
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent nameKey="key" hideLabel />}
                />
                <Pie
                  data={slices}
                  dataKey="count"
                  nameKey="key"
                  innerRadius={54}
                  outerRadius={80}
                  strokeWidth={2}
                  isAnimationActive={false}
                >
                  {slices.map((entry) => (
                    <Cell key={entry.key} fill={entry.fill} />
                  ))}
                  <Label
                    content={({ viewBox }) => {
                      if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                        return (
                          <text
                            x={viewBox.cx}
                            y={viewBox.cy}
                            textAnchor="middle"
                            dominantBaseline="middle"
                          >
                            <tspan
                              x={viewBox.cx}
                              y={viewBox.cy}
                              className="fill-foreground text-xl font-bold tabular-nums"
                            >
                              {total}
                            </tspan>
                            <tspan
                              x={viewBox.cx}
                              y={(viewBox.cy ?? 0) + 18}
                              className="fill-muted-foreground text-xs"
                            >
                              Units
                            </tspan>
                          </text>
                        );
                      }
                      return null;
                    }}
                  />
                </Pie>
              </PieChart>
            </ChartContainer>
            <div className="mt-2 flex flex-col gap-1.5">
              {slices.map((slice) => (
                <div
                  key={slice.key}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <span
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: slice.fill }}
                    />
                    {slice.label}
                  </span>
                  <span className="font-mono font-medium tabular-nums text-foreground">
                    {slice.count}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function LifecycleAgeBarCard({
  ageBuckets,
}: {
  ageBuckets: Array<{ bracket: string; units: number }>;
}) {
  const config: ChartConfig = {
    units: { label: "Units", color: "var(--chart-1)" },
  };
  const hasData = ageBuckets.some((b) => b.units > 0);

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle className="text-base">Hardware Lifecycle &amp; Age</CardTitle>
        <CardDescription>Inventory unit count by age bracket</CardDescription>
      </CardHeader>
      <CardContent>
        {!hasData ? (
          <EmptyChartState message="No lifecycle data available" />
        ) : (
          <ChartContainer config={config} className="h-[240px] w-full">
            <BarChart accessibilityLayer data={ageBuckets}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="bracket"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                tick={{ fontSize: 11 }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={28}
                allowDecimals={false}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar
                dataKey="units"
                fill="var(--color-units)"
                radius={[6, 6, 0, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}

export function TopVendorsBarCard({
  vendorBreakdown,
}: {
  vendorBreakdown: Array<{ vendor: string; units: number }>;
}) {
  const top = vendorBreakdown.slice(0, 5);
  const config: ChartConfig = {
    units: { label: "Units", color: "var(--chart-5)" },
  };

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle className="text-base">Top Hardware Vendors</CardTitle>
        <CardDescription>Inventory volume by brand / vendor</CardDescription>
      </CardHeader>
      <CardContent>
        {top.length === 0 ? (
          <EmptyChartState message="No vendor volume data available" />
        ) : (
          <ChartContainer config={config} className="h-[240px] w-full">
            <BarChart
              accessibilityLayer
              data={top}
              layout="vertical"
              margin={{ left: 4, right: 12 }}
            >
              <CartesianGrid horizontal={false} />
              <XAxis
                type="number"
                allowDecimals={false}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                type="category"
                dataKey="vendor"
                tickLine={false}
                axisLine={false}
                width={92}
                tick={{ fontSize: 11 }}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar
                dataKey="units"
                fill="var(--color-units)"
                radius={[0, 6, 6, 0]}
                isAnimationActive={false}
              />
            </BarChart>
          </ChartContainer>
        )}
      </CardContent>
    </Card>
  );
}

export function InstalledComponentsTable({
  components,
}: {
  components: ComponentRecord[];
}) {
  const tenantHref = useTenantHref();
  const rows = components
    .flatMap((component) =>
      component.installations.map((inst) => ({ component, inst })),
    )
    .sort((a, b) => b.inst.installedAt.localeCompare(a.inst.installedAt))
    .slice(0, 5);

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle className="text-base">Installed Component Units</CardTitle>
        <CardDescription>
          Hardware parts (RAM, SSD, GPU) attached to assets
        </CardDescription>
        <CardAction>
          <Button variant="ghost" size="sm" asChild>
            <Link href={tenantHref("/components/installations")}>View All</Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="px-0">
        {rows.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs text-muted-foreground">
            No components installed yet. RAM, SSD, and upgrade parts will appear
            when assigned.
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead className="px-4">Component</TableHead>
                <TableHead className="px-4">Installed Asset</TableHead>
                <TableHead className="px-4">Category</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ component, inst }) => (
                <TableRow key={inst.id}>
                  <TableCell className="px-4">
                    <Link
                      href={tenantHref(`/components/${component.id}`)}
                      className="font-mono text-[11px] font-semibold text-primary hover:underline"
                    >
                      {component.partCode}
                    </Link>
                    <p className="max-w-[220px] truncate text-xs text-muted-foreground">
                      {component.name}
                    </p>
                  </TableCell>
                  <TableCell className="px-4">
                    <Link
                      href={tenantHref(`/assets/${inst.assetId}`)}
                      className="font-mono text-[11px] font-semibold text-primary hover:underline"
                    >
                      {inst.assetTag}
                    </Link>
                    <p className="max-w-[160px] truncate text-xs text-muted-foreground">
                      {inst.deviceName}
                    </p>
                  </TableCell>
                  <TableCell className="px-4">
                    <Badge variant="outline">{component.category}</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

export function ConsumableCheckoutsTable({
  consumables,
}: {
  consumables: ConsumableRecord[];
}) {
  const tenantHref = useTenantHref();
  const rows = consumables
    .flatMap((consumable) =>
      consumable.movements
        .filter((m) => m.type === "Issue / handover")
        .map((movement) => ({ consumable, movement })),
    )
    .sort((a, b) => b.movement.date.localeCompare(a.movement.date))
    .slice(0, 5);

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle className="text-base">Consumable Checkouts</CardTitle>
        <CardDescription>
          Latest consumable dispatches to employees
        </CardDescription>
        <CardAction>
          <Button variant="ghost" size="sm" asChild>
            <Link href={tenantHref("/consumables")}>View All</Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent className="px-0">
        {rows.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs text-muted-foreground">
            No recent consumable checkouts. Consumable usage history will appear
            here.
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead className="px-4">Item</TableHead>
                <TableHead className="px-4">Qty</TableHead>
                <TableHead className="px-4">To User</TableHead>
                <TableHead className="px-4">Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ consumable, movement }) => (
                <TableRow key={movement.id}>
                  <TableCell className="px-4">
                    <Link
                      href={tenantHref(`/consumables/${consumable.id}`)}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      {consumable.name}
                    </Link>
                    <p className="font-mono text-[11px] text-muted-foreground">
                      {consumable.itemCode}
                    </p>
                  </TableCell>
                  <TableCell className="px-4">
                    <Badge variant="secondary" className="font-mono tabular-nums">
                      {Math.abs(movement.qtyDelta)} {consumable.unit}
                    </Badge>
                  </TableCell>
                  <TableCell className="px-4 text-xs">
                    {movement.recipientOrSource}
                  </TableCell>
                  <TableCell className="px-4 font-mono text-xs tabular-nums text-muted-foreground">
                    {movement.date}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}
