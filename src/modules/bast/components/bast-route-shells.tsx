"use client";

import { EmptyResourceState } from "@/components/ds/empty-resource-state";
import { useTenantHref } from "@/components/tenant-context";
import { useBastDocuments } from "@/modules/bast/bast-store";
import { BastDetailView } from "./bast-detail-view";

export function BastDetailRouteShell({ bastId }: { bastId: string }) {
  const tenantHref = useTenantHref();
  const docs = useBastDocuments();
  const doc = docs.find(
    (d) =>
      d.id === bastId ||
      d.verificationToken.toLowerCase() === bastId.toLowerCase(),
  );

  if (!doc) {
    return (
      <EmptyResourceState
        title="BAST document not found"
        id={bastId}
        storeLabel="BAST ledger"
        backHref={tenantHref("/bast")}
        backLabel="Back to BAST Ledger"
        icon="file-edit"
      />
    );
  }

  return <BastDetailView doc={doc} />;
}
