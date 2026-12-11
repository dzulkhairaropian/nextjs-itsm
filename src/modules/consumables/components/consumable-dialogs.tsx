"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  ClipboardCheckIcon,
  DownloadIcon,
  LogOutIcon,
  PackagePlusIcon,
  PrinterIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  adjustConsumableStockInStore,
  getNextConsumablehandoverNumber,
  issueConsumableInStore,
  restockConsumableInStore,
  useConsumables,
} from "@/modules/consumables/consumable-store";
import {
  adjustConsumableStockFromUiAction,
  issueConsumableFromUiAction,
  restockConsumableFromUiAction,
} from "@/modules/consumables/ui-actions";
import type { ConsumableRecord } from "@/modules/consumables/mock-consumables";
import { CodeTagBadge } from "@/modules/itam/components/asset-badges";

const DIRECTORY_RECIPIENTS = [
  "Dina Kusuma (FAT)",
  "Rafi Pratama (IT)",
  "Nadia Putri (Sales)",
  "Budi Santoso (SCL)",
];

function RestockBody({
  item,
  suggestedQty,
  onClose,
}: {
  item: ConsumableRecord;
  suggestedQty?: number;
  onClose: () => void;
}) {
  const [qty, setQty] = useState(String(suggestedQty && suggestedQty > 0 ? suggestedQty : 10));
  const [referenceNo, setReferenceNo] = useState(`PO-${item.entityCode}-2612-015`);
  const [source, setSource] = useState("PT Bhinneka Mentari Dimensi");
  const router = useRouter();
  const [notes, setNotes] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numQty = Number(qty);
    if (!Number.isFinite(numQty) || numQty < 1) {
      toast.error("Quantity must be at least 1");
      return;
    }
    const dbRes = await restockConsumableFromUiAction({
      id: item.id,
      quantity: numQty,
      referenceNo,
      source,
      notes,
    });
    if (!dbRes.ok) {
      toast.error("Restock failed", { description: dbRes.error });
      return;
    }
    restockConsumableInStore(item.id, {
      quantity: numQty,
      referenceNo,
      source,
      notes,
    });
    if (dbRes.persisted) router.refresh();
    toast.success(`Restocked +${numQty} ${item.unit} of ${item.sku}`, {
      description: `New balance: ${dbRes.persisted ? dbRes.qtyAvailable : item.qtyAvailable + Math.round(numQty)} ${item.unit}.`,
    });
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-(--pastel-mint) px-3.5 py-2.5 text-xs">
        <div className="flex items-center gap-2">
          <CodeTagBadge code={item.sku} className="bg-card" />
          <span className="font-medium text-foreground">{item.name}</span>
        </div>
        <span className="font-mono text-muted-foreground tabular-nums">
          On hand: {item.qtyAvailable} {item.unit}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-muted-foreground">Quick add:</span>
        {[5, 10, 20, 50].map((preset) => (
          <Button
            key={preset}
            type="button"
            size="xs"
            variant={Number(qty) === preset ? "default" : "outline"}
            onClick={() => setQty(String(preset))}
          >
            +{preset} {item.unit}
          </Button>
        ))}
      </div>

      <FieldGroup>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="restock-qty">
              Quantity Received ({item.unit}) *
            </FieldLabel>
            <Input
              id="restock-qty"
              type="number"
              min={1}
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="font-mono tabular-nums"
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="restock-po">PO / Delivery Ref</FieldLabel>
            <Input
              id="restock-po"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              className="font-mono"
            />
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="restock-source">Supplier / Vendor</FieldLabel>
          <Input
            id="restock-source"
            value={source}
            onChange={(e) => setSource(e.target.value)}
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="restock-notes">Receiving Notes</FieldLabel>
          <Textarea
            id="restock-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Batch inspection, rack shelf placement..."
          />
        </Field>
      </FieldGroup>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">
          <PackagePlusIcon data-icon="inline-start" />
          Confirm Restock
        </Button>
      </DialogFooter>
    </form>
  );
}

export function RestockConsumableDialog({
  item,
  suggestedQty,
  open,
  onOpenChange,
}: {
  item: ConsumableRecord | null;
  suggestedQty?: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Restock Consumable Pool</DialogTitle>
          <DialogDescription>
            Receive incoming stock into warehouse inventory and record the
            replenishment ledger entry.
          </DialogDescription>
        </DialogHeader>
        {item ? (
          <RestockBody
            key={`${item.id}-${suggestedQty ?? 0}`}
            item={item}
            suggestedQty={suggestedQty}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function IssueBody({
  item,
  onClose,
}: {
  item: ConsumableRecord;
  onClose: () => void;
}) {
  const allConsumables = useConsumables();
  const previewhandover = getNextConsumablehandoverNumber(
    allConsumables,
    item.entityCode,
  );
  const [qty, setQty] = useState("1");
  const [recipient, setRecipient] = useState(DIRECTORY_RECIPIENTS[0]);
  const router = useRouter();
  const [notes, setNotes] = useState("Issued for daily employee IT operations.");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numQty = Number(qty);
    if (!Number.isFinite(numQty) || numQty < 1) {
      toast.error("Quantity must be at least 1");
      return;
    }
    const dbRes = await issueConsumableFromUiAction({
      id: item.id,
      quantity: numQty,
      recipient,
      referenceNo: previewhandover,
      notes,
    });
    if (!dbRes.ok) {
      toast.error(dbRes.error);
      return;
    }
    const res = issueConsumableInStore(item.id, {
      quantity: numQty,
      recipient,
      referenceNo: previewhandover,
      notes,
    });
    if (!res.ok) {
      toast.error(res.error ?? "Unable to issue stock");
      return;
    }
    if (dbRes.persisted) router.refresh();
    toast.success(`Issued ${numQty} ${item.unit} of ${item.sku}`, {
      description: `Recorded under ${previewhandover} for ${recipient}.`,
    });
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-(--pastel-lavender) px-3.5 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <CodeTagBadge code={item.sku} className="bg-card" />
          <Badge variant="outline" className="bg-card font-mono">
            {previewhandover}
          </Badge>
        </div>
        <span className="font-mono text-muted-foreground tabular-nums">
          Avail: {item.qtyAvailable} {item.unit}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {DIRECTORY_RECIPIENTS.map((name) => (
          <Button
            key={name}
            type="button"
            size="xs"
            variant={recipient === name ? "default" : "outline"}
            onClick={() => setRecipient(name)}
          >
            {name}
          </Button>
        ))}
      </div>

      <FieldGroup>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="issue-qty">
              Quantity to Issue ({item.unit}) *
            </FieldLabel>
            <Input
              id="issue-qty"
              type="number"
              min={1}
              max={Math.max(1, item.qtyAvailable)}
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="font-mono tabular-nums"
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="issue-recipient">
              Recipient / Dept *
            </FieldLabel>
            <Input
              id="issue-recipient"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
            />
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="issue-notes">Handover Notes</FieldLabel>
          <Textarea
            id="issue-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <FieldDescription>
            Stock deduction is atomic; remaining balance cannot drop below 0.
          </FieldDescription>
        </Field>
      </FieldGroup>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={item.qtyAvailable <= 0}>
          <LogOutIcon data-icon="inline-start" />
          Confirm Issue &amp; Handover
        </Button>
      </DialogFooter>
    </form>
  );
}

export function IssueConsumableDialog({
  item,
  open,
  onOpenChange,
}: {
  item: ConsumableRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Issue Consumable &amp; Generate Handover</DialogTitle>
          <DialogDescription>
            Deduct consumable units from available stock and log an official
            handover entry.
          </DialogDescription>
        </DialogHeader>
        {item ? (
          <IssueBody
            key={item.id}
            item={item}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function AdjustBody({
  item,
  onClose,
}: {
  item: ConsumableRecord;
  onClose: () => void;
}) {
  const [newQty, setNewQty] = useState(String(item.qtyAvailable));
  const router = useRouter();
  const [reason, setReason] = useState(
    "Physical rack stock opname verification.",
  );

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = Number(newQty);
    if (!Number.isFinite(parsed) || parsed < 0) {
      toast.error("Counted stock cannot be negative");
      return;
    }
    const dbRes = await adjustConsumableStockFromUiAction({
      id: item.id,
      newQty: parsed,
      reason,
    });
    if (!dbRes.ok) {
      toast.error("Adjustment failed", { description: dbRes.error });
      return;
    }
    adjustConsumableStockInStore(item.id, {
      newQty: parsed,
      reason,
    });
    if (dbRes.persisted) router.refresh();
    toast.success(`Adjusted ${item.sku} balance to ${parsed} ${item.unit}`);
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-secondary px-3.5 py-2.5 text-xs">
        <CodeTagBadge code={item.sku} className="bg-card" />
        <span className="font-mono text-muted-foreground tabular-nums">
          Current: {item.qtyAvailable} {item.unit}
        </span>
      </div>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="adj-qty">
            Actual Physical Count ({item.unit})
          </FieldLabel>
          <Input
            id="adj-qty"
            type="number"
            min={0}
            value={newQty}
            onChange={(e) => setNewQty(e.target.value)}
            className="font-mono tabular-nums"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="adj-reason">Adjustment Reason</FieldLabel>
          <Textarea
            id="adj-reason"
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </Field>
      </FieldGroup>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">
          <ClipboardCheckIcon data-icon="inline-start" />
          Apply Adjustment
        </Button>
      </DialogFooter>
    </form>
  );
}

export function AdjustStockDialog({
  item,
  open,
  onOpenChange,
}: {
  item: ConsumableRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Stock Opname Adjustment</DialogTitle>
          <DialogDescription>
            Reconcile system stock balance with physical warehouse rack count.
          </DialogDescription>
        </DialogHeader>
        {item ? (
          <AdjustBody
            key={item.id}
            item={item}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

export function ConsumableQrDialog({
  item,
  open,
  onOpenChange,
}: {
  item: ConsumableRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [qrUrl, setQrUrl] = useState("");

  useEffect(() => {
    if (!item) return;
    let active = true;
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "http://localhost:3000";
    QRCode.toDataURL(`${origin}/consumables/${item.id}`, {
      width: 220,
      margin: 1,
      color: { dark: "#1e1b2e", light: "#ffffff" },
    })
      .then((url) => {
        if (active) setQrUrl(url);
      })
      .catch(() => {
        if (active) setQrUrl("");
      });
    return () => {
      active = false;
    };
  }, [item]);

  if (!item) return null;

  function handleDownloadPng() {
    if (!qrUrl || !item) return;
    const link = document.createElement("a");
    link.href = qrUrl;
    link.download = `${item.sku}-rack-qr.png`;
    link.click();
    toast.success(`Downloaded ${item.sku} rack QR sticker`);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Warehouse Rack QR Sticker</DialogTitle>
          <DialogDescription>
            50x30mm shelf &amp; bin identifier label for fast stock opname and
            issue scans.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-4 rounded-lg border border-border bg-secondary p-4">
          {qrUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={qrUrl}
              alt={`Rack QR for ${item.sku}`}
              className="size-24 shrink-0 rounded-lg border border-border bg-card p-1"
            />
          ) : (
            <div className="size-24 shrink-0 rounded-lg border border-border bg-muted" />
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="font-mono text-xs font-semibold text-primary">
              {item.entityCode} · {item.locationName}
            </span>
            <span className="truncate font-mono text-sm font-bold text-foreground tabular-nums">
              {item.sku}
            </span>
            <span className="line-clamp-2 text-xs text-muted-foreground">
              {item.name}
            </span>
            <span className="font-mono text-xs text-muted-foreground">
              Min alert: {item.minAmt} {item.unit}
            </span>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleDownloadPng}>
            <DownloadIcon data-icon="inline-start" />
            Download PNG
          </Button>
          <Button
            onClick={() => {
              if (typeof window !== "undefined") window.print();
            }}
          >
            <PrinterIcon data-icon="inline-start" />
            Print Label
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
