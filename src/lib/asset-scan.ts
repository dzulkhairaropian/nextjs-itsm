export function buildAssetScanUrl(
  origin: string,
  entityCode: string,
  assetId: string,
): string {
  const normalizedOrigin = origin.replace(/\/+$/, "");
  const params = new URLSearchParams({ ref: assetId });
  return `${normalizedOrigin}/asset/${encodeURIComponent(entityCode)}?${params.toString()}`;
}
