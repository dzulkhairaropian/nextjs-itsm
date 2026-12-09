"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  Building2Icon,
  EyeIcon,
  EyeOffIcon,
  KeyRoundIcon,
  LaptopIcon,
  LockIcon,
  PencilIcon,
  RefreshCwIcon,
  UnlinkIcon,
  UserIcon,
} from "lucide-react";
import { toast } from "sonner";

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
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCan } from "@/components/ability-context";
import { CodeChip } from "@/components/ds/code-chip";
import { useTenantHref } from "@/components/tenant-context";
import { formatIdr } from "@/modules/itam/mock-assets";
import {
  renewLicenseOneYearInStore,
  revokeLicenseSeatInStore,
} from "@/modules/licenses/license-store";
import {
  renewLicenseOneYearFromUiAction,
  revokeLicenseSeatFromUiAction,
} from "@/modules/licenses/ui-actions";
import {
  getAllocatedSeatsCount,
  getAvailableSeatsCount,
  type LicenseRecord,
  maskProductKey,
} from "@/modules/licenses/mock-licenses";
import { LicenseExpirationBadge } from "./license-badges";
import { AllocateSeatDialog } from "./license-dialogs";

export function LicenseDetailView({ license }: { license: LicenseRecord }) {
  const router = useRouter();
  const tenantHref = useTenantHref();
  const canViewKeysPerm = useCan("licenses:view_keys", license.entityCode);
  const canWriteLicenses = useCan("licenses:write", license.entityCode);
  const [revealKeyToggle, setRevealKeyToggle] = useState(false);
  const revealKey = canViewKeysPerm && revealKeyToggle;
  const [allocateSeatId, setAllocateSeatId] = useState<string | undefined>(
    undefined,
  );
  const [allocateOpen, setAllocateOpen] = useState(false);

  const allocated = getAllocatedSeatsCount(license);
  const available = getAvailableSeatsCount(license);
  const fillPct =
    license.totalSeats > 0
      ? Math.round((allocated / license.totalSeats) * 100)
      : 0;

  function openAllocate(seatId?: string) {
    setAllocateSeatId(seatId);
    setAllocateOpen(true);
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
                <Link href={tenantHref("/licenses")}>Licenses &amp; Seats</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-mono">
                {license.licenseCode}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <Button variant="ghost" size="sm" asChild>
          <Link href={tenantHref("/licenses")}>
            <ArrowLeftIcon data-icon="inline-start" />
            Back to Licenses
          </Link>
        </Button>
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border bg-(--pastel-lavender) px-6 py-5">
          <div className="flex min-w-0 items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-card text-foreground">
              <KeyRoundIcon className="size-6" />
            </span>
            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                  {license.name}
                </h1>
                <LicenseExpirationBadge
                  expirationDate={license.expirationDate}
                />
              </div>
              <p className="text-sm text-muted-foreground">
                {license.manufacturer} · {license.category} ·{" "}
                {license.entityName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href={tenantHref(`/licenses/${license.id}/edit`)}>
                <PencilIcon data-icon="inline-start" />
                Edit
              </Link>
            </Button>
            {license.expirationDate ? (
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  const dbRes = await renewLicenseOneYearFromUiAction({
                    licenseId: license.id,
                  });
                  if (!dbRes.ok) {
                    toast.error("Renewal failed", { description: dbRes.error });
                    return;
                  }
                  renewLicenseOneYearInStore(license.id);
                  if (dbRes.persisted) router.refresh();
                  toast.success(`Renewed ${license.licenseCode} (+1 Year)`);
                }}
              >
                <RefreshCwIcon data-icon="inline-start" />
                Renew +1 Yr
              </Button>
            ) : null}
            <Button
              size="sm"
              disabled={available <= 0 || !canWriteLicenses}
              onClick={() => openAllocate(undefined)}
            >
              <KeyRoundIcon data-icon="inline-start" />
              Allocate Seat
            </Button>
          </div>
        </div>

        <div className="grid gap-4 px-6 py-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">License Code</span>
            <div>
              <CodeChip code={license.licenseCode} />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">
              Product Key (RBAC Guarded)
            </span>
            <div className="flex items-center gap-1.5">
              <CodeChip
                code={
                  revealKey
                    ? license.productKey
                    : maskProductKey(license.productKey)
                }
                copyable={revealKey}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                disabled={!canViewKeysPerm}
                aria-label={revealKey ? "Mask product key" : "Reveal product key"}
                title={
                  canViewKeysPerm
                    ? "Toggle product key visibility"
                    : "Requires licenses:view_keys CASL permission"
                }
                onClick={() => {
                  if (!canViewKeysPerm) {
                    toast.error("Permission denied (CASL): licenses:view_keys");
                    return;
                  }
                  setRevealKeyToggle((p) => !p);
                }}
              >
                {revealKey ? <EyeOffIcon /> : <EyeIcon />}
              </Button>
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">
              Seat Utilization
            </span>
            <span className="font-mono text-sm font-bold text-foreground tabular-nums">
              {allocated} used Â· {available} open (of {license.totalSeats})
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">
              Contract Valuation
            </span>
            <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
              {formatIdr(license.purchaseCostIdr)}
            </span>
          </div>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>Individual Seat Allocations ({license.totalSeats})</CardTitle>
            <CardDescription>
              Each seat maps strictly to either one Employee User OR one IT
              Asset.
            </CardDescription>
          </CardHeader>
          <CardContent className="px-0">
            <Table>
              <TableHeader className="bg-muted/40">
                <TableRow>
                  <TableHead className="px-4">Seat</TableHead>
                  <TableHead className="px-4">Assignee (User or Asset)</TableHead>
                  <TableHead className="px-4">Assigned Date</TableHead>
                  <TableHead className="px-4">Notes</TableHead>
                  <TableHead className="px-4 text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {license.seats.map((seat) => (
                  <TableRow key={seat.id}>
                    <TableCell className="px-4 py-3 font-mono text-xs font-semibold tabular-nums text-foreground">
                      Seat #{seat.seatNumber}
                    </TableCell>
                    <TableCell className="px-4 py-3">
                      {seat.assignedType ? (
                        <div className="flex items-start gap-2.5">
                          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-(--pastel-mint) text-foreground">
                            {seat.assignedType === "user" ? (
                              <UserIcon className="size-3.5" />
                            ) : (
                              <LaptopIcon className="size-3.5" />
                            )}
                          </span>
                          <div className="flex min-w-0 flex-col">
                            {seat.assignedType === "asset" &&
                            seat.assignedTargetId ? (
                              <Link
                                href={tenantHref(`/assets/${seat.assignedTargetId}`)}
                                className="font-mono text-xs font-semibold text-primary hover:underline tabular-nums"
                              >
                                {seat.assignedName}
                              </Link>
                            ) : (
                              <span className="text-sm font-medium text-foreground">
                                {seat.assignedName}
                              </span>
                            )}
                            <span className="text-xs text-muted-foreground">
                              {seat.assignedMeta}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col gap-1">
                          <Badge variant="secondary" className="w-fit">
                            Available Seat
                          </Badge>
                          {seat.previousAssigneeName ? (
                            <span className="text-xs text-primary">
                              Previously: {seat.previousAssigneeName}
                              {seat.previousAssignedAt
                                ? ` · ${seat.previousAssignedAt}`
                                : ""}
                            </span>
                          ) : null}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="px-4 py-3 font-mono text-xs tabular-nums text-muted-foreground">
                      {seat.assignedAt ?? "-"}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-xs text-muted-foreground">
                      {seat.notes ?? "-"}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-right">
                      {seat.assignedType ? (
                        license.reassignable ? (
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={async () => {
                              const dbRes =
                                await revokeLicenseSeatFromUiAction({
                                  licenseId: license.id,
                                  seatId: seat.id,
                                });
                              if (!dbRes.ok) {
                                toast.error(dbRes.error);
                                return;
                              }
                              const res = revokeLicenseSeatInStore(
                                license.id,
                                seat.id,
                              );
                              if (!res.ok) {
                                toast.error(res.error);
                                return;
                              }
                              if (dbRes.persisted) router.refresh();
                              toast.success(
                                `Released Seat #${seat.seatNumber}`,
                              );
                            }}
                          >
                            <UnlinkIcon data-icon="inline-start" />
                            Revoke
                          </Button>
                        ) : (
                          <Badge variant="outline" className="gap-1">
                            <LockIcon data-icon="inline-start" />
                            Bound
                          </Badge>
                        )
                      ) : (
                        <Button
                          size="xs"
                          onClick={() => openAllocate(seat.id)}
                        >
                          <KeyRoundIcon data-icon="inline-start" />
                          Assign
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <aside className="flex flex-col gap-6 xl:sticky xl:top-20 xl:self-start">
          <Card>
            <CardHeader>
              <CardTitle>License Contract &amp; Usage</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 text-xs">
              <div className="flex flex-col gap-2 rounded-xl border border-border bg-secondary p-3.5">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-foreground">
                    Allocated Seats
                  </span>
                  <span className="font-mono font-bold tabular-nums text-foreground">
                    {allocated} / {license.totalSeats}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-card">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${fillPct}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <Building2Icon className="size-3.5" />
                    Company
                  </span>
                  <span className="font-medium text-foreground">
                    {license.entityName} ({license.entityCode})
                  </span>
                </div>
                <Separator />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Licensed To</span>
                  <span className="text-right font-medium text-foreground">
                    {license.licensedToName}
                  </span>
                </div>
                <Separator />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Supplier</span>
                  <span className="text-right text-foreground">
                    {license.supplier}
                  </span>
                </div>
                <Separator />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Purchase Date</span>
                  <span className="font-mono tabular-nums text-foreground">
                    {license.purchaseDate}
                  </span>
                </div>
                <Separator />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Expiration</span>
                  <span className="font-mono tabular-nums text-foreground">
                    {license.expirationDate ?? "Perpetual"}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-1 rounded-lg border border-border bg-muted/40 p-2.5">
                <span className="text-[11px] font-medium text-muted-foreground">
                  Notes &amp; Remarks
                </span>
                <p className="leading-relaxed text-foreground">
                  {license.notes?.trim() || "No contract remarks recorded."}
                </p>
              </div>
            </CardContent>
            <CardFooter>
              <Button
                variant="outline"
                className="w-full"
                disabled={available <= 0}
                onClick={() => openAllocate(undefined)}
              >
                <KeyRoundIcon data-icon="inline-start" />
                Allocate Open Seat
              </Button>
            </CardFooter>
          </Card>
        </aside>
      </div>

      <AllocateSeatDialog
        license={license}
        seatId={allocateSeatId}
        open={allocateOpen}
        onOpenChange={setAllocateOpen}
      />
    </div>
  );
}
