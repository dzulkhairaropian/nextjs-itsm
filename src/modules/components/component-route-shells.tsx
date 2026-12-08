"use client";

import { EmptyResourceState } from "@/components/ds/empty-resource-state";
import { useTenantHref } from "@/components/tenant-context";
import { useComponentById } from "@/modules/components/component-store";
import { ComponentDetailView } from "./component-detail-view";
import { ComponentForm } from "./component-form";

function ComponentMissingState({ id }: { id: string }) {
  const tenantHref = useTenantHref();
  return (
    <EmptyResourceState
      title="Component not found"
      id={id}
      storeLabel="store"
      backHref={tenantHref("/components")}
      backLabel="Back to Components"
      icon="cpu"
    />
  );
}

export function ComponentDetailRouteShell({ id }: { id: string }) {
  const item = useComponentById(id);
  if (!item) return <ComponentMissingState id={id} />;
  return <ComponentDetailView item={item} />;
}

export function ComponentEditRouteShell({ id }: { id: string }) {
  const item = useComponentById(id);
  if (!item) return <ComponentMissingState id={id} />;
  return <ComponentForm key={item.id} mode="edit" editItem={item} />;
}
