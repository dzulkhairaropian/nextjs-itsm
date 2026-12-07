"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { DownloadIcon, PrinterIcon, QrCodeIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { AssetRecord } from "@/modules/itam/mock-assets";

export function toSafeFilename(code: string): string {
  return code
    .trim()
    .replaceAll("/", "-")
    .replace(/[^A-Za-z0-9._-]/g, "-");
}

export function QrLabelDialog({
  asset,
  open,
  onOpenChange,
}: {
  asset: AssetRecord | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  useEffect(() => {
    if (!open || !asset) return;
    let active = true;
    const origin =
      typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
    const targetUrl = `${origin}/assets/${asset.id}`;

    QRCode.toDataURL(targetUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: "#141413",
        light: "#fffefb",
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl("");
      });

    return () => {
      active = false;
    };
  }, [asset, open]);

  if (!asset) return null;

  function handleDownloadPng() {
    if (!qrDataUrl || !asset) return;
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = `QR-${toSafeFilename(asset.assetTag)}.png`;
    link.click();
    toast.success(`Downloaded QR-${toSafeFilename(asset.assetTag)}.png`);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <QrCodeIcon className="size-4" />
            Thermal QR Asset Label
          </DialogTitle>
          <DialogDescription>
            Standard 50×30mm label preview with 2mm quiet zone and atomic tag
            identifiers.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-secondary p-4">
          <div className="flex w-full max-w-[320px] items-center gap-4 rounded-md border border-border bg-card p-3">
            {qrDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrDataUrl}
                alt={`QR code for ${asset.assetTag}`}
                className="size-24 shrink-0 rounded-sm border border-border"
              />
            ) : (
              <div className="size-24 shrink-0 rounded-sm border border-border bg-muted" />
            )}

            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
                {asset.entityCode}
              </span>
              <span className="truncate font-mono text-xs font-bold text-foreground tabular-nums">
                {asset.assetTag}
              </span>
              <span className="truncate font-mono text-xs text-muted-foreground tabular-nums">
                {asset.deviceName}
              </span>
              <span className="truncate text-xs text-muted-foreground">
                {asset.brand} {asset.productName}
              </span>
            </div>
          </div>

          <p className="font-mono text-xs text-muted-foreground">
            Filename: QR-{toSafeFilename(asset.assetTag)}.png
          </p>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" onClick={handleDownloadPng}>
            <DownloadIcon data-icon="inline-start" />
            Download PNG
          </Button>
          <Button
            onClick={() => {
              window.print();
            }}
          >
            <PrinterIcon data-icon="inline-start" />
            Print Label
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
