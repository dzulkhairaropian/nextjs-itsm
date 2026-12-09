"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CpuIcon,
  Layers3Icon,
  SearchIcon,
  UnlinkIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";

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
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  detachComponentInstallationInStore,
  useComponents,
} from "@/modules/components/component-store";
import { detachComponentInstallationFromUiAction } from "@/modules/components/ui-actions";
import {
  downloadFormulaSafeCsv,
  downloadFormulaSafeXlsx,
  getTodayIsoDate,
} from "@/modules/itam/asset-store";
import { CodeChip } from "@/components/ds/code-chip";
import { ExportMenuButton } from "@/components/ds/export-menu-button";
import { KpiMetricCard } from "@/components/ds/module-section-header";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
import { ComponentSectionHeader } from "./component-section-header";

export function ComponentsInstallationsView() {
  const router = useRouter();
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();
  const components = useComponents();
  const [search, setSearch] = useState("");

  const rows = useMemo(() => {
    const flat = components
      .filter(
        (cmp) => !tenant.companyCode || cmp.entityCode === tenant.companyCode,
      )
      .flatMap((cmp) =>
      cmp.installations.map((inst) => ({
        ...inst,
        componentId: cmp.id,
        partCode: cmp.partCode,
        componentName: cmp.name,
        category: cmp.category,
        entityCode: cmp.entityCode,
      })),
    );
    const q = search.trim().toLowerCase();
    return flat
      .filter((r) => {
        if (!q) return true;
        return (
          r.partCode.toLowerCase().includes(q) ||
          r.componentName.toLowerCase().includes(q) ||
          r.assetTag.toLowerCase().includes(q) ||
          r.deviceName.toLowerCase().includes(q) ||
          r.assetModel.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.installedAt.localeCompare(a.installedAt));
  }, [components, search, tenant.companyCode]);

  const uniqueAssetsCount = useMemo(
    () => new Set(rows.map((r) => r.assetId)).size,
    [rows],
  );
  const totalInstalledQty = useMemo(
    () => rows.reduce((sum, r) => sum + r.quantity, 0),
    [rows],
  );

  function handleExportCsv() {
    downloadFormulaSafeCsv(
      `installed-components-${getTodayIsoDate()}.csv`,
      [
        "Install Date",
        "Part Code",
        "Component Name",
        "Category",
        "Qty",
        "Host Asset Tag",
        "Device Name",
        "Host Model",
        "Technician",
        "Notes",
      ],
      rows.map((r) => [
        r.installedAt,
        r.partCode,
        r.componentName,
        r.category,
        r.quantity,
        r.assetTag,
        r.deviceName,
        r.assetModel,
        r.installedBy,
        r.notes,
      ]),
    );
    toast.success(`Exported ${rows.length} installation record(s)`);
  }

  async function handleExportXlsx() {
    await downloadFormulaSafeXlsx(
      `installed-components-${getTodayIsoDate()}.xlsx`,
      {
        sheetName: "Installed Parts",
        columns: [
          { header: "Install Date", isTextCode: true },
          { header: "Part Code", isTextCode: true },
          { header: "Component Name" },
          { header: "Category" },
          { header: "Qty", numFmt: "#,##0" },
          { header: "Host Asset Tag", isTextCode: true },
          { header: "Device Name", isTextCode: true },
          { header: "Host Model" },
          { header: "Technician" },
          { header: "Notes" },
        ],
        rows: rows.map((r) => [
          r.installedAt,
          r.partCode,
          r.componentName,
          r.category,
          r.quantity,
          r.assetTag,
          r.deviceName,
          r.assetModel,
          r.installedBy,
          r.notes,
        ]),
      },
    );
    toast.success(`Exported ${rows.length} installation record(s) to XLSX`);
  }

  return (
    <div className="flex flex-col gap-5">
      <ComponentSectionHeader
        activeSection="installations"
        title="Installed Components Ledger"
        description="Track every RAM, SSD, battery, or replacement keyboard currently mounted inside parent IT assets."
        actions={
          <ExportMenuButton
            label="Export"
            onExportCsv={handleExportCsv}
            onExportXlsx={handleExportXlsx}
          />
        }
      />

      <div className="grid gap-3.5 sm:grid-cols-3">
        <KpiMetricCard
          tone="lavender"
          label="Active Installations"
          value={rows.length}
          hint="Component-to-asset links"
          icon={<Layers3Icon className="size-4 text-primary" />}
        />
        <KpiMetricCard
          tone="mint"
          label="Mounted Units"
          value={totalInstalledQty}
          hint="Total parts inside host devices"
          icon={<CpuIcon className="size-4 text-(--status-emerald-fg)" />}
        />
        <KpiMetricCard
          tone="peach"
          label="Host Assets Upgraded"
          value={uniqueAssetsCount}
          hint="Distinct laptops & desktops"
          icon={<Layers3Icon className="size-4 text-(--status-amber-fg)" />}
        />
      </div>

      <Card className="min-w-0">
        <CardHeader className="flex flex-col items-stretch gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-0.5">
            <CardTitle>Mounted Hardware Parts</CardTitle>
            <CardDescription>
              Detaching a part returns its spare quantity back to warehouse
              storage.
            </CardDescription>
          </div>
          <div className="w-full sm:max-w-xs">
            <InputGroup>
              <InputGroupAddon align="inline-start">
                <SearchIcon />
              </InputGroupAddon>
              <InputGroupInput
                placeholder="Search part, asset tag, hostname..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search ? (
                <InputGroupAddon align="inline-end">
                  <InputGroupButton
                    size="icon-xs"
                    aria-label="Clear search"
                    onClick={() => setSearch("")}
                  >
                    <XIcon />
                  </InputGroupButton>
                </InputGroupAddon>
              ) : null}
            </InputGroup>
          </div>
        </CardHeader>

        <CardContent className="px-0">
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead className="px-4">Component</TableHead>
                <TableHead className="px-4">Host Asset</TableHead>
                <TableHead className="px-4">Qty</TableHead>
                <TableHead className="px-4">Installed Date &amp; Tech</TableHead>
                <TableHead className="px-4">Notes</TableHead>
                <TableHead className="px-4 text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.length ? (
                rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="px-4 py-3">
                      <div className="flex flex-col gap-0.5">
                        <Link
                          href={tenantHref(`/components/${r.componentId}`)}
                          className="font-mono text-xs font-semibold text-primary hover:underline tabular-nums"
                        >
                          {r.partCode}
                        </Link>
                        <span className="text-sm font-medium text-foreground">
                          {r.componentName}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1.5">
                          <Link
                            href={tenantHref(`/assets/${r.assetId}`)}
                            className="font-mono text-xs font-semibold text-primary hover:underline tabular-nums"
                          >
                            {r.assetTag}
                          </Link>
                          <CodeChip code={r.deviceName} copyable={false} />
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {r.assetModel}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="px-4 py-3">
                      <Badge variant="outline" className="font-mono">
                        {r.quantity}x
                      </Badge>
                    </TableCell>

                    <TableCell className="px-4 py-3 text-xs">
                      <span className="font-mono text-foreground tabular-nums">
                        {r.installedAt}
                      </span>
                      <span className="block text-muted-foreground">
                        {r.installedBy}
                      </span>
                    </TableCell>

                    <TableCell className="px-4 py-3 text-xs text-muted-foreground">
                      <span className="line-clamp-2 max-w-xs">{r.notes}</span>
                    </TableCell>

                    <TableCell className="px-4 py-3 text-right">
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={async () => {
                          const dbRes =
                            await detachComponentInstallationFromUiAction({
                              componentId: r.componentId,
                              installationId: r.id,
                            });
                          if (!dbRes.ok) {
                            toast.error("Failed to detach component", {
                              description: dbRes.error,
                            });
                            return;
                          }
                          detachComponentInstallationInStore(
                            r.componentId,
                            r.id,
                          );
                          if (dbRes.persisted) router.refresh();
                          toast.success(
                            `Detached ${r.partCode} from ${r.assetTag}`,
                            {
                              description: "Spare unit returned to storage pool.",
                            },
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
                    colSpan={6}
                    className="h-32 text-center text-sm text-muted-foreground"
                  >
                    No installed component links match your filter.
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
