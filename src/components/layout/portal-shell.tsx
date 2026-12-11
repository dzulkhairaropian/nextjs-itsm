"use client";

import { useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpenIcon,
  Building2Icon,
  CpuIcon,
  FileCheck2Icon,
  HomeIcon,
  KeyRoundIcon,
  LaptopIcon,
  LayoutDashboardIcon,
  LifeBuoyIcon,
  PackageIcon,
  PenToolIcon,
  SettingsIcon,
  ShieldCheckIcon,
  UserCheckIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";

import { useAppAbility } from "@/components/ability-context";
import { BrandMarkIcon } from "@/components/brand-mark";
import { useBranding } from "@/components/branding-provider";
import { AppHeaderActions } from "@/components/layout/app-header-actions";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { usehandoverDocuments } from "@/modules/handover/handover-store";
import type { DemoAccountProfile } from "@/modules/iam/demo-session";
import { useTickets } from "@/modules/itsm/ticket-store";

type PortalNavItem = {
  id: string;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
  exact?: boolean;
  permissionAny?: string[];
};

export function PortalShell({
  session,
  authSource,
  children,
}: {
  session: DemoAccountProfile;
  authSource: "better-auth" | "demo";
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const { branding } = useBranding();
  const {
    roleSlug,
    roleName,
    availableRoles,
    previewRoleSlug,
    setPreviewRoleSlug,
    can,
  } = useAppAbility();

  const handovers = usehandoverDocuments();
  const tickets = useTickets();

  const isStaffView =
    session.role === "admin" && roleSlug !== "employee";

  const pendingHandoversCount = useMemo(() => {
    const emailLower = session.email.toLowerCase();
    return handovers.filter(
      (doc) =>
        doc.status.isPendingSignature &&
        (doc.receivedByEmail.toLowerCase() === emailLower || isStaffView),
    ).length;
  }, [handovers, isStaffView, session.email]);

  const openTicketsCount = useMemo(() => {
    const emailLower = session.email.toLowerCase();
    return tickets.filter(
      (t) =>
        !t.status.isClosed &&
        !t.status.isResolved &&
        (t.requesterEmail.toLowerCase() === emailLower || isStaffView),
    ).length;
  }, [isStaffView, session.email, tickets]);

  const scopeCode = tenant.scopeCode;

  const selfServiceItems: PortalNavItem[] = [
    {
      id: "overview",
      label: "Portal Overview",
      href: "/portal",
      icon: HomeIcon,
      exact: true,
    },
    {
      id: "assets",
      label: "My Hardware",
      href: "/portal#assets",
      icon: LaptopIcon,
      permissionAny: ["portal:read", "assets:read"],
    },
    {
      id: "handovers",
      label: "Handover Signatures",
      href: "/portal#handovers",
      icon: PenToolIcon,
      badge: pendingHandoversCount > 0 ? pendingHandoversCount : undefined,
      permissionAny: ["handover:sign_own", "handover:issue", "handover:read"],
    },
    {
      id: "tickets",
      label: "My Service Tickets",
      href: "/portal#tickets",
      icon: LifeBuoyIcon,
      badge: openTicketsCount > 0 ? openTicketsCount : undefined,
      permissionAny: ["tickets:create_own", "tickets:manage", "portal:read"],
    },
    {
      id: "kb",
      label: "Knowledge Base",
      href: "/portal#kb",
      icon: BookOpenIcon,
    },
  ];

  const workspaceAdminItems: PortalNavItem[] = [
    {
      id: "admin-dashboard",
      label: "Admin Dashboard",
      href: tenantHref("/dashboard"),
      icon: LayoutDashboardIcon,
      permissionAny: ["assets:read", "tickets:manage", "handover:issue"],
    },
    {
      id: "admin-assets",
      label: "IT Assets Registry",
      href: tenantHref("/assets"),
      icon: LaptopIcon,
      permissionAny: ["assets:read"],
    },
    {
      id: "admin-handovers",
      label: "Handover Ledger",
      href: tenantHref("/handover"),
      icon: FileCheck2Icon,
      permissionAny: ["handover:issue", "handover:read"],
    },
    {
      id: "admin-tickets",
      label: "Service Desk Queue",
      href: tenantHref("/tickets"),
      icon: LifeBuoyIcon,
      permissionAny: ["tickets:manage"],
    },
    {
      id: "admin-consumables",
      label: "Consumables & Stock",
      href: tenantHref("/consumables"),
      icon: PackageIcon,
      permissionAny: ["consumables:read"],
    },
    {
      id: "admin-components",
      label: "Components",
      href: tenantHref("/components"),
      icon: CpuIcon,
      permissionAny: ["components:read"],
    },
    {
      id: "admin-licenses",
      label: "Licenses & Seats",
      href: tenantHref("/licenses"),
      icon: KeyRoundIcon,
      permissionAny: ["licenses:read"],
    },
    {
      id: "admin-master",
      label: "Master Data & IAM",
      href: tenantHref("/master"),
      icon: SettingsIcon,
      permissionAny: ["master:read", "iam:manage"],
    },
  ];

  function isPermitted(item: PortalNavItem): boolean {
    if (!item.permissionAny || item.permissionAny.length === 0) return true;
    return item.permissionAny.some((perm) => can(perm, scopeCode));
  }

  const visibleSelfService = selfServiceItems.filter(isPermitted);
  const visibleWorkspace =
    roleSlug === "employee"
      ? []
      : workspaceAdminItems.filter(isPermitted);

  const canSwitchPreviewRoles = session.role === "admin";
  const dashboardHref =
    session.landingPath.startsWith("/g/") || session.landingPath.startsWith("/c/")
      ? session.landingPath
      : tenantHref("/dashboard");

  return (
    <SidebarProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader className="h-14 justify-center border-b border-sidebar-border px-3 group-data-[collapsible=icon]:px-2">
          <Link
            href="/portal"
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
                Self-Service Portal
              </span>
            </div>
          </Link>
        </SidebarHeader>

        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Self-Service</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {visibleSelfService.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.exact
                    ? pathname === "/portal"
                    : item.id === "handovers" && pathname.startsWith("/portal/handover");
                  return (
                    <SidebarMenuItem key={item.id}>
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
                      {item.badge !== undefined ? (
                        <SidebarMenuBadge className="tabular-nums">
                          {item.badge}
                        </SidebarMenuBadge>
                      ) : null}
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          {visibleWorkspace.length > 0 ? (
            <SidebarGroup>
              <SidebarGroupLabel>IT Operations ({roleName})</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {visibleWorkspace.map((item) => {
                    const Icon = item.icon;
                    return (
                      <SidebarMenuItem key={item.id}>
                        <SidebarMenuButton asChild tooltip={item.label}>
                          <Link href={item.href}>
                            <Icon />
                            <span>{item.label}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ) : null}
        </SidebarContent>

        <SidebarFooter className="border-t border-sidebar-border p-2.5">
          {canSwitchPreviewRoles ? (
            <div className="flex flex-col gap-2 group-data-[collapsible=icon]:hidden">
              <div className="flex flex-col gap-1">
                <span className="px-1 text-[11px] font-medium text-muted-foreground">
                  Preview Portal by Role
                </span>
                <Select
                  value={previewRoleSlug ?? "default"}
                  onValueChange={(val) => {
                    const next = val === "default" ? null : val;
                    setPreviewRoleSlug(next);
                    const picked = availableRoles.find((r) => r.slug === next);
                    toast.info(
                      next
                        ? `Previewing portal as ${picked?.name ?? next}`
                        : "Restored your default role",
                    );
                  }}
                >
                  <SelectTrigger className="h-8 bg-card text-xs">
                    <SelectValue placeholder="Active role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="default">
                        Default ({session.roleLabel})
                      </SelectItem>
                      {availableRoles.map((role) => (
                        <SelectItem key={role.id} value={role.slug}>
                          {role.name}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              {roleSlug !== "employee" ? (
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      asChild
                      variant="outline"
                      tooltip="Return to Admin Console"
                    >
                      <Link href={dashboardHref}>
                        <LayoutDashboardIcon />
                        <span>Admin Console</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              ) : null}
            </div>
          ) : (
            <div className="flex items-center gap-2 rounded-lg border border-sidebar-border bg-card/70 px-2.5 py-2 text-xs group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:border-0 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0">
              <UserCheckIcon className="size-4 shrink-0 text-primary" />
              <div className="flex min-w-0 flex-col group-data-[collapsible=icon]:hidden">
                <span className="truncate font-medium text-foreground">
                  {roleName}
                </span>
                <span className="truncate text-[11px] text-muted-foreground">
                  {session.entityName}
                </span>
              </div>
            </div>
          )}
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

            <Badge variant="outline" className="gap-1.5">
              <Building2Icon data-icon="inline-start" />
              <span className="truncate">{session.entityName}</span>
            </Badge>

            <Badge
              variant="secondary"
              className="hidden bg-(--pastel-mint) text-(--status-emerald-fg) sm:inline-flex"
            >
              <ShieldCheckIcon data-icon="inline-start" />
              {authSource === "better-auth" ? "PostgreSQL Session" : "Demo Mode"}
            </Badge>

            {previewRoleSlug ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 gap-1.5 border-amber-400/60 bg-amber-500/10 px-2 text-xs text-amber-700 dark:text-amber-300"
                onClick={() => {
                  setPreviewRoleSlug(null);
                  toast.info("Restored default role view");
                }}
              >
                <span className="truncate">Role: {roleName}</span>
                <XIcon className="size-3" />
              </Button>
            ) : (
              <Badge variant="outline" className="hidden text-xs md:inline-flex">
                {roleName}
              </Badge>
            )}
          </div>

          <AppHeaderActions session={session} />
        </header>

        <main className="mx-auto flex w-full max-w-[1280px] min-w-0 flex-1 flex-col gap-5 p-4 md:p-6">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
