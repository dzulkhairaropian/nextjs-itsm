"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ClockIcon, LifeBuoyIcon, SparklesIcon } from "lucide-react";
import { toast } from "sonner";

import { useTenantHref, useTenantScope } from "@/components/tenant-context";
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
import { Textarea } from "@/components/ui/textarea";
import { TENANT_ENTITIES } from "@/lib/design-system";
import { useIamDataset } from "@/modules/iam/iam-store";
import { useAssets } from "@/modules/itam/asset-store";
import {
  formatDurationMinutes,
  TICKET_CATEGORIES,
  TICKET_PRIORITY_MAP,
  TICKET_TYPE_META,
  type TicketPriorityCode,
  type TicketTypeCode,
} from "@/modules/itsm/mock-tickets";
import {
  createTicketInStore,
  getNextTicketCode,
  useTickets,
} from "@/modules/itsm/ticket-store";
import { createTicketFromUiAction } from "@/modules/itsm/ui-actions";
import { useMasterDataset } from "@/modules/master/master-store";
import { TicketPriorityBadge } from "./ticket-badges";
import { TicketSectionHeader } from "./ticket-section-header";

export function TicketCreateForm() {
  const router = useRouter();
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const tickets = useTickets();
  const assets = useAssets();
  const iam = useIamDataset();
  const master = useMasterDataset();

  const defaultEntity = tenant.companyCode ?? "DB";
  const [entityCode, setEntityCode] = useState<"DB" | "ABC" | "DEF">(
    defaultEntity,
  );
  const [ticketType, setTicketType] =
    useState<TicketTypeCode>("SERVICE_REQUEST");
  const [priorityCode, setPriorityCode] =
    useState<TicketPriorityCode>("P3_MED");
  const [category, setCategory] = useState<string>(TICKET_CATEGORIES[0]);
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");

  const entityUsers = useMemo(
    () =>
      iam.users.filter(
        (u) => u.entityCode === entityCode || u.entityCode === "GRPA",
      ),
    [entityCode, iam.users],
  );
  const [requesterId, setRequesterId] = useState<string>(
    () =>
      iam.users.find((u) => u.entityCode === defaultEntity)?.id ??
      iam.users[0]?.id ??
      "",
  );
  const [assigneeId, setAssigneeId] = useState<string>(
    () =>
      iam.users.find((u) => u.roleSlug === "it_technician")?.id ?? "unassigned",
  );
  const [linkedAssetId, setLinkedAssetId] = useState<string>("none");

  const entityAssets = useMemo(
    () => assets.filter((a) => a.entityCode === entityCode),
    [assets, entityCode],
  );

  const selectedRequester =
    entityUsers.find((u) => u.id === requesterId) ?? entityUsers[0] ?? null;
  const selectedAssignee =
    iam.users.find((u) => u.id === assigneeId) ?? null;
  const selectedAsset =
    entityAssets.find((a) => a.id === linkedAssetId) ?? null;

  const previewCode = useMemo(
    () => getNextTicketCode(tickets, entityCode),
    [entityCode, tickets],
  );
  const priorityDef = TICKET_PRIORITY_MAP[priorityCode];
  const entityName =
    TENANT_ENTITIES.find((e) => e.code === entityCode)?.name ?? "PT Daya Buana";

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!subject.trim()) {
      toast.error("Ticket subject is required.");
      return;
    }
    if (!selectedRequester) {
      toast.error("Select a requester employee.");
      return;
    }

    const dbRes = await createTicketFromUiAction({
      entityCode,
      subject: subject.trim(),
      description: description.trim() || subject.trim(),
      ticketType,
      category,
      priorityCode,
      requesterName: selectedRequester.fullName,
      linkedAssetId: selectedAsset?.id ?? null,
    });
    if (!dbRes.ok) {
      toast.error("Ticket creation failed", { description: dbRes.error });
      return;
    }

    const deptName =
      master.departments.find(
        (d) =>
          d.entityCode === entityCode &&
          d.code === selectedRequester.departmentCode,
      )?.name ?? selectedRequester.departmentCode;

    const created = createTicketInStore({
      subject,
      description,
      ticketType,
      category,
      priorityCode,
      entityCode,
      entityName,
      departmentCode: selectedRequester.departmentCode,
      departmentName: deptName,
      requesterName: selectedRequester.fullName,
      requesterEmail: selectedRequester.email,
      requesterEmpNo: selectedRequester.employeeNumber,
      assigneeName: selectedAssignee?.fullName ?? null,
      assigneeEmail: selectedAssignee?.email ?? null,
      linkedAssetId: selectedAsset?.id ?? null,
      linkedAssetTag: selectedAsset?.assetTag ?? null,
      linkedAssetName: selectedAsset
        ? `${selectedAsset.brand} ${selectedAsset.productName}`
        : null,
    });

    if (dbRes.persisted) router.refresh();
    toast.success(
      `Created ${dbRes.persisted ? dbRes.ticketCode : created.ticketCode}`,
      {
        description: `SLA active (${priorityDef.ttoMinutes}m TTO / ${formatDurationMinutes(priorityDef.ttrMinutes)} TTR).`,
      },
    );
    router.push(tenantHref(`/tickets/${dbRes.persisted ? dbRes.id : created.id}`));
  }

  return (
    <div className="flex flex-col gap-5">
      <TicketSectionHeader
        activeSection="new"
        title="Log New Service Ticket"
        description="Submit an IT Incident, Service Request, or Standard Change with automatic Priority SLA assignment and optional Asset linking."
      />

      <form
        onSubmit={handleSubmit}
        className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]"
      >
        <Card>
          <CardHeader>
            <CardTitle>Ticket Details &amp; Asset Context</CardTitle>
            <CardDescription>
              Tickets are scoped to a single entity and inherit TTO/TTR clocks
              from Master Rules.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup className="grid gap-4 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="tkt-entity">Entity Scope</FieldLabel>
                <Select
                  value={entityCode}
                  disabled={Boolean(tenant.companyCode)}
                  onValueChange={(v) => {
                    const next = v as "DB" | "ABC" | "DEF";
                    setEntityCode(next);
                    setLinkedAssetId("none");
                    const firstUser = iam.users.find(
                      (u) => u.entityCode === next,
                    );
                    if (firstUser) setRequesterId(firstUser.id);
                  }}
                >
                  <SelectTrigger id="tkt-entity">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {TENANT_ENTITIES.map((ent) => (
                        <SelectItem key={ent.code} value={ent.code}>
                          {ent.name} ({ent.code})
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="tkt-type">Ticket Type</FieldLabel>
                <Select
                  value={ticketType}
                  onValueChange={(v) => setTicketType(v as TicketTypeCode)}
                >
                  <SelectTrigger id="tkt-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {(Object.keys(TICKET_TYPE_META) as TicketTypeCode[]).map(
                        (code) => (
                          <SelectItem key={code} value={code}>
                            {TICKET_TYPE_META[code].label}
                          </SelectItem>
                        ),
                      )}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="tkt-subject">Subject</FieldLabel>
                <Input
                  id="tkt-subject"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g., Request replacement charger + wireless mouse for Finance team"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="tkt-priority">Priority (SLA)</FieldLabel>
                <Select
                  value={priorityCode}
                  onValueChange={(v) => setPriorityCode(v as TicketPriorityCode)}
                >
                  <SelectTrigger id="tkt-priority">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {(
                        Object.keys(TICKET_PRIORITY_MAP) as TicketPriorityCode[]
                      ).map((code) => (
                        <SelectItem key={code} value={code}>
                          {TICKET_PRIORITY_MAP[code].name} (TTO{" "}
                          {TICKET_PRIORITY_MAP[code].ttoMinutes}m / TTR{" "}
                          {formatDurationMinutes(
                            TICKET_PRIORITY_MAP[code].ttrMinutes,
                          )}
                          )
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="tkt-category">Category</FieldLabel>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger id="tkt-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {TICKET_CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="tkt-requester">
                  Requester ({entityCode})
                </FieldLabel>
                <Select
                  value={selectedRequester?.id ?? ""}
                  onValueChange={setRequesterId}
                >
                  <SelectTrigger id="tkt-requester">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {entityUsers.map((u) => (
                        <SelectItem key={u.id} value={u.id}>
                          {u.fullName} ({u.departmentCode})
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="tkt-assignee">
                  Assigned Technician
                </FieldLabel>
                <Select value={assigneeId} onValueChange={setAssigneeId}>
                  <SelectTrigger id="tkt-assignee">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="unassigned">Unassigned</SelectItem>
                      {iam.users
                        .filter(
                          (u) =>
                            u.roleSlug === "super_admin" ||
                            u.roleSlug === "entity_it_admin" ||
                            u.roleSlug === "it_technician",
                        )
                        .map((u) => (
                          <SelectItem key={u.id} value={u.id}>
                            {u.fullName} ({u.positionName})
                          </SelectItem>
                        ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="tkt-asset">
                  Linked IT Asset ({entityCode}) — Optional
                </FieldLabel>
                <Select value={linkedAssetId} onValueChange={setLinkedAssetId}>
                  <SelectTrigger id="tkt-asset">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="none">No linked IT Asset</SelectItem>
                      {entityAssets.map((a) => (
                        <SelectItem key={a.id} value={a.id}>
                          {a.assetTag} · {a.deviceName} ({a.brand}{" "}
                          {a.productName})
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="tkt-desc">
                  Description &amp; Troubleshooting Context
                </FieldLabel>
                <Textarea
                  id="tkt-desc"
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe symptoms, requested hardware/software, or business impact..."
                />
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>

        <aside className="flex flex-col gap-4 xl:sticky xl:top-20 xl:self-start">
          <Card>
            <CardHeader className="border-b border-border bg-(--pastel-lavender)">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Ticket Preview
                </span>
                <Badge variant="outline" className="font-mono">
                  {entityCode}
                </Badge>
              </div>
              <CardTitle className="font-mono text-base tabular-nums">
                {previewCode}
              </CardTitle>
              <CardDescription>{entityName}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 pt-4 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Priority</span>
                <TicketPriorityBadge priority={priorityDef} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">TTO Target</span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatDurationMinutes(priorityDef.ttoMinutes)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">TTR Target</span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatDurationMinutes(priorityDef.ttrMinutes)}
                </span>
              </div>
              <Separator />
              <div className="flex items-start gap-2 rounded-lg border border-border bg-secondary/60 p-2.5 text-muted-foreground">
                <ClockIcon className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>
                  SLA starts immediately upon ticket creation and pauses
                  automatically when moved to Pending User.
                </span>
              </div>
            </CardContent>
            <CardFooter className="flex flex-col gap-2 border-t border-border pt-4">
              <Button type="submit" className="w-full">
                <SparklesIcon data-icon="inline-start" />
                Submit Ticket
              </Button>
              <Button variant="ghost" className="w-full" asChild>
                <Link href={tenantHref("/tickets")}>
                  <LifeBuoyIcon data-icon="inline-start" />
                  Cancel to Queue
                </Link>
              </Button>
            </CardFooter>
          </Card>
        </aside>
      </form>
    </div>
  );
}
