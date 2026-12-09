import { Suspense } from "react";
import { BastDbHydrator } from "@/modules/bast/components/bast-db-hydrator";
import { loadWorkspaceBastsForCurrentActor } from "@/modules/bast/queries";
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
  const [tickets, assets, basts] = await Promise.all([
    loadWorkspaceTicketsForCurrentActor(companyCode),
    loadWorkspaceAssetsForCurrentActor(companyCode),
    loadWorkspaceBastsForCurrentActor(companyCode),
  ]);

  return (
    <>
      <TicketDbHydrator tickets={tickets} />
      <ItamDbHydrator assets={assets} />
      <BastDbHydrator basts={basts} />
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
