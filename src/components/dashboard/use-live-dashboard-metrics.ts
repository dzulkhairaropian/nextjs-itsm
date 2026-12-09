"use client";

import { useMemo, useState } from "react";

import { useTenantScope } from "@/components/tenant-context";
import { useBastDocuments } from "@/modules/bast/bast-store";
import { getComponentRemainingQty } from "@/modules/components/mock-components";
import { useComponents } from "@/modules/components/component-store";
import { useConsumables } from "@/modules/consumables/consumable-store";
import { useAssets } from "@/modules/itam/asset-store";
import {
  getAssetAgeYears,
  getPreviousAssetHolder,
  getWarrantyState,
} from "@/modules/itam/mock-assets";
import { useTickets } from "@/modules/itsm/ticket-store";
import { computeTicketSla } from "@/modules/itsm/mock-tickets";
import { useKbArticles } from "@/modules/kb/kb-store";
import { useLicenses } from "@/modules/licenses/license-store";
import {
  getAllocatedSeatsCount,
  getLicenseExpirationState,
} from "@/modules/licenses/mock-licenses";
import { useStockCounts } from "@/modules/stock-counts/stock-count-store";
import { getItemDiscrepancyState } from "@/modules/stock-counts/mock-stock-counts";

export type DashboardScopeCode = "GRPA" | "DB" | "ABC" | "DEF";

function inScope<T extends { entityCode: string }>(
  items: T[],
  scopeCode: DashboardScopeCode,
): T[] {
  if (scopeCode === "GRPA") return items;
  return items.filter((item) => item.entityCode === scopeCode);
}

/**
 * Compute live consolidated operational metrics across all ITSM & ITAM modules
 * for the active entity or holding scope.
 */
export function useLiveDashboardMetrics(scopeCode: DashboardScopeCode) {
  const allAssets = useAssets();
  const allConsumables = useConsumables();
  const allComponents = useComponents();
  const allLicenses = useLicenses();
  const allBasts = useBastDocuments();
  const allTickets = useTickets();
  const allStockCounts = useStockCounts();
  const allKbArticles = useKbArticles();
  const [referenceNowMs] = useState(() => Date.now());
  const tenant = useTenantScope();

  return useMemo(() => {
    const assets = inScope(allAssets, scopeCode);
    const consumables = inScope(allConsumables, scopeCode);
    const components = inScope(allComponents, scopeCode);
    const licenses = inScope(allLicenses, scopeCode);
    const basts = inScope(allBasts, scopeCode);
    const tickets = inScope(allTickets, scopeCode);
    const stockCounts = inScope(allStockCounts, scopeCode);
    const kbArticles = allKbArticles.filter(
      (k) =>
        scopeCode === "GRPA" ||
        k.entityCode === scopeCode ||
        k.entityCode === "GRPA",
    );

    const deployedAssets = assets.filter((a) => a.status.isDeployed).length;
    const readyAssets = assets.filter((a) => a.status.isDeployable).length;
    const repairAssets = assets.filter((a) => a.status.isInRepair).length;
    const brokenOrRetiredAssets = assets.filter(
      (a) => a.status.isBroken || a.status.isTerminal,
    ).length;
    const utilizationPct =
      assets.length > 0 ? Math.round((deployedAssets / assets.length) * 100) : 0;
    const totalCapexIdr = assets.reduce((sum, a) => sum + a.purchaseCostIdr, 0);
    const agingAssets = assets.filter(
      (a) => getAssetAgeYears(a.purchaseDate) >= 4 && !a.status.isTerminal,
    );
    const warrantyExpiringAssets = assets.filter(
      (a) => getWarrantyState(a.warrantyUntil) !== "Active",
    );

    const deptCounts = new Map<string, number>();
    const categoryCounts = new Map<string, number>();
    for (const a of assets) {
      deptCounts.set(a.departmentName, (deptCounts.get(a.departmentName) ?? 0) + 1);
      categoryCounts.set(a.category, (categoryCounts.get(a.category) ?? 0) + 1);
    }
    const departmentBreakdown = Array.from(deptCounts.entries())
      .map(([department, units]) => ({ department, units }))
      .sort((a, b) => b.units - a.units);
    const categoryBreakdown = Array.from(categoryCounts.entries())
      .map(([category, units]) => ({ category, units }))
      .sort((a, b) => b.units - a.units);

    const lowStockConsumables = consumables.filter(
      (c) => c.qtyAvailable <= c.minAmt,
    );
    const totalConsumableUnits = consumables.reduce(
      (sum, c) => sum + c.qtyAvailable,
      0,
    );

    const lowStockComponents = components.filter(
      (c) => getComponentRemainingQty(c) <= c.minAmt,
    );
    const spareComponentUnits = components.reduce(
      (sum, c) => sum + getComponentRemainingQty(c),
      0,
    );

    const totalSeats = licenses.reduce((sum, l) => sum + l.totalSeats, 0);
    const usedSeats = licenses.reduce(
      (sum, l) => sum + getAllocatedSeatsCount(l),
      0,
    );
    const expiringLicenses = licenses.filter((l) => {
      const state = getLicenseExpirationState(l.expirationDate);
      return state === "Expiring Soon" || state === "Expired";
    });

    const pendingBasts = basts.filter((b) => b.status.isPendingSignature);
    const signedBasts = basts.filter((b) => b.status.isSigned);

    const ticketsWithSla = tickets.map((ticket) => ({
      ticket,
      sla: computeTicketSla(ticket, referenceNowMs),
    }));
    const openTickets = ticketsWithSla.filter(
      ({ ticket }) => !ticket.status.isResolved && !ticket.status.isTerminal,
    );
    const atRiskTickets = openTickets.filter(
      ({ sla }) => sla.slaState === "Breached" || sla.slaState === "At Risk",
    );
    const criticalOrHighTickets = openTickets.filter(
      ({ ticket }) =>
        ticket.priority.code === "P1_CRIT" || ticket.priority.code === "P2_HIGH",
    );
    const compliantCount = ticketsWithSla.filter(
      ({ sla }) => sla.slaState !== "Breached",
    ).length;
    const slaCompliancePct =
      ticketsWithSla.length > 0
        ? Math.round((compliantCount / ticketsWithSla.length) * 100)
        : 100;

    const ticketStatusBreakdown = [
      {
        status: "New",
        count: tickets.filter((t) => t.status.code === "NEW").length,
      },
      {
        status: "In Progress",
        count: tickets.filter((t) => t.status.code === "IN_PROGRESS").length,
      },
      {
        status: "Pending",
        count: tickets.filter((t) => t.status.code === "PENDING").length,
      },
      {
        status: "Resolved / Closed",
        count: tickets.filter((t) => t.status.isResolved || t.status.isTerminal)
          .length,
      },
    ];

    const activeOpnameSessions = stockCounts.filter(
      (s) => s.statusCode === "IN_PROGRESS",
    );
    let varianceItemsCount = 0;
    for (const s of stockCounts) {
      for (const item of s.items) {
        const d = getItemDiscrepancyState(item);
        if (d.state === "Shortage" || d.state === "Surplus") {
          varianceItemsCount += 1;
        }
      }
    }

    const recentAssets = assets
      .slice(0, 6)
      .map((asset) => ({
        asset,
        prevHolder: getPreviousAssetHolder(asset),
      }));

    const companyRollups = tenant.scopeOptions.map((entity) => {
      const eAssets = allAssets.filter((a) => a.entityCode === entity.code);
      const eDeployed = eAssets.filter((a) => a.status.isDeployed).length;
      const eReady = eAssets.filter((a) => a.status.isDeployable).length;
      const eAttention = eAssets.filter(
        (a) => a.status.isInRepair || a.status.isBroken,
      ).length;
      const eCapex = eAssets.reduce((sum, a) => sum + a.purchaseCostIdr, 0);
      const eAging = eAssets.filter(
        (a) => getAssetAgeYears(a.purchaseDate) >= 4 && !a.status.isTerminal,
      ).length;
      const eConsumables = allConsumables.filter(
        (c) => c.entityCode === entity.code,
      );
      const eLowStock = eConsumables.filter(
        (c) => c.qtyAvailable <= c.minAmt,
      ).length;
      const eComponents = allComponents.filter(
        (c) => c.entityCode === entity.code,
      );
      const eLicenses = allLicenses.filter((l) => l.entityCode === entity.code);
      const eTotalSeats = eLicenses.reduce((s, l) => s + l.totalSeats, 0);
      const eUsedSeats = eLicenses.reduce(
        (s, l) => s + getAllocatedSeatsCount(l),
        0,
      );
      const eOpenTickets = allTickets.filter(
        (t) =>
          t.entityCode === entity.code &&
          !t.status.isResolved &&
          !t.status.isTerminal,
      ).length;
      const ePendingBasts = allBasts.filter(
        (b) => b.entityCode === entity.code && b.status.isPendingSignature,
      ).length;

      return {
        entity,
        code: entity.code,
        name: entity.name,
        totalAssets: eAssets.length,
        deployed: eDeployed,
        ready: eReady,
        attention: eAttention,
        agingCount: eAging,
        assetCapexIdr: eCapex,
        lowStockCount: eLowStock,
        consumableSkus: eConsumables.length,
        componentPools: eComponents.length,
        licensePools: eLicenses.length,
        totalSeats: eTotalSeats,
        usedSeats: eUsedSeats,
        openTickets: eOpenTickets,
        pendingBasts: ePendingBasts,
        utilizationPct:
          eAssets.length > 0 ? Math.round((eDeployed / eAssets.length) * 100) : 0,
      };
    });

    return {
      assets,
      consumables,
      components,
      licenses,
      basts,
      tickets,
      stockCounts,
      kbArticles,
      deployedAssets,
      readyAssets,
      repairAssets,
      brokenOrRetiredAssets,
      utilizationPct,
      totalCapexIdr,
      agingAssets,
      warrantyExpiringAssets,
      departmentBreakdown,
      categoryBreakdown,
      lowStockConsumables,
      totalConsumableUnits,
      lowStockComponents,
      spareComponentUnits,
      totalSeats,
      usedSeats,
      expiringLicenses,
      pendingBasts,
      signedBasts,
      ticketsWithSla,
      openTickets,
      atRiskTickets,
      criticalOrHighTickets,
      slaCompliancePct,
      ticketStatusBreakdown,
      activeOpnameSessions,
      varianceItemsCount,
      recentAssets,
      companyRollups,
    };
  }, [
    allAssets,
    allBasts,
    allComponents,
    allConsumables,
    allKbArticles,
    allLicenses,
    allStockCounts,
    allTickets,
    referenceNowMs,
    scopeCode,
    tenant.scopeOptions,
  ]);
}

export type LiveDashboardMetrics = ReturnType<typeof useLiveDashboardMetrics>;
