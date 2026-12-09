"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CpuIcon, PackagePlusIcon } from "lucide-react";
import { toast } from "sonner";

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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  addComponentStockInStore,
  installComponentIntoAssetInStore,
} from "@/modules/components/component-store";
import {
  addComponentStockFromUiAction,
  installComponentFromUiAction,
} from "@/modules/components/ui-actions";
import {
  type ComponentRecord,
  getComponentRemainingQty,
} from "@/modules/components/mock-components";
import { useAssets } from "@/modules/itam/asset-store";
import { CodeTagBadge } from "@/modules/itam/components/asset-badges";

function InstallComponentBody({
  item,
  onClose,
}: {
  item: ComponentRecord;
  onClose: () => void;
}) {
  const assets = useAssets();
  const remaining = getComponentRemainingQty(item);
  const eligibleAssets = useMemo(
    () => assets.filter((a) => !a.status.isTerminal),
    [assets],
  );
  const defaultAsset =
    eligibleAssets.find((a) => a.entityCode === item.entityCode) ??
    eligibleAssets[0];

  const [assetId, setAssetId] = useState(defaultAsset?.id ?? "");
  const [qty, setQty] = useState("1");
  const router = useRouter();
  const [notes, setNotes] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const selectedAsset = eligibleAssets.find((a) => a.id === assetId);
    if (!selectedAsset) {
      toast.error("Select a target asset");
      return;
    }
    const dbRes = await installComponentFromUiAction({
      componentId: item.id,
      assetTagOrId: selectedAsset.assetTag,
      quantity: Number(qty) || 1,
      notes,
    });
    if (!dbRes.ok) {
      toast.error("Installation failed", { description: dbRes.error });
      return;
    }
    const res = installComponentIntoAssetInStore(item.id, {
      asset: selectedAsset,
      quantity: Number(qty) || 1,
      notes,
    });
    if (!res.ok) {
      toast.error(res.error ?? "Unable to install component");
      return;
    }
    if (dbRes.persisted) router.refresh();
    toast.success(`Installed ${item.partCode} into ${selectedAsset.assetTag}`);
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-(--pastel-lavender) px-3.5 py-2.5 text-xs">
        <CodeTagBadge code={item.partCode} className="bg-card" />
        <span className="font-mono text-muted-foreground tabular-nums">
          Spare avail: {remaining} / {item.qtyTotal}
        </span>
      </div>

      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="cmp-install-asset">
            Target Host Asset *
          </FieldLabel>
          <Select value={assetId} onValueChange={setAssetId}>
            <SelectTrigger id="cmp-install-asset">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {eligibleAssets.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.assetTag} ({a.deviceName}) — {a.brand} {a.productName}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldDescription>
            Tracks which hardware unit currently houses this component.
          </FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="cmp-install-qty">Quantity</FieldLabel>
          <Input
            id="cmp-install-qty"
            type="number"
            min={1}
            max={Math.max(1, remaining)}
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            className="font-mono tabular-nums"
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="cmp-install-notes">
            Installation Notes
          </FieldLabel>
          <Textarea
            id="cmp-install-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Upgrade slot, diagnostic verification..."
          />
        </Field>
      </FieldGroup>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={remaining <= 0}>
          <CpuIcon data-icon="inline-start" />
          Install into Asset
        </Button>
      </DialogFooter>
    </form>
  );
}

export function InstallComponentDialog({
  item,
  open,
  onOpenChange,
}: {
  item: ComponentRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Install Component into Asset</DialogTitle>
          <DialogDescription>
            Allocate a spare part from storage and link it to a parent hardware
            unit.
          </DialogDescription>
        </DialogHeader>
        {item ? (
          <InstallComponentBody
            key={item.id}
            item={item}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function ReceiveComponentBody({
  item,
  onClose,
}: {
  item: ComponentRecord;
  onClose: () => void;
}) {
  const router = useRouter();
  const [addQty, setAddQty] = useState("2");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const num = Number(addQty);
    if (!Number.isFinite(num) || num < 1) {
      toast.error("Quantity must be at least 1");
      return;
    }
    const dbRes = await addComponentStockFromUiAction({
      id: item.id,
      addQty: num,
    });
    if (!dbRes.ok) {
      toast.error("Restock failed", { description: dbRes.error });
      return;
    }
    addComponentStockInStore(item.id, num);
    if (dbRes.persisted) router.refresh();
    toast.success(`Added +${num} spare unit(s) to ${item.partCode}`);
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-(--pastel-mint) px-3.5 py-2.5 text-xs">
        <CodeTagBadge code={item.partCode} className="bg-card" />
        <span className="font-mono text-muted-foreground tabular-nums">
          Total pool: {item.qtyTotal}
        </span>
      </div>
      <Field>
        <FieldLabel htmlFor="cmp-add-qty">Units Received</FieldLabel>
        <Input
          id="cmp-add-qty"
          type="number"
          min={1}
          value={addQty}
          onChange={(e) => setAddQty(e.target.value)}
          className="font-mono tabular-nums"
        />
      </Field>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">
          <PackagePlusIcon data-icon="inline-start" />
          Add Spare Stock
        </Button>
      </DialogFooter>
    </form>
  );
}

export function ReceiveComponentDialog({
  item,
  open,
  onOpenChange,
}: {
  item: ComponentRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Receive Spare Components</DialogTitle>
          <DialogDescription>
            Increase total stock count for this internal hardware part.
          </DialogDescription>
        </DialogHeader>
        {item ? (
          <ReceiveComponentBody
            key={item.id}
            item={item}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
