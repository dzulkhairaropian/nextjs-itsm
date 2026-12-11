import { Suspense } from "react";
import { handoverDbHydrator } from "@/modules/handover/components/handover-db-hydrator";
import { loadWorkspacehandoversForCurrentActor } from "@/modules/handover/queries";
import { ItamDbHydrator } from "@/modules/itam/components/itam-db-hydrator";
import { loadWorkspaceAssetsForCurrentActor } from "@/modules/itam/queries";
import { TicketDbHydrator } from "@/modules/itsm/components/ticket-db-hydrator";
import { loadWorkspaceTicketsForCurrentActor } from "@/modules/itsm/queries";

async function TicketsDbLoader({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  const { companyCode } = await params;
  const [tickets, assets, handovers] = await Promise.all([
    loadWorkspaceTicketsForCurrentActor(companyCode),
    loadWorkspaceAssetsForCurrentActor(companyCode),
    loadWorkspacehandoversForCurrentActor(companyCode),
  ]);

  return (
    <>
      <TicketDbHydrator tickets={tickets} />
      <ItamDbHydrator assets={assets} />
      <handoverDbHydrator handovers={handovers} />
      {children}
    </>
  );
}

export default function TicketsDbLayout({
  params,
  children,
}: {
  params: Promise<{ companyCode: string }>;
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={children}>
      <TicketsDbLoader params={params}>{children}</TicketsDbLoader>
    </Suspense>
  );
}
