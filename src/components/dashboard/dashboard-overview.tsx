"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRightIcon,
  FileCheck2Icon,
  LaptopIcon,
  LayersIcon,
  LifeBuoyIcon,
  PackageIcon,
  PlusIcon,
  ShieldCheckIcon,
} from "lucide-react";

import { useTenantHref, useTenantScope } from "@/components/tenant-context";
import { buildSwitchScopeHref } from "@/lib/tenant-routes";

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
import {
  AssetHealthOverviewCard,
  WorkspaceThroughputCard,
} from "./fleet-charts";
import {
  type EntityScopeKey,
  FLEET_SUMMARY_BY_ENTITY,
} from "./fleet-mock-data";
import { WorkspaceOperationsQueueCard } from "./fleet-tables";

export function DashboardOverview({ userEmail }: { userEmail: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const scope = (tenant.isGroupMode ? "GRPA" : tenant.scopeCode) as EntityScopeKey;
  const summary = FLEET_SUMMARY_BY_ENTITY[scope];

  const highlights = [
    {
      label: "Cataloged Assets",
      value: String(summary.totalUnits),
      note: `${summary.deployed} active in use`,
      icon: LaptopIcon,
      tintClass: "bg-(--pastel-lavender)",
    },
    {
      label: "Pending Handovers",
      value: String(scope === "GRPA" ? 6 : 2),
      note: "Awaiting employee sign-off",
      icon: FileCheck2Icon,
      tintClass: "bg-(--pastel-peach)",
    },
    {
      label: "Open Tickets",
      value: String(scope === "GRPA" ? 11 : 4),
      note: "Incidents and onboarding",
      icon: LifeBuoyIcon,
      tintClass: "bg-(--pastel-blush)",
    },
    {
      label: "SLA Compliance",
      value: scope === "GRPA" ? "94.2%" : "95.8%",
      note: "30-day target 90% met",
      icon: ShieldCheckIcon,
      tintClass: "bg-(--pastel-mint)",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-2xl border border-border bg-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Service & Asset Workspace
            </h1>
            <p className="text-sm text-muted-foreground">
              {summary.entityName} operations overview for {userEmail}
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

            <Button variant="outline" asChild>
              <Link href={tenantHref("/assets")}>Browse Assets</Link>
            </Button>

            <Button asChild>
              <Link href={tenantHref("/assets/new")}>
                <PlusIcon data-icon="inline-start" />
                Register Asset
              </Link>
            </Button>
          </div>
        </div>

        <Separator className="my-5" />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {highlights.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="flex items-center gap-3.5 rounded-xl border border-border bg-background p-4"
              >
                <span
                  className={`flex size-10 shrink-0 items-center justify-center rounded-xl text-foreground ${item.tintClass}`}
                >
                  <Icon className="size-4" />
                </span>
                <div className="flex min-w-0 flex-col">
                  <span className="text-xs text-muted-foreground">
                    {item.label}
                  </span>
                  <span className="font-mono text-xl font-bold tabular-nums text-foreground">
                    {item.value}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {item.note}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-12">
        <WorkspaceThroughputCard />
        <AssetHealthOverviewCard summary={summary} />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <WorkspaceOperationsQueueCard />

        <Card className="min-w-0 lg:col-span-5">
          <CardHeader>
            <CardTitle>Inventory Radar & Shortcuts</CardTitle>
            <CardDescription>
              Stock thresholds, refresh candidates, and common workflows
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-(--pastel-peach) p-3.5">
              <div className="flex min-w-0 items-center gap-3">
                <PackageIcon className="size-4 shrink-0 text-(--status-amber-fg)" />
                <div className="flex min-w-0 flex-col">
                  <span className="text-xs font-semibold text-foreground">
                    Low Stock Consumables
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    {summary.consumablesLowStock} SKUs below minimum quantity
                  </span>
                </div>
              </div>
              <Badge variant="outline" className="font-mono tabular-nums">
                {summary.consumablesStock} total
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
                    Assets past 4-year depreciation cycle
                  </span>
                </div>
              </div>
              <Badge variant="outline" className="font-mono tabular-nums">
                {summary.agingCount} units
              </Badge>
            </div>

            <Separator />

            <div className="flex flex-col gap-2">
              <Button variant="outline" className="justify-between" asChild>
                <Link href={tenantHref("/assets")}>
                  <span>Open Asset Registry & Inspector</span>
                  <ArrowRightIcon data-icon="inline-end" />
                </Link>
              </Button>
              <Button variant="outline" className="justify-between" asChild>
                <Link href={tenantHref("/assets/new")}>
                  <span>Receive Single or Bulk Hardware</span>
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
    </div>
  );
}
