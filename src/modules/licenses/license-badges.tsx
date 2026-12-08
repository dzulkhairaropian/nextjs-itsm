"use client";

import { ToneBadge } from "@/components/ds/tone-badge";
import type { StatusTone } from "@/lib/design-system";
import {
  getLicenseExpirationState,
  type LicenseExpirationState,
} from "@/modules/licenses/mock-licenses";

const EXP_META: Record<
  LicenseExpirationState,
  { tone: StatusTone; icon: string }
> = {
  Perpetual: { tone: "purple", icon: "infinity" },
  Active: { tone: "emerald", icon: "check-circle-2" },
  "Expiring Soon": { tone: "amber", icon: "alert-triangle" },
  Expired: { tone: "rose", icon: "x-circle" },
};

export function LicenseExpirationBadge({
  expirationDate,
}: {
  expirationDate: string | null;
}) {
  const state = getLicenseExpirationState(expirationDate);
  const meta = EXP_META[state];
  return <ToneBadge label={state} tone={meta.tone} icon={meta.icon} />;
}
