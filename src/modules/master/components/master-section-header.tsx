"use client";

import {
  AlertOctagonIcon,
  ArchiveIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  Building2Icon,
  CheckCircle2Icon,
  CircleDotIcon,
  FlameIcon,
  LayersIcon,
  LockIcon,
  MinusIcon,
  PauseCircleIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  SparklesIcon,
  UserCheckIcon,
  WrenchIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { StatusTone } from "@/modules/itam/mock-assets";
import { cn } from "@/lib/utils";

const MASTER_NAV_ITEMS = [
  {
    label: "Organization",
    href: "/master",
    icon: Building2Icon,
    exact: true,
  },
  {
    label: "Item Catalog",
    href: "/master/catalog",
    icon: LayersIcon,
  },
  {
    label: "Statuses & Rules",
    href: "/master/rules",
    icon: SlidersHorizontalIcon,
  },
  {
    label: "IAM & RBAC",
    href: "/master/iam",
    icon: ShieldCheckIcon,
  },
];

const TONE_CLASS_MAP: Record<StatusTone, string> = {
  emerald:
    "bg-(--status-emerald-bg) text-(--status-emerald-fg) border-(--status-emerald-border)",
  sky: "bg-(--status-sky-bg) text-(--status-sky-fg) border-(--status-sky-border)",
  amber:
    "bg-(--status-amber-bg) text-(--status-amber-fg) border-(--status-amber-border)",
  rose: "bg-(--status-rose-bg) text-(--status-rose-fg) border-(--status-rose-border)",
  purple:
    "bg-(--status-purple-bg) text-(--status-purple-fg) border-(--status-purple-border)",
  stone:
    "bg-(--status-stone-bg) text-(--status-stone-fg) border-(--status-stone-border)",
};

const ICON_MAP = {
  "check-circle-2": CheckCircle2Icon,
  "user-check": UserCheckIcon,
  wrench: WrenchIcon,
  "alert-octagon": AlertOctagonIcon,
  archive: ArchiveIcon,
  sparkles: SparklesIcon,
  "pause-circle": PauseCircleIcon,
  lock: LockIcon,
  flame: FlameIcon,
  "arrow-up": ArrowUpIcon,
  minus: MinusIcon,
  "arrow-down": ArrowDownIcon,
} as const;

export function MasterToneBadge({
  label,
  icon,
  tone,
}: {
  label: string;
  icon: string;
  tone: StatusTone;
}) {
  const Icon = ICON_MAP[icon as keyof typeof ICON_MAP] ?? CircleDotIcon;
  return (
    <Badge
      variant="outline"
      className={cn("gap-1.5 font-medium", TONE_CLASS_MAP[tone])}
    >
      <Icon className="size-3" data-icon="inline-start" />
      {label}
    </Badge>
  );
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
            ? pathname === item.href
            : pathname.startsWith(item.href);

          return (
            <Button
              key={item.href}
              asChild
              size="sm"
              variant={active ? "default" : "ghost"}
              className={cn(
                "rounded-lg",
                !active && "text-muted-foreground hover:text-foreground",
              )}
            >
              <Link href={item.href}>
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
