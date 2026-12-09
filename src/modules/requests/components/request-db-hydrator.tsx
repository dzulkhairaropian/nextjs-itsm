"use client";

import { useEffect } from "react";
import type {
  AssetKitRecord,
  AssetRequestRecord,
} from "@/modules/requests/mock-requests";
import {
  hydrateKitsFromServer,
  hydrateRequestsFromServer,
} from "@/modules/requests/request-store";

export function RequestDbHydrator({
  requests,
  kits,
}: {
  requests?: AssetRequestRecord[] | null;
  kits?: AssetKitRecord[] | null;
}) {
  useEffect(() => {
    if (requests !== undefined && requests !== null) {
      hydrateRequestsFromServer(requests);
    }
  }, [requests]);

  useEffect(() => {
    if (kits !== undefined && kits !== null) {
      hydrateKitsFromServer(kits);
    }
  }, [kits]);

  return null;
}
