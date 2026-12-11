import type { Metadata } from "next";

import { PublicAssetView } from "@/modules/itam/components/public-asset-view";
import { getPublicAssetSummaryFromDb } from "@/modules/itam/queries";

export const metadata: Metadata = {
  title: "Public Asset Record | ITSM & ITAM Platform",
  description: "Public, data-minimized asset identification record.",
  robots: { index: false, follow: false },
};

export default async function PublicAssetPage({
  params,
  searchParams,
}: {
  params: Promise<{ entityCode: string }>;
  searchParams: Promise<{ ref?: string }>;
}) {
  const [{ entityCode }, { ref = "" }] = await Promise.all([params, searchParams]);
  const serverSummary = await getPublicAssetSummaryFromDb(entityCode, ref);

  return (
    <PublicAssetView
      entityCode={entityCode}
      assetRef={ref}
      serverSummary={serverSummary}
    />
  );
}
