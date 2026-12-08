"use client";

import { EmptyResourceState } from "@/components/ds/empty-resource-state";
import { useTenantHref } from "@/components/tenant-context";
import { useAssetById } from "@/modules/itam/asset-store";
import { AssetCheckinView } from "./asset-checkin-view";
import { AssetCheckoutView } from "./asset-checkout-view";
import { AssetCreateForm } from "./asset-create-form";
import { AssetDetailView } from "./asset-detail-view";

function AssetMissingState({ id }: { id: string }) {
  const tenantHref = useTenantHref();
  return (
    <EmptyResourceState
      title="Asset record not found"
      id={id}
      storeLabel="inventory store"
      backHref={tenantHref("/assets")}
      backLabel="Back to Asset Registry"
      icon="laptop"
    />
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
