"use client";

import { EmptyResourceState } from "@/components/ds/empty-resource-state";
import { useTenantHref } from "@/components/tenant-context";
import { useLicenseById } from "@/modules/licenses/license-store";
import { LicenseDetailView } from "./license-detail-view";
import { LicenseForm } from "./license-form";

function LicenseMissingState({ id }: { id: string }) {
  const tenantHref = useTenantHref();
  return (
    <EmptyResourceState
      title="License pool not found"
      id={id}
      storeLabel="store"
      backHref={tenantHref("/licenses")}
      backLabel="Back to Licenses"
      icon="key-round"
    />
  );
}

export function LicenseDetailRouteShell({ id }: { id: string }) {
  const lic = useLicenseById(id);
  if (!lic) return <LicenseMissingState id={id} />;
  return <LicenseDetailView license={lic} />;
}

export function LicenseEditRouteShell({ id }: { id: string }) {
  const lic = useLicenseById(id);
  if (!lic) return <LicenseMissingState id={id} />;
  return <LicenseForm key={lic.id} mode="edit" editItem={lic} />;
}
