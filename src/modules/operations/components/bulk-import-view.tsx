"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2Icon,
  DownloadIcon,
  FileSpreadsheetIcon,
  UploadIcon,
  XCircleIcon,
} from "lucide-react";
import { toast } from "sonner";

import { useCan } from "@/components/ability-context";
import { KpiMetricCard } from "@/components/ds/module-section-header";
import { ToneBadge } from "@/components/ds/tone-badge";
import { useTenantScope } from "@/components/tenant-context";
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
import { Input } from "@/components/ui/input";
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
import { Textarea } from "@/components/ui/textarea";
import { TENANT_ENTITIES } from "@/lib/design-system";
import { downloadFormulaSafeCsv } from "@/lib/export-tabular";
import {
  createConsumableInStore,
  getCategorySkuPrefix,
  getNextConsumableSku,
  toConsumableSlug,
  useConsumables,
} from "@/modules/consumables/consumable-store";
import { createConsumableFromUiAction } from "@/modules/consumables/ui-actions";
import {
  createAssetsInStore,
  getNextDeviceSequence,
  getNextTagSequence,
  getTodayIsoDate,
  useAssets,
} from "@/modules/itam/asset-store";
import {
  ASSET_STATUS_MAP,
  type AssetRecord,
} from "@/modules/itam/mock-assets";
import { createAssetsFromUiAction } from "@/modules/itam/ui-actions";
import {
  type ImportKind,
  parseCsvImportText,
} from "@/modules/operations/import-parser";

const SAMPLE_ASSETS_CSV = [
  "entityCode,productCode,productName,category,brand,serialNumber,departmentCode,locationName,purchaseDate,purchaseCostIdr,notes",
  "DB,NB,ThinkPad L14 Gen 4,Notebook,Lenovo,PF49IMP001,IT,IT Storage Room A,2026-12-01,16500000,Batch Q4 intake",
  "ABC,MON,UltraSharp U2422H,Monitor,Dell,CN0IMP002,SLS,PT ABC - Floor 7,2026-12-02,4250000,Dual monitor rollout",
].join("\n");

const SAMPLE_CONSUMABLES_CSV = [
  "entityCode,itemCode,name,category,manufacturer,locationName,unit,qtyAvailable,minAmt,unitCostIdr",
  "DB,LOGI-M331-IMP,Logitech M331 Silent Mouse,Peripherals,Logitech,IT Storage Room A,pcs,15,5,245000",
  "ABC,UG-USBC-IMP,UGREEN USB-C 6-in-1 Hub,Cables & Adapters,UGREEN,PT ABC Storage,pcs,10,3,385000",
].join("\n");

export function BulkImportView() {
  const router = useRouter();
  const tenant = useTenantScope();
  const canWrite = useCan("assets:write", tenant.companyCode ?? undefined);
  const existingAssets = useAssets();
  const existingConsumables = useConsumables();

  const [kind, setKind] = useState<ImportKind>("assets");
  const [rawCsv, setRawCsv] = useState<string>(SAMPLE_ASSETS_CSV);
  const [isImporting, setIsImporting] = useState(false);

  const parsedRows = useMemo(
    () => parseCsvImportText(rawCsv, kind),
    [rawCsv, kind],
  );
  const validRows = parsedRows.filter((r) => r.valid);
  const invalidRows = parsedRows.filter((r) => !r.valid);

  function handleKindChange(nextKind: ImportKind) {
    setKind(nextKind);
    setRawCsv(
      nextKind === "assets" ? SAMPLE_ASSETS_CSV : SAMPLE_CONSUMABLES_CSV,
    );
  }

  function handleDownloadTemplate() {
    if (kind === "assets") {
      downloadFormulaSafeCsv(
        "import-template-assets.csv",
        [
          "entityCode",
          "productCode",
          "productName",
          "category",
          "brand",
          "serialNumber",
          "departmentCode",
          "locationName",
          "purchaseDate",
          "purchaseCostIdr",
          "notes",
        ],
        [
          [
            "DB",
            "NB",
            "ThinkPad L14 Gen 4",
            "Notebook",
            "Lenovo",
            "SN12345678",
            "IT",
            "IT Storage Room A",
            "2026-12-08",
            16500000,
            "Sample row",
          ],
        ],
      );
      return;
    }

    downloadFormulaSafeCsv(
      "import-template-consumables.csv",
      [
        "entityCode",
        "itemCode",
        "name",
        "category",
        "manufacturer",
        "locationName",
        "unit",
        "qtyAvailable",
        "minAmt",
        "unitCostIdr",
      ],
      [
        [
          "DB",
          "LOGI-M331-BLK",
          "Logitech M331 Silent Mouse",
          "Peripherals",
          "Logitech",
          "IT Storage Room A",
          "pcs",
          10,
          5,
          245000,
        ],
      ],
    );
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.name.toLowerCase().endsWith(".xlsx")) {
      try {
        const ExcelJS = await import("exceljs");
        const wb = new ExcelJS.Workbook();
        await wb.xlsx.load(await file.arrayBuffer());
        const ws = wb.worksheets[0];
        if (!ws) {
          toast.error("Workbook has no sheets.");
          return;
        }
        const csvLines: string[] = [];
        ws.eachRow((row) => {
          const vals = (row.values as Array<unknown>).slice(1).map((cell) => {
            const str = String(cell ?? "").replace(/"/g, '""');
            return str.includes(",") ? `"${str}"` : str;
          });
          csvLines.push(vals.join(","));
        });
        setRawCsv(csvLines.join("\n"));
        toast.success(`Loaded ${csvLines.length - 1} rows from ${file.name}`);
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "Failed to parse XLSX file.",
        );
      }
      return;
    }

    const text = await file.text();
    setRawCsv(text);
    toast.success(`Loaded ${file.name}`);
  }

  async function handleCommitImport() {
    if (validRows.length === 0) {
      toast.error("No valid rows available to import.");
      return;
    }

    setIsImporting(true);
    try {
      const today = getTodayIsoDate();
      const stamp = today.replaceAll("-", "").slice(2, 8);
      let persistedCount = 0;

      if (kind === "assets") {
        const createdAssets: AssetRecord[] = [];
        for (const row of validRows) {
          const p = row.assetPayload!;
          const dbRes = await createAssetsFromUiAction({
            entityCode: p.entityCode,
            productCode: p.productCode,
            productName: p.productName,
            departmentCode: p.departmentCode,
            locationName: p.locationName,
            statusCode: "RTD",
            purchaseDate: p.purchaseDate,
            purchaseCostIdr: p.purchaseCostIdr,
            items: [{ serialNumber: p.serialNumber, notes: p.notes }],
          });
          if (!dbRes.ok) {
            toast.error(`Row ${row.rowNumber} failed`, {
              description: dbRes.error,
            });
            return;
          }
          if (dbRes.persisted) persistedCount++;

          const seqTag = getNextTagSequence(
            [...createdAssets, ...existingAssets],
            p.entityCode,
            p.productCode,
            stamp,
          );
          const seqDev = getNextDeviceSequence(
            [...createdAssets, ...existingAssets],
            p.entityCode,
            p.productCode,
            p.departmentCode,
          );
          const tag = dbRes.persisted
            ? dbRes.assetTags[0]
            : `${p.entityCode}/${p.productCode}/${stamp}/${String(seqTag).padStart(3, "0")}`;
          const devName = `${p.entityCode}${p.productCode}${p.departmentCode}-${String(seqDev).padStart(3, "0")}`;
          const entityName =
            TENANT_ENTITIES.find((e) => e.code === p.entityCode)?.name ??
            p.entityCode;

          createdAssets.push({
            id: dbRes.persisted ? dbRes.assetIds[0] : tag.toLowerCase().replaceAll("/", "-"),
            assetTag: tag,
            deviceName: devName,
            serialNumber: p.serialNumber,
            entityCode: p.entityCode,
            entityName,
            productCode: p.productCode,
            productName: p.productName,
            category: p.category,
            brand: p.brand,
            departmentCode: p.departmentCode,
            departmentName: p.departmentCode,
            locationName: p.locationName,
            assignedUser: null,
            assignedEmail: null,
            notes: p.notes,
            addedToday: true,
            status: ASSET_STATUS_MAP.RTD,
            purchaseDate: p.purchaseDate,
            purchaseCostIdr: p.purchaseCostIdr,
            warrantyUntil: today,
            lastAuditAt: today,
            specs: { processor: "-", memory: "-", storage: "-", os: "-" },
            custodyHistory: [],
            maintenanceHistory: [],
            installedComponents: [],
            linkedTickets: [],
            auditTrail: [],
          });
        }
        createAssetsInStore(createdAssets);
      } else {
        for (const row of validRows) {
          const p = row.consumablePayload!;
          const catCode = getCategorySkuPrefix(p.category);
          const sku =
            p.sku ||
            getNextConsumableSku(existingConsumables, p.entityCode, catCode);
          const dbRes = await createConsumableFromUiAction({
            entityCode: p.entityCode,
            sku,
            itemCode: p.itemCode,
            name: p.name,
            category: p.category,
            manufacturer: p.manufacturer,
            locationName: p.locationName,
            unit: p.unit,
            qtyAvailable: p.qtyAvailable,
            minAmt: p.minAmt,
            unitCostIdr: p.unitCostIdr,
            requestable: true,
          });
          if (!dbRes.ok) {
            toast.error(`Row ${row.rowNumber} failed`, {
              description: dbRes.error,
            });
            return;
          }
          if (dbRes.persisted) persistedCount++;
          const entityName =
            TENANT_ENTITIES.find((e) => e.code === p.entityCode)?.name ??
            p.entityCode;

          createConsumableInStore({
            id: dbRes.persisted ? dbRes.id : toConsumableSlug(sku),
            sku: dbRes.persisted ? dbRes.sku : sku,
            itemCode: p.itemCode,
            name: p.name,
            category: p.category,
            manufacturer: p.manufacturer,
            entityCode: p.entityCode,
            entityName,
            locationName: p.locationName,
            unit: p.unit,
            qtyAvailable: p.qtyAvailable,
            minAmt: p.minAmt,
            unitCostIdr: p.unitCostIdr,
            requestable: true,
            notes: "Imported via Bulk CSV Import",
            lastRestockedAt: today,
            movements: [],
          });
        }
      }

      if (persistedCount > 0) router.refresh();
      toast.success(`Imported ${validRows.length} ${kind} record(s)`, {
        description:
          persistedCount > 0
            ? `${persistedCount} saved directly to PostgreSQL.`
            : "Added to Demo Mode workspace store.",
      });
    } finally {
      setIsImporting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-border bg-card p-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Bulk CSV &amp; Excel Import
          </h1>
          <p className="text-sm text-muted-foreground">
            Dry-run validate and batch-import IT Assets or Consumables from CSV/XLSX spreadsheets with automatic tag &amp; SKU numbering.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={kind}
            onValueChange={(v) => handleKindChange(v as ImportKind)}
          >
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectItem value="assets">IT Assets Batch</SelectItem>
                <SelectItem value="consumables">Consumables Batch</SelectItem>
              </SelectGroup>
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleDownloadTemplate}
          >
            <DownloadIcon data-icon="inline-start" />
            Download CSV Template
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <KpiMetricCard
          label="Parsed Rows"
          value={parsedRows.length}
          hint={`Dataset: ${kind}`}
          tone="lavender"
          icon={<FileSpreadsheetIcon className="size-4" />}
        />
        <KpiMetricCard
          label="Valid Ready Rows"
          value={validRows.length}
          hint="Passed schema validation"
          tone="mint"
          icon={<CheckCircle2Icon className="size-4" />}
        />
        <KpiMetricCard
          label="Validation Errors"
          value={invalidRows.length}
          hint="Rows requiring fixes"
          tone="peach"
          icon={<XCircleIcon className="size-4" />}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Upload Spreadsheet or Paste CSV</CardTitle>
          <CardDescription>
            Supports standard UTF-8 `.csv` files and `.xlsx` Excel workbooks.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Input
            type="file"
            accept=".csv,.xlsx"
            onChange={handleFileUpload}
            className="max-w-md cursor-pointer"
          />
          <Textarea
            rows={6}
            value={rawCsv}
            onChange={(e) => setRawCsv(e.target.value)}
            className="font-mono text-xs"
            placeholder="Paste CSV rows with header line..."
          />
        </CardContent>
        <CardFooter className="flex justify-between border-t border-border pt-4">
          <span className="text-xs text-muted-foreground">
            {validRows.length} valid row(s) ready to commit
          </span>
          <Button
            disabled={!canWrite || validRows.length === 0 || isImporting}
            onClick={handleCommitImport}
          >
            <UploadIcon data-icon="inline-start" />
            {isImporting
              ? "Importing Batch..."
              : `Commit ${validRows.length} Valid Row(s)`}
          </Button>
        </CardFooter>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dry-Run Validation Preview</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="px-4">Row #</TableHead>
                <TableHead className="px-4">Entity</TableHead>
                <TableHead className="px-4">Primary Item / Model</TableHead>
                <TableHead className="px-4">Identifier</TableHead>
                <TableHead className="px-4">Validation</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {parsedRows.map((r) => (
                <TableRow key={r.rowNumber}>
                  <TableCell className="px-4 py-2.5 font-mono text-xs">
                    #{r.rowNumber}
                  </TableCell>
                  <TableCell className="px-4 py-2.5">
                    <Badge variant="outline">{r.entityCode}</Badge>
                  </TableCell>
                  <TableCell className="px-4 py-2.5 text-sm font-medium">
                    {r.assetPayload?.productName ??
                      r.consumablePayload?.name ??
                      "-"}
                  </TableCell>
                  <TableCell className="px-4 py-2.5 font-mono text-xs">
                    {r.assetPayload?.serialNumber ??
                      r.consumablePayload?.itemCode ??
                      "-"}
                  </TableCell>
                  <TableCell className="px-4 py-2.5">
                    {r.valid ? (
                      <ToneBadge label="Ready" icon="check" tone="emerald" />
                    ) : (
                      <ToneBadge
                        label={r.error ?? "Invalid"}
                        icon="alert-triangle"
                        tone="rose"
                      />
                    )}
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
