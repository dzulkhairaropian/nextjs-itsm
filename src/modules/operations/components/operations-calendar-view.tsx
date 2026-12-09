"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangleIcon,
  CalendarClockIcon,
  KeyRoundIcon,
  LaptopIcon,
  ShieldAlertIcon,
} from "lucide-react";

import { CodeChip } from "@/components/ds/code-chip";
import { KpiMetricCard } from "@/components/ds/module-section-header";
import { ToneBadge } from "@/components/ds/tone-badge";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAssets } from "@/modules/itam/asset-store";
import type { StatusTone } from "@/modules/itam/mock-assets";
import { useLicenses } from "@/modules/licenses/license-store";

type CalendarEventKind = "all" | "loan_return" | "license_expiry" | "warranty";

interface CalendarEventRow {
  id: string;
  date: string;
  kind: Exclude<CalendarEventKind, "all">;
  kindLabel: string;
  tone: StatusTone;
  entityCode: string;
  code: string;
  title: string;
  subtitle: string;
  href: string;
  isOverdue: boolean;
}

export function OperationsCalendarView() {
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const assets = useAssets();
  const licenses = useLicenses();
  const [kindFilter, setKindFilter] = useState<CalendarEventKind>("all");

  const events = useMemo(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const list: CalendarEventRow[] = [];

    for (const a of assets) {
      if (tenant.companyCode && a.entityCode !== tenant.companyCode) continue;

      if (a.expectedReturnDate) {
        const overdue = a.expectedReturnDate < todayIso && a.status.isDeployed;
        list.push({
          id: `loan-${a.id}`,
          date: a.expectedReturnDate,
          kind: "loan_return",
          kindLabel: overdue ? "Overdue Return" : "Expected Loan Return",
          tone: overdue ? "rose" : "sky",
          entityCode: a.entityCode,
          code: a.assetTag,
          title: `${a.brand} ${a.productName}`,
          subtitle: a.assignedUser
            ? `Holder: ${a.assignedUser}`
            : "Loan return due",
          href: tenantHref(`/assets/${a.id}`),
          isOverdue: overdue,
        });
      }

      if (a.warrantyUntil && !a.status.isTerminal) {
        const expired = a.warrantyUntil < todayIso;
        list.push({
          id: `war-${a.id}`,
          date: a.warrantyUntil,
          kind: "warranty",
          kindLabel: expired ? "Warranty Expired" : "Warranty Expiration",
          tone: expired ? "amber" : "stone",
          entityCode: a.entityCode,
          code: a.assetTag,
          title: `${a.brand} ${a.productName}`,
          subtitle: `${a.departmentCode} · ${a.locationName}`,
          href: tenantHref(`/assets/${a.id}`),
          isOverdue: expired,
        });
      }
    }

    for (const l of licenses) {
      if (tenant.companyCode && l.entityCode !== tenant.companyCode) continue;
      if (!l.expirationDate) continue;
      const expired = l.expirationDate < todayIso;
      list.push({
        id: `lic-${l.id}`,
        date: l.expirationDate,
        kind: "license_expiry",
        kindLabel: expired ? "License Expired" : "License Renewal Due",
        tone: expired ? "rose" : "purple",
        entityCode: l.entityCode,
        code: l.licenseCode,
        title: l.name,
        subtitle: `${l.totalSeats} seats · ${l.supplier}`,
        href: tenantHref(`/licenses/${l.id}`),
        isOverdue: expired,
      });
    }

    return list
      .filter((e) => kindFilter === "all" || e.kind === kindFilter)
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [assets, kindFilter, licenses, tenant.companyCode, tenantHref]);

  const loanCount = events.filter((e) => e.kind === "loan_return").length;
  const overdueCount = events.filter((e) => e.isOverdue).length;
  const licenseCount = events.filter((e) => e.kind === "license_expiry").length;
  const warrantyCount = events.filter((e) => e.kind === "warranty").length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-border bg-card p-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Operations &amp; Renewal Calendar
          </h1>
          <p className="text-sm text-muted-foreground">
            Unified timeline for equipment loan returns, overdue check-ins, software renewals, and hardware warranty milestones.
          </p>
        </div>

        <Select
          value={kindFilter}
          onValueChange={(v) => setKindFilter(v as CalendarEventKind)}
        >
          <SelectTrigger className="w-52">
            <SelectValue placeholder="Filter milestone" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="all">All Scheduled Dates</SelectItem>
              <SelectItem value="loan_return">Loan Returns</SelectItem>
              <SelectItem value="license_expiry">License Renewals</SelectItem>
              <SelectItem value="warranty">Hardware Warranties</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiMetricCard
          label="Loan Return Dates"
          value={loanCount}
          hint="Scheduled asset check-ins"
          tone="lavender"
          icon={<CalendarClockIcon className="size-4" />}
        />
        <KpiMetricCard
          label="Overdue / Expired"
          value={overdueCount}
          hint="Requires immediate follow-up"
          tone="peach"
          icon={<AlertTriangleIcon className="size-4" />}
        />
        <KpiMetricCard
          label="License Renewals"
          value={licenseCount}
          hint="Subscription end dates"
          tone="lavender"
          icon={<KeyRoundIcon className="size-4" />}
        />
        <KpiMetricCard
          label="Warranty Milestones"
          value={warrantyCount}
          hint="Hardware coverage dates"
          tone="mint"
          icon={<LaptopIcon className="size-4" />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldAlertIcon className="size-4 text-primary" />
            Chronological Schedule ({events.length})
          </CardTitle>
          <CardDescription>
            Sorted chronologically by due or expiration date across scope
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="px-4">Target Date</TableHead>
                <TableHead className="px-4">Milestone Type</TableHead>
                <TableHead className="px-4">Code</TableHead>
                <TableHead className="px-4">Asset / License</TableHead>
                <TableHead className="px-4">Scope &amp; Holder</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="h-24 text-center text-sm text-muted-foreground"
                  >
                    No scheduled return, warranty, or license dates found.
                  </TableCell>
                </TableRow>
              ) : (
                events.map((ev) => (
                  <TableRow key={ev.id}>
                    <TableCell className="px-4 py-3 font-mono text-xs font-semibold tabular-nums">
                      {ev.date}
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <ToneBadge
                        label={ev.kindLabel}
                        icon="calendar"
                        tone={ev.tone}
                      />
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <Link href={ev.href} className="hover:underline">
                        <CodeChip code={ev.code} copyable={false} />
                      </Link>
                    </TableCell>
                    <TableCell className="px-4 py-3 font-medium text-foreground">
                      {ev.title}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-xs text-muted-foreground">
                      {ev.entityCode} · {ev.subtitle}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
