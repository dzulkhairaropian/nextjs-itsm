"use client";

import {
  ArrowLeftIcon,
  CalendarIcon,
  Edit3Icon,
  EyeIcon,
  LifeBuoyIcon,
  ThumbsUpIcon,
  UserIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CodeChip } from "@/components/ds/code-chip";
import { EmptyResourceState } from "@/components/ds/empty-resource-state";
import { ToneBadge } from "@/components/ds/tone-badge";
import { useTenantHref } from "@/components/tenant-context";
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
  markKbArticleHelpfulInStore,
  updateKbArticleInStore,
  useKbArticles,
} from "@/modules/kb/kb-store";
import {
  markKbArticleHelpfulFromUiAction,
  updateKbArticleFromUiAction,
} from "@/modules/kb/ui-actions";
import {
  KB_AUDIENCE_META,
  KB_CATEGORY_TONE,
} from "@/modules/kb/mock-kb";
import { KbArticleForm } from "./kb-article-form";
import { KbSectionHeader } from "./kb-section-header";

export function KbArticleDetailView({ articleId }: { articleId: string }) {
  const router = useRouter();
  const articles = useKbArticles();
  const tenantHref = useTenantHref();
  const article = articles.find((a) => a.id === articleId);

  if (!article) {
    return (
      <EmptyResourceState
        icon="book-open"
        title="Article not found"
        id={articleId}
        storeLabel="Knowledge Base"
        backHref={tenantHref("/kb")}
        backLabel="Back to Knowledge Base"
      />
    );
  }

  const audienceMeta = KB_AUDIENCE_META[article.audience];

  return (
    <div className="flex flex-col gap-6">
      <KbSectionHeader
        activeSection="articles"
        title={article.title}
        description={article.summary}
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link href={tenantHref("/kb")}>
                <ArrowLeftIcon data-icon="inline-start" />
                Back to Articles
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link href={tenantHref(`/kb/${article.id}/edit`)}>
                <Edit3Icon data-icon="inline-start" />
                Edit Article
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link href={tenantHref("/tickets/new")}>
                <LifeBuoyIcon data-icon="inline-start" />
                Open Ticket
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-col items-stretch gap-3 border-b border-border/60 pb-4">
            <div className="flex flex-wrap items-center gap-2">
              <CodeChip code={article.code} copyable />
              <ToneBadge
                label={article.category}
                icon="tag"
                tone={KB_CATEGORY_TONE[article.category]}
              />
              <ToneBadge
                label={audienceMeta.label}
                icon={audienceMeta.icon}
                tone={audienceMeta.tone}
              />
              <Badge variant="outline">{article.entityCode}</Badge>
            </div>
            <CardTitle className="text-lg">Step-by-Step Procedure</CardTitle>
            <CardDescription>
              Follow these verified instructions in order. Escalate to L1/L2 Service Desk if any check fails.
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-4 pt-5">
            <ol className="flex flex-col gap-3">
              {article.steps.map((step, index) => (
                <li
                  key={`${article.id}-step-${index + 1}`}
                  className="flex items-start gap-3 rounded-xl border border-border bg-muted/25 p-3.5 text-sm"
                >
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/15 font-mono text-xs font-semibold text-primary">
                    {index + 1}
                  </span>
                  <span className="leading-relaxed text-foreground">{step}</span>
                </li>
              ))}
            </ol>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-foreground">
                  Did this resolve the issue?
                </span>
                <span className="text-xs text-muted-foreground">
                  {article.helpfulCount} team members found this guide helpful.
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={async () => {
                  const dbRes = await markKbArticleHelpfulFromUiAction({
                    id: article.id,
                  });
                  if (!dbRes.ok) {
                    toast.error(dbRes.error);
                    return;
                  }
                  markKbArticleHelpfulInStore(article.id);
                  if (dbRes.persisted) router.refresh();
                  toast.success("Thanks for the feedback!");
                }}
              >
                <ThumbsUpIcon data-icon="inline-start" />
                Helpful ({article.helpfulCount})
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader>
            <CardTitle className="text-base">Article Metadata</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <UserIcon className="size-3.5" />
                Author
              </span>
              <span className="font-medium">{article.authorName}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <CalendarIcon className="size-3.5" />
                Last Updated
              </span>
              <span className="font-mono text-xs">{article.updatedAt}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <EyeIcon className="size-3.5" />
                Views
              </span>
              <span className="tabular-nums">{article.views}</span>
            </div>

            <div className="flex flex-col gap-1.5 border-t border-border/60 pt-3">
              <span className="text-xs font-medium text-muted-foreground">
                Keywords
              </span>
              <div className="flex flex-wrap gap-1.5">
                {article.tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="font-mono text-xs">
                    #{tag}
                  </Badge>
                ))}
              </div>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={async () => {
                const dbRes = await updateKbArticleFromUiAction({
                  id: article.id,
                  patch: {
                    title: article.title,
                    category: article.category,
                    audience: article.audience,
                    entityCode: article.entityCode,
                    summary: article.summary,
                    steps: article.steps,
                    tags: article.tags,
                    isPinned: article.isPinned,
                    isPublished: !article.isPublished,
                  },
                });
                if (!dbRes.ok) {
                  toast.error(dbRes.error);
                  return;
                }
                updateKbArticleInStore(article.id, {
                  isPublished: !article.isPublished,
                });
                if (dbRes.persisted) router.refresh();
                toast.success(
                  article.isPublished
                    ? "Moved article to Draft."
                    : "Published article.",
                );
              }}
            >
              {article.isPublished ? "Unpublish to Draft" : "Publish Now"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function KbEditRouteShell({ articleId }: { articleId: string }) {
  const articles = useKbArticles();
  const tenantHref = useTenantHref();
  const article = articles.find((a) => a.id === articleId);

  if (!article) {
    return (
      <EmptyResourceState
        icon="book-open"
        title="Article not found"
        id={articleId}
        storeLabel="Knowledge Base"
        backHref={tenantHref("/kb")}
        backLabel="Back to Knowledge Base"
      />
    );
  }

  return <KbArticleForm mode="edit" editArticle={article} />;
}
