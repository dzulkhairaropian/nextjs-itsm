"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  DownloadIcon,
  FileCheck2Icon,
  LaptopIcon,
  PackageIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  XCircleIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import {
  signOrRejecthandoverInStore,
  usehandoverDocuments,
} from "@/modules/HANDOVER/handover-store";
import { transitionhandoverFromUiAction } from "@/modules/HANDOVER/ui-actions";
import type { SignatureStroke } from "@/modules/HANDOVER/mock-handover";
import type { DemoAccountProfile } from "@/modules/iam/demo-session";
import { handoverStatusBadge, handoverTypeBadge } from "./handover-badges";
import { SignaturePad, SignaturePreviewCanvas } from "./signature-pad";

export function handoverPortalSignView({
  handoverId,
  session,
}: {
  handoverId: string;
  session: DemoAccountProfile;
}) {
  const router = useRouter();
  const docs = usehandoverDocuments();
  const doc = docs.find(
    (d) =>
      d.id === handoverId ||
      d.verificationToken.toLowerCase() === handoverId.toLowerCase(),
  );

  const [signatureData, setSignatureData] = useState<{
    strokes: SignatureStroke[];
    pngDataUrl: string | null;
  }>({ strokes: [], pngDataUrl: null });
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  if (!doc) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Handover Note Not Found</CardTitle>
          <CardDescription>
            No handover note matching &ldquo;{handoverId}&rdquo; was found.
          </CardDescription>
        </CardHeader>
        <CardFooter>
          <Button asChild variant="outline">
            <Link href="/portal">
              <ArrowLeftIcon data-icon="inline-start" />
              Back to Employee Portal
            </Link>
          </Button>
        </CardFooter>
      </Card>
    );
  }

  const isDesignatedRecipient =
    doc.receivedByEmail.toLowerCase() === session.email.toLowerCase();
  const isAdminWitness = session.role === "admin";
  const canSign = isDesignatedRecipient || isAdminWitness;

  async function handleConfirmSign() {
    if (!doc) return;
    const dbRes = await transitionhandoverFromUiAction({
      handoverIdOrNumber: doc.id,
      decision: "signed",
      signature: signatureData,
    });
    if (!dbRes.ok) {
      toast.error("Unable to sign handover note", { description: dbRes.error });
      return;
    }

    const res = signOrRejecthandoverInStore(doc.id, "signed", {
      actorEmail: session.email,
      actorName: session.name,
      isAdminWitness,
      signature: signatureData,
    });
    if (!dbRes.persisted && !res.ok) {
      toast.error("Unable to sign handover note", { description: res.error });
      return;
    }
    if (dbRes.persisted) {
      router.refresh();
    }
    toast.success(`Signed ${doc.handoverNumber}`, {
      description: dbRes.persisted
        ? "Digital signature archived to MinIO & locked in PostgreSQL."
        : "Digital handover signature saved and verified.",
    });
  }

  async function handleConfirmReject() {
    if (!doc) return;
    if (!rejectReason.trim()) {
      toast.error("Enter a rejection reason.");
      return;
    }
    const dbRes = await transitionhandoverFromUiAction({
      handoverIdOrNumber: doc.id,
      decision: "rejected",
      reason: rejectReason,
    });
    if (!dbRes.ok) {
      toast.error("Unable to reject handover note", { description: dbRes.error });
      return;
    }

    const res = signOrRejecthandoverInStore(doc.id, "rejected", {
      actorEmail: session.email,
      actorName: session.name,
      isAdminWitness,
      reason: rejectReason,
    });
    if (!dbRes.persisted && !res.ok) {
      toast.error("Unable to reject handover note", { description: res.error });
      return;
    }
    if (dbRes.persisted) {
      router.refresh();
    }
    toast.success(`Rejected ${doc.handoverNumber}`, {
      description: "Assigned items & consumable stock rolled back safely.",
    });
    setRejectOpen(false);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" asChild>
            <Link href="/portal">
              <ArrowLeftIcon data-icon="inline-start" />
              Employee Portal
            </Link>
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <a
              href={`/api/pdf/HANDOVER/${encodeURIComponent(doc.id)}?download=1`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <DownloadIcon data-icon="inline-start" />
              Download PDF
            </a>
          </Button>
          {isAdminWitness ? (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/c/${doc.entityCode}/HANDOVER/${doc.id}`}>
                View in Admin Console
              </Link>
            </Button>
          ) : null}
        </div>
      </div>

      <Card className="overflow-hidden">
        <CardHeader className="border-b border-border bg-(--pastel-lavender)">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl border border-border bg-card">
                <FileCheck2Icon className="size-5 text-primary" />
              </span>
              <div>
                <CardTitle className="font-mono text-lg tabular-nums">
                  {doc.handoverNumber}
                </CardTitle>
                <CardDescription>
                  {doc.entityName} · Issued {doc.issuedAt} by {doc.issuedByName}
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <handoverTypeBadge docType={doc.docType} />
              <handoverStatusBadge status={doc.status} />
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-5 pt-5">
          {!canSign ? (
            <Alert variant="destructive">
              <ShieldAlertIcon />
              <AlertTitle>Principal Verification Mismatch</AlertTitle>
              <AlertDescription>
                This handover note is addressed to {doc.receivedByName} (
                {doc.receivedByEmail}). Only the designated recipient can sign
                or reject it.
              </AlertDescription>
            </Alert>
          ) : null}

          <div className="grid gap-3 rounded-xl border border-border bg-secondary/40 p-4 text-xs sm:grid-cols-3">
            <div>
              <span className="text-muted-foreground">Recipient</span>
              <p className="font-semibold text-foreground">
                {doc.receivedByName}
              </p>
              <p className="font-mono text-muted-foreground">
                {doc.receivedByEmpNo}
              </p>
            </div>
            <div>
              <span className="text-muted-foreground">Department &amp; Site</span>
              <p className="font-semibold text-foreground">
                {doc.departmentName} ({doc.departmentCode})
              </p>
              <p className="text-muted-foreground">{doc.locationName}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Notes</span>
              <p className="text-foreground">{doc.notes}</p>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold text-foreground">
              Items Included in This Handover ({doc.items.length})
            </h2>
            <div className="divide-y divide-border rounded-xl border border-border">
              {doc.items.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="flex size-8 items-center justify-center rounded-lg border border-border bg-secondary">
                      {item.itemKind === "asset" ? (
                        <LaptopIcon className="size-4" />
                      ) : (
                        <PackageIcon className="size-4" />
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {item.name}
                      </p>
                      <p className="font-mono text-xs text-muted-foreground">
                        {item.primaryCode}
                        {item.secondaryCode ? ` · ${item.secondaryCode}` : ""} ·{" "}
                        {item.serialOrUnit}
                      </p>
                    </div>
                  </div>
                  <Badge variant="outline" className="font-mono">
                    {item.unitLabel}
                  </Badge>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {doc.status.isPendingSignature ? (
            <div className="flex flex-col gap-4">
              <div className="flex items-start gap-2 rounded-xl border border-border bg-(--pastel-mint) p-3 text-xs text-(--status-emerald-fg)">
                <ShieldCheckIcon className="mt-0.5 size-4 shrink-0" />
                <span>
                  By signing below, you confirm receipt of all items listed above
                  in working order under company IT custody policy.
                </span>
              </div>

              <SignaturePad onChange={setSignatureData} disabled={!canSign} />

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  disabled={!canSign}
                  onClick={() => setRejectOpen(true)}
                >
                  <XCircleIcon data-icon="inline-start" />
                  Reject Handover
                </Button>
                <Button
                  type="button"
                  disabled={!canSign}
                  onClick={handleConfirmSign}
                >
                  <CheckCircle2Icon data-icon="inline-start" />
                  Sign &amp; Accept Custody
                </Button>
              </div>
            </div>
          ) : doc.signature ? (
            <div className="flex flex-col gap-3">
              <h3 className="text-sm font-semibold text-foreground">
                Confirmed Signature
              </h3>
              <SignaturePreviewCanvas
                strokes={doc.signature.strokes}
                pngDataUrl={doc.signature.pngDataUrl}
              />
              <p className="font-mono text-xs text-muted-foreground">
                Signed by {doc.signature.signerName} on {doc.signature.signedAt}
              </p>
            </div>
          ) : (
            <Alert variant="destructive">
              <XCircleIcon />
              <AlertTitle>Document {doc.status.label}</AlertTitle>
              <AlertDescription>
                {doc.rejectionReason ||
                  "This handover is closed and no longer accepts signatures."}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject {doc.handoverNumber}?</DialogTitle>
            <DialogDescription>
              All hardware and consumable items in this handover note will be returned to
              warehouse stock automatically.
            </DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="portal-reject-reason">Reason</FieldLabel>
            <Textarea
              id="portal-reject-reason"
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g., Wrong laptop model or damaged accessory..."
            />
          </Field>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleConfirmReject}>
              Confirm Rejection
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
