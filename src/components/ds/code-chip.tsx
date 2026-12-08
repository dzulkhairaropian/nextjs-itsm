"use client";

import { useState } from "react";
import { CheckIcon, CopyIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function CodeChip({
  code,
  copyable = true,
  className,
}: {
  code: string;
  copyable?: boolean;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy(event: React.MouseEvent<HTMLButtonElement>) {
    event.stopPropagation();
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
        className,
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
