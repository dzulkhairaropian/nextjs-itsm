"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import {
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  PrinterIcon,
  QrCodeIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  type BarcodeSymbology,
  buildAssetScanUrl,
  buildAssetZpl,
  renderBarcodePngDataUrl,
  toSafeFilename,
} from "@/lib/barcode";
import type { AssetRecord } from "@/modules/itam/mock-assets";

export { toSafeFilename };

type PrintFormat = "thermal" | "a4";
type CopyMode = "1" | "2" | "4" | "fill";

const SYMBOLOGY_META: Record<
  BarcodeSymbology,
  { label: string; shortLabel: string; filePrefix: string }
> = {
  qr: { label: "QR Code (2D URL)", shortLabel: "QR", filePrefix: "QR" },
  code128: {
    label: "Code 128 (1D Tag)",
    shortLabel: "Code128",
    filePrefix: "CODE128",
  },
  datamatrix: {
    label: "DataMatrix (2D)",
    shortLabel: "DataMatrix",
    filePrefix: "DM",
  },
  combo: {
    label: "Combo (QR + Code 128)",
    shortLabel: "Combo",
    filePrefix: "LABEL",
  },
};

type GeneratedBarcodeImages = {
  qrMap: Record<string, string>;
  code128Map: Record<string, string>;
  datamatrixMap: Record<string, string>;
};

export function QrLabelDialog({
  asset,
  assets,
  open,
  onOpenChange,
}: {
  asset: AssetRecord | null;
  assets?: AssetRecord[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [format, setFormat] = useState<PrintFormat>("thermal");
  const [symbology, setSymbology] = useState<BarcodeSymbology>("qr");
  const [copyMode, setCopyMode] = useState<CopyMode>("1");
  const [showSerial, setShowSerial] = useState(true);
  const [showDept, setShowDept] = useState(true);
  const [copiedZpl, setCopiedZpl] = useState(false);
  const [barcodes, setBarcodes] = useState<GeneratedBarcodeImages>({
    qrMap: {},
    code128Map: {},
    datamatrixMap: {},
  });

  const targetList = useMemo(() => {
    if (assets && assets.length > 0) return assets;
    return asset ? [asset] : [];
  }, [asset, assets]);

  const previewAssets = useMemo(() => {
    if (targetList.length === 0) return [];
    if (copyMode === "fill") {
      const filled: AssetRecord[] = [];
      for (let i = 0; i < 24; i += 1) {
        filled.push(targetList[i % targetList.length]);
      }
      return filled;
    }
    const repeat = Number.parseInt(copyMode, 10) || 1;
    const expanded: AssetRecord[] = [];
    for (const item of targetList) {
      for (let i = 0; i < repeat; i += 1) {
        expanded.push(item);
      }
    }
    return expanded;
  }, [copyMode, targetList]);

  useEffect(() => {
    if (!open || targetList.length === 0) return;
    let active = true;
    const origin =
      typeof window !== "undefined"
        ? window.location.origin
        : "http://localhost:3000";

    void Promise.all(
      targetList.map(async (item) => {
        const targetUrl = buildAssetScanUrl(origin, item.entityCode, item.id);
        const qrUrl = await QRCode.toDataURL(targetUrl, {
          width: 240,
          margin: 2,
          color: {
            dark: "#141413",
            light: "#fffefb",
          },
        });
        let code128Url = "";
        let datamatrixUrl = "";
        try {
          code128Url = renderBarcodePngDataUrl({
            bcid: "code128",
            text: item.assetTag,
            scale: 2,
            height: 9,
            includetext: false,
          });
          datamatrixUrl = renderBarcodePngDataUrl({
            bcid: "datamatrix",
            text: `${item.assetTag}|${item.serialNumber}`,
            scale: 4,
          });
        } catch {
          // Fallback silently if canvas rendering is unavailable
        }
        return { id: item.id, qrUrl, code128Url, datamatrixUrl };
      }),
    )
      .then((entries) => {
        if (!active) return;
        const qrMap: Record<string, string> = {};
        const code128Map: Record<string, string> = {};
        const datamatrixMap: Record<string, string> = {};
        for (const entry of entries) {
          qrMap[entry.id] = entry.qrUrl;
          if (entry.code128Url) code128Map[entry.id] = entry.code128Url;
          if (entry.datamatrixUrl) {
            datamatrixMap[entry.id] = entry.datamatrixUrl;
          }
        }
        setBarcodes({ qrMap, code128Map, datamatrixMap });
      })
      .catch(() => {
        if (active) setBarcodes({ qrMap: {}, code128Map: {}, datamatrixMap: {} });
      });

    return () => {
      active = false;
    };
  }, [open, targetList]);

  const primaryAsset = targetList[0] ?? null;
  if (!primaryAsset) return null;

  const primaryImageUrl =
    symbology === "code128"
      ? barcodes.code128Map[primaryAsset.id] ?? ""
      : symbology === "datamatrix"
        ? barcodes.datamatrixMap[primaryAsset.id] ?? ""
        : barcodes.qrMap[primaryAsset.id] ?? "";

  function handleDownloadPng() {
    if (!primaryImageUrl || !primaryAsset) return;
    const prefix = SYMBOLOGY_META[symbology].filePrefix;
    const filename = `${prefix}-${toSafeFilename(primaryAsset.assetTag)}.png`;
    const link = document.createElement("a");
    link.href = primaryImageUrl;
    link.download = filename;
    link.click();
    toast.success(`Downloaded ${filename}`);
  }

  async function handleCopyZpl() {
    const payload = targetList
      .map((item) => buildAssetZpl(item, symbology))
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedZpl(true);
      toast.success(
        `Zebra ZPL (${SYMBOLOGY_META[symbology].shortLabel}) copied`,
        {
          description: `${targetList.length} label template(s) ready for Zebra/TSC thermal printer.`,
        },
      );
      window.setTimeout(() => setCopiedZpl(false), 1800);
    } catch {
      toast.error("Clipboard unavailable for ZPL copy.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCodeIcon className="size-4" />
            Asset Barcode &amp; QR Sticker Studio
          </DialogTitle>
          <DialogDescription>
            {targetList.length} asset{targetList.length === 1 ? "" : "s"} queued
            with quiet zone. QR scans open a public, limited asset record.
            Generate QR Code, Code 128 (1D), DataMatrix, or Combo stickers via
            bwip-js + Zebra ZPL.
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={format}
          onValueChange={(val) => setFormat(val as PrintFormat)}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
            <TabsList>
              <TabsTrigger value="thermal">Thermal 50 × 30 mm</TabsTrigger>
              <TabsTrigger value="a4">A4 24-Grid Sheet</TabsTrigger>
            </TabsList>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <Label
                  htmlFor="barcode-symbology"
                  className="text-xs text-muted-foreground"
                >
                  Symbology
                </Label>
                <Select
                  value={symbology}
                  onValueChange={(v) => setSymbology(v as BarcodeSymbology)}
                >
                  <SelectTrigger id="barcode-symbology" className="h-8 w-44">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="qr">QR Code (2D URL)</SelectItem>
                      <SelectItem value="code128">Code 128 (1D Tag)</SelectItem>
                      <SelectItem value="datamatrix">DataMatrix (2D)</SelectItem>
                      <SelectItem value="combo">Combo (QR + Code 128)</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-2">
                <Label
                  htmlFor="qr-copies"
                  className="text-xs text-muted-foreground"
                >
                  Copies
                </Label>
                <Select
                  value={copyMode}
                  onValueChange={(v) => setCopyMode(v as CopyMode)}
                >
                  <SelectTrigger id="qr-copies" className="h-8 w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="1">1× per asset</SelectItem>
                      <SelectItem value="2">2× per asset</SelectItem>
                      <SelectItem value="4">4× per asset</SelectItem>
                      <SelectItem value="fill">Fill 24 slots</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground">
                <Checkbox
                  checked={showSerial}
                  onCheckedChange={(checked) => setShowSerial(Boolean(checked))}
                />
                Serial
              </label>

              <label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground">
                <Checkbox
                  checked={showDept}
                  onCheckedChange={(checked) => setShowDept(Boolean(checked))}
                />
                Dept / Cat
              </label>
            </div>
          </div>

          <TabsContent value="thermal" className="flex flex-col gap-3">
            <div className="rounded-lg border border-dashed border-border bg-secondary/50 p-4">
              <div className="mb-3 flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                <span>Roll Preview · 50 mm × 30 mm · 203 DPI</span>
                <span className="font-mono tabular-nums">
                  {previewAssets.length} sticker
                  {previewAssets.length === 1 ? "" : "s"}
                </span>
              </div>

              <div className="grid max-h-72 gap-3 overflow-y-auto sm:grid-cols-2">
                {previewAssets.map((item, idx) => {
                  const qrUrl = barcodes.qrMap[item.id] ?? "";
                  const code128Url = barcodes.code128Map[item.id] ?? "";
                  const dmUrl = barcodes.datamatrixMap[item.id] ?? "";

                  if (symbology === "code128") {
                    return (
                      <div
                        key={`${item.id}-thermal-${idx}`}
                        className="flex flex-col gap-2 rounded-lg border border-border bg-card p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded bg-primary px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary-foreground">
                            {item.entityCode}
                          </span>
                          <span className="truncate font-mono text-[11px] font-semibold text-foreground tabular-nums">
                            {item.deviceName}
                          </span>
                          {showDept ? (
                            <span className="font-mono text-[10px] text-muted-foreground">
                              {item.departmentCode}/{item.productCode}
                            </span>
                          ) : null}
                        </div>
                        {code128Url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={code128Url}
                            alt={`Code 128 barcode for ${item.assetTag}`}
                            className="h-11 w-full rounded-sm border border-border bg-white object-contain px-2 py-1"
                          />
                        ) : (
                          <div className="h-11 w-full rounded-sm border border-border bg-muted" />
                        )}
                        <div className="flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
                          <span className="font-mono font-bold text-foreground tabular-nums">
                            {item.assetTag}
                          </span>
                          {showSerial ? (
                            <span className="truncate font-mono tabular-nums">
                              S/N {item.serialNumber}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    );
                  }

                  const squareUrl =
                    symbology === "datamatrix" ? dmUrl : qrUrl;

                  return (
                    <div
                      key={`${item.id}-thermal-${idx}`}
                      className="flex flex-col gap-2 rounded-lg border border-border bg-card p-3"
                    >
                      <div className="flex items-center gap-3">
                        {squareUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={squareUrl}
                            alt={`${SYMBOLOGY_META[symbology].shortLabel} for ${item.assetTag}`}
                            className="size-18 shrink-0 rounded-sm border border-border bg-white object-contain"
                          />
                        ) : (
                          <div className="size-18 shrink-0 rounded-sm border border-border bg-muted" />
                        )}

                        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded bg-primary px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary-foreground">
                              {item.entityCode}
                            </span>
                            {showDept ? (
                              <span className="font-mono text-[10px] text-muted-foreground">
                                {item.departmentCode}/{item.productCode}
                              </span>
                            ) : null}
                          </div>
                          <span className="truncate font-mono text-xs font-bold text-foreground tabular-nums">
                            {item.assetTag}
                          </span>
                          <span className="truncate font-mono text-[11px] text-muted-foreground tabular-nums">
                            {item.deviceName}
                          </span>
                          {showSerial ? (
                            <span className="truncate font-mono text-[10px] text-muted-foreground tabular-nums">
                              S/N {item.serialNumber}
                            </span>
                          ) : null}
                        </div>
                      </div>

                      {symbology === "combo" && code128Url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={code128Url}
                          alt={`Code 128 barcode for ${item.assetTag}`}
                          className="h-8 w-full rounded-xs border border-border bg-white object-contain px-1.5 py-0.5"
                        />
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="a4" className="flex flex-col gap-3">
            <div className="rounded-lg border border-dashed border-border bg-secondary/50 p-4">
              <div className="mb-3 flex items-center justify-between text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                <span>A4 Perforated Sheet · 3 × 8 Grid (24 Slots)</span>
                <span className="font-mono tabular-nums">
                  {Math.min(previewAssets.length, 24)} / 24 slots used
                </span>
              </div>

              <div className="grid max-h-72 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
                {Array.from({ length: 24 }).map((_, idx) => {
                  const slotAsset = previewAssets[idx];
                  const dataUrl = slotAsset
                    ? symbology === "code128"
                      ? barcodes.code128Map[slotAsset.id]
                      : symbology === "datamatrix"
                        ? barcodes.datamatrixMap[slotAsset.id]
                        : barcodes.qrMap[slotAsset.id]
                    : "";
                  if (!slotAsset) {
                    return (
                      <div
                        key={`empty-${idx}`}
                        className="flex h-16 items-center justify-center rounded-md border border-dashed border-border/70 bg-card/40 text-[10px] text-muted-foreground"
                      >
                        Slot {idx + 1}
                      </div>
                    );
                  }
                  return (
                    <div
                      key={`${slotAsset.id}-a4-${idx}`}
                      className="flex items-center gap-2 rounded-md border border-border bg-card p-2"
                    >
                      {dataUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={dataUrl}
                          alt={`${SYMBOLOGY_META[symbology].shortLabel} ${slotAsset.assetTag}`}
                          className={
                            symbology === "code128"
                              ? "h-10 w-14 shrink-0 rounded-xs border border-border bg-white object-contain p-0.5"
                              : "size-11 shrink-0 rounded-xs border border-border bg-white object-contain"
                          }
                        />
                      ) : (
                        <div className="size-11 shrink-0 rounded-xs border border-border bg-muted" />
                      )}
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate font-mono text-[10px] font-bold text-foreground tabular-nums">
                          {slotAsset.assetTag}
                        </span>
                        <span className="truncate font-mono text-[9px] text-muted-foreground tabular-nums">
                          {slotAsset.deviceName}
                        </span>
                        <span className="truncate text-[9px] text-muted-foreground">
                          {slotAsset.entityCode}
                          {showDept ? ` · ${slotAsset.departmentCode}` : ""}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="flex flex-wrap items-center justify-between gap-2">
          <Button type="button" variant="outline" onClick={handleCopyZpl}>
            {copiedZpl ? (
              <CheckIcon data-icon="inline-start" />
            ) : (
              <CopyIcon data-icon="inline-start" />
            )}
            {copiedZpl ? "Copied ZPL" : "Copy Zebra ZPL"}
          </Button>

          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={handleDownloadPng}>
              <DownloadIcon data-icon="inline-start" />
              Download PNG
            </Button>
            <Button
              onClick={() => {
                toast.success(
                  format === "thermal"
                    ? `Prepared ${previewAssets.length} thermal sticker(s)`
                    : `Prepared A4 sheet (${Math.min(previewAssets.length, 24)} / 24 slots)`,
                );
                window.print();
              }}
            >
              <PrinterIcon data-icon="inline-start" />
              Print {format === "thermal" ? "Thermal" : "A4 Sheet"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
