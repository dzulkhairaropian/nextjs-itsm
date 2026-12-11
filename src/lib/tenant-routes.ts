import {
  DEFAULT_COMPANY_CODE,
  isGroupScopeCode,
  normalizeCompanyCode,
  type TenantEntityCode,
} from "@/lib/design-system";

const STANDALONE_PREFIXES = [
  "/portal",
  "/login",
  "/forgot-password",
  "/reset-password",
  "/sso",
];

const SWITCHABLE_SUBPATHS = new Set([
  "/dashboard",
  "/dashboard/assets",
  "/dashboard/inventory",
  "/dashboard/licenses",
  "/dashboard/service-desk",
  "/dashboard/finance",
  "/assets",
  "/assets/new",
  "/assets/replacements",
  "/assets/transactions",
  "/assets/transfers",
  "/requests",
  "/kits",
  "/calendar",
  "/import",
  "/components",
  "/components/installations",
  "/components/new",
  "/consumables",
  "/consumables/low-stock",
  "/consumables/movements",
  "/consumables/new",
  "/licenses",
  "/licenses/expiring",
  "/licenses/new",
  "/handover",
  "/HANDOVER/new",
  "/tickets",
  "/tickets/sla",
  "/tickets/new",
  "/kb",
  "/kb/new",
  "/stock-counts",
  "/stock-counts/new",
  "/master",
  "/master/catalog",
  "/master/iam",
  "/master/rules",
  "/settings",
  "/settings/appearance",
]);

function normalizeSubpath(path: string): string {
  if (!path) return "/dashboard";
  return path.startsWith("/") ? path : `/${path}`;
}

/**
 * Strips `/c/[companyCode]` or `/g` prefix from a workspace pathname so
 * active-route matching and company switching work consistently.
 */
export function stripTenantPrefix(pathname: string): string {
  if (pathname === "/g/dashboard") return "/dashboard";
  if (pathname.startsWith("/g/")) return pathname.slice(2);
  const match = pathname.match(/^\/c\/[^/]+(\/.*)?$/);
  if (match) {
    return match[1] && match[1].length > 0 ? match[1] : "/dashboard";
  }
  return pathname || "/dashboard";
}

/**
 * Builds a tenant-aware URL for `/g/dashboard` (Group) or `/c/[companyCode]/...`.
 */
export function buildTenantHref(
  scopeCode: string | null | undefined,
  path: string,
): string {
  const normalizedPath = normalizeSubpath(path);
  if (
    STANDALONE_PREFIXES.some(
      (prefix) =>
        normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`),
    )
  ) {
    return normalizedPath;
  }

  if (isGroupScopeCode(scopeCode)) {
    if (
      normalizedPath === "/dashboard" ||
      normalizedPath.startsWith("/dashboard/")
    ) {
      return `/g${normalizedPath}`;
    }
    return `/c/${DEFAULT_COMPANY_CODE}${normalizedPath}`;
  }

  const companyCode = normalizeCompanyCode(scopeCode) ?? DEFAULT_COMPANY_CODE;
  return `/c/${companyCode}${normalizedPath}`;
}

/**
 * Computes the destination URL when switching companies/group from the current path.
 * Preserves section routes (`/assets/transfers`, `/master/iam`) and falls back to
 * module root when switching away from an item-specific `[id]` detail route.
 */
export function buildSwitchScopeHref(
  currentPathname: string,
  targetScopeCode: string,
): string {
  const subPath = stripTenantPrefix(currentPathname);

  if (isGroupScopeCode(targetScopeCode)) {
    if (subPath === "/dashboard" || subPath.startsWith("/dashboard/")) {
      return `/g${subPath}`;
    }
    return "/g/dashboard";
  }

  const targetCompany: TenantEntityCode =
    normalizeCompanyCode(targetScopeCode) ?? DEFAULT_COMPANY_CODE;

  if (SWITCHABLE_SUBPATHS.has(subPath)) {
    return `/c/${targetCompany}${subPath}`;
  }

  const firstSegment = subPath.split("/").filter(Boolean)[0];
  if (
    firstSegment &&
    ["assets", "components", "consumables", "licenses", "handover", "tickets", "kb", "stock-counts", "master"].includes(
      firstSegment,
    )
  ) {
    return `/c/${targetCompany}/${firstSegment}`;
  }

  return `/c/${targetCompany}/dashboard`;
}
