"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  CheckCircle2Icon,
  FileCheck2Icon,
  LaptopIcon,
  PenToolIcon,
} from "lucide-react";

import { useAppAbility } from "@/components/ability-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { usehandoverDocuments } from "@/modules/handover/handover-store";
import { useAssets } from "@/modules/itam/asset-store";
import type { DemoAccountProfile } from "@/modules/iam/demo-session";
import { handoverStatusBadge } from "./handover-badges";

export function PortalhandoverOverview({
  session,
}: {
  session: DemoAccountProfile;
}) {
  const { roleSlug } = useAppAbility();
  const assets = useAssets();
  const handovers = usehandoverDocuments();
  const isStaffView = session.role === "admin" && roleSlug !== "employee";

  const myAssets = useMemo(() => {
    const emailLower = session.email.toLowerCase();
    const matched = assets.filter(
      (a) =>
        a.assignedEmail?.toLowerCase() === emailLower ||
        (isStaffView && a.entityCode === "DB" && a.status.isDeployed),
    );
    return matched.slice(0, 5);
  }, [assets, isStaffView, session.email]);

  const relevanthandovers = useMemo(() => {
    const emailLower = session.email.toLowerCase();
    return handovers.filter(
      (doc) =>
        doc.receivedByEmail.toLowerCase() === emailLower || isStaffView,
    );
  }, [handovers, isStaffView, session.email]);

  const pendinghandovers = relevanthandovers.filter(
    (d) => d.status.isPendingSignature,
  );
  const recentSigned = relevanthandovers.filter((d) => d.status.isSigned).slice(0, 3);

  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Card id="assets" className="scroll-mt-20">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle>My Assigned Assets</CardTitle>
            <Badge variant="secondary">
              <CheckCircle2Icon data-icon="inline-start" />
              {myAssets.length} Active
            </Badge>
          </div>
          <CardDescription>
            Company equipment currently assigned to your custody
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {myAssets.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No hardware units are currently assigned to {session.name}.
            </p>
          ) : (
            myAssets.map((asset, idx) => (
              <div key={asset.id} className="flex flex-col gap-2">
                {idx > 0 ? <Separator /> : null}
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-secondary text-foreground">
                    <LaptopIcon className="size-4" />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <p className="text-sm font-medium text-foreground">
                      {asset.brand} {asset.productName}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      <code className="rounded-md border border-border bg-secondary px-2 py-0.5 font-mono text-xs tabular-nums">
                        {asset.assetTag}
                      </code>
                      <code className="rounded-md border border-border bg-secondary px-2 py-0.5 font-mono text-xs tabular-nums">
                        {asset.deviceName}
                      </code>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card id="handovers" className="scroll-mt-20">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle>Handover Signatures</CardTitle>
            <Badge variant="outline">
              <PenToolIcon data-icon="inline-start" />
              {pendinghandovers.length} Pending
            </Badge>
          </div>
          <CardDescription>
            Review bundled assets &amp; consumables and sign or reject digitally
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {pendinghandovers.length === 0 && recentSigned.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No handover notes queued for {session.name}.
            </p>
          ) : (
            <>
              {pendinghandovers.map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-col gap-2 rounded-lg border border-border bg-(--pastel-lavender)/60 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <code className="rounded-md border border-border bg-card px-2 py-0.5 font-mono text-xs font-semibold tabular-nums">
                      {doc.handoverNumber}
                    </code>
                    <handoverStatusBadge status={doc.status} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {doc.items.length} item(s):{" "}
                    {doc.items.map((i) => i.name).join(", ")}
                  </p>
                  <div className="flex justify-end">
                    <Button size="sm" asChild>
                      <Link href={`/portal/HANDOVER/${doc.id}`}>
                        <PenToolIcon data-icon="inline-start" />
                        Review &amp; Sign
                      </Link>
                    </Button>
                  </div>
                </div>
              ))}

              {recentSigned.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border p-3"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <FileCheck2Icon className="size-4 shrink-0 text-(--status-emerald-fg)" />
                    <div className="min-w-0">
                      <p className="truncate font-mono text-xs font-semibold tabular-nums">
                        {doc.handoverNumber}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        Signed {doc.signedAt} · {doc.items.length} item(s)
                      </p>
                    </div>
                  </div>
                  <Button size="xs" variant="outline" asChild>
                    <Link href={`/portal/HANDOVER/${doc.id}`}>View</Link>
                  </Button>
                </div>
              ))}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
