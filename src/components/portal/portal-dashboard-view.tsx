"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  BookOpenIcon,
  CheckCircle2Icon,
  LaptopIcon,
  LifeBuoyIcon,
  PenToolIcon,
} from "lucide-react";

import { useAppAbility } from "@/components/ability-context";
import { KpiMetricCard } from "@/components/ds/module-section-header";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PortalhandoverOverview } from "@/modules/HANDOVER/components/portal-handover-overview";
import { usehandoverDocuments } from "@/modules/HANDOVER/handover-store";
import type { DemoAccountProfile } from "@/modules/iam/demo-session";
import { useAssets } from "@/modules/itam/asset-store";
import { PortalTicketsPanel } from "@/modules/itsm/components/portal-tickets-panel";
import { useTickets } from "@/modules/itsm/ticket-store";
import { PortalKbPanel } from "@/modules/kb/components/portal-kb-panel";
import { useKbArticles } from "@/modules/kb/kb-store";
import { PortalRequestsPanel } from "@/modules/requests/components/portal-requests-panel";

export function PortalDashboardView({
  session,
}: {
  session: DemoAccountProfile;
}) {
  const { roleSlug, roleName } = useAppAbility();
  const assets = useAssets();
  const handovers = usehandoverDocuments();
  const tickets = useTickets();
  const articles = useKbArticles();

  const isStaffView = session.role === "admin" && roleSlug !== "employee";
  const emailLower = session.email.toLowerCase();

  const assignedCount = useMemo(
    () =>
      assets.filter(
        (a) =>
          a.assignedEmail?.toLowerCase() === emailLower ||
          (isStaffView && a.entityCode === "DB" && a.status.isDeployed),
      ).length,
    [assets, emailLower, isStaffView],
  );

  const pendingHandovers = useMemo(
    () =>
      handovers.filter(
        (doc) =>
          doc.status.isPendingSignature &&
          (doc.receivedByEmail.toLowerCase() === emailLower || isStaffView),
      ),
    [handovers, emailLower, isStaffView],
  );

  const openTicketsCount = useMemo(
    () =>
      tickets.filter(
        (t) =>
          !t.status.isClosed &&
          !t.status.isResolved &&
          (t.requesterEmail.toLowerCase() === emailLower || isStaffView),
      ).length,
    [emailLower, isStaffView, tickets],
  );

  const kbCount = useMemo(
    () =>
      articles.filter(
        (a) =>
          a.isPublished &&
          a.audience === "public_portal" &&
          (a.entityCode === "GRPA" || a.entityCode === session.entityCode),
      ).length,
    [articles, session.entityCode],
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Welcome, {session.name}
          </h1>
          <p className="text-sm text-muted-foreground">
            {session.email} · {roleName}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="font-mono">
            {session.entityCode}
          </Badge>
          <Badge variant="secondary">{roleName}</Badge>
        </div>
      </div>

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiMetricCard
          tone="lavender"
          label="My Assigned Hardware"
          value={assignedCount}
          hint="Active equipment in custody"
          icon={<LaptopIcon className="size-4 text-primary" />}
        />
        <KpiMetricCard
          tone={pendingHandovers.length > 0 ? "peach" : "mint"}
          label="Pending Signatures"
          value={pendingHandovers.length}
          hint={
            pendingHandovers.length > 0
              ? "Handover notes waiting sign-off"
              : "All handovers signed"
          }
          icon={
            pendingHandovers.length > 0 ? (
              <PenToolIcon className="size-4 text-(--status-amber-fg)" />
            ) : (
              <CheckCircle2Icon className="size-4 text-(--status-emerald-fg)" />
            )
          }
        />
        <KpiMetricCard
          tone="blush"
          label="Open Service Tickets"
          value={openTicketsCount}
          hint="Active incidents & requests"
          icon={<LifeBuoyIcon className="size-4 text-(--status-rose-fg)" />}
        />
        <KpiMetricCard
          tone="mint"
          label="Self-Service Guides"
          value={kbCount}
          hint={`Published for ${session.entityCode}`}
          icon={<BookOpenIcon className="size-4 text-(--status-emerald-fg)" />}
        />
      </div>

      {pendingHandovers.length > 0 ? (
        <Alert>
          <PenToolIcon />
          <AlertTitle>
            {pendingHandovers.length} Handover Note
            {pendingHandovers.length > 1 ? "s" : ""} Awaiting Your Signature
          </AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>
              Review the hardware serial numbers and accessories before confirming
              your digital handover signature.
            </span>
            <Button size="sm" asChild>
              <Link href={`/portal/HANDOVER/${pendingHandovers[0].id}`}>
                Review &amp; Sign Now
              </Link>
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <PortalhandoverOverview session={session} />

      <section id="requests" className="scroll-mt-20">
        <PortalRequestsPanel session={session} />
      </section>

      <section id="tickets" className="scroll-mt-20">
        <PortalTicketsPanel session={session} />
      </section>

      <section id="kb" className="scroll-mt-20">
        <PortalKbPanel entityCode={session.entityCode} />
      </section>
    </div>
  );
}
