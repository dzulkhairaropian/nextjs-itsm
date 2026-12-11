"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { KeyRoundIcon, LaptopIcon, UserIcon } from "lucide-react";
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
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useAssets } from "@/modules/itam/asset-store";
import { CodeTagBadge } from "@/modules/itam/components/asset-badges";
import { allocateLicenseSeatInStore } from "@/modules/licenses/license-store";
import { allocateLicenseSeatFromUiAction } from "@/modules/licenses/ui-actions";
import {
  getAvailableSeatsCount,
  type LicenseRecord,
} from "@/modules/licenses/mock-licenses";

const DIRECTORY_USERS = [
  {
    id: "u-dina",
    name: "Dina Kusuma",
    meta: "dina.kusuma@dayabuana.co.id · FAT",
  },
  {
    id: "u-rafi",
    name: "Rafi Pratama",
    meta: "rafi.pratama@dayabuana.co.id · IT",
  },
  {
    id: "u-nadia",
    name: "Nadia Putri",
    meta: "nadia.putri@ptabc.co.id · SLS",
  },
  {
    id: "u-budi",
    name: "Budi Santoso",
    meta: "budi.santoso@dayabuana.co.id · SCL",
  },
];

function AllocateSeatBody({
  license,
  seatId,
  onClose,
}: {
  license: LicenseRecord;
  seatId?: string;
  onClose: () => void;
}) {
  const assets = useAssets();
  const eligibleAssets = useMemo(
    () => assets.filter((a) => !a.status.isTerminal),
    [assets],
  );

  const [targetType, setTargetType] = useState<"user" | "asset">("user");
  const [selectedUserId, setSelectedUserId] = useState(DIRECTORY_USERS[0].id);
  const [customName, setCustomName] = useState("");
  const [selectedAssetId, setSelectedAssetId] = useState(
    eligibleAssets[0]?.id ?? "",
  );
  const router = useRouter();
  const [notes, setNotes] = useState("");

  const available = getAvailableSeatsCount(license);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (targetType === "user") {
      const userObj = DIRECTORY_USERS.find((u) => u.id === selectedUserId);
      const name = customName.trim() || userObj?.name || "";
      if (!name) {
        toast.error("Select or enter an employee name");
        return;
      }
      const emailMeta = userObj?.meta.split(" · ")[0];
      const dbRes = await allocateLicenseSeatFromUiAction({
        licenseId: license.id,
        seatId,
        assignedType: "user",
        assignedName: name,
        assignedMeta: emailMeta,
        notes,
      });
      if (!dbRes.ok) {
        toast.error(dbRes.error);
        return;
      }
      const res = allocateLicenseSeatInStore(license.id, {
        seatId,
        assignedType: "user",
        assignedTargetId: userObj?.id ?? `u-${Date.now()}`,
        assignedName: name,
        assignedMeta: userObj?.meta ?? `${license.entityCode} Directory User`,
        notes,
      });
      if (!res.ok) {
        toast.error(res.error ?? "Unable to allocate seat");
        return;
      }
      if (dbRes.persisted) router.refresh();
      toast.success(`Allocated seat to ${name}`);
      onClose();
      return;
    }

    const assetObj = eligibleAssets.find((a) => a.id === selectedAssetId);
    if (!assetObj) {
      toast.error("Select a target asset");
      return;
    }
    const dbRes = await allocateLicenseSeatFromUiAction({
      licenseId: license.id,
      seatId,
      assignedType: "asset",
      assignedName: assetObj.assetTag,
      notes,
    });
    if (!dbRes.ok) {
      toast.error(dbRes.error);
      return;
    }
    const res = allocateLicenseSeatInStore(license.id, {
      seatId,
      assignedType: "asset",
      assignedTargetId: assetObj.id,
      assignedName: assetObj.assetTag,
      assignedMeta: `${assetObj.deviceName} · ${assetObj.brand} ${assetObj.productName}`,
      notes,
    });
    if (!res.ok) {
      toast.error(res.error ?? "Unable to allocate seat");
      return;
    }
    if (dbRes.persisted) router.refresh();
    toast.success(`Allocated seat to ${assetObj.assetTag}`);
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-(--pastel-lavender) px-3.5 py-2.5 text-xs">
        <CodeTagBadge code={license.licenseCode} className="bg-card" />
        <span className="font-mono text-muted-foreground tabular-nums">
          {available} of {license.totalSeats} seats open
        </span>
      </div>

      <Tabs
        value={targetType}
        onValueChange={(v) => setTargetType(v as "user" | "asset")}
      >
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="user" className="gap-1.5">
            <UserIcon data-icon="inline-start" />
            Assign to Employee
          </TabsTrigger>
          <TabsTrigger value="asset" className="gap-1.5">
            <LaptopIcon data-icon="inline-start" />
            Assign to IT Asset
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <FieldGroup>
        {targetType === "user" ? (
          <>
            <Field>
              <FieldLabel htmlFor="seat-user">Employee Directory</FieldLabel>
              <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                <SelectTrigger id="seat-user">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {DIRECTORY_USERS.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.name} — {u.meta}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="seat-custom-user">
                Or Custom Recipient Name
              </FieldLabel>
              <Input
                id="seat-custom-user"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Optional override name..."
              />
            </Field>
          </>
        ) : (
          <Field>
            <FieldLabel htmlFor="seat-asset">Target IT Asset</FieldLabel>
            <Select value={selectedAssetId} onValueChange={setSelectedAssetId}>
              <SelectTrigger id="seat-asset">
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
          </Field>
        )}

        <Field>
          <FieldLabel htmlFor="seat-notes">Allocation Notes</FieldLabel>
          <Textarea
            id="seat-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ticket ref, activation timestamp, or role..."
          />
        </Field>
      </FieldGroup>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" disabled={available <= 0}>
          <KeyRoundIcon data-icon="inline-start" />
          Allocate Seat
        </Button>
      </DialogFooter>
    </form>
  );
}

export function AllocateSeatDialog({
  license,
  seatId,
  open,
  onOpenChange,
}: {
  license: LicenseRecord | null;
  seatId?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Allocate License Seat</DialogTitle>
          <DialogDescription>
            Assign a seat exclusively to either an Employee User or an IT Asset.
          </DialogDescription>
        </DialogHeader>
        {license ? (
          <AllocateSeatBody
            key={`${license.id}-${seatId ?? "auto"}`}
            license={license}
            seatId={seatId}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
