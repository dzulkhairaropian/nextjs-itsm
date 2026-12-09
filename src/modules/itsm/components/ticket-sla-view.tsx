"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  AlertOctagonIcon,
  ClockIcon,
  PauseCircleIcon,
  ShieldCheckIcon,
} from "lucide-react";

import { KpiMetricCard } from "@/components/ds/module-section-header";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  computeTicketSla,
  formatDurationMinutes,
  TICKET_PRIORITY_MAP,
  type TicketPriorityCode,
} from "@/modules/itsm/mock-tickets";
import { useTickets } from "@/modules/itsm/ticket-store";
import { useMasterDataset } from "@/modules/master/master-store";
import {
  SlaHealthBadge,
  TicketPriorityBadge,
  TicketStatusBadge,
} from "./ticket-badges";
import { TicketSectionHeader } from "./ticket-section-header";

export function TicketSlaView() {
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const tickets = useTickets();
  const master = useMasterDataset();

  const activeRows = useMemo(() => {
    const scoped = tenant.companyCode
      ? tickets.filter((t) => t.entityCode === tenant.companyCode)
      : tickets;
    return scoped
      .filter((t) => !t.status.isClosed)
      .map((ticket) => ({
        ticket,
        sla: computeTicketSla(ticket),
      }))
      .sort((a, b) => a.sla.ttrRemainingMinutes - b.sla.ttrRemainingMinutes);
  }, [tenant.companyCode, tickets]);

  const counts = useMemo(() => {
    let breached = 0;
    let atRisk = 0;
    let paused = 0;
    let onTrack = 0;
    for (const r of activeRows) {
      if (r.sla.slaState === "Breached") breached += 1;
      else if (r.sla.slaState === "At Risk") atRisk += 1;
      else if (r.sla.slaState === "Paused") paused += 1;
      else onTrack += 1;
    }
    return { breached, atRisk, paused, onTrack };
  }, [activeRows]);

  return (
    <div className="flex flex-col gap-5">
      <TicketSectionHeader
        activeSection="sla"
        title="SLA Clock & Escalations Monitor"
        description="Real-time Time-to-Own (TTO) and Time-to-Resolve (TTR) compliance driven by Master Priority targets and automatic Pending-User pauses."
      />

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiMetricCard
          tone="blush"
          label="Breached SLA"
          value={counts.breached}
          hint="Exceeded TTO or TTR target"
          icon={<AlertOctagonIcon className="size-4 text-(--status-rose-fg)" />}
        />
        <KpiMetricCard
          tone="peach"
          label="At Risk (<20% Window)"
          value={counts.atRisk}
          hint="Approaching escalation threshold"
          icon={<ClockIcon className="size-4 text-(--status-amber-fg)" />}
        />
        <KpiMetricCard
          tone="lavender"
          label="Clock Paused"
          value={counts.paused}
          hint="Waiting for user confirmation"
          icon={<PauseCircleIcon className="size-4 text-primary" />}
        />
        <KpiMetricCard
          tone="mint"
          label="On Track / Met"
          value={counts.onTrack}
          hint="Within active SLA calendar"
          icon={<ShieldCheckIcon className="size-4 text-(--status-emerald-fg)" />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Active Priority SLA Matrix (Master Rules)</CardTitle>
          <CardDescription>
            Targets inherited from Master Data &amp; Rules; tickets in
            <code className="mx-1 font-mono text-xs">isPaused</code> status
            automatically freeze TTR countdowns.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {master.priorities.map((p) => {
            const def =
              TICKET_PRIORITY_MAP[p.code as TicketPriorityCode] ??
              TICKET_PRIORITY_MAP.P3_MED;
            return (
              <div
                key={p.id}
                className="flex flex-col gap-2 rounded-xl border border-border bg-secondary/40 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <TicketPriorityBadge priority={def} />
                  <Badge variant="outline" className="font-mono text-[10px]">
                    {p.code}
                  </Badge>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Time to Own</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatDurationMinutes(p.defaultTtoMinutes)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Time to Resolve</span>
                  <span className="font-mono font-semibold tabular-nums">
                    {formatDurationMinutes(p.defaultTtrMinutes)}
                  </span>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Ticket SLA Countdown Queue ({activeRows.length})</CardTitle>
        </CardHeader>
        <CardContent className="px-0">
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead className="px-4">Ticket</TableHead>
                <TableHead className="px-4">Priority</TableHead>
                <TableHead className="px-4">Status</TableHead>
                <TableHead className="px-4">TTO Elapsed</TableHead>
                <TableHead className="px-4">TTR Active / Paused</TableHead>
                <TableHead className="px-4">SLA State</TableHead>
                <TableHead className="px-4 text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activeRows.map(({ ticket, sla }) => (
                <TableRow key={ticket.id}>
                  <TableCell className="px-4">
                    <div className="flex flex-col">
                      <Link
                        href={tenantHref(`/tickets/${ticket.id}`)}
                        className="font-mono text-xs font-semibold hover:underline"
                      >
                        {ticket.ticketCode}
                      </Link>
                      <span className="max-w-[260px] truncate text-xs text-muted-foreground">
                        {ticket.subject}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="px-4">
                    <TicketPriorityBadge priority={ticket.priority} />
                  </TableCell>
                  <TableCell className="px-4">
                    <TicketStatusBadge status={ticket.status} />
                  </TableCell>
                  <TableCell className="px-4 font-mono text-xs tabular-nums">
                    {formatDurationMinutes(sla.ttoElapsedMinutes)} /{" "}
                    {formatDurationMinutes(sla.ttoTargetMinutes)}
                  </TableCell>
                  <TableCell className="px-4 font-mono text-xs tabular-nums">
                    {formatDurationMinutes(sla.ttrElapsedMinutes)} /{" "}
                    {formatDurationMinutes(sla.ttrTargetMinutes)}
                    {ticket.totalPausedMinutes > 0
                      ? ` (${ticket.totalPausedMinutes}m paused)`
                      : ""}
                  </TableCell>
                  <TableCell className="px-4">
                    <SlaHealthBadge sla={sla} />
                  </TableCell>
                  <TableCell className="px-4 text-right">
                    <Button size="xs" variant="outline" asChild>
                      <Link href={tenantHref(`/tickets/${ticket.id}`)}>
                        Inspect
                      </Link>
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
