"use client";

import { useMemo } from "react";
import Link from "next/link";
import {
  AlertTriangleIcon,
  CalendarClockIcon,
  CheckCircle2Icon,
  DownloadIcon,
  RefreshCwIcon,
  WalletIcon,
  XCircleIcon,
} from "lucide-react";
import { toast } from "sonner";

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
  downloadFormulaSafeCsv,
  getTodayIsoDate,
} from "@/modules/itam/asset-store";
import { ItamKpiCard } from "@/modules/itam/components/itam-section-header";
import { formatIdr } from "@/modules/itam/mock-assets";
import {
  renewLicenseOneYearInStore,
  useLicenses,
} from "@/modules/licenses/license-store";
import {
  getAllocatedSeatsCount,
  getLicenseExpirationState,
} from "@/modules/licenses/mock-licenses";
import { LicenseExpirationBadge } from "./license-badges";
import { LicenseSectionHeader } from "./license-section-header";

export function LicensesExpiringView() {
  const licenses = useLicenses();

  const renewalRows = useMemo(() => {
    return licenses
      .map((lic) => ({
        lic,
        state: getLicenseExpirationState(lic.expirationDate),
        allocated: getAllocatedSeatsCount(lic),
      }))
      .filter((r) => r.state === "Expired" || r.state === "Expiring Soon")
      .sort((a, b) =>
        (a.lic.expirationDate ?? "").localeCompare(b.lic.expirationDate ?? ""),
      );
  }, [licenses]);

  const expiredCount = renewalRows.filter((r) => r.state === "Expired").length;
  const expiringCount = renewalRows.filter(
    (r) => r.state === "Expiring Soon",
  ).length;
  const renewalBudget = renewalRows.reduce(
    (sum, r) => sum + r.lic.purchaseCostIdr,
    0,
  );

  function handleExport() {
    downloadFormulaSafeCsv(
      `license-renewals-${getTodayIsoDate()}.csv`,
      [
        "Status",
        "License Code",
        "Software",
        "Entity",
        "Supplier",
        "Expiration Date",
        "Allocated Seats",
        "Total Seats",
        "Est. Renewal (IDR)",
      ],
      renewalRows.map((r) => [
        r.state,
        r.lic.licenseCode,
        r.lic.name,
        r.lic.entityName,
        r.lic.supplier,
        r.lic.expirationDate ?? "-",
        r.allocated,
        r.lic.totalSeats,
        r.lic.purchaseCostIdr,
      ]),
    );
    toast.success(`Exported ${renewalRows.length} renewal item(s)`);
  }

  return (
    <div className="flex flex-col gap-6">
      <LicenseSectionHeader
        activeSection="expiring"
        title="Expiring Licenses & Renewals"
        description="Track software subscriptions expiring within 90 days or already expired, and extend renewal terms."
        actions={
          <Button variant="outline" onClick={handleExport}>
            <DownloadIcon data-icon="inline-start" />
            Export Renewal Plan
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ItamKpiCard
          tone="blush"
          label="Expired Subscriptions"
          value={expiredCount}
          hint="Immediate compliance renewal"
          icon={<XCircleIcon className="size-4 text-(--status-rose-fg)" />}
        />
        <ItamKpiCard
          tone="peach"
          label="Expiring Within 90d"
          value={expiringCount}
          hint="PO approval recommended"
          icon={<AlertTriangleIcon className="size-4 text-(--status-amber-fg)" />}
        />
        <ItamKpiCard
          tone="lavender"
          label="Total Tracked Pools"
          value={licenses.length}
          hint="Active + perpetual contracts"
          icon={<CalendarClockIcon className="size-4 text-primary" />}
        />
        <ItamKpiCard
          tone="mint"
          label="Est. Renewal Spend"
          value={formatIdr(renewalBudget)}
          monoValue
          hint="Annual subscription value"
          icon={<WalletIcon className="size-4 text-(--status-emerald-fg)" />}
        />
      </div>

      <Card className="min-w-0">
        <CardHeader className="border-b border-border pb-4">
          <CardTitle>Renewal Queue</CardTitle>
          <CardDescription>
            Renewing a subscription advances its expiration date by 1 year.
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead className="px-4">License &amp; Supplier</TableHead>
                <TableHead className="px-4">Status</TableHead>
                <TableHead className="px-4">Expiration</TableHead>
                <TableHead className="px-4">Seats Used</TableHead>
                <TableHead className="px-4 text-right">Renewal Cost</TableHead>
                <TableHead className="px-4 text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {renewalRows.length ? (
                renewalRows.map(({ lic, allocated }) => (
                  <TableRow key={lic.id}>
                    <TableCell className="px-4 py-3">
                      <div className="flex flex-col gap-0.5">
                        <Link
                          href={`/licenses/${lic.id}`}
                          className="font-mono text-xs font-semibold text-primary hover:underline tabular-nums"
                        >
                          {lic.licenseCode}
                        </Link>
                        <span className="text-sm font-medium text-foreground">
                          {lic.name}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {lic.entityName} · {lic.supplier}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      <LicenseExpirationBadge
                        expirationDate={lic.expirationDate}
                      />
                    </TableCell>
                    <TableCell className="px-4 py-3 font-mono text-xs tabular-nums text-foreground">
                      {lic.expirationDate ?? "Perpetual"}
                    </TableCell>
                    <TableCell className="px-4 py-3 font-mono text-xs tabular-nums text-foreground">
                      {allocated} / {lic.totalSeats}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right font-mono text-xs font-semibold tabular-nums text-foreground">
                      {formatIdr(lic.purchaseCostIdr)}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right">
                      <Button
                        size="xs"
                        onClick={() => {
                          renewLicenseOneYearInStore(lic.id);
                          toast.success(`Renewed ${lic.licenseCode} (+1 Year)`);
                        }}
                      >
                        <RefreshCwIcon data-icon="inline-start" />
                        Renew +1 Year
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="h-32 text-center text-sm text-muted-foreground"
                  >
                    <div className="flex flex-col items-center justify-center gap-1.5">
                      <CheckCircle2Icon className="size-5 text-(--status-emerald-fg)" />
                      <span>No software licenses are expiring or expired.</span>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
