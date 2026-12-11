"use client";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LaptopIcon, ShieldCheckIcon } from "lucide-react";

import { useAssets } from "@/modules/itam/asset-store";
import type { AssetRecord } from "@/modules/itam/mock-assets";
import type { PublicAssetSummary } from "@/modules/itam/public-asset-types";

function fromLocalAsset(asset: AssetRecord): PublicAssetSummary {
  return {
    entityCode: asset.entityCode,
    entityName: asset.entityName,
    assetTag: asset.assetTag,
    modelName: `${asset.brand} ${asset.productName}`.trim(),
    categoryName: asset.category,
    statusName: asset.status.label,
    maskedSerial: asset.serialNumber
      ? `••••${asset.serialNumber.slice(-4)}`
      : null,
  };
}

export function PublicAssetView({
  entityCode,
  assetRef,
  serverSummary,
}: {
  entityCode: string;
  assetRef: string;
  serverSummary: PublicAssetSummary | null;
}) {
  const assets = useAssets();
  const localAsset = assets.find(
    (asset) =>
      asset.entityCode === entityCode.toUpperCase() &&
      (asset.id === assetRef || asset.assetTag === assetRef),
  );
  const summary =
    serverSummary ?? (localAsset ? fromLocalAsset(localAsset) : null);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <Card className="w-full max-w-xl overflow-hidden">
        <CardHeader className="border-b border-border bg-(--pastel-lavender)">
          <Badge variant="outline" className="w-fit gap-1 bg-card">
            <ShieldCheckIcon className="size-3.5 text-primary" />
            Public Asset Record
          </Badge>
          <CardTitle className="mt-2 flex items-center gap-2 text-xl">
            <LaptopIcon className="size-5 shrink-0 text-primary" />
            {summary ? summary.assetTag : "Asset not found"}
          </CardTitle>
          <CardDescription>
            Scan record for asset identification. Personal and internal
            information is hidden.
          </CardDescription>
        </CardHeader>

        <CardContent className="pt-5">
          {summary ? (
            <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
              <div className="flex flex-col gap-1 sm:col-span-2">
                <dt className="text-xs text-muted-foreground">Asset model</dt>
                <dd className="text-base font-semibold text-foreground">
                  {summary.modelName}
                </dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="text-xs text-muted-foreground">Category</dt>
                <dd className="text-sm font-medium text-foreground">
                  {summary.categoryName}
                </dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="text-xs text-muted-foreground">Status</dt>
                <dd>
                  <Badge variant="outline">{summary.statusName}</Badge>
                </dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="text-xs text-muted-foreground">Serial number</dt>
                <dd className="font-mono text-sm text-foreground tabular-nums">
                  {summary.maskedSerial ?? "Not recorded"}
                </dd>
              </div>
              <div className="flex flex-col gap-1">
                <dt className="text-xs text-muted-foreground">Owning company</dt>
                <dd className="text-sm font-medium text-foreground">
                  {summary.entityName} ({summary.entityCode})
                </dd>
              </div>
            </dl>
          ) : (
            <div className="py-6 text-center">
              <p className="text-sm font-medium text-foreground">
                No public asset record matches this scan.
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Check the label or contact your IT team.
              </p>
            </div>
          )}
        </CardContent>

        <CardFooter className="border-t border-border pt-4">
          <p className="text-xs text-muted-foreground">
            ITSM &amp; ITAM Platform · Public view shows a limited set of asset details.
          </p>
        </CardFooter>
      </Card>
    </main>
  );
}
