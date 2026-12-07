"use client";

import { useState } from "react";
import {
  AlertOctagonIcon,
  ArchiveIcon,
  ArrowDownIcon,
  ArrowUpIcon,
  CheckCircle2Icon,
  CheckIcon,
  ClockIcon,
  CopyIcon,
  FileEditIcon,
  FlameIcon,
  MinusIcon,
  RefreshCwIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  TagIcon,
  UserCheckIcon,
  WrenchIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { AssetStatusDef, StatusTone } from "@/modules/itam/mock-assets";

const TONE_CLASS_MAP: Record<StatusTone, string> = {
  emerald:
    "bg-(--status-emerald-bg) text-(--status-emerald-fg) border-(--status-emerald-border)",
  sky: "bg-(--status-sky-bg) text-(--status-sky-fg) border-(--status-sky-border)",
  amber:
    "bg-(--status-amber-bg) text-(--status-amber-fg) border-(--status-amber-border)",
  rose: "bg-(--status-rose-bg) text-(--status-rose-fg) border-(--status-rose-border)",
  purple:
    "bg-(--status-purple-bg) text-(--status-purple-fg) border-(--status-purple-border)",
  stone:
    "bg-(--status-stone-bg) text-(--status-stone-fg) border-(--status-stone-border)",
};

function StatusPrefixIcon({ code }: { code: AssetStatusDef["code"] }) {
  switch (code) {
    case "RTD":
      return <CheckCircle2Icon data-icon="inline-start" />;
    case "DEPLOYED":
      return <UserCheckIcon data-icon="inline-start" />;
    case "REPAIR":
      return <WrenchIcon data-icon="inline-start" />;
    case "BROKEN":
      return <AlertOctagonIcon data-icon="inline-start" />;
    case "LOANER":
      return <ClockIcon data-icon="inline-start" />;
    case "DRAFT":
      return <FileEditIcon data-icon="inline-start" />;
    case "FOR_SALE":
      return <TagIcon data-icon="inline-start" />;
    default:
      return <ArchiveIcon data-icon="inline-start" />;
  }
}

export function WarrantyBadge({
  state,
}: {
  state: "Active" | "Expiring Soon" | "Expired";
}) {
  if (state === "Active") {
    return (
      <Badge variant="outline" className={cn("gap-1.5", TONE_CLASS_MAP.emerald)}>
        <ShieldCheckIcon data-icon="inline-start" />
        Active
      </Badge>
    );
  }
  if (state === "Expiring Soon") {
    return (
      <Badge variant="outline" className={cn("gap-1.5", TONE_CLASS_MAP.amber)}>
        <ShieldAlertIcon data-icon="inline-start" />
        Expiring Soon
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className={cn("gap-1.5", TONE_CLASS_MAP.rose)}>
      <ShieldAlertIcon data-icon="inline-start" />
      Expired
    </Badge>
  );
}

export function LifecycleReplaceBadge({ ageYears }: { ageYears: number }) {
  if (ageYears < 4) return null;
  return (
    <Badge variant="outline" className={cn("gap-1.5", TONE_CLASS_MAP.amber)}>
      <RefreshCwIcon data-icon="inline-start" />
      Replace ({ageYears.toFixed(1)}y)
    </Badge>
  );
}

export function AssetStatusBadge({ status }: { status: AssetStatusDef }) {
  return (
    <Badge variant="outline" className={cn("gap-1.5", TONE_CLASS_MAP[status.tone])}>
      <StatusPrefixIcon code={status.code} />
      {status.label}
    </Badge>
  );
}

export function TicketPriorityBadge({
  priority,
}: {
  priority: "Critical" | "High" | "Medium" | "Low";
}) {
  if (priority === "Critical") {
    return (
      <Badge variant="outline" className={cn("gap-1.5", TONE_CLASS_MAP.rose)}>
        <FlameIcon data-icon="inline-start" />
        Critical
      </Badge>
    );
  }
  if (priority === "High") {
    return (
      <Badge variant="outline" className={cn("gap-1.5", TONE_CLASS_MAP.amber)}>
        <ArrowUpIcon data-icon="inline-start" />
        High
      </Badge>
    );
  }
  if (priority === "Medium") {
    return (
      <Badge variant="outline" className={cn("gap-1.5", TONE_CLASS_MAP.sky)}>
        <MinusIcon data-icon="inline-start" />
        Medium
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className={cn("gap-1.5", TONE_CLASS_MAP.stone)}>
      <ArrowDownIcon data-icon="inline-start" />
      Low
    </Badge>
  );
}

export function CodeTagBadge({
  code,
  copyable = true,
  className,
}: {
  code: string;
  copyable?: boolean;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success(`Copied ${code}`);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Unable to copy code to clipboard.");
    }
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border border-border bg-secondary px-2 py-0.5 font-mono text-xs text-foreground tabular-nums",
        className
      )}
    >
      <span>{code}</span>
      {copyable ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={handleCopy}
          aria-label={`Copy ${code}`}
          className="size-5"
        >
          {copied ? <CheckIcon /> : <CopyIcon />}
        </Button>
      ) : null}
    </span>
  );
}
