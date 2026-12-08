import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  Building2Icon,
  InfoIcon,
  UserIcon,
} from "lucide-react";

import { PortalBrandIdentity } from "@/components/brand-lockup";
import { AppHeaderActions } from "@/components/layout/app-header-actions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { actorToSessionProfile, getCurrentActor } from "@/core/auth/session";
import { PortalBastOverview } from "@/modules/bast/components/portal-bast-overview";
import { PortalTicketsPanel } from "@/modules/itsm/components/portal-tickets-panel";
import { PortalKbPanel } from "@/modules/kb/components/portal-kb-panel";

export const instant = false;

export const metadata: Metadata = {
  title: "Employee Portal | ITSM & ITAM Platform",
  description:
    "Self-service employee portal for assigned assets, digital handover signatures, and IT tickets.",
};

function PortalSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4 sm:p-6">
      <Skeleton className="h-14 w-full rounded-lg" />
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-44 w-full rounded-xl" />
      </div>
    </div>
  );
}

async function PortalContent() {
  const actor = await getCurrentActor();
  if (!actor) {
    redirect("/login");
  }
  const session = actorToSessionProfile(actor);

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-border bg-card">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-3">
            <PortalBrandIdentity />
            <Badge variant="outline" className="hidden sm:inline-flex">
              <Building2Icon data-icon="inline-start" />
              {session.entityName}
            </Badge>
            <Badge variant="secondary">
              <UserIcon data-icon="inline-start" />
              Demo Mode
            </Badge>
          </div>

          <AppHeaderActions session={session} />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl min-w-0 flex-1 flex-col gap-6 px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h1 className="text-xl font-semibold tracking-tight text-foreground">
              Welcome, {session.name}
            </h1>
            <p className="text-sm text-muted-foreground">
              {session.email} — {session.roleLabel}
            </p>
          </div>
          <Badge variant="outline" className="font-mono">
            {session.entityCode}
          </Badge>
        </div>

        <Alert>
          <InfoIcon />
          <AlertTitle>Employee Self-Service Portal</AlertTitle>
          <AlertDescription>
            Review your assigned company hardware and digitally sign or reject
            pending handover notes below.
          </AlertDescription>
        </Alert>

        <PortalBastOverview session={session} />
        <PortalTicketsPanel session={session} />
        <PortalKbPanel entityCode={session.entityCode} />
      </main>
    </div>
  );
}

export default function PortalPage() {
  return (
    <Suspense fallback={<PortalSkeleton />}>
      <PortalContent />
    </Suspense>
  );
}
