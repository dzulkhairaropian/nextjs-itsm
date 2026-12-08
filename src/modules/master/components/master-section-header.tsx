"use client";

import {
  Building2Icon,
  LayersIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { ToneBadge } from "@/components/ds/tone-badge";
import { useTenantHref } from "@/components/tenant-context";
import { Button } from "@/components/ui/button";
import { stripTenantPrefix } from "@/lib/tenant-routes";
import { cn } from "@/lib/utils";
import type { StatusTone } from "@/modules/itam/mock-assets";

const MASTER_NAV_ITEMS = [
  {
    label: "Organization",
    path: "/master",
    icon: Building2Icon,
    exact: true,
  },
  {
    label: "Item Catalog",
    path: "/master/catalog",
    icon: LayersIcon,
  },
  {
    label: "Statuses & Rules",
    path: "/master/rules",
    icon: SlidersHorizontalIcon,
  },
  {
    label: "IAM & RBAC",
    path: "/master/iam",
    icon: ShieldCheckIcon,
  },
];

export function MasterToneBadge({
  label,
  icon,
  tone,
}: {
  label: string;
  icon: string;
  tone: StatusTone;
}) {
  return <ToneBadge label={label} icon={icon} tone={tone} />;
}

export function MasterSectionHeader({
  title,
  description,
  onResetDemo,
  actions,
}: {
  title: string;
  description: string;
  onResetDemo?: () => void;
  actions?: React.ReactNode;
}) {
  const pathname = usePathname();
  const normalizedPath = stripTenantPrefix(pathname);
  const tenantHref = useTenantHref();

  return (
    <div className="flex flex-col gap-4 border-b border-border/70 pb-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            {title}
          </h1>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onResetDemo ? (
            <Button type="button" variant="outline" size="sm" onClick={onResetDemo}>
              <RotateCcwIcon data-icon="inline-start" />
              Reset Demo Data
            </Button>
          ) : null}
          {actions}
        </div>
      </div>

      <nav
        aria-label="Master Data & IAM navigation"
        className="flex flex-wrap items-center gap-1.5"
      >
        {MASTER_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.exact
            ? normalizedPath === item.path
            : normalizedPath.startsWith(item.path);

          return (
            <Button
              key={item.path}
              asChild
              size="sm"
              variant={active ? "default" : "ghost"}
              className={cn(
                "rounded-lg",
                !active && "text-muted-foreground hover:text-foreground",
              )}
            >
              <Link href={tenantHref(item.path)}>
                <Icon data-icon="inline-start" />
                {item.label}
              </Link>
            </Button>
          );
        })}
      </nav>
    </div>
  );
}
