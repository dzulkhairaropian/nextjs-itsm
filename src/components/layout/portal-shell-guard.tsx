import { Suspense } from "react";
import { redirect } from "next/navigation";

import { AbilityProvider } from "@/components/ability-context";
import { PortalShell } from "@/components/layout/portal-shell";
import { TenantProvider } from "@/components/tenant-context";
import { Skeleton } from "@/components/ui/skeleton";
import { actorToSessionProfile, getCurrentActor } from "@/core/auth/session";

function PortalShellSkeleton() {
  return (
    <div className="flex min-h-dvh w-full flex-col gap-6 bg-background p-6">
      <Skeleton className="h-14 w-full rounded-lg" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
        <Skeleton className="h-28 w-full rounded-xl" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-44 w-full rounded-xl" />
      </div>
    </div>
  );
}

async function AuthenticatedPortalInner({
  children,
}: {
  children: React.ReactNode;
}) {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  const session = actorToSessionProfile(actor);
  const scopeCode =
    actor.homeEntityCode === "GRPA" ? "GRPA" : actor.homeEntityCode;

  return (
    <TenantProvider scopeCode={scopeCode}>
      <AbilityProvider
        sessionRole={session.role}
        sessionEmail={session.email}
        actorPermissions={Array.from(actor.permissions)}
        actorRoleSlug={actor.roleSlug}
        actorRoleName={actor.roleLabel}
        authSource={actor.authSource}
      >
        <PortalShell session={session} authSource={actor.authSource}>
          {children}
        </PortalShell>
      </AbilityProvider>
    </TenantProvider>
  );
}

export function PortalShellGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<PortalShellSkeleton />}>
      <AuthenticatedPortalInner>{children}</AuthenticatedPortalInner>
    </Suspense>
  );
}
