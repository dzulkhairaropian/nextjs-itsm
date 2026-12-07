"use client";

import Link from "next/link";

import { BrandMarkIcon } from "@/components/brand-mark";
import { useBranding } from "@/components/branding-provider";
import { Badge } from "@/components/ui/badge";

export function AuthBrandDesktopHeader() {
  const { branding } = useBranding();

  return (
    <div className="flex items-center justify-between gap-3">
      <Link
        href="/login"
        className="flex items-center gap-3 rounded-lg focus-visible:outline-2"
      >
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <BrandMarkIcon icon={branding.brandIcon} className="size-5" />
        </span>
        <span className="flex flex-col">
          <span className="text-sm font-semibold leading-tight text-foreground">
            {branding.appName}
          </span>
          <span className="text-xs text-muted-foreground">
            Service Desk and Asset Operations
          </span>
        </span>
      </Link>
      <Badge variant="secondary">{branding.workspaceTagline}</Badge>
    </div>
  );
}

export function AuthBrandMobileHeader() {
  const { branding } = useBranding();

  return (
    <Link href="/login" className="flex items-center gap-2.5 lg:hidden">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <BrandMarkIcon icon={branding.brandIcon} className="size-4" />
      </span>
      <span className="text-sm font-semibold text-foreground">
        {branding.appName}
      </span>
    </Link>
  );
}

export function PortalBrandIdentity() {
  const { branding } = useBranding();

  return (
    <>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <BrandMarkIcon icon={branding.brandIcon} className="size-4" />
      </span>
      <span className="truncate text-sm font-semibold text-foreground">
        {branding.portalTitle}
      </span>
    </>
  );
}
