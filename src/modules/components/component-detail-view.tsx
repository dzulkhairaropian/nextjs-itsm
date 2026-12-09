"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  Building2Icon,
  CpuIcon,
  MapPinIcon,
  PackagePlusIcon,
  PencilIcon,
  UnlinkIcon,
} from "lucide-react";
import { toast } from "sonner";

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
import { detachComponentInstallationInStore } from "@/modules/components/component-store";
import { detachComponentInstallationFromUiAction } from "@/modules/components/ui-actions";
import {
  type ComponentRecord,
  getComponentInstalledQty,
  getComponentRemainingQty,
} from "@/modules/components/mock-components";
import { CodeChip } from "@/components/ds/code-chip";
import { useTenantHref } from "@/components/tenant-context";
import { formatIdr } from "@/modules/itam/mock-assets";
import { ComponentHealthBadge } from "./component-badges";
import {
  InstallComponentDialog,
  ReceiveComponentDialog,
} from "./component-dialogs";

export function ComponentDetailView({ item }: { item: ComponentRecord }) {
  const router = useRouter();
  const tenantHref = useTenantHref();
  const [installOpen, setInstallOpen] = useState(false);
  const [receiveOpen, setReceiveOpen] = useState(false);

  const installedQty = getComponentInstalledQty(item);
  const remainingQty = getComponentRemainingQty(item);
  const fillPct =
    item.qtyTotal > 0 ? Math.round((remainingQty / item.qtyTotal) * 100) : 0;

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
                <Link href={tenantHref("/components")}>Components</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-mono">
                {item.partCode}
              </BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <Button variant="ghost" size="sm" asChild>
          <Link href={tenantHref("/components")}>
            <ArrowLeftIcon data-icon="inline-start" />
            Back to Components
          </Link>
        </Button>
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border bg-(--pastel-lavender) px-6 py-5">
          <div className="flex min-w-0 items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-card text-foreground">
              <CpuIcon className="size-6" />
            </span>
            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                  {item.name}
                </h1>
                <ComponentHealthBadge item={item} />
              </div>
              <p className="text-sm text-muted-foreground">
                {item.manufacturer} · {item.category} · {item.entityName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href={tenantHref(`/components/${item.id}/edit`)}>
                <PencilIcon data-icon="inline-start" />
                Edit
              </Link>
            </Button>
            <Button variant="outline" size="sm" onClick={() => setReceiveOpen(true)}>
              <PackagePlusIcon data-icon="inline-start" />
              Add Spare
            </Button>
            <Button
              size="sm"
              disabled={remainingQty <= 0}
              onClick={() => setInstallOpen(true)}
            >
              <CpuIcon data-icon="inline-start" />
              Install into Asset
            </Button>
          </div>
        </div>

        <div className="grid gap-4 px-6 py-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Part Code</span>
            <div>
              <CodeChip code={item.partCode} />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">
              Model / Batch S/N
            </span>
            <div>
              <CodeChip code={item.serialOrBatch} />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">
              Remaining / Installed
            </span>
            <span className="font-mono text-sm font-bold text-foreground tabular-nums">
              {remainingQty} spare · {installedQty} mounted (of {item.qtyTotal})
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">
              Total Pool Value
            </span>
            <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
              {formatIdr(item.qtyTotal * item.purchaseCostIdr)}
            </span>
          </div>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-5">
          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>
                Installed Host Assets ({item.installations.length})
              </CardTitle>
              <CardDescription>
                Hardware units currently housing this component module
              </CardDescription>
            </CardHeader>
            <CardContent className="px-0">
              <Table>
                <TableHeader className="bg-muted/40">
                  <TableRow>
                    <TableHead className="px-4">Host Asset</TableHead>
                    <TableHead className="px-4">Qty</TableHead>
                    <TableHead className="px-4">Date &amp; Tech</TableHead>
                    <TableHead className="px-4">Notes</TableHead>
                    <TableHead className="px-4 text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {item.installations.length ? (
                    item.installations.map((inst) => (
                      <TableRow key={inst.id}>
                        <TableCell className="px-4 py-3">
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-1.5">
                              <Link
                                href={tenantHref(`/assets/${inst.assetId}`)}
                                className="font-mono text-xs font-semibold text-primary hover:underline tabular-nums"
                              >
                                {inst.assetTag}
                              </Link>
                              <CodeChip
                                code={inst.deviceName}
                                copyable={false}
                              />
                            </div>
                            <span className="text-xs text-muted-foreground">
                              {inst.assetModel}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-3 font-mono text-xs font-semibold tabular-nums">
                          {inst.quantity}x
                        </TableCell>
                        <TableCell className="px-4 py-3 text-xs">
                          <span className="font-mono text-foreground tabular-nums">
                            {inst.installedAt}
                          </span>
                          <span className="block text-muted-foreground">
                            {inst.installedBy}
                          </span>
                        </TableCell>
                        <TableCell className="px-4 py-3 text-xs text-muted-foreground">
                          {inst.notes}
                        </TableCell>
                        <TableCell className="px-4 py-3 text-right">
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={async () => {
                              const dbRes =
                                await detachComponentInstallationFromUiAction({
                                  componentId: item.id,
                                  installationId: inst.id,
                                });
                              if (!dbRes.ok) {
                                toast.error("Failed to detach component", {
                                  description: dbRes.error,
                                });
                                return;
                              }
                              detachComponentInstallationInStore(item.id, inst.id);
                              if (dbRes.persisted) router.refresh();
                              toast.success(
                                `Detached from ${inst.assetTag} (+${inst.quantity} spare)`,
                              );
                            }}
                          >
                            <UnlinkIcon data-icon="inline-start" />
                            Detach
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="h-24 text-center text-sm text-muted-foreground"
                      >
                        All {item.qtyTotal} units are currently unassigned in
                        storage.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className="min-w-0">
            <CardHeader>
              <CardTitle>
                Previously Installed In ({item.detachmentHistory?.length ?? 0})
              </CardTitle>
              <CardDescription>
                Historical host assets where this component was previously mounted
              </CardDescription>
            </CardHeader>
            <CardContent className="px-0">
              <Table>
                <TableHeader className="bg-muted/40">
                  <TableRow>
                    <TableHead className="px-4">Previous Host Asset</TableHead>
                    <TableHead className="px-4">Qty</TableHead>
                    <TableHead className="px-4">Installed / Detached</TableHead>
                    <TableHead className="px-4">Remarks</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {item.detachmentHistory?.length ? (
                    item.detachmentHistory.map((hist) => (
                      <TableRow key={`${hist.id}-${hist.detachedAt}`}>
                        <TableCell className="px-4 py-3">
                          <div className="flex flex-col gap-1">
                            <Link
                              href={tenantHref(`/assets/${hist.assetId}`)}
                              className="font-mono text-xs font-semibold text-primary hover:underline tabular-nums"
                            >
                              {hist.assetTag}
                            </Link>
                            <span className="text-xs text-muted-foreground">
                              {hist.assetModel}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-3 font-mono text-xs font-semibold tabular-nums">
                          {hist.quantity}x
                        </TableCell>
                        <TableCell className="px-4 py-3 font-mono text-xs tabular-nums text-muted-foreground">
                          {hist.installedAt} → {hist.detachedAt}
                        </TableCell>
                        <TableCell className="px-4 py-3 text-xs text-muted-foreground">
                          {hist.notes}
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={4}
                        className="h-20 text-center text-xs text-muted-foreground"
                      >
                        No previous detachments recorded yet.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

        <aside className="flex flex-col gap-6 xl:sticky xl:top-20 xl:self-start">
          <Card>
            <CardHeader>
              <CardTitle>Storage &amp; Pool Allocation</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 text-xs">
              <div className="flex flex-col gap-2 rounded-xl border border-border bg-secondary p-3.5">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-foreground">
                    Spare Ratio
                  </span>
                  <span className="font-mono font-bold tabular-nums text-foreground">
                    {remainingQty} / {item.qtyTotal}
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
                    {item.entityName} ({item.entityCode})
                  </span>
                </div>
                <Separator />
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <MapPinIcon className="size-3.5" />
                    Location
                  </span>
                  <span className="text-foreground">{item.locationName}</span>
                </div>
                <Separator />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Unit Cost</span>
                  <span className="font-mono font-medium tabular-nums text-foreground">
                    {formatIdr(item.purchaseCostIdr)}
                  </span>
                </div>
              </div>

              {item.notes ? (
                <>
                  <Separator />
                  <p className="leading-relaxed text-muted-foreground">
                    {item.notes}
                  </p>
                </>
              ) : null}
            </CardContent>
            <CardFooter>
              <Button
                variant="outline"
                className="w-full"
                disabled={remainingQty <= 0}
                onClick={() => setInstallOpen(true)}
              >
                <CpuIcon data-icon="inline-start" />
                Install Spare into Asset
              </Button>
            </CardFooter>
          </Card>
        </aside>
      </div>

      <InstallComponentDialog
        item={item}
        open={installOpen}
        onOpenChange={setInstallOpen}
      />
      <ReceiveComponentDialog
        item={item}
        open={receiveOpen}
        onOpenChange={setReceiveOpen}
      />
    </div>
  );
}
