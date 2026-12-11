"use client";

import Link from "next/link";
import {
  CheckCircle2Icon,
  FileCheck2Icon,
  ShieldAlertIcon,
  ShieldCheckIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  getPublichandoverVerificationSummary,
  usehandoverDocuments,
} from "@/modules/handover/handover-store";
import type { PublichandoverVerificationSummary } from "@/modules/handover/queries";
import { handoverStatusBadge } from "./handover-badges";

export function handoverVerifyView({
  token,
  serverSummary = null,
}: {
  token: string;
  serverSummary?: PublichandoverVerificationSummary | null;
}) {
  const docs = usehandoverDocuments();
  const summary = serverSummary ?? getPublichandoverVerificationSummary(docs, token);

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-xl flex-col justify-center px-4 py-10">
      <Card className="overflow-hidden">
        <CardHeader className="border-b border-border bg-(--pastel-lavender)">
          <div className="flex items-center justify-between gap-2">
            <Badge variant="outline" className="gap-1 bg-card">
              <ShieldCheckIcon className="size-3.5 text-primary" />
              Handover Verification
            </Badge>
            {summary ? <handoverStatusBadge status={summary.status} /> : null}
          </div>
          <CardTitle className="mt-2 font-mono text-lg tabular-nums">
            {summary ? summary.handoverNumber : token}
          </CardTitle>
          <CardDescription>
            Data-minimized document authenticity check (SEC-02 compliant: no
            employee PII or full PDF download exposed publicly).
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-5">
          {!summary ? (
            <div className="flex flex-col items-center gap-2 py-6 text-center">
              <ShieldAlertIcon className="size-8 text-(--status-rose-fg)" />
              <p className="text-sm font-semibold text-foreground">
                Verification Token Not Found
              </p>
              <p className="text-xs text-muted-foreground">
                No handover note matches token &ldquo;{token}&rdquo;.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Issuing Entity</span>
                <span className="font-medium text-foreground">
                  {summary.entityName} ({summary.entityCode})
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Document Type</span>
                <span className="font-medium text-foreground">
                  {summary.docTypeLabel}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">
                  Recipient (Masked Initials)
                </span>
                <span className="font-mono font-semibold text-foreground">
                  {summary.recipientInitials}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Issued Date</span>
                <span className="font-mono text-foreground tabular-nums">
                  {summary.issuedAt}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Signed Timestamp</span>
                <span className="font-mono text-foreground tabular-nums">
                  {summary.signedAt ?? "Not signed yet"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Total Line Units</span>
                <span className="font-mono font-semibold text-foreground tabular-nums">
                  {summary.itemCount} unit(s)
                </span>
              </div>

              <Separator className="my-1" />

              <div className="flex items-center gap-2 rounded-lg border border-border bg-secondary/50 p-3 text-xs text-muted-foreground">
                {summary.status.isSigned ? (
                  <CheckCircle2Icon className="size-4 shrink-0 text-(--status-emerald-fg)" />
                ) : (
                  <FileCheck2Icon className="size-4 shrink-0 text-primary" />
                )}
                <span>
                  {summary.status.isSigned
                    ? "This handover note is digitally signed and authentic."
                    : `Current document state: ${summary.status.label}.`}
                </span>
              </div>
            </div>
          )}
        </CardContent>

        <CardFooter className="justify-between border-t border-border pt-4">
          <span className="text-xs text-muted-foreground">
            ITSM &amp; ITAM Platform
          </span>
          <Button variant="outline" size="sm" asChild>
            <Link href="/login">Sign In to View Full Record</Link>
          </Button>
        </CardFooter>
      </Card>
    </main>
  );
}
