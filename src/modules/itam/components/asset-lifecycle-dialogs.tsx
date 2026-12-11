"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2Icon,
  FileCheck2Icon,
  RotateCcwIcon,
  WrenchIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  addMaintenanceLogInStore,
  checkinAssetInStore,
  checkoutAssetInStore,
  getNexthandoverNumber,
  getTodayIsoDate,
  useAssets,
} from "@/modules/itam/asset-store";
import {
  checkinAssetFromUiAction,
  checkoutAssetFromUiAction,
  createMaintenanceLogFromUiAction,
} from "@/modules/itam/ui-actions";
import type { AssetRecord } from "@/modules/itam/mock-assets";
import { CodeTagBadge } from "./asset-badges";

const DEMO_DIRECTORY_USERS = [
  {
    name: "Dina Kusuma",
    email: "dina.kusuma@dayabuana.co.id",
    deptCode: "FAT",
    deptName: "Finance, Accounting & Tax",
    location: "Jakarta HQ - Floor 4",
  },
  {
    name: "Rafi Pratama",
    email: "rafi.pratama@dayabuana.co.id",
    deptCode: "IT",
    deptName: "Information Technology",
    location: "Jakarta HQ - Floor 2",
  },
  {
    name: "Nadia Putri",
    email: "nadia.putri@ptabc.co.id",
    deptCode: "SLS",
    deptName: "Sales",
    location: "PT ABC - Floor 7",
  },
  {
    name: "Budi Santoso",
    email: "budi.santoso@dayabuana.co.id",
    deptCode: "SCL",
    deptName: "Supply Chain & Logistics",
    location: "Surabaya Plant - Server Desk",
  },
];

const DEPT_MAP: Record<string, string> = {
  FAT: "Finance, Accounting & Tax",
  IT: "Information Technology",
  TS: "Technical Support",
  SCL: "Supply Chain & Logistics",
  SLS: "Sales",
};

const LOCATION_CHOICES = [
  "Jakarta HQ - Floor 4",
  "Jakarta HQ - Floor 2",
  "IT Storage Room A",
  "PT ABC - Floor 7",
  "Surabaya Plant - Server Desk",
];

function CheckoutFormBody({
  asset,
  onClose,
}: {
  asset: AssetRecord;
  onClose: () => void;
}) {
  const allAssets = useAssets();
  const previewhandover = getNexthandoverNumber(allAssets, asset.entityCode, "HO");

  const [holderName, setHolderName] = useState(
    DEMO_DIRECTORY_USERS[0].name,
  );
  const [holderEmail, setHolderEmail] = useState(
    DEMO_DIRECTORY_USERS[0].email,
  );
  const [deptCode, setDeptCode] = useState(asset.departmentCode || "FAT");
  const [locationName, setLocationName] = useState(
    asset.locationName.includes("Storage")
      ? "Jakarta HQ - Floor 4"
      : asset.locationName,
  );
  const [notes, setNotes] = useState(
    "Standard workstation handover with 65W adapter and sleeve.",
  );
  const router = useRouter();
  const [eulaAccepted, setEulaAccepted] = useState(true);

  function applyPreset(user: (typeof DEMO_DIRECTORY_USERS)[number]) {
    setHolderName(user.name);
    setHolderEmail(user.email);
    setDeptCode(user.deptCode);
    setLocationName(user.location);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!holderName.trim()) {
      toast.error("Holder name is required");
      return;
    }
    if (!eulaAccepted) {
      toast.error("Confirm EULA & handover policy acknowledgement first");
      return;
    }

    const dbRes = await checkoutAssetFromUiAction({
      assetIdOrTag: asset.id,
      recipientEmail: holderEmail.trim() || undefined,
      recipientName: holderName.trim(),
      departmentCode: deptCode,
      locationName,
      notes,
    });
    if (!dbRes.ok) {
      toast.error("Checkout failed", { description: dbRes.error });
      return;
    }

    const handoverNumber = dbRes.persisted ? dbRes.handoverNumber : previewhandover;
    checkoutAssetInStore(asset.id, {
      assignedUser: holderName.trim(),
      assignedEmail:
        holderEmail.trim() ||
        `${holderName.trim().toLowerCase().replace(/\s+/g, ".")}@company.co.id`,
      departmentCode: deptCode,
      departmentName: DEPT_MAP[deptCode] ?? deptCode,
      locationName,
      handoverNumber,
      notes,
    });
    if (dbRes.persisted) router.refresh();

    toast.success(`Checked out ${asset.assetTag}`, {
      description: `Assigned to ${holderName.trim()} with ${handoverNumber}.`,
    });
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-(--pastel-lavender) px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <CodeTagBadge code={asset.assetTag} className="bg-card" />
          <Badge variant="outline" className="bg-card font-mono">
            {previewhandover}
          </Badge>
        </div>
        <span className="text-xs text-muted-foreground">
          {asset.brand} {asset.productName}
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">
          Quick Select Directory Employee
        </span>
        <div className="flex flex-wrap gap-1.5">
          {DEMO_DIRECTORY_USERS.map((u) => (
            <Button
              key={u.email}
              type="button"
              size="xs"
              variant={holderEmail === u.email ? "default" : "outline"}
              onClick={() => applyPreset(u)}
            >
              {u.name}
            </Button>
          ))}
        </div>
      </div>

      <FieldGroup>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="checkout-holder-name">
              Assigned Holder *
            </FieldLabel>
            <Input
              id="checkout-holder-name"
              value={holderName}
              onChange={(e) => setHolderName(e.target.value)}
              placeholder="Employee full name"
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="checkout-holder-email">
              Work Email
            </FieldLabel>
            <Input
              id="checkout-holder-email"
              type="email"
              value={holderEmail}
              onChange={(e) => setHolderEmail(e.target.value)}
              placeholder="employee@company.co.id"
            />
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="checkout-dept">Department</FieldLabel>
            <Select value={deptCode} onValueChange={setDeptCode}>
              <SelectTrigger id="checkout-dept">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {Object.entries(DEPT_MAP).map(([code, name]) => (
                    <SelectItem key={code} value={code}>
                      {name} ({code})
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>

          <Field>
            <FieldLabel htmlFor="checkout-location">
              Deployment Location
            </FieldLabel>
            <Select value={locationName} onValueChange={setLocationName}>
              <SelectTrigger id="checkout-location">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {LOCATION_CHOICES.map((loc) => (
                    <SelectItem key={loc} value={loc}>
                      {loc}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="checkout-notes">Handover Notes</FieldLabel>
          <Textarea
            id="checkout-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Included accessories, condition, or desk placement..."
          />
        </Field>
      </FieldGroup>

      <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-secondary p-3 text-xs">
        <Checkbox
          checked={eulaAccepted}
          onCheckedChange={(checked) => setEulaAccepted(Boolean(checked))}
        />
        <span className="leading-relaxed text-muted-foreground">
          Require recipient digital handover &amp; IT acceptable-use acknowledgement
          (<strong className="text-foreground">{previewhandover}</strong>).
        </span>
      </label>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">
          <FileCheck2Icon data-icon="inline-start" />
          Confirm Checkout
        </Button>
      </DialogFooter>
    </form>
  );
}

export function CheckoutAssetDialog({
  asset,
  open,
  onOpenChange,
}: {
  asset: AssetRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Checkout Asset &amp; Issue Handover</DialogTitle>
          <DialogDescription>
            Assign hardware custody to an employee and generate an atomic
            handover record.
          </DialogDescription>
        </DialogHeader>
        {asset ? (
          <CheckoutFormBody
            key={asset.id}
            asset={asset}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function CheckinFormBody({
  asset,
  onClose,
}: {
  asset: AssetRecord;
  onClose: () => void;
}) {
  const [returnLocation, setReturnLocation] = useState("IT Storage Room A");
  const [nextStatusCode, setNextStatusCode] = useState<"RTD" | "REPAIR">(
    "RTD",
  );
  const [notes, setNotes] = useState(
    "Hardware inspected and returned cleanly to IT storage.",
  );

  const router = useRouter();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const dbRes = await checkinAssetFromUiAction({
      assetIdOrTag: asset.id,
      returnLocationName: returnLocation,
      nextStatusCode,
      notes,
    });
    if (!dbRes.ok) {
      toast.error("Check-in failed", { description: dbRes.error });
      return;
    }
    checkinAssetInStore(asset.id, {
      returnLocation,
      nextStatusCode,
      notes,
    });
    if (dbRes.persisted) router.refresh();
    toast.success(`Checked in ${asset.assetTag}`, {
      description: `Returned to ${returnLocation} (${nextStatusCode === "RTD" ? "Ready to Deploy" : "In Repair"}).`,
    });
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-(--pastel-mint) px-3.5 py-2.5 text-xs">
        <div className="flex items-center gap-2">
          <CodeTagBadge code={asset.assetTag} className="bg-card" />
          <span className="font-medium text-foreground">
            From: {asset.assignedUser ?? "Active Holder"}
          </span>
        </div>
        <span className="text-muted-foreground">{asset.locationName}</span>
      </div>

      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="checkin-location">
            Return Storage Location
          </FieldLabel>
          <Select value={returnLocation} onValueChange={setReturnLocation}>
            <SelectTrigger id="checkin-location">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {LOCATION_CHOICES.map((loc) => (
                  <SelectItem key={loc} value={loc}>
                    {loc}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>

        <Field>
          <FieldLabel htmlFor="checkin-status">Post-Return Status</FieldLabel>
          <Select
            value={nextStatusCode}
            onValueChange={(v) => setNextStatusCode(v as "RTD" | "REPAIR")}
          >
            <SelectTrigger id="checkin-status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="RTD">
                  Ready to Deploy (Passed Inspection)
                </SelectItem>
                <SelectItem value="REPAIR">
                  In Repair (Needs Diagnostics / Servicing)
                </SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>
          <FieldDescription>
            Return handover log will automatically record the custody release.
          </FieldDescription>
        </Field>

        <Field>
          <FieldLabel htmlFor="checkin-notes">Inspection Notes</FieldLabel>
          <Textarea
            id="checkin-notes"
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Screen, battery, charger condition..."
          />
        </Field>
      </FieldGroup>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">
          <RotateCcwIcon data-icon="inline-start" />
          Complete Check-in
        </Button>
      </DialogFooter>
    </form>
  );
}

export function CheckinAssetDialog({
  asset,
  open,
  onOpenChange,
}: {
  asset: AssetRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Check-in Asset</DialogTitle>
          <DialogDescription>
            Release current custody holder and return the unit to IT inventory.
          </DialogDescription>
        </DialogHeader>
        {asset ? (
          <CheckinFormBody
            key={asset.id}
            asset={asset}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function MaintenanceFormBody({
  asset,
  onClose,
}: {
  asset: AssetRecord;
  onClose: () => void;
}) {
  const [type, setType] = useState("Hardware Repair / Diagnostics");
  const [vendor, setVendor] = useState("Internal IT Workshop");
  const [costIdr, setCostIdr] = useState("450000");
  const [date, setDate] = useState(getTodayIsoDate());
  const [summary, setSummary] = useState("");
  const router = useRouter();
  const [setInRepair, setSetInRepair] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!summary.trim()) {
      toast.error("Please summarize the service work performed");
      return;
    }

    const parsedCost = Math.max(0, Number(costIdr) || 0);
    const dbRes = await createMaintenanceLogFromUiAction({
      assetIdOrTag: asset.id,
      type,
      vendor: vendor.trim() || "Internal IT Workshop",
      costIdr: parsedCost,
      date,
      summary: summary.trim(),
      setInRepair,
    });
    if (!dbRes.ok) {
      toast.error("Maintenance log failed", { description: dbRes.error });
      return;
    }

    addMaintenanceLogInStore(asset.id, {
      type,
      vendor: vendor.trim() || "Internal IT Workshop",
      costIdr: parsedCost,
      date,
      summary: summary.trim(),
      setInRepair,
    });
    if (dbRes.persisted) router.refresh();

    toast.success(`Logged maintenance for ${asset.assetTag}`, {
      description:
        dbRes.persisted && dbRes.ticketCode
          ? `Maintenance updated & Service Ticket ${dbRes.ticketCode} created.`
          : "Maintenance & TCO ledger updated.",
    });
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-(--pastel-peach) px-3.5 py-2.5 text-xs">
        <CodeTagBadge code={asset.assetTag} className="bg-card" />
        <span className="text-muted-foreground">
          {asset.brand} {asset.productName}
        </span>
      </div>

      <FieldGroup>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="maint-type">Service Category</FieldLabel>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger id="maint-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="Hardware Repair / Diagnostics">
                    Hardware Repair / Diagnostics
                  </SelectItem>
                  <SelectItem value="Preventive Cleaning & Thermal">
                    Preventive Cleaning &amp; Thermal
                  </SelectItem>
                  <SelectItem value="Battery / Part Replacement">
                    Battery / Part Replacement
                  </SelectItem>
                  <SelectItem value="Warranty RMA Claim">
                    Warranty RMA Claim
                  </SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>

          <Field>
            <FieldLabel htmlFor="maint-date">Service Date</FieldLabel>
            <Input
              id="maint-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="maint-vendor">Vendor / Workshop</FieldLabel>
            <Input
              id="maint-vendor"
              value={vendor}
              onChange={(e) => setVendor(e.target.value)}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="maint-cost">Cost (IDR)</FieldLabel>
            <Input
              id="maint-cost"
              type="number"
              min={0}
              step={10000}
              value={costIdr}
              onChange={(e) => setCostIdr(e.target.value)}
              className="font-mono tabular-nums"
            />
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor="maint-summary">Work Summary *</FieldLabel>
          <Textarea
            id="maint-summary"
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Replaced cooling fan, re-applied thermal paste, firmware updated..."
          />
        </Field>
      </FieldGroup>

      <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-secondary p-3">
        <div className="flex flex-col gap-0.5">
          <span className="text-xs font-medium text-foreground">
            Mark status as In Repair
          </span>
          <span className="text-xs text-muted-foreground">
            Toggle on if the asset is currently held at the workshop.
          </span>
        </div>
        <Switch checked={setInRepair} onCheckedChange={setSetInRepair} />
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">
          <WrenchIcon data-icon="inline-start" />
          Save Maintenance Log
        </Button>
      </DialogFooter>
    </form>
  );
}

export function LogMaintenanceDialog({
  asset,
  open,
  onOpenChange,
}: {
  asset: AssetRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Log Maintenance &amp; Cost</DialogTitle>
          <DialogDescription>
            Record servicing work or warranty RMA to keep asset TCO accurate.
          </DialogDescription>
        </DialogHeader>
        {asset ? (
          <MaintenanceFormBody
            key={asset.id}
            asset={asset}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

export function AuditBadgeToastHelper({ tag }: { tag: string }) {
  return (
    <span className="inline-flex items-center gap-1 font-mono text-xs">
      <CheckCircle2Icon className="size-3.5" />
      {tag}
    </span>
  );
}
