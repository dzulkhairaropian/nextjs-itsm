"use client";

import { useEffect } from "react";
import { hydrateMasterFromServer } from "@/modules/master/master-store";
import type { MasterDataset } from "@/modules/master/mock-master";

export function MasterDbHydrator({
  dataset,
}: {
  dataset: MasterDataset | null;
}) {
  useEffect(() => {
    if (dataset !== null) {
      hydrateMasterFromServer(dataset);
    }
  }, [dataset]);

  return null;
}
