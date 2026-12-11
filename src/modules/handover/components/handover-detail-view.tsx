"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  BanIcon,
  CheckCircle2Icon,
  DownloadIcon,
  ExternalLinkIcon,
  FileCheck2Icon,
  LaptopIcon,
  PackageIcon,
  PenToolIcon,
  QrCodeIcon,
  ShieldCheckIcon,
  XCircleIcon,
} from "lucide-react";
import QRCode from "qrcode";
import { toast } from "sonner";

import { useCan } from "@/components/ability-context";
import { CodeChip } from "@/components/ds/code-chip";
import { useTenantHref } from "@/components/tenant-context";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  signOrRejecthandoverInStore,
  voidhandoverInStore,
} from "@/modules/HANDOVER/handover-store";
import { transitionhandoverFromUiAction } from "@/modules/HANDOVER/ui-actions";
import {
  type handoverDocumentRecord,
  type SignatureStroke,
} from "@/modules/HANDOVER/mock-handover";
import { handoverStatusBadge, handoverTypeBadge } from "./handover-badges";
import { SignaturePad, SignaturePreviewCanvas } from "./signature-pad";

export function handoverDetailView({ doc }: { doc: handoverDocumentRecord }) {
  const router = useRouter();
  const tenantHref = useTenantHref();
  const canManagehandover = useCan("assets:checkout", doc.entityCode);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [witnessSignOpen, setWitnessSignOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [signatureData, setSignatureData] = useState<{
    strokes: SignatureStroke[];
    pngDataUrl: string | null;
  }>({ strokes: [], pngDataUrl: null });

  useEffect(() => {
    let active = true;
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "http://localhost:3000";
    const verifyUrl = `${origin}/verify/${doc.verificationToken}`;
    void QRCode.toDataURL(verifyUrl, {
      width: 180,
      margin: 2,
      color: { dark: "#141413", light: "#fffefb" },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [doc.verificationToken]);

  function handleDownloadA4() {
    window.open(
      `/api/pdf/HANDOVER/${encodeURIComponent(doc.id)}?download=1&archive=1`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  async function handleWitnessSign() {
    const dbRes = await transitionhandoverFromUiAction({
      handoverIdOrNumber: doc.id,
      decision: "signed",
      signature: signatureData,
    });
    if (!dbRes.ok) {
      toast.error(dbRes.error);
      return;
    }

    const res = signOrRejecthandoverInStore(doc.id, "signed", {
      actorEmail: doc.receivedByEmail,
      actorName: `${doc.receivedByName} (In-Person Witnessed)`,
      isAdminWitness: true,
      signature: signatureData,
    });
    if (!dbRes.persisted && !res.ok) {
      toast.error(res.error);
      return;
    }
    if (dbRes.persisted) {
      router.refresh();
    }
    toast.success(`Signed ${doc.handoverNumber}`, {
      description: dbRes.persisted
        ? "Digital signature archived to MinIO & locked in PostgreSQL."
        : "Digital signature recorded and document locked.",
    });
    setWitnessSignOpen(false);
  }

  async function handleReject() {
    if (!rejectReason.trim()) {
      toast.error("Please provide a rejection reason.");
      return;
    }
    const dbRes = await transitionhandoverFromUiAction({
      handoverIdOrNumber: doc.id,
      decision: "rejected",
      reason: rejectReason,
    });
    if (!dbRes.ok) {
      toast.error(dbRes.error);
      return;
    }

    const res = signOrRejecthandoverInStore(doc.id, "rejected", {
      actorEmail: "admin@group-a.local",
      actorName: "Alex Pratama",
      isAdminWitness: true,
      reason: rejectReason,
    });
    if (!dbRes.persisted && !res.ok) {
      toast.error(res.error);
      return;
    }
    if (dbRes.persisted) {
      router.refresh();
    }
    toast.success(`Rejected ${doc.handoverNumber}`, {
      description: "Assets & consumables rolled back atomically.",
    });
    setRejectOpen(false);
    setRejectReason("");
  }

  async function handleVoid() {
    const dbRes = await transitionhandoverFromUiAction({
      handoverIdOrNumber: doc.id,
      decision: "void",
      reason: "Voided by IT Admin from Handover Note Detail.",
    });
    if (!dbRes.ok) {
      toast.error(dbRes.error);
      return;
    }

    const res = voidhandoverInStore(doc.id, {
      actorEmail: "admin@group-a.local",
      actorName: "Alex Pratama",
      reason: "Voided by IT Admin from Handover Note Detail.",
    });
    if (!dbRes.persisted && !res.ok) {
      toast.error(res.error);
      return;
    }
    if (dbRes.persisted) {
      router.refresh();
    }
    toast.success(`Voided ${doc.handoverNumber}`, {
      description: "Linked asset custody & consumable stock rolled back.",
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href={tenantHref("/dashboard")}>Dashboard</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href={tenantHref("/handover")}>Handover Notes</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-mono">
                {doc.handoverNumber}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <Button variant="ghost" size="sm" asChild>
          <Link href={tenantHref("/handover")}>
            <ArrowLeftIcon data-icon="inline-start" />
            Back to Handover Ledger
          </Link>
        </Button>
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border bg-(--pastel-lavender) px-6 py-5">
          <div className="flex min-w-0 items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-card text-foreground">
              <FileCheck2Icon className="size-6" />
            </span>
            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-mono text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                  {doc.handoverNumber}
                </h1>
                <handoverStatusBadge status={doc.status} />
                <handoverTypeBadge docType={doc.docType} />
              </div>
              <p className="text-sm text-muted-foreground">
                {doc.entityName} ({doc.entityCode}) · {doc.departmentName} ·{" "}
                {doc.locationName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleDownloadA4}>
              <DownloadIcon data-icon="inline-start" />
              Download A4 Handover PDF
            </Button>
            {doc.status.isPendingSignature ? (
              <>
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/portal/HANDOVER/${doc.id}`}>
                    <PenToolIcon data-icon="inline-start" />
                    Employee Sign Portal
                  </Link>
                </Button>
                {canManagehandover ? (
                  <Button size="sm" onClick={() => setWitnessSignOpen(true)}>
                    <CheckCircle2Icon data-icon="inline-start" />
                    Sign In-Person
                  </Button>
                ) : null}
              </>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 px-6 py-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">
              Issued By (First Party)
            </span>
            <span className="text-sm font-medium text-foreground">
              {doc.issuedByName}
            </span>
            <span className="text-xs text-muted-foreground">
              Issued on {doc.issuedAt}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">
              Received By (Second Party)
            </span>
            <span className="text-sm font-medium text-foreground">
              {doc.receivedByName}
            </span>
            <span className="font-mono text-xs text-muted-foreground">
              {doc.receivedByEmpNo} · {doc.receivedByEmail}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">
              Supervisor / Return Window
            </span>
            <span className="text-sm font-medium text-foreground">
              {doc.supervisorName || "No supervisor listed"}
            </span>
            <span className="text-xs text-muted-foreground">
              {doc.expectedReturnDate
                ? `Return due ${doc.expectedReturnDate}`
                : "Standard custody"}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">
              Verification Token
            </span>
            <div>
              <CodeChip code={doc.verificationToken} />
            </div>
            <Link
              href={`/verify/${doc.verificationToken}`}
              target="_blank"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
            >
              Open public verification
              <ExternalLinkIcon className="size-3" />
            </Link>
          </div>
        </div>
      </section>

      {doc.status.isRejected && doc.rejectionReason ? (
        <Alert variant="destructive">
          <XCircleIcon />
          <AlertTitle>Handover Rejected ({doc.rejectedAt})</AlertTitle>
          <AlertDescription>
            Reason: {doc.rejectionReason} — Linked assets and consumables were
            rolled back once ({doc.rolledBackAt}).
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Bundled Hardware &amp; Supplies ({doc.items.length})</CardTitle>
            <CardDescription>{doc.notes}</CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead className="px-4">Kind</TableHead>
                  <TableHead className="px-4">Primary Tag / SKU</TableHead>
                  <TableHead className="px-4">Item Description</TableHead>
                  <TableHead className="px-4">Serial / Unit</TableHead>
                  <TableHead className="px-4 text-right">Qty</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {doc.items.map((item) => {
                  const targetHref =
                    item.itemKind === "asset"
                      ? tenantHref(`/assets/${item.sourceId}`)
                      : tenantHref(`/consumables/${item.sourceId}`);
                  return (
                    <TableRow key={item.id}>
                      <TableCell className="px-4">
                        <Badge
                          variant={
                            item.itemKind === "asset" ? "secondary" : "outline"
                          }
                          className="gap-1"
                        >
                          {item.itemKind === "asset" ? (
                            <LaptopIcon className="size-3" />
                          ) : (
                            <PackageIcon className="size-3" />
                          )}
                          {item.itemKind === "asset" ? "IT Asset" : "Consumable"}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-4">
                        <div className="flex flex-col gap-0.5">
                          <Link
                            href={targetHref}
                            className="font-mono text-xs font-semibold text-foreground underline-offset-4 hover:underline tabular-nums"
                          >
                            {item.primaryCode}
                          </Link>
                          {item.secondaryCode ? (
                            <span className="font-mono text-[11px] text-muted-foreground">
                              {item.secondaryCode}
                            </span>
                          ) : null}
                        </div>
                      </TableCell>
                      <TableCell className="px-4 text-sm font-medium text-foreground">
                        {item.name}
                      </TableCell>
                      <TableCell className="px-4 font-mono text-xs text-muted-foreground">
                        {item.serialOrUnit}
                      </TableCell>
                      <TableCell className="px-4 text-right font-mono text-xs font-semibold tabular-nums">
                        {item.unitLabel}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheckIcon className="size-4 text-primary" />
                Digital Signature Status
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              {doc.signature ? (
                <>
                  <SignaturePreviewCanvas
                    strokes={doc.signature.strokes}
                    pngDataUrl={doc.signature.pngDataUrl}
                  />
                  <div className="flex flex-col gap-0.5 text-xs">
                    <span className="font-medium text-foreground">
                      Signed by {doc.signature.signerName}
                    </span>
                    <span className="font-mono text-muted-foreground">
                      {doc.signature.signedAt}
                    </span>
                  </div>
                </>
              ) : doc.status.isPendingSignature ? (
                <div className="flex flex-col gap-3">
                  <p className="text-xs text-muted-foreground">
                    Awaiting signature from{" "}
                    <span className="font-medium text-foreground">
                      {doc.receivedByName}
                    </span>
                    .
                  </p>
                  {canManagehandover ? (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setRejectOpen(true)}
                      >
                        <XCircleIcon data-icon="inline-start" />
                        Reject
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={handleVoid}
                      >
                        <BanIcon data-icon="inline-start" />
                        Void
                      </Button>
                    </div>
                  ) : null}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No digital signature recorded ({doc.status.label}).
                </p>
              )}

              <Separator />

              <div className="flex items-center gap-3">
                {qrDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={qrDataUrl}
                    alt={`QR verify ${doc.handoverNumber}`}
                    className="size-20 shrink-0 rounded-lg border border-border bg-white"
                  />
                ) : (
                  <div className="flex size-20 shrink-0 items-center justify-center rounded-lg border border-border bg-muted">
                    <QrCodeIcon className="size-5 text-muted-foreground" />
                  </div>
                )}
                <div className="flex min-w-0 flex-col gap-1 text-xs">
                  <span className="font-medium text-foreground">
                    Data-Minimized QR Verify
                  </span>
                  <span className="text-muted-foreground">
                    Scanning opens `/verify/{doc.verificationToken}` without
                    exposing PII.
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={witnessSignOpen} onOpenChange={setWitnessSignOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>In-Person Witnessed Signature</DialogTitle>
            <DialogDescription>
              Capture recipient signature for {doc.handoverNumber} ({doc.receivedByName}).
            </DialogDescription>
          </DialogHeader>
          <SignaturePad onChange={setSignatureData} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setWitnessSignOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleWitnessSign}>
              <CheckCircle2Icon data-icon="inline-start" />
              Confirm &amp; Lock Signature
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject {doc.handoverNumber}</DialogTitle>
            <DialogDescription>
              Rejecting rolls back linked asset custody to Ready to Deploy and
              restores consumable stock atomically.
            </DialogDescription>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="handover-reject-reason">
              Rejection Reason
            </FieldLabel>
            <Textarea
              id="handover-reject-reason"
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Explain why the handover items could not be accepted..."
            />
          </Field>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleReject}>
              Confirm Reject &amp; Rollback
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
