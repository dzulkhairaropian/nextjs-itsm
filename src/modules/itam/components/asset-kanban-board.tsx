"use client";

import { useMemo } from "react";
import {
  AlertOctagonIcon,
  CheckCircle2Icon,
  UserCheckIcon,
  WrenchIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { CardContent } from "@/components/ui/card";
import {
  type AssetRecord,
  getPreviousAssetHolder,
} from "@/modules/itam/mock-assets";

export function AssetKanbanBoard({
  assets,
  onInspect,
}: {
  assets: AssetRecord[];
  onInspect: (assetId: string) => void;
}) {
  const boardColumns = useMemo(
    () => [
      {
        key: "RTD",
        title: "Ready to Deploy",
        tint: "bg-(--pastel-mint)",
        icon: CheckCircle2Icon,
        items: assets.filter((a) => a.status.code === "RTD"),
      },
      {
        key: "DEPLOYED",
        title: "Deployed",
        tint: "bg-(--pastel-lavender)",
        icon: UserCheckIcon,
        items: assets.filter((a) => a.status.code === "DEPLOYED"),
      },
      {
        key: "REPAIR",
        title: "In Repair",
        tint: "bg-(--pastel-peach)",
        icon: WrenchIcon,
        items: assets.filter((a) => a.status.code === "REPAIR"),
      },
      {
        key: "ATTENTION",
        title: "Broken & Retired",
        tint: "bg-(--pastel-blush)",
        icon: AlertOctagonIcon,
        items: assets.filter(
          (a) => a.status.code === "BROKEN" || a.status.code === "DISPOSED",
        ),
      },
    ],
    [assets],
  );

  return (
    <CardContent className="pt-2">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {boardColumns.map((col) => {
          const ColIcon = col.icon;
          return (
            <div
              key={col.key}
              className={`flex min-w-0 flex-col gap-3 rounded-xl border border-border p-3 ${col.tint}`}
            >
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <ColIcon className="size-4 text-foreground" />
                  <span className="text-xs font-semibold text-foreground">
                    {col.title}
                  </span>
                </div>
                <Badge variant="secondary" className="font-mono tabular-nums">
                  {col.items.length}
                </Badge>
              </div>

              <div className="flex flex-col gap-2.5">
                {col.items.length ? (
                  col.items.map((item) => {
                    const prevHolder = getPreviousAssetHolder(item);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onInspect(item.id)}
                        className="flex w-full flex-col gap-2 rounded-lg border border-border bg-card p-3 text-left transition-colors hover:bg-secondary/60"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-mono text-xs font-semibold text-primary tabular-nums">
                            {item.assetTag}
                          </span>
                          <Badge
                            variant="outline"
                            className="font-mono text-[11px]"
                          >
                            {item.entityCode}
                          </Badge>
                        </div>

                        <div className="flex flex-col gap-0.5">
                          <span className="truncate text-xs font-medium text-foreground">
                            {item.brand} {item.productName}
                          </span>
                          <span className="truncate font-mono text-[11px] text-muted-foreground tabular-nums">
                            {item.deviceName}
                          </span>
                          {prevHolder ? (
                            <span className="truncate text-[11px] font-medium text-primary">
                              Prev: {prevHolder.name}
                            </span>
                          ) : null}
                          {item.notes ? (
                            <span className="truncate text-[11px] text-muted-foreground">
                              Note: {item.notes}
                            </span>
                          ) : null}
                        </div>

                        <div className="flex items-center justify-between gap-2 border-t border-border pt-2 text-xs text-muted-foreground">
                          <span className="truncate">
                            {item.assignedUser ?? item.locationName}
                          </span>
                          {item.linkedTickets.length > 0 ? (
                            <Badge
                              variant="secondary"
                              className="font-mono text-[11px]"
                            >
                              {item.linkedTickets.length} ticket
                            </Badge>
                          ) : null}
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="rounded-lg border border-dashed border-border bg-card/60 px-3 py-6 text-center text-xs text-muted-foreground">
                    No assets in this stage
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </CardContent>
  );
}
