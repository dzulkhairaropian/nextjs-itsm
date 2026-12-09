"use client";

import { createContext, useCallback, useContext, useMemo } from "react";

import {
  DEFAULT_COMPANY_CODE,
  getTenantEntity,
  GROUP_ENTITY,
  isGroupScopeCode,
  normalizeCompanyCode,
  STATIC_GROUP_SCOPE_OPTION,
  STATIC_TENANT_SCOPE_OPTIONS,
  type TenantEntityCode,
  type TenantScopeOption,
} from "@/lib/design-system";
import { buildTenantHref } from "@/lib/tenant-routes";

export interface TenantContextValue {
  mode: "group" | "company";
  scopeCode: string;
  companyCode: TenantEntityCode | null;
  entityName: string;
  isGroupMode: boolean;
  /** DB-backed company options (real login) or static fallback (demo). */
  scopeOptions: TenantScopeOption[];
  /** DB-backed group option (real login) or static fallback (demo). */
  groupOption: TenantScopeOption;
}

const DEFAULT_TENANT_CONTEXT: TenantContextValue = {
  mode: "company",
  scopeCode: DEFAULT_COMPANY_CODE,
  companyCode: DEFAULT_COMPANY_CODE,
  entityName: getTenantEntity(DEFAULT_COMPANY_CODE).name,
  isGroupMode: false,
  scopeOptions: STATIC_TENANT_SCOPE_OPTIONS,
  groupOption: STATIC_GROUP_SCOPE_OPTION,
};

const TenantContext = createContext<TenantContextValue>(DEFAULT_TENANT_CONTEXT);

export function createTenantContextValue(
  rawScopeCode?: string | null,
  scopeOptions?: TenantScopeOption[],
  groupOption?: TenantScopeOption,
): TenantContextValue {
  const options =
    scopeOptions && scopeOptions.length > 0
      ? scopeOptions
      : STATIC_TENANT_SCOPE_OPTIONS;
  const group = groupOption ?? STATIC_GROUP_SCOPE_OPTION;

  if (isGroupScopeCode(rawScopeCode)) {
    return {
      mode: "group",
      scopeCode: GROUP_ENTITY.code,
      companyCode: null,
      entityName: group.name,
      isGroupMode: true,
      scopeOptions: options,
      groupOption: group,
    };
  }

  const companyCode =
    normalizeCompanyCode(rawScopeCode) ?? DEFAULT_COMPANY_CODE;
  const dynamicEntity = options.find(
    (option) => option.code.toUpperCase() === companyCode.toUpperCase(),
  );
  const entity = getTenantEntity(companyCode);
  return {
    mode: "company",
    scopeCode: entity.code,
    companyCode: entity.code,
    entityName: dynamicEntity?.name ?? entity.name,
    isGroupMode: false,
    scopeOptions: options,
    groupOption: group,
  };
}

export function TenantProvider({
  scopeCode,
  scopeOptions,
  groupOption,
  children,
}: {
  scopeCode: string;
  scopeOptions?: TenantScopeOption[];
  groupOption?: TenantScopeOption;
  children: React.ReactNode;
}) {
  const value = useMemo(
    () => createTenantContextValue(scopeCode, scopeOptions, groupOption),
    [scopeCode, scopeOptions, groupOption],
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
