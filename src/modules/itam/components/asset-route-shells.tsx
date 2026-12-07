"use client";

import Link from "next/link";
import { ArrowLeftIcon, LaptopIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAssetById } from "@/modules/itam/asset-store";
import { AssetCheckinView } from "./asset-checkin-view";
import { AssetCheckoutView } from "./asset-checkout-view";
import { AssetCreateForm } from "./asset-create-form";
import { AssetDetailView } from "./asset-detail-view";

function AssetMissingState({ id }: { id: string }) {
  return (
    <Card className="mx-auto max-w-lg">
      <CardHeader className="items-center text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-(--pastel-blush) text-foreground">
          <LaptopIcon className="size-5" />
        </span>
        <CardTitle className="pt-2">Asset record not found</CardTitle>
        <CardDescription>
          No asset matching <code className="font-mono">{id}</code> exists in
          the current inventory store.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex justify-center">
        <Button asChild>
          <Link href="/assets">
            <ArrowLeftIcon data-icon="inline-start" />
            Back to Asset Registry
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}

export function AssetDetailRouteShell({ id }: { id: string }) {
  const asset = useAssetById(id);
  if (!asset) {
    return <AssetMissingState id={id} />;
  }
  return <AssetDetailView asset={asset} />;
}

export function AssetEditRouteShell({ id }: { id: string }) {
  const asset = useAssetById(id);
  if (!asset) {
    return <AssetMissingState id={id} />;
  }
  return <AssetCreateForm key={asset.id} mode="edit" editAsset={asset} />;
}

export function AssetCheckoutRouteShell({ id }: { id: string }) {
  const asset = useAssetById(id);
  if (!asset) {
    return <AssetMissingState id={id} />;
  }
  return <AssetCheckoutView key={asset.id} asset={asset} />;
}

export function AssetCheckinRouteShell({ id }: { id: string }) {
  const asset = useAssetById(id);
  if (!asset) {
    return <AssetMissingState id={id} />;
  }
  return <AssetCheckinView key={asset.id} asset={asset} />;
}
