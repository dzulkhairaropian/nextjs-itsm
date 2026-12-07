"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpenIcon,
  Building2Icon,
  ChevronRightIcon,
  ClipboardCheckIcon,
  CpuIcon,
  FileCheck2Icon,
  KeyRoundIcon,
  LaptopIcon,
  LayoutDashboardIcon,
  LifeBuoyIcon,
  PackageIcon,
  PaletteIcon,
  SettingsIcon,
  ShieldCheckIcon,
  UserIcon,
} from "lucide-react";
import { toast } from "sonner";

import { BrandMarkIcon } from "@/components/brand-mark";
import { useBranding } from "@/components/branding-provider";
import { AppHeaderActions } from "@/components/layout/app-header-actions";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import type { DemoAccountProfile } from "@/modules/iam/demo-session";

type SidebarSubItem = {
  label: string;
  href: string;
};

type SidebarNavItem = {
  label: string;
  href: string | null;
  exact?: boolean;
  matchPrefix?: string;
  icon: React.ComponentType;
  phaseNote?: string;
  subItems?: SidebarSubItem[];
};

const SIDEBAR_GROUPS: Array<{ label: string; items: SidebarNavItem[] }> = [
  {
    label: "Overview",
    items: [
      {
        label: "Dashboard",
        href: "/dashboard",
        exact: true,
        icon: LayoutDashboardIcon,
      },
    ],
  },
  {
    label: "IT Asset Management",
    items: [
      {
        label: "IT Assets",
        href: "/assets",
        matchPrefix: "/assets",
        icon: LaptopIcon,
        subItems: [
          { label: "Inventory", href: "/assets" },
          { label: "Replacements Planner", href: "/assets/replacements" },
          { label: "Transactions", href: "/assets/transactions" },
          { label: "Transfers", href: "/assets/transfers" },
        ],
      },
      {
        label: "Consumables",
        href: "/consumables",
        matchPrefix: "/consumables",
        icon: PackageIcon,
        subItems: [
          { label: "Stock Inventory", href: "/consumables" },
          { label: "Low-Stock Alerts", href: "/consumables/low-stock" },
          { label: "Stock Movements", href: "/consumables/movements" },
        ],
      },
      {
        label: "Components",
        href: "/components",
        matchPrefix: "/components",
        icon: CpuIcon,
        subItems: [
          { label: "Parts Inventory", href: "/components" },
          { label: "Installed Parts", href: "/components/installations" },
        ],
      },
      {
        label: "Licenses & Seats",
        href: "/licenses",
        matchPrefix: "/licenses",
        icon: KeyRoundIcon,
        subItems: [
          { label: "License Pools", href: "/licenses" },
          { label: "Expiring & Renewals", href: "/licenses/expiring" },
        ],
      },
    ],
  },
  {
    label: "Handover & Service Desk",
    items: [
      {
        label: "BAST Documents",
        href: null,
        icon: FileCheck2Icon,
        phaseNote: "Unified BAST Builder & PDF/Signature will be built in Phase 2.",
      },
      {
        label: "Service Tickets",
        href: null,
        icon: LifeBuoyIcon,
        phaseNote: "ITSM Ticketing & SLA Engine will be built in Phase 3.",
      },
      {
        label: "Knowledge Base",
        href: null,
        icon: BookOpenIcon,
        phaseNote: "Knowledge Base portal will be built in Phase 3.",
      },
    ],
  },
  {
    label: "Operations & Admin",
    items: [
      {
        label: "Stock Opname",
        href: null,
        icon: ClipboardCheckIcon,
        phaseNote: "Physical QR Stock Count will be built in Phase 4.",
      },
      {
        label: "Appearance & Branding",
        href: "/settings/appearance",
        matchPrefix: "/settings",
        icon: PaletteIcon,
      },
      {
        label: "Master Data & IAM",
        href: "/master",
        matchPrefix: "/master",
        icon: SettingsIcon,
        subItems: [
          { label: "Organization", href: "/master" },
          { label: "Item Catalog", href: "/master/catalog" },
          { label: "Statuses & Rules", href: "/master/rules" },
          { label: "IAM & RBAC", href: "/master/iam" },
        ],
      },
    ],
  },
];

export function DashboardShell({
  session,
  children,
}: {
  session: DemoAccountProfile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const { branding } = useBranding();
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({
    "IT Assets": true,
    Consumables: true,
    Components: true,
    "Licenses & Seats": true,
    "Master Data & IAM": true,
  });

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader className="h-14 justify-center border-b border-sidebar-border px-3 group-data-[collapsible=icon]:px-2">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 rounded-md group-data-[collapsible=icon]:justify-center"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <BrandMarkIcon icon={branding.brandIcon} className="size-4" />
            </span>
            <div className="flex min-w-0 flex-col group-data-[collapsible=icon]:hidden">
              <span className="truncate text-sm font-semibold leading-tight text-sidebar-foreground">
                {branding.shortName}
              </span>
              <span className="truncate text-xs leading-tight text-muted-foreground">
                {branding.consoleSubtitle}
              </span>
            </div>
          </Link>
        </SidebarHeader>

        <SidebarContent>
          {SIDEBAR_GROUPS.map((group) => (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const prefix = item.matchPrefix ?? item.href ?? "";
                    const isSubRoute =
                      item.subItems !== undefined &&
                      prefix.length > 0 &&
                      pathname.startsWith(prefix);
                    const isActive = item.href
                      ? item.exact
                        ? pathname === item.href
                        : pathname.startsWith(item.matchPrefix ?? item.href)
                      : false;

                    if (item.subItems && item.href) {
                      const isExpanded = Boolean(openMenus[item.label]) || isSubRoute;
                      const dedicatedChildPaths = new Set(
                        item.subItems
                          .filter((sub) => sub.href !== item.href)
                          .map((sub) => sub.href),
                      );
                      return (
                        <SidebarMenuItem key={item.label}>
                          <SidebarMenuButton
                            asChild
                            isActive={isActive}
                            tooltip={item.label}
                          >
                            <Link href={item.href}>
                              <Icon />
                              <span>{item.label}</span>
                            </Link>
                          </SidebarMenuButton>
                          <SidebarMenuAction
                            type="button"
                            aria-label={`Toggle ${item.label} menu`}
                            aria-expanded={isExpanded}
                            onClick={() =>
                              setOpenMenus((prev) => ({
                                ...prev,
                                [item.label]: !isExpanded,
                              }))
                            }
                          >
                            <ChevronRightIcon
                              className={
                                isExpanded
                                  ? "rotate-90 transition-transform"
                                  : "transition-transform"
                              }
                            />
                          </SidebarMenuAction>
                          {isExpanded ? (
                            <SidebarMenuSub>
                              {item.subItems.map((sub) => {
                                const subActive =
                                  sub.href === item.href
                                    ? pathname === item.href ||
                                      (pathname.startsWith(`${item.href}/`) &&
                                        !dedicatedChildPaths.has(pathname))
                                    : pathname === sub.href;
                                return (
                                  <SidebarMenuSubItem key={sub.href}>
                                    <SidebarMenuSubButton
                                      asChild
                                      isActive={subActive}
                                    >
                                      <Link href={sub.href}>
                                        <span>{sub.label}</span>
                                      </Link>
                                    </SidebarMenuSubButton>
                                  </SidebarMenuSubItem>
                                );
                              })}
                            </SidebarMenuSub>
                          ) : null}
                        </SidebarMenuItem>
                      );
                    }

                    if (item.href) {
                      return (
                        <SidebarMenuItem key={item.label}>
                          <SidebarMenuButton
                            asChild
                            isActive={isActive}
                            tooltip={item.label}
                          >
                            <Link href={item.href}>
                              <Icon />
                              <span>{item.label}</span>
                            </Link>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      );
                    }

                    return (
                      <SidebarMenuItem key={item.label}>
                        <SidebarMenuButton
                          tooltip={item.label}
                          onClick={() =>
                            toast.info(item.label, {
                              description: item.phaseNote,
                            })
                          }
                        >
                          <Icon />
                          <span>{item.label}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>

        <SidebarFooter className="border-t border-sidebar-border p-2">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                variant="outline"
                tooltip="Preview Employee Portal"
              >
                <Link href="/portal">
                  <UserIcon />
                  <span>Preview Employee Portal</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-3 border-b border-border bg-card/90 px-4 backdrop-blur-md md:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <SidebarTrigger />
            <Separator orientation="vertical" className="h-5" />
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground md:hidden">
              <BrandMarkIcon icon={branding.brandIcon} className="size-4" />
            </span>
            <Badge variant="outline">
              <Building2Icon data-icon="inline-start" />
              {session.entityName}
            </Badge>
            <Badge
              variant="secondary"
              className="hidden bg-(--pastel-mint) text-(--status-emerald-fg) sm:inline-flex"
            >
              <ShieldCheckIcon data-icon="inline-start" />
              Demo Mode
            </Badge>
          </div>

          <AppHeaderActions session={session} />
        </header>

        <main className="mx-auto flex w-full max-w-[1600px] min-w-0 flex-col gap-6 p-4 md:p-6">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
