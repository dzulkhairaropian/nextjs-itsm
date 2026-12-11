"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LifeBuoyIcon, PlusIcon, SendIcon } from "lucide-react";
import { toast } from "sonner";

import { useAppAbility } from "@/components/ability-context";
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
import type { DemoAccountProfile } from "@/modules/iam/demo-session";
import {
  computeTicketSla,
  TICKET_CATEGORIES,
  type TicketPriorityCode,
  type TicketTypeCode,
} from "@/modules/itsm/mock-tickets";
import {
  createTicketInStore,
  useTickets,
} from "@/modules/itsm/ticket-store";
import { createTicketFromUiAction } from "@/modules/itsm/ui-actions";
import {
  SlaHealthBadge,
  TicketPriorityBadge,
  TicketStatusBadge,
} from "./ticket-badges";

export function PortalTicketsPanel({
  session,
}: {
  session: DemoAccountProfile;
}) {
  const router = useRouter();
  const { roleSlug } = useAppAbility();
  const tickets = useTickets();
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [ticketType, setTicketType] =
    useState<TicketTypeCode>("SERVICE_REQUEST");
  const [category, setCategory] = useState<string>(TICKET_CATEGORIES[0]);
  const [priorityCode, setPriorityCode] =
    useState<TicketPriorityCode>("P3_MED");
  const [description, setDescription] = useState("");

  const isStaffView = session.role === "admin" && roleSlug !== "employee";

  const myTickets = useMemo(() => {
    const emailLower = session.email.toLowerCase();
    return tickets.filter(
      (t) =>
        t.requesterEmail.toLowerCase() === emailLower || isStaffView,
    );
  }, [isStaffView, session.email, tickets]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!subject.trim()) {
      toast.error("Please enter a subject for your request.");
      return;
    }
    const entityCode =
      session.entityCode === "ABC" || session.entityCode === "DEF"
        ? session.entityCode
        : "DB";
    const dbRes = await createTicketFromUiAction({
      entityCode,
      subject: subject.trim(),
      description: description.trim() || subject.trim(),
      ticketType,
      category,
      priorityCode,
      requesterName: session.name,
    });
    if (!dbRes.ok) {
      toast.error("Ticket submission failed", { description: dbRes.error });
      return;
    }
    const created = createTicketInStore({
      subject,
      description,
      ticketType,
      category,
      priorityCode,
      entityCode,
      entityName: session.entityName,
      departmentCode: entityCode === "DB" ? "FAT" : "IT",
      departmentName: entityCode === "DB" ? "Finance & Tax" : "Operations",
      requesterName: session.name,
      requesterEmail: session.email,
      requesterEmpNo: session.role === "admin" ? "EMP-GRPA-001" : "EMP-DB-014",
    });
    if (dbRes.persisted) router.refresh();
    toast.success(
      `Submitted ${dbRes.persisted ? dbRes.ticketCode : created.ticketCode}`,
      {
        description: "IT Service Desk has been notified.",
      },
    );
    setOpen(false);
    setSubject("");
    setDescription("");
  }

  return (
    <>
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <LifeBuoyIcon className="size-4 text-primary" />
              My Service Desk Tickets ({myTickets.length})
            </CardTitle>
            <CardDescription>
              Track IT incidents &amp; hardware/software requests (internal tech
              notes remain private).
            </CardDescription>
          </div>
          <Button size="sm" onClick={() => setOpen(true)}>
            <PlusIcon data-icon="inline-start" />
            New Request / Ticket
          </Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          {myTickets.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              You have no service tickets yet. Click &ldquo;New Request /
              Ticket&rdquo; to submit one.
            </p>
          ) : (
            myTickets.slice(0, 5).map((t) => {
              const sla = computeTicketSla(t);
              const latestPublicReply = t.activities.find((a) => !a.isPrivate);
              return (
                <div
                  key={t.id}
                  className="flex flex-col gap-2 rounded-xl border border-border p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="rounded border border-border bg-secondary px-2 py-0.5 font-mono text-xs font-semibold tabular-nums">
                        {t.ticketCode}
                      </code>
                      <TicketStatusBadge status={t.status} />
                      <TicketPriorityBadge priority={t.priority} />
                    </div>
                    <SlaHealthBadge sla={sla} />
                  </div>
                  <p className="text-sm font-medium text-foreground">
                    {t.subject}
                  </p>
                  {latestPublicReply ? (
                    <p className="text-xs text-muted-foreground">
                      Latest update ({latestPublicReply.createdAt}):{" "}
                      {latestPublicReply.body}
                    </p>
                  ) : null}
                  {session.role === "admin" ? (
                    <div className="flex justify-end">
                      <Button size="xs" variant="outline" asChild>
                        <Link href={`/c/${t.entityCode}/tickets/${t.id}`}>
                          Open in Service Desk
                        </Link>
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                      <Badge variant="outline" className="text-[10px]">
                        {t.category}
                      </Badge>
                      {t.linkedhandoverNumber ? (
                        <Link
                          href={`/portal/HANDOVER/${t.linkedhandoverId}`}
                          className="font-mono text-primary hover:underline"
                        >
                          Handover: {t.linkedhandoverNumber}
                        </Link>
                      ) : null}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Submit Service Request or Incident</DialogTitle>
            <DialogDescription>
              Logged under {session.entityName} ({session.name}).
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <FieldGroup className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="ptkt-type">Request Type</FieldLabel>
                <Select
                  value={ticketType}
                  onValueChange={(v) => setTicketType(v as TicketTypeCode)}
                >
                  <SelectTrigger id="ptkt-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="SERVICE_REQUEST">
                        Service Request
                      </SelectItem>
                      <SelectItem value="INCIDENT">IT Incident</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="ptkt-priority">Urgency</FieldLabel>
                <Select
                  value={priorityCode}
                  onValueChange={(v) => setPriorityCode(v as TicketPriorityCode)}
                >
                  <SelectTrigger id="ptkt-priority">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="P2_HIGH">High (Work Blocked)</SelectItem>
                      <SelectItem value="P3_MED">Medium (Standard)</SelectItem>
                      <SelectItem value="P4_LOW">Low (Planned)</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="ptkt-cat">Category</FieldLabel>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger id="ptkt-cat">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {TICKET_CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>

              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="ptkt-subj">Subject</FieldLabel>
                <Input
                  id="ptkt-subj"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Briefly summarize what you need..."
                />
              </Field>

              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="ptkt-desc">Details</FieldLabel>
                <Textarea
                  id="ptkt-desc"
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the issue or equipment requested..."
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
                Submit Ticket
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
