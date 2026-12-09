"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2Icon,
  ClipboardListIcon,
  ClockIcon,
  PackageCheckIcon,
  PlusIcon,
  SearchIcon,
  XCircleIcon,
} from "lucide-react";
import { toast } from "sonner";

import { useCan } from "@/components/ability-context";
import { CodeChip } from "@/components/ds/code-chip";
import { KpiMetricCard } from "@/components/ds/module-section-header";
import { ToneBadge } from "@/components/ds/tone-badge";
import { useTenantScope } from "@/components/tenant-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { TENANT_ENTITIES } from "@/lib/design-system";
import {
  REQUEST_STATUS_META,
  type RequestStatusCode,
  type RequestType,
} from "@/modules/requests/mock-requests";
import {
  reviewRequestInStore,
  submitRequestInStore,
  useAssetRequests,
} from "@/modules/requests/request-store";
import {
  reviewRequestFromUiAction,
  submitRequestFromUiAction,
} from "@/modules/requests/ui-actions";

export function RequestsQueueView() {
  const router = useRouter();
  const tenant = useTenantScope();
  const canWrite = useCan("assets:write", tenant.companyCode ?? undefined);
  const allRequests = useAssetRequests();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [createOpen, setCreateOpen] = useState(false);

  const [reqType, setReqType] = useState<RequestType>("asset");
  const [entityCode, setEntityCode] = useState<"DB" | "ABC" | "DEF">(
    tenant.companyCode ?? "DB",
  );
  const [itemName, setItemName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [reason, setReason] = useState("");

  const scopedRequests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allRequests.filter((r) => {
      if (tenant.companyCode && r.entityCode !== tenant.companyCode) return false;
      if (statusFilter !== "all" && r.statusCode !== statusFilter) return false;
      if (!q) return true;
      return `${r.requestNumber} ${r.itemName} ${r.requesterName} ${r.reason}`
        .toLowerCase()
        .includes(q);
    });
  }, [allRequests, search, statusFilter, tenant.companyCode]);

  const counts = useMemo(() => {
    const base = tenant.companyCode
      ? allRequests.filter((r) => r.entityCode === tenant.companyCode)
      : allRequests;
    return {
      total: base.length,
      pending: base.filter((r) => r.statusCode === "PENDING").length,
      approved: base.filter((r) => r.statusCode === "APPROVED").length,
      fulfilled: base.filter((r) => r.statusCode === "FULFILLED").length,
    };
  }, [allRequests, tenant.companyCode]);

  async function handleReview(
    id: string,
    requestNumber: string,
    nextStatus: Exclude<RequestStatusCode, "PENDING">,
  ) {
    const notes =
      nextStatus === "REJECTED"
        ? "Rejected during IT procurement review."
        : nextStatus === "FULFILLED"
          ? "Item issued & handover logged."
          : "Approved for warehouse dispatch.";
    const dbRes = await reviewRequestFromUiAction({
      id,
      statusCode: nextStatus,
      reviewNotes: notes,
    });
    if (!dbRes.ok) {
      toast.error(dbRes.error);
      return;
    }
    reviewRequestInStore(id, {
      statusCode: nextStatus,
      reviewedByName: "Alex Pratama",
      reviewNotes: notes,
    });
    if (dbRes.persisted) router.refresh();
    toast.success(`${requestNumber} marked ${nextStatus}`);
  }

  async function handleCreateSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!itemName.trim() || !reason.trim()) {
      toast.error("Item name and justification are required.");
      return;
    }
    const entityName =
      TENANT_ENTITIES.find((e) => e.code === entityCode)?.name ?? "PT Daya Buana";
    const qtyNum = Math.max(1, Number(quantity) || 1);

    const dbRes = await submitRequestFromUiAction({
      entityCode,
      requestType: reqType,
      itemName: itemName.trim(),
      quantity: qtyNum,
      reason: reason.trim(),
    });
    if (!dbRes.ok) {
      toast.error(dbRes.error);
      return;
    }
    const created = submitRequestInStore({
      requestType: reqType,
      entityCode,
      entityName,
      requesterName: "Alex Pratama",
      requesterEmail: "admin@group-a.local",
      itemName: itemName.trim(),
      quantity: qtyNum,
      reason: reason.trim(),
    });
    if (dbRes.persisted) router.refresh();
    toast.success(
      `Submitted ${dbRes.persisted ? dbRes.requestNumber : created.requestNumber}`,
    );
    setCreateOpen(false);
    setItemName("");
    setReason("");
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-border bg-card p-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Asset &amp; Consumable Request Approvals
          </h1>
          <p className="text-sm text-muted-foreground">
            Review employee hardware, peripheral, and onboarding kit requests before BAST dispatch.
          </p>
        </div>
        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <PlusIcon data-icon="inline-start" />
          New Request
        </Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiMetricCard
          label="Total Requests"
          value={counts.total}
          hint="All catalog submissions"
          tone="blush"
          icon={<ClipboardListIcon className="size-4" />}
        />
        <KpiMetricCard
          label="Pending Approval"
          value={counts.pending}
          hint="Awaiting IT Admin decision"
          tone="peach"
          icon={<ClockIcon className="size-4" />}
        />
        <KpiMetricCard
          label="Approved Queue"
          value={counts.approved}
          hint="Ready for checkout / BAST"
          tone="lavender"
          icon={<CheckCircle2Icon className="size-4" />}
        />
        <KpiMetricCard
          label="Fulfilled"
          value={counts.fulfilled}
          hint="Delivered to requester"
          tone="mint"
          icon={<PackageCheckIcon className="size-4" />}
        />
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <SearchIcon className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search REQ number, item, requester..."
                className="pl-8"
              />
            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="PENDING">Pending Approval</SelectItem>
                  <SelectItem value="APPROVED">Approved</SelectItem>
                  <SelectItem value="FULFILLED">Fulfilled</SelectItem>
                  <SelectItem value="REJECTED">Rejected</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Request #</TableHead>
                <TableHead>Requested Item</TableHead>
                <TableHead>Requester</TableHead>
                <TableHead>Justification</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {scopedRequests.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-24 text-center text-sm text-muted-foreground"
                  >
                    No asset or consumable requests match the active filters.
                  </TableCell>
                </TableRow>
              ) : (
                scopedRequests.map((req) => {
                  const meta = REQUEST_STATUS_META[req.statusCode];
                  return (
                    <TableRow key={req.id}>
                      <TableCell className="align-top">
                        <CodeChip code={req.requestNumber} />
                        <span className="mt-1 block text-xs text-muted-foreground">
                          {req.entityCode} · {req.createdAt}
                        </span>
                      </TableCell>
                      <TableCell className="align-top">
                        <div className="font-medium text-foreground">
                          {req.itemName}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Badge variant="outline" className="uppercase">
                            {req.requestType}
                          </Badge>
                          <span className="font-mono">Qty {req.quantity}</span>
                        </div>
                      </TableCell>
                      <TableCell className="align-top text-xs">
                        <span className="font-medium text-foreground">
                          {req.requesterName}
                        </span>
                        <span className="block text-muted-foreground">
                          {req.requesterEmail}
                        </span>
                      </TableCell>
                      <TableCell className="max-w-xs align-top text-xs text-muted-foreground">
                        {req.reason}
                      </TableCell>
                      <TableCell className="align-top">
                        <ToneBadge
                          label={meta.label}
                          icon="tag"
                          tone={meta.tone}
                        />
                        {req.linkedBastNumber ? (
                          <span className="mt-1 block font-mono text-[11px] text-muted-foreground">
                            {req.linkedBastNumber}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className="align-top text-right">
                        {canWrite && req.statusCode === "PENDING" ? (
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              size="xs"
                              onClick={() =>
                                handleReview(req.id, req.requestNumber, "APPROVED")
                              }
                            >
                              <CheckCircle2Icon data-icon="inline-start" />
                              Approve
                            </Button>
                            <Button
                              size="xs"
                              variant="outline"
                              onClick={() =>
                                handleReview(req.id, req.requestNumber, "REJECTED")
                              }
                            >
                              <XCircleIcon data-icon="inline-start" />
                              Reject
                            </Button>
                          </div>
                        ) : canWrite && req.statusCode === "APPROVED" ? (
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() =>
                              handleReview(req.id, req.requestNumber, "FULFILLED")
                            }
                          >
                            Mark Fulfilled
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            {req.reviewedByName ?? "-"}
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Log Asset / Consumable Request</DialogTitle>
            <DialogDescription>
              Submit a formal hardware or consumable procurement/checkout request.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateSubmit} className="flex flex-col gap-4">
            <FieldGroup>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="req-type">Request Type</FieldLabel>
                  <Select
                    value={reqType}
                    onValueChange={(v) => setReqType(v as RequestType)}
                  >
                    <SelectTrigger id="req-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="asset">IT Asset / Hardware</SelectItem>
                        <SelectItem value="consumable">Consumable / Spare</SelectItem>
                        <SelectItem value="kit">Onboarding Kit</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>

                <Field>
                  <FieldLabel htmlFor="req-entity">Entity</FieldLabel>
                  <Select
                    value={entityCode}
                    onValueChange={(v) =>
                      setEntityCode(v as "DB" | "ABC" | "DEF")
                    }
                  >
                    <SelectTrigger id="req-entity">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectItem value="DB">PT Daya Buana (DB)</SelectItem>
                        <SelectItem value="ABC">PT ABC (ABC)</SelectItem>
                        <SelectItem value="DEF">PT DEF (DEF)</SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                </Field>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <Field className="sm:col-span-2">
                  <FieldLabel htmlFor="req-item">Requested Item *</FieldLabel>
                  <Input
                    id="req-item"
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder="e.g. ThinkPad L14 Gen 4 or Wireless Mouse"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="req-qty">Quantity</FieldLabel>
                  <Input
                    id="req-qty"
                    type="number"
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="req-reason">Business Justification *</FieldLabel>
                <Textarea
                  id="req-reason"
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Describe why this equipment is needed..."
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
              <Button type="submit">Submit Request</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
