"use client";

import { EmptyResourceState } from "@/components/ds/empty-resource-state";
import { useTenantHref } from "@/components/tenant-context";
import { useConsumableById } from "@/modules/consumables/consumable-store";
import { ConsumableDetailView } from "./consumable-detail-view";
import { ConsumableForm } from "./consumable-form";

function ConsumableMissingState({ id }: { id: string }) {
  const tenantHref = useTenantHref();
  return (
    <EmptyResourceState
      title="Consumable SKU not found"
      id={id}
      storeLabel="inventory store"
      backHref={tenantHref("/consumables")}
      backLabel="Back to Consumables"
      icon="package"
    />
  );
}

export function ConsumableDetailRouteShell({ id }: { id: string }) {
  const item = useConsumableById(id);
  if (!item) {
    return <ConsumableMissingState id={id} />;
  }
  return <ConsumableDetailView item={item} />;
}

export function ConsumableEditRouteShell({ id }: { id: string }) {
  const item = useConsumableById(id);
  if (!item) {
    return <ConsumableMissingState id={id} />;
  }
  return <ConsumableForm key={item.id} mode="edit" editItem={item} />;
}
