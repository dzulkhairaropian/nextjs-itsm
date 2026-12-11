import { Suspense } from "react";
import { redirect } from "next/navigation";

import { AbilityProvider } from "@/components/ability-context";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { TenantProvider } from "@/components/tenant-context";
import { Skeleton } from "@/components/ui/skeleton";
import { actorToSessionProfile, getCurrentActor } from "@/core/auth/session";
import { isGroupScopeCode } from "@/lib/design-system";
import { loadTenantScopeDataForCurrentActor } from "@/modules/org/queries";

function WorkspaceShellSkeleton() {
  return (
    <div className="flex min-h-dvh w-full flex-col gap-6 bg-background p-6">
      <Skeleton className="h-14 w-full rounded-lg" />
      <div className="grid gap-4 md:grid-cols-3">
        <Skeleton className="h-36 w-full rounded-lg" />
        <Skeleton className="h-36 w-full rounded-lg" />
        <Skeleton className="h-36 w-full rounded-lg" />
      </div>
    </div>
  );
}

async function AuthenticatedWorkspaceInner({
  scopeCode,
  children,
}: {
  scopeCode: string;
  children: React.ReactNode;
}) {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }

  if (actor.roleSlug === "employee") {
    redirect("/portal");
  }

  const wantsGroup = isGroupScopeCode(scopeCode);
  const canAccessScope = wantsGroup
    ? actor.allowedPaths.includes("grpa")
    : actor.allowedPaths.includes("grpa") ||
      actor.allowedEntityCodes.includes(scopeCode.toUpperCase());

  if (!canAccessScope) {
    const safeHome =
      actor.homeEntityCode === "GRPA" ? "DB" : actor.homeEntityCode;
    redirect(`/c/${safeHome}/dashboard`);
  }

  const session = actorToSessionProfile(actor);

  const tenantScope =
    actor.authSource === "better-auth"
      ? await loadTenantScopeDataForCurrentActor(scopeCode)
      : null;

  return (
    <TenantProvider
      scopeCode={scopeCode}
      scopeOptions={tenantScope?.companies}
      groupOption={tenantScope?.group}
    >
      <AbilityProvider
        sessionRole={session.role}
        sessionEmail={session.email}
        actorPermissions={Array.from(actor.permissions)}
        actorRoleSlug={actor.roleSlug}
        actorRoleName={actor.roleLabel}
        authSource={actor.authSource}
      >
        <DashboardShell session={session} authSource={actor.authSource}>
          {children}
        </DashboardShell>
      </AbilityProvider>
    </TenantProvider>
  );
}

export function WorkspaceShellGuard({
  scopeCode,
  children,
}: {
  scopeCode: string;
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<WorkspaceShellSkeleton />}>
      <AuthenticatedWorkspaceInner scopeCode={scopeCode}>
        {children}
      </AuthenticatedWorkspaceInner>
    </Suspense>
  );
}
