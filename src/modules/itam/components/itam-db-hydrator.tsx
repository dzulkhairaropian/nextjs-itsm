"use client";

import { useEffect } from "react";
import { hydrateAssetsFromServer } from "@/modules/itam/asset-store";
import type { AssetRecord } from "@/modules/itam/mock-assets";

export function ItamDbHydrator({
  assets,
}: {
  assets: AssetRecord[] | null;
}) {
  useEffect(() => {
    if (assets !== null) {
      hydrateAssetsFromServer(assets);
    }
  }, [assets]);

  return null;
}
