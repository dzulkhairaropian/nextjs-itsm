"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  BellIcon,
  CheckCheckIcon,
  ChevronsUpDownIcon,
  FileCheck2Icon,
  LayoutDashboardIcon,
  LifeBuoyIcon,
  LogOutIcon,
  PackageIcon,
  PaletteIcon,
  SettingsIcon,
  ShieldCheckIcon,
  UserIcon,
} from "lucide-react";
import { toast } from "sonner";

import { ThemeToggle } from "@/components/theme-toggle";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { demoLogoutAction } from "@/modules/iam/actions";
import type { DemoAccountProfile } from "@/modules/iam/demo-session";

type DemoNotification = {
  id: string;
  title: string;
  detail: string;
  unread: boolean;
  icon: "handover" | "ticket" | "stock";
};

const INITIAL_NOTIFICATIONS: DemoNotification[] = [
  {
    id: "notif-handover-1",
    title: "HANDOVER/DB/HO/2612/0001 awaiting signature",
    detail: "PT Daya Buana handover for 1 laptop and 2 consumables",
    unread: true,
    icon: "handover",
  },
  {
    id: "notif-tkt-1",
    title: "Ticket TKT/DB/2612/0001 assigned",
    detail: "New employee onboarding kit request (Medium priority)",
    unread: true,
    icon: "ticket",
  },
  {
    id: "notif-stk-1",
    title: "Low stock alert: Wireless Mouse",
    detail: "3 pcs remaining at PT Daya Buana warehouse",
    unread: true,
    icon: "stock",
  },
];

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function NotificationIcon({ kind }: { kind: DemoNotification["icon"] }) {
  if (kind === "handover") return <FileCheck2Icon />;
  if (kind === "ticket") return <LifeBuoyIcon />;
  return <PackageIcon />;
}

export function AppHeaderActions({
  session,
}: {
  session: DemoAccountProfile;
}) {
  const [notifications, setNotifications] = useState<DemoNotification[]>(
    INITIAL_NOTIFICATIONS,
  );
  const [isLoggingOut, startLogoutTransition] = useTransition();
  const tenantHref = useTenantHref();
  const tenant = useTenantScope();

  const unreadCount = notifications.filter((n) => n.unread).length;
  const initials = getInitials(session.name);

  function markOneRead(item: DemoNotification) {
    setNotifications((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, unread: false } : n)),
    );
    toast.info(item.title, {
      description: item.detail,
    });
  }

  function markAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }

  return (
    <div className="flex items-center gap-1.5">
      <ThemeToggle />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="relative"
            aria-label={
              unreadCount > 0
                ? `Notifications (${unreadCount} unread)`
                : "Notifications"
            }
          >
            <BellIcon />
            {unreadCount > 0 ? (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-1.5 size-2 rounded-full bg-brand-accent"
              />
            ) : null}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-foreground">
                Notifications
              </span>
              {unreadCount > 0 ? (
                <Badge variant="secondary" className="tabular-nums">
                  {unreadCount} unread
                </Badge>
              ) : (
                <span className="text-xs font-normal text-muted-foreground">
                  All caught up
                </span>
              )}
            </DropdownMenuLabel>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            {notifications.map((item) => (
              <DropdownMenuItem
                key={item.id}
                onSelect={() => markOneRead(item)}
                className="items-start gap-2.5 py-2"
              >
                <NotificationIcon kind={item.icon} />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-medium text-foreground">
                      {item.title}
                    </span>
                    {item.unread ? (
                      <span className="size-1.5 shrink-0 rounded-full bg-brand-accent" />
                    ) : null}
                  </div>
                  <span className="line-clamp-2 text-xs text-muted-foreground">
                    {item.detail}
                  </span>
                </div>
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
          {unreadCount > 0 ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem onSelect={markAllRead}>
                  <CheckCheckIcon />
                  Mark all as read
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="h-9 gap-2 px-2">
            <Avatar size="sm">
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <div className="hidden flex-col items-start text-left sm:flex">
              <span className="text-xs font-medium leading-tight text-foreground">
                {session.name}
              </span>
              <span className="text-[11px] leading-tight text-muted-foreground">
                {session.roleLabel}
              </span>
            </div>
            <ChevronsUpDownIcon data-icon="inline-end" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-medium text-foreground">
                  {session.name}
                </span>
                <Badge variant="outline" className="font-mono">
                  {session.entityCode}
                </Badge>
              </div>
              <span className="truncate text-xs font-normal text-muted-foreground">
                {session.email}
              </span>
            </DropdownMenuLabel>
          </DropdownMenuGroup>

          <DropdownMenuSeparator />

          <DropdownMenuGroup>
            {session.role === "admin" ? (
              <DropdownMenuItem asChild>
                <Link href={tenantHref("/dashboard")}>
                  <LayoutDashboardIcon />
                  Admin Console
                </Link>
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuItem asChild>
              <Link href="/portal">
                <UserIcon />
                Employee Portal
              </Link>
            </DropdownMenuItem>
            {session.role === "admin" ? (
              <DropdownMenuItem asChild>
                <Link href={tenantHref("/settings/appearance")}>
                  <PaletteIcon />
                  Appearance & Branding
                </Link>
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuItem
              onSelect={() =>
                toast.info("Account Preferences", {
                  description:
                    "Profile and notification settings will be enabled in Phase 0.5.",
                })
              }
            >
              <SettingsIcon />
              Account Settings
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() =>
                toast.info(`Entity Scope: ${tenant.entityName}`, {
                  description: `Active route scope: ${tenant.scopeCode} (${session.roleLabel})`,
                })
              }
            >
              <ShieldCheckIcon />
              Entity & Role Scope
            </DropdownMenuItem>
          </DropdownMenuGroup>

          <DropdownMenuSeparator />

          <DropdownMenuGroup>
            <DropdownMenuItem
              variant="destructive"
              disabled={isLoggingOut}
              onSelect={() =>
                startLogoutTransition(() => {
                  void demoLogoutAction();
                })
              }
            >
              <LogOutIcon />
              {isLoggingOut ? "Signing out..." : "Sign out"}
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
