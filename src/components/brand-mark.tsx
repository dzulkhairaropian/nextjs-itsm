"use client";

import {
  BoxesIcon,
  CompassIcon,
  CpuIcon,
  Layers3Icon,
  ShieldCheckIcon,
  SparklesIcon,
} from "lucide-react";

import type { BrandIconId } from "@/lib/branding";

export function BrandMarkIcon({
  icon,
  className,
}: {
  icon: BrandIconId;
  className?: string;
}) {
  switch (icon) {
    case "shield":
      return <ShieldCheckIcon className={className} />;
    case "sparkles":
      return <SparklesIcon className={className} />;
    case "cpu":
      return <CpuIcon className={className} />;
    case "boxes":
      return <BoxesIcon className={className} />;
    case "compass":
      return <CompassIcon className={className} />;
    case "layers":
    default:
      return <Layers3Icon className={className} />;
  }
}
