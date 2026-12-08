import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { PortalBrandIdentity } from "@/components/brand-lockup";
import { AppHeaderActions } from "@/components/layout/app-header-actions";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BastPortalSignView } from "@/modules/bast/components/bast-portal-sign-view";
import { MOCK_BAST_DOCUMENTS } from "@/modules/bast/mock-bast";
import { getDemoSession } from "@/modules/iam/demo-session";

export const instant = false;

export const metadata: Metadata = {
  title: "Sign Handover Note | Employee Portal",
  description: "Review and digitally sign your equipment handover note.",
};

export function generateStaticParams() {
  return MOCK_BAST_DOCUMENTS.map((doc) => ({ id: doc.id }));
}

async function PortalBastSignLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getDemoSession();
  if (!session) {
    redirect("/login");
  }
  const { id } = await params;

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-border bg-card">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-3">
            <PortalBrandIdentity />
            <Badge variant="outline" className="hidden sm:inline-flex">
              {session.entityName}
            </Badge>
          </div>
          <AppHeaderActions session={session} />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-6">
        <BastPortalSignView bastId={id} session={session} />
      </main>
    </div>
  );
}

export default function PortalBastSignPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<Skeleton className="h-screen w-full" />}>
      <PortalBastSignLoader params={params} />
    </Suspense>
  );
}
