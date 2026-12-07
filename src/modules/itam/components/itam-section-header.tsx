"use client";

import Link from "next/link";
import {
  ArrowLeftRightIcon,
  LaptopIcon,
  RefreshCwIcon,
  TruckIcon,
} from "lucide-react";

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { cn } from "@/lib/utils";

export type ItamSectionId =
  | "inventory"
  | "replacements"
  | "transactions"
  | "transfers";

const ITAM_SECTION_TABS: Array<{
  id: ItamSectionId;
  label: string;
  href: string;
}> = [
  { id: "inventory", label: "Inventory", href: "/assets" },
  {
    id: "replacements",
    label: "Replacements Planner",
    href: "/assets/replacements",
  },
  {
    id: "transactions",
    label: "Transactions",
    href: "/assets/transactions",
  },
  { id: "transfers", label: "Transfers", href: "/assets/transfers" },
];

function SectionTabIcon({ id }: { id: ItamSectionId }) {
  switch (id) {
    case "inventory":
      return <LaptopIcon className="size-3.5 shrink-0" />;
    case "replacements":
      return <RefreshCwIcon className="size-3.5 shrink-0" />;
    case "transactions":
      return <ArrowLeftRightIcon className="size-3.5 shrink-0" />;
    case "transfers":
      return <TruckIcon className="size-3.5 shrink-0" />;
  }
}

export function ItamSectionHeader({
  activeSection,
  title,
  description,
  actions,
}: {
  activeSection: ItamSectionId;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  const activeTab =
    ITAM_SECTION_TABS.find((tab) => tab.id === activeSection) ??
    ITAM_SECTION_TABS[0];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/dashboard">Dashboard</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href="/assets">IT Assets</Link>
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
        aria-label="IT Assets sections"
        className="flex items-center gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1"
      >
        {ITAM_SECTION_TABS.map((tab) => {
          const isCurrent = tab.id === activeSection;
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
              <SectionTabIcon id={tab.id} />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export type ItamKpiTone = "lavender" | "mint" | "peach" | "blush";

const KPI_TONE_CLASS: Record<ItamKpiTone, string> = {
  lavender: "bg-(--pastel-lavender)",
  mint: "bg-(--pastel-mint)",
  peach: "bg-(--pastel-peach)",
  blush: "bg-(--pastel-blush)",
};

export function ItamKpiCard({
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
  tone: ItamKpiTone;
  icon: React.ReactNode;
  monoValue?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-3 rounded-2xl border border-border p-4",
        KPI_TONE_CLASS[tone],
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
