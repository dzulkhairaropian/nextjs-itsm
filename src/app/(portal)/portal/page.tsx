import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  Building2Icon,
  CheckCircle2Icon,
  FileCheck2Icon,
  InfoIcon,
  LaptopIcon,
  PenToolIcon,
  UserIcon,
} from "lucide-react";

import { PortalBrandIdentity } from "@/components/brand-lockup";
import { AppHeaderActions } from "@/components/layout/app-header-actions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { getDemoSession } from "@/modules/iam/demo-session";

export const metadata: Metadata = {
  title: "Employee Portal | ITSM & ITAM Platform",
  description:
    "Self-service employee portal for assigned assets, digital BAST signatures, and IT tickets.",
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
  const session = await getDemoSession();
  if (!session) {
    redirect("/login");
  }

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
          <AlertTitle>Demo User Preview Session</AlertTitle>
          <AlertDescription>
            You are viewing the Employee Self-Service Portal in demo mode. Live
            BAST signing, ticket submission, and asset custody data will be
            connected once PostgreSQL and Better Auth are enabled.
          </AlertDescription>
        </Alert>

        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>My Assigned Assets</CardTitle>
                <Badge variant="secondary">
                  <CheckCircle2Icon data-icon="inline-start" />
                  Deployed
                </Badge>
              </div>
              <CardDescription>
                Company equipment currently assigned to your custody
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-secondary text-foreground">
                  <LaptopIcon className="size-4" />
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <p className="text-sm font-medium text-foreground">
                    Notebook Lenovo ThinkPad
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <code className="rounded-md border border-border bg-secondary px-2 py-0.5 font-mono text-xs tabular-nums">
                      DB/NB/261207/007
                    </code>
                    <code className="rounded-md border border-border bg-secondary px-2 py-0.5 font-mono text-xs tabular-nums">
                      DBNBFAT-001
                    </code>
                  </div>
                </div>
              </div>
              <Separator />
              <p className="text-xs text-muted-foreground">
                Included peripherals: Wireless Mouse Logitech (1 pcs), Laptop
                Bag (1 pcs).
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>Pending BAST Signatures</CardTitle>
                <Badge variant="outline">
                  <PenToolIcon data-icon="inline-start" />
                  Pending Signature
                </Badge>
              </div>
              <CardDescription>
                Handover documents waiting for your digital confirmation
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-secondary text-foreground">
                  <FileCheck2Icon className="size-4" />
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <code className="w-fit rounded-md border border-border bg-secondary px-2 py-0.5 font-mono text-xs tabular-nums">
                    BAST/DB/HO/2612/0001
                  </code>
                  <p className="text-xs text-muted-foreground">
                    1 tracked notebook and 2 consumables ready for signature
                    review in Phase 2.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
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
