import { Suspense } from "react";
import { redirect } from "next/navigation";

import { AbilityProvider } from "@/components/ability-context";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { TenantProvider } from "@/components/tenant-context";
import { Skeleton } from "@/components/ui/skeleton";
import { getDemoSession } from "@/modules/iam/demo-session";

function WorkspaceShellSkeleton() {
  return (
    <div className="flex min-h-dvh w-full flex-col gap-6 bg-background p-6">
      <Skeleton className="h-14 w-full rounded-lg" />
      <div className="grid gap-4 md:grid-cols-3">
        <Skeleton className="h-36 w-full rounded-xl" />
        <Skeleton className="h-36 w-full rounded-xl" />
        <Skeleton className="h-36 w-full rounded-xl" />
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
  const session = await getDemoSession();
  if (!session || session.role !== "admin") {
    redirect("/login");
  }

  return (
    <TenantProvider scopeCode={scopeCode}>
      <AbilityProvider sessionRole={session.role} sessionEmail={session.email}>
        <DashboardShell session={session}>{children}</DashboardShell>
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
