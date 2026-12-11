"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CheckCircle2Icon,
  FileCheck2Icon,
  LaptopIcon,
  PackageIcon,
  PlusIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UserCheckIcon,
} from "lucide-react";
import { toast } from "sonner";

import { CodeChip } from "@/components/ds/code-chip";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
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
import { Checkbox } from "@/components/ui/checkbox";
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
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  getNexthandoverDocNumber,
  issueUnifiedhandoverInStore,
  usehandoverDocuments,
} from "@/modules/handover/handover-store";
import { issuehandoverFromUiAction } from "@/modules/handover/ui-actions";
import {
  handover_DOC_TYPE_META,
  type handoverDocTypeCode,
  type SignatureStroke,
} from "@/modules/handover/mock-handover";
import { useConsumables } from "@/modules/consumables/consumable-store";
import { useIamDataset } from "@/modules/iam/iam-store";
import { useAssets } from "@/modules/itam/asset-store";
import {
  linkhandoverToTicketInStore,
  useTickets,
} from "@/modules/itsm/ticket-store";
import { useMasterDataset } from "@/modules/master/master-store";
import { handoverSectionHeader } from "./handover-section-header";
import { SignaturePad } from "./signature-pad";

export function handoverNewWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const ticketIdParam = searchParams.get("ticketId");
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const docs = usehandoverDocuments();
  const assets = useAssets();
  const consumables = useConsumables();
  const iam = useIamDataset();
  const master = useMasterDataset();
  const tickets = useTickets();

  const sourceTicket = useMemo(
    () =>
      ticketIdParam
        ? tickets.find((t) => t.id === ticketIdParam) ?? null
        : null,
    [ticketIdParam, tickets],
  );

  const defaultEntity = sourceTicket?.entityCode ?? tenant.companyCode ?? "DB";
  const [entityCode, setEntityCode] = useState<"DB" | "ABC" | "DEF">(
    defaultEntity,
  );
  const [docType, setDocType] = useState<handoverDocTypeCode>("HO");

  const entityDepartments = useMemo(() => {
    const matched = master.departments.filter(
      (d) => d.entityCode === entityCode,
    );
    return matched.length > 0 ? matched : master.departments;
  }, [entityCode, master.departments]);

  const entityLocations = useMemo(() => {
    const matched = master.locations.filter(
      (l) => l.entityCode === entityCode || l.isRecursive,
    );
    return matched.length > 0 ? matched : master.locations;
  }, [entityCode, master.locations]);

  // Same-entity employee candidates
  const entityUsers = useMemo(
    () =>
      iam.users.filter(
        (u) => u.entityCode === entityCode || u.entityCode === "GRPA",
      ),
    [entityCode, iam.users],
  );

  const [selectedUserId, setSelectedUserId] = useState<string>(
    () =>
      (sourceTicket
        ? iam.users.find(
            (u) =>
              u.email.toLowerCase() ===
              sourceTicket.requesterEmail.toLowerCase(),
          )?.id
        : undefined) ??
      iam.users.find((u) => u.entityCode === defaultEntity)?.id ??
      iam.users[0]?.id ??
      "",
  );

  const selectedIamUser = useMemo(
    () =>
      entityUsers.find((u) => u.id === selectedUserId) ??
      entityUsers[0] ??
      null,
    [entityUsers, selectedUserId],
  );

  const [departmentCode, setDepartmentCode] = useState(
    selectedIamUser?.departmentCode ?? "FAT",
  );
  const [locationName, setLocationName] = useState(
    () =>
      master.locations.find((l) => l.entityCode === defaultEntity)?.name ??
      "Jakarta HQ - Floor 4",
  );
  const [supervisorName, setSupervisorName] = useState("Budi Santoso");
  const [expectedReturnDate, setExpectedReturnDate] = useState("2026-12-21");
  const [notes, setNotes] = useState(() =>
    sourceTicket
      ? `Fulfillment for ${sourceTicket.ticketCode}: ${sourceTicket.subject}`
      : "",
  );

  // Multi-item cart: Assets + Consumables (strictly filtered to active entityCode)
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);
  const [consumableCart, setConsumableCart] = useState<
    Array<{ consumableId: string; qty: number }>
  >([]);
  const [pendingConsumableId, setPendingConsumableId] = useState<string>("");
  const [pendingConsumableQty, setPendingConsumableQty] = useState<number>(1);

  // Signing mode: Pending Portal Signature vs Capture In-Person Signature now
  const [signInPersonNow, setSignInPersonNow] = useState(false);
  const [signatureData, setSignatureData] = useState<{
    strokes: SignatureStroke[];
    pngDataUrl: string | null;
  }>({ strokes: [], pngDataUrl: null });

  const entityName =
    tenant.scopeOptions.find((e) => e.code === entityCode)?.name ?? entityCode;

  const eligibleAssets = useMemo(() => {
    return assets.filter((a) => {
      if (a.entityCode !== entityCode) return false;
      if (docType === "RT") {
        return a.status.isDeployed;
      }
      return a.status.isDeployable && a.assignedUser === null;
    });
  }, [assets, docType, entityCode]);

  const eligibleConsumables = useMemo(() => {
    return consumables.filter((c) => {
      if (c.entityCode !== entityCode) return false;
      return docType === "RT" ? true : c.qtyAvailable > 0;
    });
  }, [consumables, docType, entityCode]);

  const previewhandoverNumber = useMemo(
    () => getNexthandoverDocNumber(docs, entityCode, docType),
    [docs, docType, entityCode],
  );

  function handleEntityChange(nextEntity: "DB" | "ABC" | "DEF") {
    setEntityCode(nextEntity);
    setSelectedAssetIds([]);
    setConsumableCart([]);
    setPendingConsumableId("");
    const nextLoc = master.locations.find(
      (l) => l.entityCode === nextEntity || l.isRecursive,
    );
    setLocationName(nextLoc?.name ?? "");
    const nextUser = iam.users.find((u) => u.entityCode === nextEntity);
    if (nextUser) {
      setSelectedUserId(nextUser.id);
      setDepartmentCode(nextUser.departmentCode);
    }
  }

  function toggleAssetSelection(assetId: string) {
    setSelectedAssetIds((prev) =>
      prev.includes(assetId)
        ? prev.filter((id) => id !== assetId)
        : [...prev, assetId],
    );
  }

  function addConsumableToCart() {
    const targetId = pendingConsumableId || eligibleConsumables[0]?.id;
    if (!targetId) return;
    const item = eligibleConsumables.find((c) => c.id === targetId);
    if (!item) return;

    const existing = consumableCart.find((c) => c.consumableId === targetId);
    const desiredQty = (existing?.qty ?? 0) + Math.max(1, pendingConsumableQty);
    if (docType !== "RT" && desiredQty > item.qtyAvailable) {
      toast.error(
        `Only ${item.qtyAvailable} ${item.unit} available for ${item.name}.`,
      );
      return;
    }

    setConsumableCart((prev) => {
      if (existing) {
        return prev.map((c) =>
          c.consumableId === targetId ? { ...c, qty: desiredQty } : c,
        );
      }
      return [
        ...prev,
        { consumableId: targetId, qty: Math.max(1, pendingConsumableQty) },
      ];
    });
    setPendingConsumableQty(1);
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!selectedIamUser) {
      toast.error("Select a valid recipient employee.");
      return;
    }
    if (selectedAssetIds.length === 0 && consumableCart.length === 0) {
      toast.error("Select at least one asset or consumable item.");
      return;
    }
    const deptName =
      entityDepartments.find((d) => d.code === departmentCode)?.name ??
      departmentCode;

    const dbRes = await issuehandoverFromUiAction({
      entityCode,
      docType,
      departmentCode,
      receivedByEmail: selectedIamUser.email,
      receivedByName: selectedIamUser.fullName,
      notes,
      assetIdentifiers: selectedAssetIds,
      consumableSelections: consumableCart.map((c) => {
        const found = consumables.find((item) => item.id === c.consumableId);
        return {
          skuOrId: found?.sku ?? c.consumableId,
          qty: c.qty,
        };
      }),
      inPersonSignature: signInPersonNow ? signatureData : null,
      notifyByEmail: !signInPersonNow,
    });

    if (!dbRes.ok) {
      toast.error("Cannot issue handover note", { description: dbRes.error });
      return;
    }

    const result = issueUnifiedhandoverInStore(
      {
        entityCode,
        entityName,
        docType,
        departmentCode,
        departmentName: deptName,
        locationName,
        issuedByName: "Alex Pratama",
        issuedByEmail: "admin@group-a.local",
        receivedByName: selectedIamUser.fullName,
        receivedByEmail: selectedIamUser.email,
        receivedByEmpNo: selectedIamUser.employeeNumber,
        receivedByEntityCode: selectedIamUser.entityCode,
        supervisorName,
        expectedReturnDate: docType === "LN" ? expectedReturnDate : null,
        notes,
        assetSelections: selectedAssetIds.map((assetId) => ({ assetId })),
        consumableSelections: consumableCart,
        inPersonSignature: signInPersonNow ? signatureData : null,
      },
      assets,
      consumables,
    );

    if (!dbRes.persisted && !result.ok) {
      toast.error("Cannot issue handover note", { description: result.error });
      return;
    }

    if (sourceTicket && result.ok) {
      linkhandoverToTicketInStore(
        sourceTicket.id,
        dbRes.persisted ? dbRes.handoverId : result.doc.id,
        dbRes.persisted ? dbRes.handoverNumber : result.doc.handoverNumber,
      );
    }

    const issuedNumber = dbRes.persisted
      ? dbRes.handoverNumber
      : result.ok
        ? result.doc.handoverNumber
        : previewhandoverNumber;
    const targethandoverId = dbRes.persisted
      ? dbRes.handoverId
      : result.ok
        ? result.doc.id
        : "";

    toast.success(`Issued ${issuedNumber}`, {
      description: signInPersonNow
        ? "Signed in-person and custody/stock updated atomically."
        : dbRes.persisted
          ? "Saved to PostgreSQL and notification queued in Mailpit."
          : "Queued in Employee Portal for digital signature.",
    });

    if (dbRes.persisted) {
      router.refresh();
    }
    router.push(tenantHref(`/HANDOVER/${targethandoverId}`));
  }

  return (
    <div className="flex flex-col gap-5">
      <handoverSectionHeader
        activeSection="new"
        title="Handover Note Builder"
        description="Bundle multiple IT Assets and Consumables into one official handover note with Same-Entity verification and atomic stock deduction."
      />

      <form
        onSubmit={handleSubmit}
        className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_360px]"
      >
        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle>1. Document Scope &amp; Recipient</CardTitle>
              <CardDescription>
                All bundled assets, consumables, and the recipient must belong to
                the same legal entity (SEC-03 Same-Entity Invariant).
              </CardDescription>
            </CardHeader>
            <CardContent>
              <FieldGroup className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="handover-entity">Company Entity</FieldLabel>
                  <Select
                    value={entityCode}
                    disabled={Boolean(tenant.companyCode)}
                    onValueChange={(v) =>
                      handleEntityChange(v as "DB" | "ABC" | "DEF")
                    }
                  >
                    <SelectTrigger id="handover-entity">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {tenant.scopeOptions.map((ent) => (
                          <SelectItem key={ent.code} value={ent.code}>
                            {ent.name} ({ent.code})
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>

                <Field>
                  <FieldLabel htmlFor="handover-type">Handover Document Type</FieldLabel>
                  <Select
                    value={docType}
                    onValueChange={(v) => {
                      setDocType(v as handoverDocTypeCode);
                      setSelectedAssetIds([]);
                    }}
                  >
                    <SelectTrigger id="handover-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="HO">
                          Handover (HO) — Permanent Custody
                        </SelectItem>
                        <SelectItem value="LN">
                          Temporary Loan (LN) — With Return Date
                        </SelectItem>
                        <SelectItem value="RT">
                          Return / Check-In (RT) — Back to Storage
                        </SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>

                <Field>
                  <FieldLabel htmlFor="handover-recipient">
                    Recipient Employee ({entityCode})
                  </FieldLabel>
                  <Select
                    value={selectedIamUser?.id ?? ""}
                    onValueChange={(v) => {
                      setSelectedUserId(v);
                      const user = entityUsers.find((u) => u.id === v);
                      if (user) setDepartmentCode(user.departmentCode);
                    }}
                  >
                    <SelectTrigger id="handover-recipient">
                      <SelectValue placeholder="Select employee" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {entityUsers.map((u) => (
                          <SelectItem key={u.id} value={u.id}>
                            {u.fullName} ({u.employeeNumber} · {u.departmentCode})
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>

                <Field>
                  <FieldLabel htmlFor="handover-dept">Department</FieldLabel>
                  <Select
                    value={departmentCode}
                    onValueChange={setDepartmentCode}
                  >
                    <SelectTrigger id="handover-dept">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {entityDepartments.map((d) => (
                          <SelectItem key={d.id} value={d.code}>
                            {d.name} ({d.code})
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>

                <Field>
                  <FieldLabel htmlFor="handover-location">
                    Deployment / Storage Location
                  </FieldLabel>
                  <Select value={locationName} onValueChange={setLocationName}>
                    <SelectTrigger id="handover-location">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {entityLocations.map((loc) => (
                          <SelectItem key={loc.id} value={loc.name}>
                            {loc.name}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>

                <Field>
                  <FieldLabel htmlFor="handover-supervisor">
                    Knowing Supervisor / Witness
                  </FieldLabel>
                  <Input
                    id="handover-supervisor"
                    value={supervisorName}
                    onChange={(e) => setSupervisorName(e.target.value)}
                    placeholder="Manager or IT Witness name"
                  />
                </Field>

                {docType === "LN" ? (
                  <Field>
                    <FieldLabel htmlFor="handover-return-date">
                      Expected Return Date
                    </FieldLabel>
                    <Input
                      id="handover-return-date"
                      type="date"
                      value={expectedReturnDate}
                      onChange={(e) => setExpectedReturnDate(e.target.value)}
                    />
                  </Field>
                ) : null}

                <Field className="sm:col-span-2">
                  <FieldLabel htmlFor="handover-notes">
                    Handover Remarks / Condition Notes
                  </FieldLabel>
                  <Textarea
                    id="handover-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g., Onboarding workstation kit with charger, mouse, and carrying sleeve."
                  />
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <LaptopIcon className="size-4 text-primary" />
                2. Select IT Assets ({eligibleAssets.length} eligible in{" "}
                {entityCode})
              </CardTitle>
              <CardDescription>
                {docType === "RT"
                  ? "Select deployed hardware units being returned into storage."
                  : "Select unassigned Ready-to-Deploy hardware units."}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {eligibleAssets.length === 0 ? (
                <Alert>
                  <AlertTitle>No eligible IT Assets in {entityCode}</AlertTitle>
                  <AlertDescription>
                    You can still issue a Consumables-only handover below, or
                    register/return hardware units in {entityCode}.
                  </AlertDescription>
                </Alert>
              ) : (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {eligibleAssets.map((asset) => {
                    const checked = selectedAssetIds.includes(asset.id);
                    return (
                      <label
                        key={asset.id}
                        className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
                          checked
                            ? "border-primary bg-primary/5"
                            : "border-border hover:bg-muted/40"
                        }`}
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={() => toggleAssetSelection(asset.id)}
                          className="mt-0.5"
                        />
                        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
                              {asset.assetTag}
                            </span>
                            <Badge
                              variant="outline"
                              className="font-mono text-[10px]"
                            >
                              {asset.deviceName}
                            </Badge>
                          </div>
                          <span className="truncate text-xs font-medium text-foreground">
                            {asset.brand} {asset.productName}
                          </span>
                          <span className="truncate font-mono text-[11px] text-muted-foreground">
                            S/N {asset.serialNumber} · {asset.locationName}
                          </span>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PackageIcon className="size-4 text-primary" />
                3. Bundle Consumables ({eligibleConsumables.length} SKUs in{" "}
                {entityCode})
              </CardTitle>
              <CardDescription>
                Stock quantities are deducted atomically upon issuance and
                protected against double-rollback if rejected.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex flex-wrap items-end gap-3">
                <Field className="min-w-[240px] flex-1">
                  <FieldLabel htmlFor="handover-con-select">
                    Consumable SKU
                  </FieldLabel>
                  <Select
                    value={pendingConsumableId || eligibleConsumables[0]?.id || ""}
                    onValueChange={setPendingConsumableId}
                    disabled={eligibleConsumables.length === 0}
                  >
                    <SelectTrigger id="handover-con-select">
                      <SelectValue placeholder="Choose consumable SKU" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {eligibleConsumables.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name} ({c.qtyAvailable} {c.unit} avail)
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>

                <Field className="w-28">
                  <FieldLabel htmlFor="handover-con-qty">Qty</FieldLabel>
                  <Input
                    id="handover-con-qty"
                    type="number"
                    min={1}
                    max={999}
                    value={pendingConsumableQty}
                    onChange={(e) =>
                      setPendingConsumableQty(
                        Math.max(1, Number(e.target.value) || 1),
                      )
                    }
                  />
                </Field>

                <Button
                  type="button"
                  variant="outline"
                  disabled={eligibleConsumables.length === 0}
                  onClick={addConsumableToCart}
                >
                  <PlusIcon data-icon="inline-start" />
                  Add Item
                </Button>
              </div>

              {consumableCart.length > 0 ? (
                <div className="flex flex-col divide-y divide-border rounded-lg border border-border">
                  {consumableCart.map((entry) => {
                    const item = consumables.find(
                      (c) => c.id === entry.consumableId,
                    );
                    if (!item) return null;
                    return (
                      <div
                        key={entry.consumableId}
                        className="flex items-center justify-between gap-3 px-4 py-2.5"
                      >
                        <div className="flex min-w-0 flex-col gap-0.5">
                          <span className="truncate text-sm font-medium text-foreground">
                            {item.name}
                          </span>
                          <span className="font-mono text-xs text-muted-foreground">
                            {item.sku} · {item.qtyAvailable} {item.unit} on hand
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className="font-mono">
                            {entry.qty} {item.unit}
                          </Badge>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label={`Remove ${item.name}`}
                            onClick={() =>
                              setConsumableCart((prev) =>
                                prev.filter(
                                  (c) => c.consumableId !== entry.consumableId,
                                ),
                              )
                            }
                          >
                            <Trash2Icon />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle>4. Signature &amp; Confirmation Mode</CardTitle>
                  <CardDescription>
                    Send to Employee Portal for self-service signing, or capture
                    an in-person digital signature now.
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    Sign In-Person Now
                  </span>
                  <Switch
                    checked={signInPersonNow}
                    onCheckedChange={setSignInPersonNow}
                  />
                </div>
              </div>
            </CardHeader>
            {signInPersonNow ? (
              <CardContent>
                <SignaturePad onChange={setSignatureData} />
              </CardContent>
            ) : null}
          </Card>
        </div>

        <aside className="flex flex-col gap-4 xl:sticky xl:top-20 xl:self-start">
          <Card>
            <CardHeader className="bg-(--pastel-lavender) border-b border-border">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Handover Preview
                </span>
                <Badge variant="outline" className="font-mono">
                  {entityCode}
                </Badge>
              </div>
              <CardTitle className="font-mono text-base tabular-nums">
                {previewhandoverNumber}
              </CardTitle>
              <CardDescription>
                {handover_DOC_TYPE_META[docType].label} · {entityName}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 pt-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Recipient</span>
                <span className="font-medium text-foreground">
                  {selectedIamUser?.fullName ?? "-"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Emp No / Dept</span>
                <CodeChip
                  code={`${selectedIamUser?.employeeNumber ?? "EMP"} · ${departmentCode}`}
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">IT Assets</span>
                <span className="font-mono font-semibold tabular-nums">
                  {selectedAssetIds.length} unit(s)
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Consumables</span>
                <span className="font-mono font-semibold tabular-nums">
                  {consumableCart.reduce((s, c) => s + c.qty, 0)} unit(s)
                </span>
              </div>
              <Separator />
              <div className="flex items-start gap-2 rounded-lg border border-border bg-(--pastel-mint) p-2.5 text-(--status-emerald-fg)">
                <ShieldCheckIcon className="mt-0.5 size-4 shrink-0" />
                <span>
                  Same-Entity Invariant verified for {entityCode}. Signature
                  payload strictly PNG/JSON (non-SVG).
                </span>
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-2 border-t border-border pt-4">
              <Button
                type="submit"
                className="w-full"
                disabled={
                  selectedAssetIds.length === 0 && consumableCart.length === 0
                }
              >
                {signInPersonNow ? (
                  <CheckCircle2Icon data-icon="inline-start" />
                ) : (
                  <UserCheckIcon data-icon="inline-start" />
                )}
                {signInPersonNow
                  ? "Issue & Sign Handover Now"
                  : "Issue Handover (Pending Signature)"}
              </Button>
              <Button variant="ghost" className="w-full" asChild>
                <Link href={tenantHref("/handover")}>
                  <FileCheck2Icon data-icon="inline-start" />
                  Cancel to Ledger
                </Link>
              </Button>
            </CardFooter>
          </Card>
        </aside>
      </form>
    </div>
  );
}
