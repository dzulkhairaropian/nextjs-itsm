"use client";

import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  InfinityIcon,
  XCircleIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  getLicenseExpirationState,
  type LicenseExpirationState,
} from "@/modules/licenses/mock-licenses";

const EXP_CLASS_MAP: Record<LicenseExpirationState, string> = {
  Perpetual:
    "border-(--status-purple-border) bg-(--status-purple-bg) text-(--status-purple-fg)",
  Active:
    "border-(--status-emerald-border) bg-(--status-emerald-bg) text-(--status-emerald-fg)",
  "Expiring Soon":
    "border-(--status-amber-border) bg-(--status-amber-bg) text-(--status-amber-fg)",
  Expired:
    "border-(--status-rose-border) bg-(--status-rose-bg) text-(--status-rose-fg)",
};

function ExpirationIcon({ state }: { state: LicenseExpirationState }) {
  switch (state) {
    case "Perpetual":
      return <InfinityIcon data-icon="inline-start" />;
    case "Active":
      return <CheckCircle2Icon data-icon="inline-start" />;
    case "Expiring Soon":
      return <AlertTriangleIcon data-icon="inline-start" />;
    case "Expired":
      return <XCircleIcon data-icon="inline-start" />;
  }
}

export function LicenseExpirationBadge({
  expirationDate,
}: {
  expirationDate: string | null;
}) {
  const state = getLicenseExpirationState(expirationDate);
  return (
    <Badge
      variant="outline"
      className={cn("gap-1.5", EXP_CLASS_MAP[state])}
    >
      <ExpirationIcon state={state} />
      {state}
    </Badge>
  );
}
