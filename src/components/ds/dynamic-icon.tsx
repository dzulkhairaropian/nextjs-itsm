import { BoxIcon } from "lucide-react";

import { ICON_REGISTRY } from "@/lib/design-system";

export function DynamicIcon({
  name,
  className = "size-3.5 shrink-0",
}: {
  name?: string | null;
  className?: string;
}) {
  const Icon = (name ? ICON_REGISTRY[name] : undefined) ?? BoxIcon;
  return <Icon className={className} aria-hidden="true" />;
}
