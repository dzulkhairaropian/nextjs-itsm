"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpenIcon,
  BoxesIcon,
  CalendarClockIcon,
  CheckIcon,
  ChevronRightIcon,
  ChevronsUpDownIcon,
  ClipboardCheckIcon,
  ClipboardListIcon,
  CpuIcon,
  FileCheck2Icon,
  FileSpreadsheetIcon,
  GlobeIcon,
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

import { useAppAbility } from "@/components/ability-context";
import { BrandMarkIcon } from "@/components/brand-mark";
import { useBranding } from "@/components/branding-provider";
import { DynamicIcon } from "@/components/ds/dynamic-icon";
import { EntityBadge } from "@/components/ds/tone-badge";
import { AppHeaderActions } from "@/components/layout/app-header-actions";
import { CommandSearch } from "@/components/layout/command-search";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
import { buildSwitchScopeHref, stripTenantPrefix } from "@/lib/tenant-routes";
import type { DemoAccountProfile } from "@/modules/iam/demo-session";

type SidebarSubItem = {
  label: string;
  path: string;
  requiredPermission?: string;
};

type SidebarNavItem = {
  label: string;
  path: string | null;
  exact?: boolean;
  matchPrefix?: string;
  icon: React.ComponentType;
  phaseNote?: string;
  requiredPermission?: string;
  subItems?: SidebarSubItem[];
};

const SIDEBAR_GROUPS: Array<{ label: string; items: SidebarNavItem[] }> = [
  {
    label: "Overview",
    items: [
      {
        label: "Dashboards",
        path: "/dashboard",
        matchPrefix: "/dashboard",
        icon: LayoutDashboardIcon,
        subItems: [
          { label: "Executive Overview", path: "/dashboard" },
          { label: "IT Assets", path: "/dashboard/assets", requiredPermission: "assets:read" },
          { label: "Consumables & Parts", path: "/dashboard/inventory", requiredPermission: "consumables:read" },
          { label: "Licenses & Seats", path: "/dashboard/licenses", requiredPermission: "licenses:read" },
          { label: "Service Desk & handover", path: "/dashboard/service-desk", requiredPermission: "tickets:read" },
          { label: "Financial & Depreciation", path: "/dashboard/finance", requiredPermission: "assets:read" },
        ],
      },
    ],
  },
  {
    label: "IT Asset Management",
    items: [
      {
        label: "IT Assets",
        path: "/assets",
        matchPrefix: "/assets",
        icon: LaptopIcon,
        requiredPermission: "assets:read",
        subItems: [
          { label: "Inventory", path: "/assets" },
          { label: "Replacements Planner", path: "/assets/replacements" },
          { label: "Transactions", path: "/assets/transactions" },
          { label: "Transfers", path: "/assets/transfers", requiredPermission: "assets:transfer" },
        ],
      },
      {
        label: "Consumables",
        path: "/consumables",
        matchPrefix: "/consumables",
        icon: PackageIcon,
        requiredPermission: "consumables:read",
        subItems: [
          { label: "Stock Inventory", path: "/consumables" },
          { label: "Low-Stock Alerts", path: "/consumables/low-stock" },
          { label: "Stock Movements", path: "/consumables/movements" },
        ],
      },
      {
        label: "Components",
        path: "/components",
        matchPrefix: "/components",
        icon: CpuIcon,
        requiredPermission: "components:read",
        subItems: [
          { label: "Parts Inventory", path: "/components" },
          { label: "Installed Parts", path: "/components/installations" },
        ],
      },
      {
        label: "Licenses & Seats",
        path: "/licenses",
        matchPrefix: "/licenses",
        icon: KeyRoundIcon,
        requiredPermission: "licenses:read",
        subItems: [
          { label: "License Pools", path: "/licenses" },
          { label: "Expiring & Renewals", path: "/licenses/expiring" },
        ],
      },
      {
        label: "Onboarding Kits",
        path: "/kits",
        matchPrefix: "/kits",
        icon: BoxesIcon,
        requiredPermission: "assets:read",
      },
    ],
  },
  {
    label: "Handover & Service Desk",
    items: [
      {
        label: "Asset Requests",
        path: "/requests",
        matchPrefix: "/requests",
        icon: ClipboardListIcon,
      },
      {
        label: "Handover Notes",
        path: "/handover",
        matchPrefix: "/handover",
        icon: FileCheck2Icon,
        requiredPermission: "handover:read",
        subItems: [
          { label: "Handover Ledger", path: "/handover" },
          { label: "New Handover Note", path: "/HANDOVER/new", requiredPermission: "handover:write" },
        ],
      },
      {
        label: "Service Tickets",
        path: "/tickets",
        matchPrefix: "/tickets",
        icon: LifeBuoyIcon,
        subItems: [
          { label: "Tickets Queue", path: "/tickets" },
          { label: "SLA & Escalations", path: "/tickets/sla" },
          { label: "New Ticket", path: "/tickets/new" },
        ],
      },
      {
        label: "Knowledge Base",
        path: "/kb",
        matchPrefix: "/kb",
        icon: BookOpenIcon,
        subItems: [
          { label: "Articles & SOPs", path: "/kb" },
          { label: "New Article", path: "/kb/new" },
        ],
      },
    ],
  },
  {
    label: "Operations & Admin",
    items: [
      {
        label: "Stock Opname",
        path: "/stock-counts",
        matchPrefix: "/stock-counts",
        icon: ClipboardCheckIcon,
        subItems: [
          { label: "Opname Sessions", path: "/stock-counts" },
          { label: "Start New Count", path: "/stock-counts/new" },
        ],
      },
      {
        label: "Asset Calendar",
        path: "/calendar",
        matchPrefix: "/calendar",
        icon: CalendarClockIcon,
      },
      {
        label: "Bulk Import",
        path: "/import",
        matchPrefix: "/import",
        icon: FileSpreadsheetIcon,
        requiredPermission: "assets:write",
      },
      {
        label: "Appearance & Branding",
        path: "/settings/appearance",
        matchPrefix: "/settings",
        icon: PaletteIcon,
      },
      {
        label: "Master Data & IAM",
        path: "/master",
        matchPrefix: "/master",
        icon: SettingsIcon,
        requiredPermission: "master:read",
        subItems: [
          { label: "Organization", path: "/master" },
          { label: "Item Catalog", path: "/master/catalog" },
          { label: "Statuses & Rules", path: "/master/rules" },
          { label: "IAM & RBAC", path: "/master/iam", requiredPermission: "iam:manage" },
        ],
      },
    ],
  },
];

export function DashboardShell({
  session,
  children,
  authSource,
}: {
  session: DemoAccountProfile;
  children: React.ReactNode;
  authSource?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const normalizedPathname = stripTenantPrefix(pathname);
  const { branding } = useBranding();
  const { roleName, previewRoleSlug, setPreviewRoleSlug, can } = useAppAbility();
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({
    "IT Assets": true,
    Consumables: true,
    Components: true,
    "Licenses & Seats": true,
    "Handover Notes": true,
    "Service Tickets": true,
    "Knowledge Base": true,
    "Stock Opname": true,
    "Master Data & IAM": true,
  });

  function switchScope(targetScopeCode: string) {
    router.push(buildSwitchScopeHref(pathname, targetScopeCode));
  }

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader className="h-14 justify-center border-b border-sidebar-border px-3 group-data-[collapsible=icon]:px-2">
          <Link
            href={tenantHref("/dashboard")}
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
          {SIDEBAR_GROUPS.map((group) => {
            const visibleItems = group.items.filter(
              (item) =>
                !item.requiredPermission ||
                can(item.requiredPermission, tenant.scopeCode),
            );
            if (visibleItems.length === 0) return null;

            return (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {visibleItems.map((item) => {
                    const visibleSubItems = item.subItems?.filter(
                      (sub) =>
                        !sub.requiredPermission ||
                        can(sub.requiredPermission, tenant.scopeCode),
                    );
                    const Icon = item.icon;
                    const prefix = item.matchPrefix ?? item.path ?? "";
                    const isSubRoute =
                      visibleSubItems !== undefined &&
                      prefix.length > 0 &&
                      normalizedPathname.startsWith(prefix);
                    const isActive = item.path
                      ? item.exact
                        ? normalizedPathname === item.path
                        : normalizedPathname.startsWith(
                            item.matchPrefix ?? item.path,
                          )
                      : false;

                    if (visibleSubItems && visibleSubItems.length > 0 && item.path) {
                      const isExpanded =
                        Boolean(openMenus[item.label]) || isSubRoute;
                      const dedicatedChildPaths = new Set(
                        visibleSubItems
                          .filter((sub) => sub.path !== item.path)
                          .map((sub) => sub.path),
                      );
                      return (
                        <SidebarMenuItem key={item.label}>
                          <SidebarMenuButton
                            asChild
                            isActive={isActive}
                            tooltip={item.label}
                          >
                            <Link href={tenantHref(item.path)}>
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
                              {visibleSubItems.map((sub) => {
                                const subActive =
                                  sub.path === item.path
                                    ? normalizedPathname === item.path ||
                                      (normalizedPathname.startsWith(
                                        `${item.path}/`,
                                      ) &&
                                        !dedicatedChildPaths.has(
                                          normalizedPathname,
                                        ))
                                    : normalizedPathname === sub.path;
                                return (
                                  <SidebarMenuSubItem key={sub.path}>
                                    <SidebarMenuSubButton
                                      asChild
                                      isActive={subActive}
                                    >
                                      <Link href={tenantHref(sub.path)}>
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

                    if (item.path) {
                      return (
                        <SidebarMenuItem key={item.label}>
                          <SidebarMenuButton
                            asChild
                            isActive={isActive}
                            tooltip={item.label}
                          >
                            <Link href={tenantHref(item.path)}>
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
            );
          })}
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
          <div className="flex min-w-0 items-center gap-2.5">
            <SidebarTrigger />
            <Separator
              orientation="vertical"
              className="mx-0.5 h-4 data-vertical:self-center"
            />
            <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground md:hidden">
              <BrandMarkIcon icon={branding.brandIcon} className="size-4" />
            </span>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 gap-2 px-2.5"
                  aria-label="Switch company or group workspace"
                >
                  <EntityBadge
                    companyCode={tenant.scopeCode}
                    showName
                    className="border-0 bg-transparent px-0 py-0"
                  />
                  <ChevronsUpDownIcon className="size-3.5 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-72">
                <DropdownMenuLabel className="text-xs text-muted-foreground">
                  Workspace Scope (URL-isolated)
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  <DropdownMenuItem onSelect={() => switchScope(tenant.groupOption.code)}>
                    <GlobeIcon />
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-xs font-medium">
                        {tenant.groupOption.name}
                      </span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        /g/dashboard
                      </span>
                    </div>
                    {tenant.isGroupMode ? <CheckIcon /> : null}
                  </DropdownMenuItem>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuGroup>
                  {tenant.scopeOptions.map((entity) => {
                    const isSelected =
                      tenant.scopeCode.toUpperCase() === entity.code.toUpperCase();
                    return (
                      <DropdownMenuItem
                        key={entity.code}
                        onSelect={() => switchScope(entity.code)}
                      >
                        <DynamicIcon name={entity.icon} />
                        <div className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate text-xs font-medium">
                            {entity.name}
                          </span>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            /c/{entity.code}/...
                            {entity.city ? ` · ${entity.city}` : null}
                          </span>
                        </div>
                        {isSelected ? <CheckIcon /> : null}
                      </DropdownMenuItem>
                    );
                  })}
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>

            {authSource !== "better-auth" ? (
              <Badge
                variant="secondary"
                className="hidden bg-(--pastel-mint) text-(--status-emerald-fg) sm:inline-flex"
              >
                <ShieldCheckIcon data-icon="inline-start" />
                Demo Mode
              </Badge>
            ) : null}
            {previewRoleSlug ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 gap-1.5 border-amber-400/60 bg-amber-500/10 px-2 text-xs text-amber-700 dark:text-amber-300"
                onClick={() => {
                  setPreviewRoleSlug(null);
                  toast.info("Restored default Super Admin CASL ability");
                }}
                title="Click to exit CASL role preview"
              >
                <ShieldCheckIcon className="size-3.5" />
                CASL: {roleName} ×
              </Button>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <CommandSearch />
            <AppHeaderActions session={session} />
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-[1440px] min-w-0 flex-col gap-5 p-4 md:p-6">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
