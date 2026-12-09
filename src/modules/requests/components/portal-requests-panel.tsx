"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardListIcon, PlusIcon, SendIcon } from "lucide-react";
import { toast } from "sonner";

import { CodeChip } from "@/components/ds/code-chip";
import { ToneBadge } from "@/components/ds/tone-badge";
import { Badge } from "@/components/ui/badge";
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
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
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
import { useConsumables } from "@/modules/consumables/consumable-store";
import type { DemoAccountProfile } from "@/modules/iam/demo-session";
import {
  REQUEST_STATUS_META,
  type RequestType,
} from "@/modules/requests/mock-requests";
import {
  submitRequestInStore,
  useAssetKits,
  useAssetRequests,
} from "@/modules/requests/request-store";
import { submitRequestFromUiAction } from "@/modules/requests/ui-actions";

export function PortalRequestsPanel({
  session,
}: {
  session: DemoAccountProfile;
}) {
  const router = useRouter();
  const requests = useAssetRequests();
  const consumables = useConsumables();
  const kits = useAssetKits();

  const [open, setOpen] = useState(false);
  const [requestType, setRequestType] = useState<RequestType>("consumable");
  const [itemName, setItemName] = useState(
    "Logitech M331 Silent Plus Wireless Mouse",
  );
  const [consumableId, setConsumableId] = useState<string>("");
  const [quantity, setQuantity] = useState("1");
  const [reason, setReason] = useState("");

  const entityCode =
    session.entityCode === "ABC" || session.entityCode === "DEF"
      ? session.entityCode
      : "DB";

  const requestableConsumables = useMemo(
    () =>
      consumables.filter(
        (c) => c.requestable && c.entityCode === entityCode,
      ),
    [consumables, entityCode],
  );

  const myRequests = useMemo(() => {
    const emailLower = session.email.toLowerCase();
    return requests.filter(
      (r) =>
        r.requesterEmail.toLowerCase() === emailLower ||
        r.requesterName.toLowerCase() === session.name.toLowerCase(),
    );
  }, [requests, session.email, session.name]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!itemName.trim() || !reason.trim()) {
      toast.error("Please choose an item and state your reason.");
      return;
    }

    const qtyNum = Math.max(1, Number(quantity) || 1);
    const dbRes = await submitRequestFromUiAction({
      entityCode,
      requestType,
      itemName: itemName.trim(),
      consumableId: requestType === "consumable" ? consumableId || null : null,
      quantity: qtyNum,
      reason: reason.trim(),
    });
    if (!dbRes.ok) {
      toast.error(dbRes.error);
      return;
    }

    const created = submitRequestInStore({
      requestType,
      entityCode,
      entityName: session.entityName,
      requesterName: session.name,
      requesterEmail: session.email,
      itemName: itemName.trim(),
      quantity: qtyNum,
      reason: reason.trim(),
    });
    if (dbRes.persisted) router.refresh();
    toast.success(
      `Request ${dbRes.persisted ? dbRes.requestNumber : created.requestNumber} submitted`,
      { description: "IT Operations will review and issue your item." },
    );
    setOpen(false);
    setReason("");
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <ClipboardListIcon className="size-4 text-primary" />
              Asset &amp; Consumable Requests ({myRequests.length})
            </CardTitle>
            <CardDescription>
              Request laptops, monitors, wireless peripherals, or onboarding kits directly from IT.
            </CardDescription>
          </div>
          <Button size="sm" onClick={() => setOpen(true)}>
            <PlusIcon data-icon="inline-start" />
            Request Equipment
          </Button>
        </CardHeader>
        <CardContent>
          {myRequests.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              You have no active asset or consumable requests yet.
            </p>
          ) : (
            <div className="flex flex-col gap-2.5">
              {myRequests.slice(0, 5).map((req) => {
                const meta = REQUEST_STATUS_META[req.statusCode];
                return (
                  <div
                    key={req.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/20 px-3.5 py-2.5 text-sm"
                  >
                    <div className="flex min-w-0 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <CodeChip code={req.requestNumber} copyable={false} />
                        <Badge variant="outline" className="font-mono text-[11px]">
                          {req.requestType}
                        </Badge>
                        <span className="font-medium text-foreground">
                          {req.itemName} (x{req.quantity})
                        </span>
                      </div>
                      <span className="truncate text-xs text-muted-foreground">
                        {req.reason}
                      </span>
                    </div>
                    <ToneBadge
                      label={meta.label}
                      icon="tag"
                      tone={meta.tone}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Equipment or Peripheral</DialogTitle>
            <DialogDescription>
              Submit a self-service catalog request to {session.entityName} IT.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="portal-req-type">Category</FieldLabel>
                <Select
                  value={requestType}
                  onValueChange={(v) => {
                    const nextType = v as RequestType;
                    setRequestType(nextType);
                    if (nextType === "consumable" && requestableConsumables[0]) {
                      setItemName(requestableConsumables[0].name);
                      setConsumableId(requestableConsumables[0].id);
                    } else if (nextType === "kit" && kits[0]) {
                      setItemName(kits[0].name);
                      setConsumableId("");
                    } else {
                      setItemName("");
                      setConsumableId("");
                    }
                  }}
                >
                  <SelectTrigger id="portal-req-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="consumable">
                        Peripheral / Consumable Catalog
                      </SelectItem>
                      <SelectItem value="asset">Hardware / Laptop / Monitor</SelectItem>
                      <SelectItem value="kit">Onboarding Bundle Kit</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              {requestType === "consumable" && requestableConsumables.length > 0 ? (
                <Field>
                  <FieldLabel htmlFor="portal-req-con">Select Item</FieldLabel>
                  <Select
                    value={consumableId || requestableConsumables[0]?.id}
                    onValueChange={(val) => {
                      setConsumableId(val);
                      const found = requestableConsumables.find(
                        (c) => c.id === val,
                      );
                      if (found) setItemName(found.name);
                    }}
                  >
                    <SelectTrigger id="portal-req-con">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {requestableConsumables.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name} ({c.qtyAvailable} {c.unit} avail)
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-3">
                <Field className="sm:col-span-2">
                  <FieldLabel htmlFor="portal-req-item">Item / Model *</FieldLabel>
                  <Input
                    id="portal-req-item"
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder="Specify model or item description"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="portal-req-qty">Qty</FieldLabel>
                  <Input
                    id="portal-req-qty"
                    type="number"
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="portal-req-reason">Reason *</FieldLabel>
                <Textarea
                  id="portal-req-reason"
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Replacement, new hire, project workstation..."
                />
              </Field>
            </FieldGroup>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">
                <SendIcon data-icon="inline-start" />
                Submit Request
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
