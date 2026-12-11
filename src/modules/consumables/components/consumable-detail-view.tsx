"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  ArrowLeftIcon,
  Building2Icon,
  ClipboardCheckIcon,
  DownloadIcon,
  LogOutIcon,
  MapPinIcon,
  PackageIcon,
  PackagePlusIcon,
  PencilIcon,
  PrinterIcon,
  ShieldCheckIcon,
} from "lucide-react";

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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { downloadhandoverDocument } from "@/modules/HANDOVER/handover-document-export";
import type { ConsumableRecord } from "@/modules/consumables/mock-consumables";
import { getSuggestedReorderQty } from "@/modules/consumables/mock-consumables";
import { CodeChip } from "@/components/ds/code-chip";
import { useTenantHref } from "@/components/tenant-context";
import { formatIdr } from "@/modules/itam/mock-assets";
import { ConsumableHealthBadge, MovementTypeBadge } from "./consumable-badges";
import {
  AdjustStockDialog,
  ConsumableQrDialog,
  IssueConsumableDialog,
  RestockConsumableDialog,
} from "./consumable-dialogs";

export function ConsumableDetailView({ item }: { item: ConsumableRecord }) {
  const tenantHref = useTenantHref();
  const [restockOpen, setRestockOpen] = useState(false);
  const [issueOpen, setIssueOpen] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [inlineQrUrl, setInlineQrUrl] = useState("");

  useEffect(() => {
    let active = true;
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "http://localhost:3000";
    QRCode.toDataURL(`${origin}/consumables/${item.id}`, {
      width: 160,
      margin: 1,
      color: { dark: "#1e1b2e", light: "#ffffff" },
    })
      .then((url) => {
        if (active) setInlineQrUrl(url);
      })
      .catch(() => {
        if (active) setInlineQrUrl("");
      });
    return () => {
      active = false;
    };
  }, [item.id]);

  const totalValue = item.qtyAvailable * item.unitCostIdr;
  const safetyCapacity = Math.max(item.minAmt * 2, item.qtyAvailable, 1);
  const fillPercent = Math.min(
    100,
    Math.round((item.qtyAvailable / safetyCapacity) * 100),
  );
  const suggestedOrder = getSuggestedReorderQty(item.qtyAvailable, item.minAmt);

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
                <Link href={tenantHref("/consumables")}>Consumables</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-mono">{item.sku}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <Button variant="ghost" size="sm" asChild>
          <Link href={tenantHref("/consumables")}>
            <ArrowLeftIcon data-icon="inline-start" />
            Back to Consumables
          </Link>
        </Button>
      </div>

      <section className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border bg-(--pastel-lavender) px-6 py-5">
          <div className="flex min-w-0 items-start gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl border border-border bg-card text-foreground">
              <PackageIcon className="size-6" />
            </span>
            <div className="flex min-w-0 flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                  {item.name}
                </h1>
                <ConsumableHealthBadge
                  qtyAvailable={item.qtyAvailable}
                  minAmt={item.minAmt}
                />
              </div>
              <p className="text-sm text-muted-foreground">
                {item.manufacturer} · {item.category} · {item.entityName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href={tenantHref(`/consumables/${item.id}/edit`)}>
                <PencilIcon data-icon="inline-start" />
                Edit
              </Link>
            </Button>
            <Button variant="outline" size="sm" onClick={() => setQrOpen(true)}>
              <PrinterIcon data-icon="inline-start" />
              Rack QR
            </Button>
            <Button variant="outline" size="sm" onClick={() => setRestockOpen(true)}>
              <PackagePlusIcon data-icon="inline-start" />
              Restock
            </Button>
            <Button
              size="sm"
              disabled={item.qtyAvailable <= 0}
              onClick={() => setIssueOpen(true)}
            >
              <LogOutIcon data-icon="inline-start" />
              Issue Stock
            </Button>
          </div>
        </div>

        <div className="grid gap-4 px-6 py-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">Warehouse SKU</span>
            <div>
              <CodeChip code={item.sku} />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">
              Manufacturer Item Code
            </span>
            <div>
              <CodeChip code={item.itemCode} />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">
              On-Hand Balance
            </span>
            <span className="font-mono text-sm font-bold text-foreground tabular-nums">
              {item.qtyAvailable} {item.unit} (Min: {item.minAmt} {item.unit})
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">
              Stock Valuation
            </span>
            <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
              {formatIdr(totalValue)}
            </span>
          </div>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <Tabs defaultValue="movements" className="flex flex-col gap-4">
            <TabsList className="flex h-auto flex-wrap justify-start gap-1">
              <TabsTrigger value="movements">
                Stock Movements ({item.movements.length})
              </TabsTrigger>
              <TabsTrigger value="specs">
                Placement &amp; Replenishment
              </TabsTrigger>
            </TabsList>

            <TabsContent value="movements">
              <Card>
                <CardHeader>
                  <CardTitle>In/Out Movement History</CardTitle>
                  <CardDescription>
                    All restock receipts, handover issuances, and physical rack
                    opname adjustments for {item.sku}.
                  </CardDescription>
                </CardHeader>
                <CardContent className="px-0">
                  <Table>
                    <TableHeader className="bg-muted/40">
                      <TableRow>
                        <TableHead className="px-4">Date &amp; Event</TableHead>
                        <TableHead className="px-4">Reference</TableHead>
                        <TableHead className="px-4">Delta &amp; Bal</TableHead>
                        <TableHead className="px-4">Source / Recipient</TableHead>
                        <TableHead className="px-4">Notes</TableHead>
                        <TableHead className="px-4 text-right">Document</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {item.movements.length ? (
                        item.movements.map((mov) => (
                          <TableRow key={mov.id}>
                            <TableCell className="px-4 py-3">
                              <div className="flex flex-col items-start gap-1">
                                <MovementTypeBadge type={mov.type} />
                                <span className="font-mono text-xs text-muted-foreground tabular-nums">
                                  {mov.date}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="px-4 py-3">
                              {mov.referenceNo ? (
                                <CodeChip code={mov.referenceNo} />
                              ) : (
                                <span className="text-xs text-muted-foreground">
                                  -
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="px-4 py-3 font-mono tabular-nums">
                              <div className="flex flex-col gap-0.5">
                                <span
                                  className={
                                    mov.qtyDelta >= 0
                                      ? "text-xs font-bold text-(--status-emerald-fg)"
                                      : "text-xs font-bold text-(--status-rose-fg)"
                                  }
                                >
                                  {mov.qtyDelta > 0
                                    ? `+${mov.qtyDelta}`
                                    : mov.qtyDelta}{" "}
                                  {item.unit}
                                </span>
                                <span className="text-[11px] text-muted-foreground">
                                  Bal: {mov.balanceAfter}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="px-4 py-3 text-xs text-foreground">
                              <span className="font-medium">
                                {mov.recipientOrSource}
                              </span>
                              <span className="block text-muted-foreground">
                                by {mov.actor}
                              </span>
                            </TableCell>
                            <TableCell className="px-4 py-3 text-xs text-muted-foreground">
                              {mov.notes}
                            </TableCell>
                            <TableCell className="px-4 py-3 text-right">
                              {mov.referenceNo?.startsWith("HANDOVER/") ? (
                                <Button
                                  type="button"
                                  size="xs"
                                  variant="outline"
                                  onClick={() =>
                                    void downloadhandoverDocument({
                                      handoverNumber: mov.referenceNo!,
                                      docTypeLabel: "Consumable Issue Handover",
                                      date: mov.date,
                                      entityCode: item.entityCode,
                                      entityName: item.entityName,
                                      actor: mov.actor,
                                      recipientOrTarget: mov.recipientOrSource,
                                      itemCode: item.sku,
                                      secondaryCode: item.itemCode,
                                      itemName: item.name,
                                      serialOrUnit: `Consumable (${item.unit})`,
                                      qtyLabel: `${Math.abs(mov.qtyDelta)} ${item.unit}`,
                                      notes: mov.notes,
                                    })
                                  }
                                >
                                  <DownloadIcon data-icon="inline-start" />
                                  Download Handover
                                </Button>
                              ) : (
                                <span className="text-xs text-muted-foreground">
                                  -
                                </span>
                              )}
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell
                            colSpan={6}
                            className="h-24 text-center text-sm text-muted-foreground"
                          >
                            No stock movements recorded yet.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="specs">
              <Card>
                <CardHeader>
                  <CardTitle>Catalog &amp; Replenishment Policy</CardTitle>
                  <CardDescription>
                    Warehouse parameters governing low-stock alerts and Portal
                    request eligibility
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-4 text-sm">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl bg-(--pastel-lavender) p-3.5">
                      <span className="text-xs text-muted-foreground">
                        Unit Acquisition Cost
                      </span>
                      <p className="font-mono text-base font-bold text-foreground tabular-nums">
                        {formatIdr(item.unitCostIdr)} / {item.unit}
                      </p>
                    </div>
                    <div className="rounded-xl bg-(--pastel-mint) p-3.5">
                      <span className="text-xs text-muted-foreground">
                        Recommended Restock Order
                      </span>
                      <p className="font-mono text-base font-bold text-foreground tabular-nums">
                        {suggestedOrder > 0
                          ? `+${suggestedOrder} ${item.unit}`
                          : "Sufficient"}
                      </p>
                    </div>
                  </div>
                  <Separator />
                  <div className="flex flex-col gap-1.5 text-xs">
                    <span className="font-medium text-foreground">
                      Operational Notes
                    </span>
                    <p className="leading-relaxed text-muted-foreground">
                      {item.notes ?? "No operational notes recorded."}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        <aside className="flex flex-col gap-6 xl:sticky xl:top-20 xl:self-start">
          <Card>
            <CardHeader>
              <CardTitle>Warehouse Bin Summary</CardTitle>
              <CardDescription>
                Safety stock meter and physical rack placement
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 text-xs">
              <div className="flex flex-col gap-2 rounded-xl border border-border bg-secondary p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-foreground">
                    Stock Fill vs Target
                  </span>
                  <span className="font-mono font-bold tabular-nums text-foreground">
                    {item.qtyAvailable} / {safetyCapacity} {item.unit}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-card">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${fillPercent}%` }}
                  />
                </div>
                <span className="text-muted-foreground">
                  Alert triggers when balance drops to &le; {item.minAmt}{" "}
                  {item.unit}.
                </span>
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
                    Rack Location
                  </span>
                  <span className="text-foreground">{item.locationName}</span>
                </div>
                <Separator />
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <ShieldCheckIcon className="size-3.5" />
                    Portal Request
                  </span>
                  <Badge variant="outline">
                    {item.requestable ? "Enabled" : "Admin Only"}
                  </Badge>
                </div>
                <Separator />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-muted-foreground">Last Issued To</span>
                  <span className="text-right font-medium text-foreground">
                    {(() => {
                      const lastIssue = item.movements.find(
                        (m) => m.type === "Issue / handover",
                      );
                      return lastIssue
                        ? `${lastIssue.recipientOrSource} (${lastIssue.date})`
                        : "None yet";
                    })()}
                  </span>
                </div>
                <Separator />
                <div className="flex flex-col gap-1 rounded-lg border border-border bg-muted/40 p-2.5">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Remarks / Notes
                  </span>
                  <span className="text-xs text-foreground">
                    {item.notes?.trim() || "No remarks recorded."}
                  </span>
                </div>
              </div>
            </CardContent>
            <CardFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => setAdjustOpen(true)}
              >
                <ClipboardCheckIcon data-icon="inline-start" />
                Adjust Physical Count
              </Button>
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Rack QR Sticker</CardTitle>
              <CardDescription>
                Scan shelf bin for quick opname &amp; issue
              </CardDescription>
            </CardHeader>
            <CardContent className="flex items-center gap-3">
              {inlineQrUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={inlineQrUrl}
                  alt={`QR for ${item.sku}`}
                  className="size-20 shrink-0 rounded-md border border-border bg-card"
                />
              ) : (
                <div className="size-20 shrink-0 rounded-md border border-border bg-muted" />
              )}
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="font-mono text-xs font-semibold text-foreground">
                  {item.entityCode}
                </span>
                <span className="truncate font-mono text-xs font-bold text-foreground tabular-nums">
                  {item.sku}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {item.locationName}
                </span>
              </div>
            </CardContent>
            <CardFooter>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => setQrOpen(true)}
              >
                <PrinterIcon data-icon="inline-start" />
                Print Rack Label
              </Button>
            </CardFooter>
          </Card>
        </aside>
      </div>

      <RestockConsumableDialog
        item={item}
        open={restockOpen}
        onOpenChange={setRestockOpen}
      />
      <IssueConsumableDialog
        item={item}
        open={issueOpen}
        onOpenChange={setIssueOpen}
      />
      <AdjustStockDialog
        item={item}
        open={adjustOpen}
        onOpenChange={setAdjustOpen}
      />
      <ConsumableQrDialog
        item={item}
        open={qrOpen}
        onOpenChange={setQrOpen}
      />
    </div>
  );
}
