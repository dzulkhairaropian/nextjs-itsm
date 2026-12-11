"use client";

import { EmptyResourceState } from "@/components/ds/empty-resource-state";
import { useTenantHref } from "@/components/tenant-context";
import { usehandoverDocuments } from "@/modules/HANDOVER/handover-store";
import { handoverDetailView } from "./handover-detail-view";

export function handoverDetailRouteShell({ handoverId }: { handoverId: string }) {
  const tenantHref = useTenantHref();
  const docs = usehandoverDocuments();
  const doc = docs.find(
    (d) =>
      d.id === handoverId ||
      d.verificationToken.toLowerCase() === handoverId.toLowerCase(),
  );

  if (!doc) {
    return (
      <EmptyResourceState
        title="Handover note not found"
        id={handoverId}
        storeLabel="Handover ledger"
        backHref={tenantHref("/handover")}
        backLabel="Back to Handover Ledger"
        icon="file-edit"
      />
    );
  }

  return <handoverDetailView doc={doc} />;
}
