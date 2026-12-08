"use client";

import Link from "next/link";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { PASTEL_SURFACE_MAP, type PastelSurfaceTone } from "@/lib/design-system";
import { cn } from "@/lib/utils";
import { DynamicIcon } from "./dynamic-icon";

export interface ModuleSectionTab {
  id: string;
  label: string;
  href: string;
  icon: string;
}

export function ModuleSectionHeader({
  dashboardHref,
  moduleLabel,
  moduleHref,
  tabs,
  activeTabId,
  navLabel,
  title,
  description,
  actions,
}: {
  dashboardHref: string;
  moduleLabel: string;
  moduleHref: string;
  tabs: ModuleSectionTab[];
  activeTabId: string;
  navLabel: string;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  const activeTab = tabs.find((tab) => tab.id === activeTabId) ?? tabs[0];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href={dashboardHref}>Dashboard</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href={moduleHref}>{moduleLabel}</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{activeTab.label}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {title}
            </h1>
            <p className="text-sm text-muted-foreground">{description}</p>
          </div>

          {actions ? (
            <div className="flex flex-wrap items-center gap-2">{actions}</div>
          ) : null}
        </div>
      </div>

      <nav
        aria-label={navLabel}
        className="flex items-center gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1"
      >
        {tabs.map((tab) => {
          const isCurrent = tab.id === activeTabId;
          return (
            <Link
              key={tab.id}
              href={tab.href}
              aria-current={isCurrent ? "page" : undefined}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                isCurrent
                  ? "bg-(--pastel-lavender) text-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              <DynamicIcon name={tab.icon} className="size-3.5 shrink-0" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function KpiMetricCard({
  label,
  value,
  hint,
  tone,
  icon,
  monoValue = false,
}: {
  label: string;
  value: string | number;
  hint: string;
  tone: PastelSurfaceTone;
  icon: React.ReactNode;
  monoValue?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-3 rounded-2xl border border-border p-4",
        PASTEL_SURFACE_MAP[tone],
      )}
    >
      <div className="flex min-w-0 flex-col gap-1">
        <span className="truncate text-xs font-medium text-muted-foreground">
          {label}
        </span>
        <span
          className={cn(
            "truncate tracking-tight tabular-nums text-foreground",
            monoValue ? "font-mono text-xl font-bold" : "text-2xl font-bold",
          )}
        >
          {value}
        </span>
        <span className="truncate text-xs text-muted-foreground">{hint}</span>
      </div>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-card text-foreground">
        {icon}
      </span>
    </div>
  );
}
