"use client";

import { useEffect } from "react";
import { hydrateIamFromServer } from "@/modules/iam/iam-store";
import type { IamDataset } from "@/modules/iam/mock-iam";

export function IamDbHydrator({ dataset }: { dataset: IamDataset | null }) {
  useEffect(() => {
    if (dataset !== null) {
      hydrateIamFromServer(dataset);
    }
  }, [dataset]);

  return null;
}
