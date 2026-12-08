"use client";

import Link from "next/link";
import {
  CheckCircle2Icon,
  CopyPlusIcon,
  FileEditIcon,
} from "lucide-react";

import { CodeChip } from "@/components/ds/code-chip";
import { useTenantHref } from "@/components/tenant-context";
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
  type AssetRecord,
  type AssetStatusDef,
  formatIdr,
} from "@/modules/itam/mock-assets";
import { AssetStatusBadge } from "./asset-badges";

export function AssetCreatePreviewSidebar({
  mode,
  editAsset,
  productName,
  productBrand,
  productCategory,
  selectedStatus,
  firstTag,
  firstDevice,
  tagRange,
  previewQrUrl,
  safeQty,
  entityCode,
  deptCode,
  locationName,
  totalValueIdr,
  onSave,
}: {
  mode: "create" | "edit";
  editAsset?: AssetRecord;
  productName: string;
  productBrand: string;
  productCategory: string;
  selectedStatus: AssetStatusDef;
  firstTag: string;
  firstDevice: string;
  tagRange: string;
  previewQrUrl: string;
  safeQty: number;
  entityCode: string;
  deptCode: string;
  locationName: string;
  totalValueIdr: number;
  onSave: (actionType: "save" | "another" | "draft") => void;
}) {
  const tenantHref = useTenantHref();

  return (
    <aside className="flex flex-col gap-6 xl:sticky xl:top-20 xl:self-start">
      <Card className="overflow-hidden pt-0">
        <CardHeader className="border-b border-border bg-(--pastel-lavender) pt-4 pb-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 flex-col gap-0.5">
              <CardTitle className="truncate">{productName}</CardTitle>
              <CardDescription>
                {productBrand} {productCategory}
              </CardDescription>
            </div>
            <AssetStatusBadge status={selectedStatus} />
          </div>

          <div className="flex flex-wrap gap-1.5 pt-2">
            <CodeChip code={firstTag} copyable={false} className="bg-card" />
            <CodeChip code={firstDevice} copyable={false} className="bg-card" />
          </div>
        </CardHeader>

        <CardContent className="flex flex-col gap-4 pt-4 text-xs">
          <div className="flex items-center gap-3 rounded-xl border border-border bg-secondary p-3">
            {previewQrUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewQrUrl}
                alt={`Live QR preview for ${firstTag}`}
                className="size-16 shrink-0 rounded-md border border-border bg-card"
              />
            ) : (
              <div className="size-16 shrink-0 rounded-md border border-border bg-muted" />
            )}
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="font-medium text-foreground">
                Live Thermal QR Preview
              </span>
              <span className="truncate font-mono text-muted-foreground tabular-nums">
                {tagRange}
              </span>
              <span className="truncate text-muted-foreground">
                {safeQty} unit{safeQty > 1 ? "s" : ""} queued
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Company</span>
              <span className="font-mono font-medium text-foreground">
                {entityCode}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Department</span>
              <span className="font-mono font-medium text-foreground">
                {deptCode}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Location</span>
              <span className="truncate text-foreground">{locationName}</span>
            </div>
            <Separator />
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="text-muted-foreground">Total Value</span>
              <span className="font-mono font-bold tabular-nums text-foreground">
                {formatIdr(totalValueIdr)}
              </span>
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex flex-col gap-2">
          <Button
            type="button"
            className="h-11 w-full"
            onClick={() => onSave("save")}
          >
            <CheckCircle2Icon data-icon="inline-start" />
            {mode === "edit"
              ? "Save Changes"
              : `Save ${safeQty === 1 ? "Asset" : `${safeQty} Assets`}`}
          </Button>
          {mode === "create" ? (
            <>
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                onClick={() => onSave("another")}
              >
                <CopyPlusIcon data-icon="inline-start" />
                Save &amp; Add Another
              </Button>
              <div className="grid w-full grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onSave("draft")}
                >
                  <FileEditIcon data-icon="inline-start" />
                  Save Draft
                </Button>
                <Button type="button" variant="ghost" asChild>
                  <Link href={tenantHref("/assets")}>Cancel</Link>
                </Button>
              </div>
            </>
          ) : (
            <Button type="button" variant="outline" className="w-full" asChild>
              <Link
                href={
                  editAsset
                    ? tenantHref(`/assets/${editAsset.id}`)
                    : tenantHref("/assets")
                }
              >
                Cancel
              </Link>
            </Button>
          )}
        </CardFooter>
      </Card>
    </aside>
  );
}
