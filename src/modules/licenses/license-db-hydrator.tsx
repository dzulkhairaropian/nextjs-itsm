"use client";

import { useEffect } from "react";
import { hydrateLicensesFromServer } from "@/modules/licenses/license-store";
import type { LicenseRecord } from "@/modules/licenses/mock-licenses";

export function LicenseDbHydrator({
  items,
}: {
  items: LicenseRecord[] | null;
}) {
  useEffect(() => {
    if (items !== null) {
      hydrateLicensesFromServer(items);
    }
  }, [items]);

  return null;
}
