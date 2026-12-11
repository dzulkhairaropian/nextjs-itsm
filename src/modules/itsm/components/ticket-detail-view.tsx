"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  CheckCircle2Icon,
  ClockIcon,
  FileCheck2Icon,
  LaptopIcon,
  LockIcon,
  MessageSquareIcon,
  PauseCircleIcon,
  PlayCircleIcon,
  SendIcon,
  WrenchIcon,
} from "lucide-react";
import { toast } from "sonner";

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
import { useIamDataset } from "@/modules/iam/iam-store";
import {
  computeTicketSla,
  formatDurationMinutes,
  type ServiceTicketRecord,
  type TicketStatusCode,
} from "@/modules/itsm/mock-tickets";
import {
  addTicketActivityInStore,
  assignTicketInStore,
  transitionTicketStatusInStore,
} from "@/modules/itsm/ticket-store";
import {
  addTicketActivityFromUiAction,
  assignTicketFromUiAction,
  transitionTicketStatusFromUiAction,
} from "@/modules/itsm/ui-actions";
import {
  SlaHealthBadge,
  TicketPriorityBadge,
  TicketStatusBadge,
  TicketTypeBadge,
} from "./ticket-badges";

export function TicketDetailView({ ticket }: { ticket: ServiceTicketRecord }) {
  const router = useRouter();
  const tenantHref = useTenantHref();
  const iam = useIamDataset();
  const [commentBody, setCommentBody] = useState("");
  const [isPrivateNote, setIsPrivateNote] = useState(false);

  const sla = computeTicketSla(ticket);
  const ttrPct = Math.min(
    100,
    Math.round((sla.ttrElapsedMinutes / Math.max(1, sla.ttrTargetMinutes)) * 100),
  );

  const technicians = iam.users.filter(
    (u) =>
      u.roleSlug === "super_admin" ||
      u.roleSlug === "entity_it_admin" ||
      u.roleSlug === "it_technician",
  );

  async function handleTransition(nextCode: TicketStatusCode) {
    const dbRes = await transitionTicketStatusFromUiAction({
      ticketId: ticket.id,
      nextStatusCode: nextCode,
    });
    if (!dbRes.ok) {
      toast.error("Failed to transition ticket", { description: dbRes.error });
      return;
    }
    const res = transitionTicketStatusInStore(ticket.id, nextCode, {
      name: "Alex Pratama",
      email: "admin@group-a.local",
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    if (dbRes.persisted) router.refresh();
    toast.success(`${ticket.ticketCode} → ${res.updated.status.label}`, {
      description: res.updated.status.isPaused
        ? "SLA resolution timer paused while awaiting requester."
        : undefined,
    });
  }

  async function handlePostComment(event: React.FormEvent) {
    event.preventDefault();
    const dbRes = await addTicketActivityFromUiAction({
      ticketId: ticket.id,
      isPrivate: isPrivateNote,
      body: commentBody,
    });
    if (!dbRes.ok) {
      toast.error("Failed to post activity", { description: dbRes.error });
      return;
    }
    const res = addTicketActivityInStore(ticket.id, {
      authorName: "Alex Pratama",
      authorEmail: "admin@group-a.local",
      authorRole: "Technician",
      isPrivate: isPrivateNote,
      body: commentBody,
    });
    if (!res.ok) {
      toast.error(res.error ?? "Failed to add update.");
      return;
    }
    if (dbRes.persisted) router.refresh();
    toast.success(
      isPrivateNote
        ? "Added internal technician note (hidden from portal)"
        : "Posted public reply to requester",
    );
    setCommentBody("");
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
                <Link href={tenantHref("/tickets")}>Service Tickets</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-mono">
                {ticket.ticketCode}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <Button variant="ghost" size="sm" asChild>
          <Link href={tenantHref("/tickets")}>
            <ArrowLeftIcon data-icon="inline-start" />
            Back to Queue
          </Link>
        </Button>
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border bg-(--pastel-lavender) px-6 py-5">
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <CodeChip code={ticket.ticketCode} />
              <TicketTypeBadge ticketType={ticket.ticketType} />
              <TicketPriorityBadge priority={ticket.priority} />
              <TicketStatusBadge status={ticket.status} />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {ticket.subject}
            </h1>
            <p className="text-sm text-muted-foreground">
              {ticket.entityName} ({ticket.entityCode}) · {ticket.category} ·
              Opened by {ticket.requesterName} ({ticket.departmentCode})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {ticket.linkedhandoverId ? (
              <Button variant="outline" size="sm" asChild>
                <Link href={tenantHref(`/HANDOVER/${ticket.linkedhandoverId}`)}>
                  <FileCheck2Icon data-icon="inline-start" />
                  View Handover ({ticket.linkedhandoverNumber})
                </Link>
              </Button>
            ) : (
              <Button size="sm" asChild>
                <Link href={tenantHref(`/HANDOVER/new?ticketId=${ticket.id}`)}>
                  <FileCheck2Icon data-icon="inline-start" />
                  Issue Handover Note
                </Link>
              </Button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {ticket.status.code !== "IN_PROGRESS" && !ticket.status.isClosed ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleTransition("IN_PROGRESS")}
              >
                {ticket.status.isPaused ? (
                  <PlayCircleIcon data-icon="inline-start" />
                ) : (
                  <WrenchIcon data-icon="inline-start" />
                )}
                {ticket.status.isPaused ? "Resume Work" : "Start Progress"}
              </Button>
            ) : null}
            {ticket.status.code !== "PENDING" &&
            !ticket.status.isResolved &&
            !ticket.status.isClosed ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleTransition("PENDING")}
              >
                <PauseCircleIcon data-icon="inline-start" />
                Pending User (Pause SLA)
              </Button>
            ) : null}
            {!ticket.status.isResolved && !ticket.status.isClosed ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => handleTransition("RESOLVED")}
              >
                <CheckCircle2Icon data-icon="inline-start" />
                Resolve Ticket
              </Button>
            ) : null}
            {ticket.status.isResolved && !ticket.status.isClosed ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleTransition("CLOSED")}
              >
                <LockIcon data-icon="inline-start" />
                Close Ticket
              </Button>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Assignee</span>
            <Select
              value={ticket.assigneeEmail ?? "unassigned"}
              onValueChange={async (val) => {
                if (val === "unassigned") {
                  const dbRes = await assignTicketFromUiAction({
                    ticketId: ticket.id,
                    assigneeName: null,
                  });
                  if (!dbRes.ok) {
                    toast.error(dbRes.error);
                    return;
                  }
                  assignTicketInStore(ticket.id, { name: null, email: null });
                  if (dbRes.persisted) router.refresh();
                  toast.info("Cleared ticket assignee");
                  return;
                }
                const tech = technicians.find((u) => u.email === val);
                if (tech) {
                  const dbRes = await assignTicketFromUiAction({
                    ticketId: ticket.id,
                    assigneeName: tech.fullName,
                  });
                  if (!dbRes.ok) {
                    toast.error(dbRes.error);
                    return;
                  }
                  assignTicketInStore(ticket.id, {
                    name: tech.fullName,
                    email: tech.email,
                  });
                  if (dbRes.persisted) router.refresh();
                  toast.success(`Assigned to ${tech.fullName}`);
                }
              }}
            >
              <SelectTrigger className="h-8 w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  {technicians.map((u) => (
                    <SelectItem key={u.id} value={u.email}>
                      {u.fullName}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      {ticket.status.isPaused ? (
        <Alert>
          <PauseCircleIcon />
          <AlertTitle>SLA Resolution Clock Paused</AlertTitle>
          <AlertDescription>
            This ticket is in Pending User status (`isPaused = true`). Elapsed
            waiting time will not count against the TTR deadline.
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-5">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Request Description</CardTitle>
            </CardHeader>
            <CardContent className="text-sm leading-relaxed text-foreground">
              {ticket.description || "No additional description provided."}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <MessageSquareIcon className="size-4 text-primary" />
                Activity &amp; Notes ({ticket.activities.length})
              </CardTitle>
              <CardDescription>
                Toggle between Public Replies (visible in Employee Portal) and
                Internal Technician Notes (SEC-07 isolated).
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <form
                onSubmit={handlePostComment}
                className="flex flex-col gap-3 rounded-xl border border-border bg-secondary/40 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Switch
                      id="ticket-private-note"
                      checked={isPrivateNote}
                      onCheckedChange={setIsPrivateNote}
                    />
                    <label
                      htmlFor="ticket-private-note"
                      className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-foreground"
                    >
                      <LockIcon className="size-3.5 text-muted-foreground" />
                      {isPrivateNote
                        ? "Internal Note (Tech-Only — hidden from employee)"
                        : "Public Reply (Visible to requester in Portal)"}
                    </label>
                  </div>
                </div>
                <Textarea
                  rows={3}
                  value={commentBody}
                  onChange={(e) => setCommentBody(e.target.value)}
                  placeholder={
                    isPrivateNote
                      ? "Write an internal diagnostic or procurement note..."
                      : "Reply to requester..."
                  }
                />
                <div className="flex justify-end">
                  <Button type="submit" size="sm">
                    <SendIcon data-icon="inline-start" />
                    {isPrivateNote ? "Save Internal Note" : "Send Public Reply"}
                  </Button>
                </div>
              </form>

              <div className="flex flex-col gap-3">
                {ticket.activities.map((act) => (
                  <div
                    key={act.id}
                    className={`flex flex-col gap-1.5 rounded-xl border p-3.5 ${
                      act.isPrivate
                        ? "border-amber-400/50 bg-amber-500/5"
                        : "border-border bg-card"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-foreground">
                          {act.authorName}
                        </span>
                        <Badge variant="outline" className="text-[10px]">
                          {act.authorRole}
                        </Badge>
                        {act.isPrivate ? (
                          <Badge
                            variant="secondary"
                            className="gap-1 bg-amber-500/15 text-[10px] text-amber-700 dark:text-amber-300"
                          >
                            <LockIcon className="size-2.5" />
                            Internal Note
                          </Badge>
                        ) : null}
                      </div>
                      <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                        {act.createdAt}
                      </span>
                    </div>
                    <p className="text-sm text-foreground">{act.body}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        <aside className="flex flex-col gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <ClockIcon className="size-4 text-primary" />
                SLA Clock Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">SLA State</span>
                <SlaHealthBadge sla={sla} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">TTO (Response)</span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatDurationMinutes(sla.ttoElapsedMinutes)} /{" "}
                  {formatDurationMinutes(sla.ttoTargetMinutes)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">TTR (Resolution)</span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatDurationMinutes(sla.ttrElapsedMinutes)} /{" "}
                  {formatDurationMinutes(sla.ttrTargetMinutes)}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-secondary">
                <div
                  className={`h-full rounded-full ${
                    sla.ttrBreached ? "bg-destructive" : "bg-primary"
                  }`}
                  style={{ width: `${ttrPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-muted-foreground">
                <span>Accumulated Pause</span>
                <span className="font-mono tabular-nums">
                  {ticket.totalPausedMinutes}m
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">
                Requester &amp; Linked CI
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 text-xs">
              <div>
                <span className="text-muted-foreground">Requester</span>
                <p className="font-medium text-foreground">
                  {ticket.requesterName}
                </p>
                <p className="font-mono text-muted-foreground">
                  {ticket.requesterEmpNo} · {ticket.departmentName}
                </p>
              </div>
              <Separator />
              <div>
                <span className="text-muted-foreground">Linked IT Asset</span>
                {ticket.linkedAssetId && ticket.linkedAssetTag ? (
                  <div className="mt-1 flex items-center gap-2 rounded-lg border border-border bg-secondary/50 p-2.5">
                    <LaptopIcon className="size-4 shrink-0 text-primary" />
                    <div className="min-w-0">
                      <Link
                        href={tenantHref(`/assets/${ticket.linkedAssetId}`)}
                        className="block font-mono text-xs font-semibold hover:underline"
                      >
                        {ticket.linkedAssetTag}
                      </Link>
                      <span className="block truncate text-[11px] text-muted-foreground">
                        {ticket.linkedAssetName}
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="mt-1 text-muted-foreground">
                    No hardware unit linked.
                  </p>
                )}
              </div>
              <Separator />
              <div>
                <span className="text-muted-foreground">Linked Handover</span>
                {ticket.linkedhandoverId && ticket.linkedhandoverNumber ? (
                  <Link
                    href={tenantHref(`/HANDOVER/${ticket.linkedhandoverId}`)}
                    className="mt-1 flex items-center gap-2 rounded-lg border border-border bg-(--pastel-mint) p-2.5 font-mono text-xs font-semibold text-(--status-emerald-fg) hover:underline"
                  >
                    <FileCheck2Icon className="size-4 shrink-0" />
                    {ticket.linkedhandoverNumber}
                  </Link>
                ) : (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-1.5 w-full"
                    asChild
                  >
                    <Link href={tenantHref(`/HANDOVER/new?ticketId=${ticket.id}`)}>
                      <FileCheck2Icon data-icon="inline-start" />
                      Issue Handover Note
                    </Link>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
