"use client";

import { createContext, useCallback, useContext, useMemo } from "react";

import {
  DEFAULT_COMPANY_CODE,
  getTenantEntity,
  GROUP_ENTITY,
  isGroupScopeCode,
  normalizeCompanyCode,
  type TenantEntityCode,
} from "@/lib/design-system";
import { buildTenantHref } from "@/lib/tenant-routes";

export interface TenantContextValue {
  mode: "group" | "company";
  scopeCode: string;
  companyCode: TenantEntityCode | null;
  entityName: string;
  isGroupMode: boolean;
}

const DEFAULT_TENANT_CONTEXT: TenantContextValue = {
  mode: "company",
  scopeCode: DEFAULT_COMPANY_CODE,
  companyCode: DEFAULT_COMPANY_CODE,
  entityName: getTenantEntity(DEFAULT_COMPANY_CODE).name,
  isGroupMode: false,
};

const TenantContext = createContext<TenantContextValue>(DEFAULT_TENANT_CONTEXT);

export function createTenantContextValue(
  rawScopeCode?: string | null,
): TenantContextValue {
  if (isGroupScopeCode(rawScopeCode)) {
    return {
      mode: "group",
      scopeCode: GROUP_ENTITY.code,
      companyCode: null,
      entityName: GROUP_ENTITY.name,
      isGroupMode: true,
    };
  }

  const companyCode =
    normalizeCompanyCode(rawScopeCode) ?? DEFAULT_COMPANY_CODE;
  const entity = getTenantEntity(companyCode);
  return {
    mode: "company",
    scopeCode: entity.code,
    companyCode: entity.code,
    entityName: entity.name,
    isGroupMode: false,
  };
}

export function TenantProvider({
  scopeCode,
  children,
}: {
  scopeCode: string;
  children: React.ReactNode;
}) {
  const value = useMemo(
    () => createTenantContextValue(scopeCode),
    [scopeCode],
  );

  return (
    <TenantContext.Provider value={value}>{children}</TenantContext.Provider>
  );
}

export function useTenantScope(): TenantContextValue {
  return useContext(TenantContext);
}

export function useTenantHref(): (path: string) => string {
  const { scopeCode } = useTenantScope();
  return useCallback(
    (path: string) => buildTenantHref(scopeCode, path),
    [scopeCode],
  );
}
