"use client";

import { useState } from "react";
import { ChevronDownIcon } from "lucide-react";

import { DynamicIcon } from "@/components/ds/dynamic-icon";
import { ToneBadge } from "@/components/ds/tone-badge";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  ICON_REGISTRY,
  type StatusTone,
  TONE_CLASS_MAP,
} from "@/lib/design-system";
import { cn } from "@/lib/utils";

const PICKER_ICONS = Object.keys(ICON_REGISTRY);
const PICKER_TONES = Object.keys(TONE_CLASS_MAP) as StatusTone[];

export function IconPicker({
  icon,
  tone,
  onChange,
  previewLabel = "Preview",
}: {
  icon: string;
  tone: StatusTone;
  onChange: (next: { icon: string; tone: StatusTone }) => void;
  previewLabel?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="h-9 w-full justify-between gap-2 px-2.5"
        >
          <ToneBadge label={previewLabel} icon={icon} tone={tone} />
          <ChevronDownIcon className="size-3.5 text-muted-foreground" />
        </Button>
      </PopoverTrigger>

      <PopoverContent align="start" className="w-72 space-y-3 p-3">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-foreground">Semantic Tone</p>
          <div className="flex flex-wrap gap-1.5">
            {PICKER_TONES.map((toneKey) => (
              <button
                key={toneKey}
                type="button"
                aria-label={`Select tone ${toneKey}`}
                onClick={() => onChange({ icon, tone: toneKey })}
                className={cn(
                  "flex h-6 min-w-10 items-center justify-center rounded-md border px-2 text-[11px] font-medium capitalize transition-colors",
                  TONE_CLASS_MAP[toneKey],
                  tone === toneKey && "ring-1 ring-foreground ring-offset-1",
                )}
              >
                {toneKey}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <p className="text-xs font-medium text-foreground">Lucide Icon</p>
          <div className="grid max-h-44 grid-cols-7 gap-1 overflow-y-auto pr-0.5">
            {PICKER_ICONS.map((iconName) => (
              <button
                key={iconName}
                type="button"
                title={iconName}
                onClick={() => {
                  onChange({ icon: iconName, tone });
                  setOpen(false);
                }}
                className={cn(
                  "flex size-8 items-center justify-center rounded-md border transition-colors",
                  icon === iconName
                    ? "border-foreground bg-muted text-foreground"
                    : "border-transparent text-muted-foreground hover:border-border hover:bg-muted/50 hover:text-foreground",
                )}
              >
                <DynamicIcon name={iconName} className="size-4" />
              </button>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
