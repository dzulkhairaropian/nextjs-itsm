import { Badge } from "@/components/ui/badge";
import {
  getTenantEntity,
  GROUP_ENTITY,
  isGroupScopeCode,
  type StatusTone,
  TONE_CLASS_MAP,
} from "@/lib/design-system";
import { cn } from "@/lib/utils";
import { DynamicIcon } from "./dynamic-icon";

export function ToneBadge({
  label,
  tone = "stone",
  icon,
  className,
}: {
  label: string;
  tone?: StatusTone;
  icon?: string | null;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      className={cn("gap-1.5 font-medium whitespace-nowrap", TONE_CLASS_MAP[tone], className)}
    >
      {icon ? <DynamicIcon name={icon} className="size-3 shrink-0" /> : null}
      <span>{label}</span>
    </Badge>
  );
}

export function EntityBadge({
  companyCode,
  showName = false,
  className,
}: {
  companyCode: string;
  showName?: boolean;
  className?: string;
}) {
  if (isGroupScopeCode(companyCode)) {
    return (
      <ToneBadge
        label={showName ? GROUP_ENTITY.name : GROUP_ENTITY.code}
        tone={GROUP_ENTITY.tone}
        icon={GROUP_ENTITY.icon}
        className={className}
      />
    );
  }

  const entity = getTenantEntity(companyCode);
  return (
    <ToneBadge
      label={showName ? `${entity.name} (${entity.code})` : entity.code}
      tone={entity.tone}
      icon={entity.icon}
      className={className}
    />
  );
}
