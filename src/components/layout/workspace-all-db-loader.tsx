import "server-only";

import { HandoverDbHydrator } from "@/modules/handover/components/handover-db-hydrator";
import { loadWorkspacehandoversForCurrentActor } from "@/modules/handover/queries";
import { ComponentDbHydrator } from "@/modules/components/component-db-hydrator";
import { loadWorkspaceComponentsForCurrentActor } from "@/modules/components/queries";
import { ConsumableDbHydrator } from "@/modules/consumables/components/consumable-db-hydrator";
import { loadWorkspaceConsumablesForCurrentActor } from "@/modules/consumables/queries";
import { ItamDbHydrator } from "@/modules/itam/components/itam-db-hydrator";
import { loadWorkspaceAssetsForCurrentActor } from "@/modules/itam/queries";
import { TicketDbHydrator } from "@/modules/itsm/components/ticket-db-hydrator";
import { loadWorkspaceTicketsForCurrentActor } from "@/modules/itsm/queries";
import { KbDbHydrator } from "@/modules/kb/components/kb-db-hydrator";
import { loadWorkspaceKbArticlesForCurrentActor } from "@/modules/kb/queries";
import { LicenseDbHydrator } from "@/modules/licenses/license-db-hydrator";
import { loadWorkspaceLicensesForCurrentActor } from "@/modules/licenses/queries";
import { RequestDbHydrator } from "@/modules/requests/components/request-db-hydrator";
import {
  loadWorkspaceKitsForCurrentActor,
  loadWorkspaceRequestsForCurrentActor,
} from "@/modules/requests/queries";
import { StockCountDbHydrator } from "@/modules/stock-counts/components/stock-count-db-hydrator";
import { loadWorkspaceStockCountsForCurrentActor } from "@/modules/stock-counts/queries";

export async function WorkspaceAllDbLoader({
  companyCode,
  children,
}: {
  companyCode?: string;
  children: React.ReactNode;
}) {
  const targetCode = companyCode ?? "GRPA";
  const [
    assets,
    handovers,
    consumables,
    components,
    licenses,
    tickets,
    kbArticles,
    stockCounts,
    requests,
    kits,
  ] = await Promise.all([
    loadWorkspaceAssetsForCurrentActor(targetCode),
    loadWorkspacehandoversForCurrentActor(targetCode),
    loadWorkspaceConsumablesForCurrentActor(targetCode),
    loadWorkspaceComponentsForCurrentActor(targetCode),
    loadWorkspaceLicensesForCurrentActor(targetCode),
    loadWorkspaceTicketsForCurrentActor(targetCode),
    loadWorkspaceKbArticlesForCurrentActor(targetCode),
    loadWorkspaceStockCountsForCurrentActor(targetCode),
    loadWorkspaceRequestsForCurrentActor(targetCode),
    loadWorkspaceKitsForCurrentActor(targetCode),
  ]);

  return (
    <>
      <ItamDbHydrator assets={assets} />
      <HandoverDbHydrator handovers={handovers} />
      <ConsumableDbHydrator items={consumables} />
      <ComponentDbHydrator items={components} />
      <LicenseDbHydrator items={licenses} />
      <TicketDbHydrator tickets={tickets} />
      <KbDbHydrator articles={kbArticles} />
      <StockCountDbHydrator sessions={stockCounts} />
      <RequestDbHydrator requests={requests} kits={kits} />
      {children}
    </>
  );
}
