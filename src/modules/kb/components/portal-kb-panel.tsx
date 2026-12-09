"use client";

import { BookOpenIcon, SearchIcon, ThumbsUpIcon } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { CodeChip } from "@/components/ds/code-chip";
import { ToneBadge } from "@/components/ds/tone-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  markKbArticleHelpfulInStore,
  useKbArticles,
} from "@/modules/kb/kb-store";
import { markKbArticleHelpfulFromUiAction } from "@/modules/kb/ui-actions";
import {
  KB_CATEGORY_TONE,
  type KbArticleRecord,
} from "@/modules/kb/mock-kb";

export function PortalKbPanel({ entityCode }: { entityCode: string }) {
  const articles = useKbArticles();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<KbArticleRecord | null>(null);

  const visible = articles
    .filter(
      (a) =>
        a.isPublished &&
        a.audience === "public_portal" &&
        (a.entityCode === "GRPA" || a.entityCode === entityCode),
    )
    .filter((a) => {
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return `${a.code} ${a.title} ${a.summary} ${a.tags.join(" ")}`
        .toLowerCase()
        .includes(q);
    });

  return (
    <>
      <Card>
        <CardHeader className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <BookOpenIcon className="size-4 text-primary" />
              IT Self-Service Knowledge Base
            </CardTitle>
            <CardDescription>
              Quick troubleshooting guides before raising a Service Desk ticket.
            </CardDescription>
          </div>
          <div className="relative w-full sm:w-64">
            <SearchIcon className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search VPN, BitLocker, handover..."
              className="pl-8"
            />
          </div>
        </CardHeader>

        <CardContent>
          {visible.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No self-service articles match your search.
            </p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {visible.slice(0, 4).map((article) => (
                <button
                  key={article.id}
                  type="button"
                  onClick={() => setSelected(article)}
                  className="flex flex-col items-start gap-2 rounded-xl border border-border bg-muted/20 p-3.5 text-left transition-colors hover:border-primary/40 hover:bg-muted/40"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <CodeChip code={article.code} copyable={false} />
                    <ToneBadge
                      label={article.category}
                      icon="tag"
                      tone={KB_CATEGORY_TONE[article.category]}
                    />
                  </div>
                  <span className="font-medium text-foreground">
                    {article.title}
                  </span>
                  <span className="line-clamp-2 text-xs text-muted-foreground">
                    {article.summary}
                  </span>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        <DialogContent className="max-w-xl">
          {selected ? (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <CodeChip code={selected.code} />
                  <Badge variant="outline">{selected.category}</Badge>
                </div>
                <DialogTitle>{selected.title}</DialogTitle>
                <DialogDescription>{selected.summary}</DialogDescription>
              </DialogHeader>

              <ol className="flex max-h-80 flex-col gap-2.5 overflow-y-auto pr-1 text-sm">
                {selected.steps.map((step, idx) => (
                  <li
                    key={`${selected.id}-p-${idx + 1}`}
                    className="flex items-start gap-2.5 rounded-lg border border-border bg-muted/25 p-2.5"
                  >
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/15 font-mono text-[11px] font-semibold text-primary">
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>

              <div className="flex items-center justify-between border-t border-border pt-3">
                <span className="text-xs text-muted-foreground">
                  Updated {selected.updatedAt} · {selected.authorName}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    const dbRes = await markKbArticleHelpfulFromUiAction({
                      id: selected.id,
                    });
                    if (!dbRes.ok) {
                      toast.error(dbRes.error);
                      return;
                    }
                    markKbArticleHelpfulInStore(selected.id);
                    toast.success("Thanks! Marked article as helpful.");
                  }}
                >
                  <ThumbsUpIcon data-icon="inline-start" />
                  Helpful
                </Button>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
