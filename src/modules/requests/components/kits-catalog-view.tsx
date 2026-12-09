"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  BoxesIcon,
  CheckCircle2Icon,
  LaptopIcon,
  PackageIcon,
  PlusIcon,
  RocketIcon,
} from "lucide-react";
import { toast } from "sonner";

import { useCan } from "@/components/ability-context";
import { CodeChip } from "@/components/ds/code-chip";
import { KpiMetricCard } from "@/components/ds/module-section-header";
import { useTenantScope } from "@/components/tenant-context";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  issueConsumableInStore,
  useConsumables,
} from "@/modules/consumables/consumable-store";
import { useIamDataset } from "@/modules/iam/iam-store";
import {
  checkoutAssetInStore,
  getNextBastNumber,
  useAssets,
} from "@/modules/itam/asset-store";
import type { AssetKitRecord } from "@/modules/requests/mock-requests";
import {
  createKitInStore,
  toggleKitActiveInStore,
  useAssetKits,
} from "@/modules/requests/request-store";
import {
  checkoutKitFromUiAction,
  createKitFromUiAction,
  toggleKitActiveFromUiAction,
} from "@/modules/requests/ui-actions";

export function KitsCatalogView() {
  const router = useRouter();
  const tenant = useTenantScope();
  const canWrite = useCan("assets:write", tenant.companyCode ?? undefined);
  const kits = useAssetKits();
  const assets = useAssets();
  const consumables = useConsumables();
  const iam = useIamDataset();

  const [createOpen, setCreateOpen] = useState(false);
  const [issueKit, setIssueKit] = useState<AssetKitRecord | null>(null);

  // Create Kit state
  const [kitCode, setKitCode] = useState("");
  const [kitName, setKitName] = useState("");
  const [kitDesc, setKitDesc] = useState("");
  const [kitEntity, setKitEntity] = useState<"GRPA" | "DB" | "ABC" | "DEF">(
    tenant.isGroupMode ? "GRPA" : (tenant.companyCode ?? "DB"),
  );
  const [modelCode, setModelCode] = useState("NB");
  const [conSku, setConSku] = useState("DB-CON-MOU-001");

  // 1-click checkout state
  const activeEntityCode = tenant.companyCode ?? "DB";
  const entityEmployees = useMemo(
    () => iam.users.filter((u) => u.entityCode === activeEntityCode && u.isActive),
    [activeEntityCode, iam.users],
  );
  const deployableAssets = useMemo(
    () =>
      assets.filter(
        (a) => a.entityCode === activeEntityCode && a.status.isDeployable,
      ),
    [activeEntityCode, assets],
  );

  const [recipientEmail, setRecipientEmail] = useState(
    entityEmployees[0]?.email ?? "",
  );
  const [selectedAssetTag, setSelectedAssetTag] = useState(
    deployableAssets[0]?.assetTag ?? "",
  );
  const [checkoutNotes, setCheckoutNotes] = useState(
    "Standard day-1 onboarding kit handover.",
  );

  async function handleCreateKit(e: React.FormEvent) {
    e.preventDefault();
    if (!kitCode.trim() || !kitName.trim()) {
      toast.error("Kit code and name are required.");
      return;
    }

    const templateItems = [
      {
        itemType: "asset_model" as const,
        code: modelCode.trim().toUpperCase() || "NB",
        name: `Hardware Unit (${modelCode.trim().toUpperCase() || "NB"})`,
        quantity: 1,
      },
      ...(conSku.trim()
        ? [
            {
              itemType: "consumable" as const,
              code: conSku.trim().toUpperCase(),
              name:
                consumables.find((c) => c.sku === conSku.trim())?.name ??
                conSku.trim(),
              quantity: 1,
            },
          ]
        : []),
    ];

    const dbRes = await createKitFromUiAction({
      entityCode: kitEntity,
      code: kitCode.trim().toUpperCase(),
      name: kitName.trim(),
      description: kitDesc.trim(),
      items: templateItems,
    });
    if (!dbRes.ok) {
      toast.error(dbRes.error);
      return;
    }

    createKitInStore({
      code: kitCode,
      name: kitName,
      entityCode: kitEntity,
      description: kitDesc,
      items: templateItems,
    });
    if (dbRes.persisted) router.refresh();
    toast.success(`Created kit bundle ${kitCode.trim().toUpperCase()}`);
    setCreateOpen(false);
    setKitCode("");
    setKitName("");
    setKitDesc("");
  }

  async function handleCheckoutKit(e: React.FormEvent) {
    e.preventDefault();
    if (!issueKit) return;
    const recipient = entityEmployees.find((u) => u.email === recipientEmail);
    if (!recipient) {
      toast.error("Select a recipient employee in this entity.");
      return;
    }

    const selectedAsset = deployableAssets.find(
      (a) => a.assetTag === selectedAssetTag,
    );
    const consumableReqs = issueKit.items
      .filter((i) => i.itemType === "consumable")
      .map((i) => ({ sku: i.code, qty: i.quantity }));

    const dbRes = await checkoutKitFromUiAction({
      entityCode: activeEntityCode,
      kitName: issueKit.name,
      recipientEmail: recipient.email,
      recipientName: recipient.fullName,
      assetTags: selectedAsset ? [selectedAsset.assetTag] : [],
      consumableSkus: consumableReqs,
      notes: checkoutNotes,
    });
    if (!dbRes.ok) {
      toast.error("Kit checkout failed", { description: dbRes.error });
      return;
    }

    const fallbackBast = getNextBastNumber(assets, activeEntityCode, "HO");
    const bastNum = dbRes.persisted ? dbRes.bastNumber : fallbackBast;

    if (selectedAsset) {
      checkoutAssetInStore(selectedAsset.id, {
        assignedUser: recipient.fullName,
        assignedEmail: recipient.email,
        departmentCode: recipient.departmentCode,
        departmentName: recipient.departmentCode,
        locationName: selectedAsset.locationName,
        bastNumber: bastNum,
        notes: `${issueKit.name}: ${checkoutNotes}`,
      });
    }
    for (const cReq of consumableReqs) {
      const conItem = consumables.find((c) => c.sku === cReq.sku);
      if (conItem && conItem.qtyAvailable >= cReq.qty) {
        issueConsumableInStore(conItem.id, {
          quantity: cReq.qty,
          recipient: recipient.fullName,
          referenceNo: bastNum,
          notes: `Issued via kit ${issueKit.code}`,
        });
      }
    }
    if (dbRes.persisted) router.refresh();
    toast.success(`Issued ${issueKit.name}`, {
      description: dbRes.persisted
        ? `BAST ${bastNum} & Service Ticket ${dbRes.ticketCode} created.`
        : `Handover ${bastNum} prepared for ${recipient.fullName}.`,
    });
    setIssueKit(null);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-border bg-card p-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Onboarding Kits &amp; Hardware Bundles
          </h1>
          <p className="text-sm text-muted-foreground">
            Predefined multi-item bundles for 1-click onboarding dispatch with atomic BAST &amp; Service Desk ticket creation.
          </p>
        </div>
        {canWrite ? (
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <PlusIcon data-icon="inline-start" />
            New Kit Template
          </Button>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <KpiMetricCard
          label="Active Kit Templates"
          value={kits.filter((k) => k.isActive).length}
          hint={`${kits.length} total configured bundles`}
          tone="lavender"
          icon={<BoxesIcon className="size-4" />}
        />
        <KpiMetricCard
          label="Deployable Laptops/Units"
          value={deployableAssets.length}
          hint={`Ready in ${activeEntityCode} warehouse`}
          tone="mint"
          icon={<LaptopIcon className="size-4" />}
        />
        <KpiMetricCard
          label="Bundled Consumable SKUs"
          value={consumables.filter((c) => c.entityCode === activeEntityCode).length}
          hint="Available peripheral stock"
          tone="lavender"
          icon={<PackageIcon className="size-4" />}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {kits.map((kit) => (
          <Card key={kit.id} className="flex flex-col justify-between">
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <CodeChip code={kit.code} />
                    <Badge variant="outline">
                      {kit.isRecursive ? "Group-Wide" : kit.entityCode}
                    </Badge>
                  </div>
                  <CardTitle className="mt-1 text-base">{kit.name}</CardTitle>
                </div>
                {canWrite ? (
                  <Switch
                    checked={kit.isActive}
                    onCheckedChange={async (checked) => {
                      const dbRes = await toggleKitActiveFromUiAction({
                        id: kit.id,
                        isActive: checked,
                      });
                      if (dbRes.ok) {
                        toggleKitActiveInStore(kit.id);
                        if (dbRes.persisted) router.refresh();
                      }
                    }}
                  />
                ) : null}
              </div>
              <CardDescription>{kit.description}</CardDescription>
            </CardHeader>

            <CardContent className="flex flex-col gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                Included Kit Components ({kit.items.length})
              </span>
              <div className="flex flex-col gap-1.5">
                {kit.items.map((item, idx) => (
                  <div
                    key={`${kit.id}-i-${idx}`}
                    className="flex items-center justify-between rounded-lg border border-border bg-muted/25 px-3 py-1.5 text-xs"
                  >
                    <span className="flex items-center gap-2">
                      <CheckCircle2Icon className="size-3.5 text-(--status-emerald-fg)" />
                      <span className="font-medium text-foreground">
                        {item.name}
                      </span>
                    </span>
                    <Badge variant="secondary" className="font-mono">
                      x{item.quantity} {item.code}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>

            <CardFooter className="border-t border-border pt-4">
              <Button
                className="w-full"
                disabled={!kit.isActive || !canWrite}
                onClick={() => {
                  setRecipientEmail(entityEmployees[0]?.email ?? "");
                  setSelectedAssetTag(deployableAssets[0]?.assetTag ?? "");
                  setIssueKit(kit);
                }}
              >
                <RocketIcon data-icon="inline-start" />
                1-Click Checkout Bundle ({activeEntityCode})
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Asset Kit Template</DialogTitle>
            <DialogDescription>
              Define a reusable onboarding bundle for rapid IT dispatch.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateKit} className="flex flex-col gap-4">
            <FieldGroup>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="kit-code">Kit Code *</FieldLabel>
                  <Input
                    id="kit-code"
                    value={kitCode}
                    onChange={(e) => setKitCode(e.target.value)}
                    placeholder="KIT-FIN-STD"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="kit-scope">Scope</FieldLabel>
                  <Select
                    value={kitEntity}
                    onValueChange={(v) =>
                      setKitEntity(v as "GRPA" | "DB" | "ABC" | "DEF")
                    }
                  >
                    <SelectTrigger id="kit-scope">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="GRPA">Group-Wide (GRPA)</SelectItem>
                        <SelectItem value="DB">PT Daya Buana (DB)</SelectItem>
                        <SelectItem value="ABC">PT ABC (ABC)</SelectItem>
                        <SelectItem value="DEF">PT DEF (DEF)</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>
              </div>
              <Field>
                <FieldLabel htmlFor="kit-name">Bundle Name *</FieldLabel>
                <Input
                  id="kit-name"
                  value={kitName}
                  onChange={(e) => setKitName(e.target.value)}
                  placeholder="Finance & Accounting Workstation Kit"
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="kit-model">Hardware Code</FieldLabel>
                  <Input
                    id="kit-model"
                    value={modelCode}
                    onChange={(e) => setModelCode(e.target.value)}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="kit-con">Consumable SKU</FieldLabel>
                  <Input
                    id="kit-con"
                    value={conSku}
                    onChange={(e) => setConSku(e.target.value)}
                  />
                </Field>
              </div>
              <Field>
                <FieldLabel htmlFor="kit-desc">Description</FieldLabel>
                <Textarea
                  id="kit-desc"
                  rows={2}
                  value={kitDesc}
                  onChange={(e) => setKitDesc(e.target.value)}
                />
              </Field>
            </FieldGroup>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Save Kit</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(issueKit)}
        onOpenChange={(open) => !open && setIssueKit(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>1-Click Kit Handover</DialogTitle>
            <DialogDescription>
              Deploy hardware + issue bundled consumables under one BAST note and auto-ticket.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCheckoutKit} className="flex flex-col gap-4">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="kit-rec">
                  Recipient Employee ({activeEntityCode}) *
                </FieldLabel>
                <Select value={recipientEmail} onValueChange={setRecipientEmail}>
                  <SelectTrigger id="kit-rec">
                    <SelectValue placeholder="Choose active employee" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {entityEmployees.map((u) => (
                        <SelectItem key={u.id} value={u.email}>
                          {u.fullName} ({u.departmentCode})
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="kit-asset">
                  Assign Deployable Asset ({activeEntityCode})
                </FieldLabel>
                <Select
                  value={selectedAssetTag || "none"}
                  onValueChange={(v) =>
                    setSelectedAssetTag(v === "none" ? "" : v)
                  }
                >
                  <SelectTrigger id="kit-asset">
                    <SelectValue placeholder="Choose Ready-to-Deploy asset" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="none">Consumables Only</SelectItem>
                      {deployableAssets.map((a) => (
                        <SelectItem key={a.id} value={a.assetTag}>
                          {a.assetTag} — {a.brand} {a.productName}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="kit-notes">Handover Remarks</FieldLabel>
                <Textarea
                  id="kit-notes"
                  rows={2}
                  value={checkoutNotes}
                  onChange={(e) => setCheckoutNotes(e.target.value)}
                />
              </Field>
            </FieldGroup>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIssueKit(null)}
              >
                Cancel
              </Button>
              <Button type="submit">Issue Kit &amp; Generate BAST</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
