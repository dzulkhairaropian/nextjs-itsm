"use client";

import { useState } from "react";
import {
  Area,
  AreaChart,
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
import {
  ACTIVITY_HUB_DATA,
  INFLOW_USAGE_DATA,
  type TimeWindowKey,
} from "./fleet-mock-data";

const throughputConfig = {
  checkouts: {
    label: "Assets Handed Over",
    color: "var(--chart-1)",
  },
  returns: {
    label: "Assets Returned",
    color: "var(--chart-2)",
  },
  maintenance: {
    label: "Service & Repairs",
    color: "var(--chart-3)",
  },
  acquisitions: {
    label: "Hardware Intake",
    color: "var(--chart-1)",
  },
  consumables: {
    label: "Consumables Issued",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig;

const readinessConfig = {
  count: {
    label: "Units",
  },
  deployed: {
    label: "Deployed",
    color: "var(--chart-1)",
  },
  ready: {
    label: "Ready to Deploy",
    color: "var(--chart-2)",
  },
  service: {
    label: "In Service",
    color: "var(--chart-4)",
  },
  attention: {
    label: "Broken & Retired",
    color: "var(--chart-3)",
  },
} satisfies ChartConfig;

export function WorkspaceThroughputCard() {
  const [tab, setTab] = useState<"custody" | "intake">("custody");
  const [windowKey, setWindowKey] = useState<TimeWindowKey>("12m");

  const activitySeries = ACTIVITY_HUB_DATA[windowKey];
  const intakeSeries = INFLOW_USAGE_DATA[windowKey];

  return (
    <Card className="min-w-0 lg:col-span-7">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <CardTitle>Service & Asset Velocity</CardTitle>
            <CardDescription>
              Handover throughput, returns, and stock intake trends
            </CardDescription>
          </div>
          <Select
            value={windowKey}
            onValueChange={(value) => setWindowKey(value as TimeWindowKey)}
          >
            <SelectTrigger size="sm" className="w-[120px]" aria-label="Time window">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="12m">Last 12m</SelectItem>
                <SelectItem value="30d">Last 30d</SelectItem>
                <SelectItem value="7d">Last 7d</SelectItem>
                <SelectItem value="24h">Last 24h</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs
          value={tab}
          onValueChange={(val) => setTab(val as "custody" | "intake")}
          className="flex flex-col gap-4"
        >
          <TabsList>
            <TabsTrigger value="custody">Handovers & Service</TabsTrigger>
            <TabsTrigger value="intake">Acquisitions & Consumables</TabsTrigger>
          </TabsList>

          <TabsContent value="custody">
            <ChartContainer
              config={throughputConfig}
              className="h-[260px] w-full"
            >
              <AreaChart accessibilityLayer data={activitySeries}>
                <defs>
                  <linearGradient id="pastelCheckouts" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor="var(--color-checkouts)"
                      stopOpacity={0.35}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--color-checkouts)"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                  <linearGradient id="pastelReturns" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="5%"
                      stopColor="var(--color-returns)"
                      stopOpacity={0.35}
                    />
                    <stop
                      offset="95%"
                      stopColor="var(--color-returns)"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <YAxis tickLine={false} axisLine={false} width={28} />
                <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Area
                  dataKey="checkouts"
                  type="monotone"
                  fill="url(#pastelCheckouts)"
                  stroke="var(--color-checkouts)"
                  strokeWidth={2.5}
                />
                <Area
                  dataKey="returns"
                  type="monotone"
                  fill="url(#pastelReturns)"
                  stroke="var(--color-returns)"
                  strokeWidth={2.5}
                />
                <Area
                  dataKey="maintenance"
                  type="monotone"
                  fill="var(--color-maintenance)"
                  fillOpacity={0.14}
                  stroke="var(--color-maintenance)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ChartContainer>
          </TabsContent>

          <TabsContent value="intake">
            <ChartContainer
              config={throughputConfig}
              className="h-[260px] w-full"
            >
              <BarChart accessibilityLayer data={intakeSeries}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                />
                <YAxis tickLine={false} axisLine={false} width={28} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar
                  dataKey="acquisitions"
                  fill="var(--color-acquisitions)"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="consumables"
                  fill="var(--color-consumables)"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ChartContainer>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

export interface AssetHealthSummaryInput {
  deployed: number;
  ready: number;
  service: number;
  attention: number;
  allocationPercent: number;
  departmentBreakdown: Array<{ department: string; units: number }>;
}

export function AssetHealthOverviewCard({
  summary,
}: {
  summary: AssetHealthSummaryInput;
}) {
  const statusSlices = [
    {
      status: "deployed",
      label: "Deployed",
      count: summary.deployed,
      fill: "var(--color-deployed)",
    },
    {
      status: "ready",
      label: "Ready to Deploy",
      count: summary.ready,
      fill: "var(--color-ready)",
    },
    {
      status: "service",
      label: "In Service",
      count: summary.service,
      fill: "var(--color-service)",
    },
    {
      status: "attention",
      label: "Broken & Retired",
      count: summary.attention,
      fill: "var(--color-attention)",
    },
  ];

  const topDepts = summary.departmentBreakdown.slice(0, 4);
  const maxDept = Math.max(...topDepts.map((d) => d.units), 1);

  return (
    <Card className="min-w-0 lg:col-span-5">
      <CardHeader>
        <CardTitle>Asset Readiness &amp; Cost Centers</CardTitle>
        <CardDescription>
          Live allocation health across top departments
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <ChartContainer
          config={readinessConfig}
          className="mx-auto h-[175px] w-full max-w-[230px]"
        >
          <PieChart>
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent nameKey="status" hideLabel />}
            />
            <Pie
              data={statusSlices}
              dataKey="count"
              nameKey="status"
              innerRadius={52}
              outerRadius={76}
              strokeWidth={2}
            >
              {statusSlices.map((entry) => (
                <Cell key={entry.status} fill={entry.fill} />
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
                          {summary.allocationPercent}%
                        </tspan>
                        <tspan
                          x={viewBox.cx}
                          y={(viewBox.cy ?? 0) + 18}
                          className="fill-muted-foreground text-xs"
                        >
                          Allocated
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

        <Separator />

        <div className="flex flex-col gap-2.5">
          {topDepts.length > 0 ? (
            topDepts.map((dept) => (
              <div key={dept.department} className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate text-muted-foreground">
                    {dept.department}
                  </span>
                  <span className="font-mono font-medium tabular-nums text-foreground">
                    {dept.units}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-chart-1"
                    style={{
                      width: `${Math.round((dept.units / maxDept) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            ))
          ) : (
            <p className="text-xs text-muted-foreground">
              No department allocations recorded in this scope.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
