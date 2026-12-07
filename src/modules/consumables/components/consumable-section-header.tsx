"use client";

import Link from "next/link";
import {
  AlertTriangleIcon,
  ArrowLeftRightIcon,
  PackageIcon,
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

export type ConsumableSectionId = "inventory" | "low-stock" | "movements";

const CONSUMABLE_SECTION_TABS: Array<{
  id: ConsumableSectionId;
  label: string;
  href: string;
}> = [
  { id: "inventory", label: "Stock Inventory", href: "/consumables" },
  {
    id: "low-stock",
    label: "Low-Stock Alerts",
    href: "/consumables/low-stock",
  },
  {
    id: "movements",
    label: "Stock Movements",
    href: "/consumables/movements",
  },
];

function SectionIcon({ id }: { id: ConsumableSectionId }) {
  switch (id) {
    case "inventory":
      return <PackageIcon className="size-3.5 shrink-0" />;
    case "low-stock":
      return <AlertTriangleIcon className="size-3.5 shrink-0" />;
    case "movements":
      return <ArrowLeftRightIcon className="size-3.5 shrink-0" />;
  }
}

export function ConsumableSectionHeader({
  activeSection,
  title,
  description,
  actions,
}: {
  activeSection: ConsumableSectionId;
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  const activeTab =
    CONSUMABLE_SECTION_TABS.find((t) => t.id === activeSection) ??
    CONSUMABLE_SECTION_TABS[0];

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
                <Link href="/consumables">Consumables</Link>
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
        aria-label="Consumables sections"
        className="flex items-center gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1"
      >
        {CONSUMABLE_SECTION_TABS.map((tab) => {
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
              <SectionIcon id={tab.id} />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
