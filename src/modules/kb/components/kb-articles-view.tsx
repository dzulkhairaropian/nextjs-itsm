"use client";

import {
  BookOpenIcon,
  EyeIcon,
  GlobeIcon,
  LockIcon,
  PinIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
  ThumbsUpIcon,
  Trash2Icon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { parseAsString, useQueryState } from "nuqs";
import { useState } from "react";
import { toast } from "sonner";
import { CodeChip } from "@/components/ds/code-chip";
import { ExportMenuButton } from "@/components/ds/export-menu-button";
import { KpiMetricCard } from "@/components/ds/module-section-header";
import { ToneBadge } from "@/components/ds/tone-badge";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  downloadFormulaSafeCsv,
  downloadFormulaSafeXlsx,
} from "@/lib/export-tabular";
import {
  deleteKbArticleInStore,
  markKbArticleHelpfulInStore,
  resetKbStore,
  useKbArticles,
} from "@/modules/kb/kb-store";
import {
  deleteKbArticleFromUiAction,
  markKbArticleHelpfulFromUiAction,
} from "@/modules/kb/ui-actions";
import {
  KB_AUDIENCE_META,
  KB_CATEGORY_TONE,
  type KbArticleRecord,
} from "@/modules/kb/mock-kb";
import { KbSectionHeader } from "./kb-section-header";

export function KbArticlesView() {
  const router = useRouter();
  const articles = useKbArticles();
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();

  const [search, setSearch] = useQueryState("q", parseAsString.withDefault(""));
  const [categoryFilter, setCategoryFilter] = useQueryState(
    "category",
    parseAsString.withDefault("all"),
  );
  const [audienceFilter, setAudienceFilter] = useQueryState(
    "audience",
    parseAsString.withDefault("all"),
  );
  const [deleteTarget, setDeleteTarget] = useState<KbArticleRecord | null>(
    null,
  );

  const normalizedQ = search.trim().toLowerCase();
  const filtered = articles
    .filter((a) => {
      if (
        !tenant.isGroupMode &&
        a.entityCode !== "GRPA" &&
        a.entityCode !== (tenant.companyCode ?? "DB")
      ) {
        return false;
      }
      if (categoryFilter !== "all" && a.category !== categoryFilter) {
        return false;
      }
      if (audienceFilter !== "all" && a.audience !== audienceFilter) {
        return false;
      }
      if (!normalizedQ) return true;
      return `${a.code} ${a.title} ${a.summary} ${a.tags.join(" ")} ${a.category}`
        .toLowerCase()
        .includes(normalizedQ);
    })
    .sort((a, b) => Number(b.isPinned) - Number(a.isPinned));

  const portalCount = articles.filter(
    (a) => a.audience === "public_portal" && a.isPublished,
  ).length;
  const internalCount = articles.filter(
    (a) => a.audience === "internal_it",
  ).length;
  const totalHelpful = articles.reduce((sum, a) => sum + a.helpfulCount, 0);

  function buildExportRows(rows: KbArticleRecord[]) {
    return rows.map((a) => [
      a.code,
      a.title,
      a.category,
      KB_AUDIENCE_META[a.audience].label,
      a.entityCode,
      a.helpfulCount,
      a.views,
      a.updatedAt,
      a.authorName,
      a.isPublished ? "Published" : "Draft",
    ]);
  }

  function handleExportCsv() {
    downloadFormulaSafeCsv(
      `kb-articles-${tenant.scopeCode.toLowerCase()}.csv`,
      [
        "Code",
        "Title",
        "Category",
        "Audience",
        "Entity",
        "Helpful Votes",
        "Views",
        "Updated",
        "Author",
        "Status",
      ],
      buildExportRows(filtered),
    );
    toast.success("Exported Knowledge Base articles to CSV.");
  }

  async function handleExportXlsx() {
    await downloadFormulaSafeXlsx(
      `kb-articles-${tenant.scopeCode.toLowerCase()}.xlsx`,
      {
        sheetName: "Knowledge Base",
        columns: [
          { header: "Code", width: 14, isTextCode: true },
          { header: "Title", width: 46 },
          { header: "Category", width: 22 },
          { header: "Audience", width: 18 },
          { header: "Entity", width: 10, isTextCode: true },
          { header: "Helpful", width: 10, numFmt: "#,##0" },
          { header: "Views", width: 10, numFmt: "#,##0" },
          { header: "Updated", width: 14, isTextCode: true },
          { header: "Author", width: 18 },
          { header: "Status", width: 12 },
        ],
        rows: buildExportRows(filtered),
      },
    );
    toast.success("Exported Knowledge Base articles to Excel (.xlsx).");
  }

  return (
    <div className="flex flex-col gap-5">
      <KbSectionHeader
        activeSection="articles"
        title="Knowledge Base & IT Runbooks"
        description="Published self-service troubleshooting guides for employees and internal SOP checklists for IT support."
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                resetKbStore();
                toast.success("Knowledge Base reset to baseline demo articles.");
              }}
            >
              <RotateCcwIcon data-icon="inline-start" />
              Reset Demo Data
            </Button>
            <ExportMenuButton
              onExportCsv={handleExportCsv}
              onExportXlsx={handleExportXlsx}
              disabled={filtered.length === 0}
            />
            <Button asChild size="sm">
              <Link href={tenantHref("/kb/new")}>
                <PlusIcon data-icon="inline-start" />
                New Article
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiMetricCard
          label="Total Articles"
          value={articles.length}
          hint="ITAM, VPN, Security & Handover"
          tone="lavender"
          icon={<BookOpenIcon className="size-4" />}
        />
        <KpiMetricCard
          label="Portal Self-Service"
          value={portalCount}
          hint="Visible in Employee Portal"
          tone="mint"
          icon={<GlobeIcon className="size-4" />}
        />
        <KpiMetricCard
          label="Internal IT SOPs"
          value={internalCount}
          hint="Technician runbooks only"
          tone="peach"
          icon={<LockIcon className="size-4" />}
        />
        <KpiMetricCard
          label="Helpful Votes"
          value={totalHelpful}
          hint="Self-resolved user feedback"
          tone="blush"
          icon={<ThumbsUpIcon className="size-4" />}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 shadow-2xs">
        <div className="relative min-w-56 flex-1">
          <SearchIcon className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => void setSearch(e.target.value || null)}
            placeholder="Search KB code, title, tag (e.g. vpn, bitlocker, bast)..."
            className="pl-8"
          />
        </div>

        <Select
          value={categoryFilter}
          onValueChange={(v) => void setCategoryFilter(v === "all" ? null : v)}
        >
          <SelectTrigger className="w-52">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="Hardware & Laptops">Hardware & Laptops</SelectItem>
              <SelectItem value="Network & VPN">Network & VPN</SelectItem>
              <SelectItem value="Software & Licensing">Software & Licensing</SelectItem>
              <SelectItem value="Security & Access">Security & Access</SelectItem>
              <SelectItem value="Handover & BAST">Handover &amp; Custody</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>

        <Select
          value={audienceFilter}
          onValueChange={(v) => void setAudienceFilter(v === "all" ? null : v)}
        >
          <SelectTrigger className="w-44">
            <SelectValue placeholder="All Audiences" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="all">All Audiences</SelectItem>
              <SelectItem value="public_portal">Portal & Staff</SelectItem>
              <SelectItem value="internal_it">Internal IT Only</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <Card className="p-8 text-center">
          <div className="mx-auto flex max-w-md flex-col items-center gap-3">
            <BookOpenIcon className="size-8 text-muted-foreground" />
            <div className="text-base font-medium">No matching articles</div>
            <p className="text-sm text-muted-foreground">
              Try clearing your search or publish a new Knowledge Base guide.
            </p>
            <Button asChild size="sm">
              <Link href={tenantHref("/kb/new")}>
                <PlusIcon data-icon="inline-start" />
                Write Article
              </Link>
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((article) => {
            const audienceMeta = KB_AUDIENCE_META[article.audience];
            return (
              <Card
                key={article.id}
                className="flex flex-col justify-between transition-colors hover:border-primary/40"
              >
                <CardHeader className="flex flex-col items-stretch gap-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CodeChip code={article.code} />
                    <div className="flex items-center gap-1.5">
                      {article.isPinned ? (
                        <Badge variant="secondary" className="gap-1">
                          <PinIcon className="size-3" />
                          Pinned
                        </Badge>
                      ) : null}
                      <ToneBadge
                        label={audienceMeta.label}
                        icon={audienceMeta.icon}
                        tone={audienceMeta.tone}
                      />
                    </div>
                  </div>
                  <CardTitle className="line-clamp-2 text-base leading-snug">
                    <Link
                      href={tenantHref(`/kb/${article.id}`)}
                      className="hover:underline"
                    >
                      {article.title}
                    </Link>
                  </CardTitle>
                  <CardDescription className="line-clamp-3 text-xs">
                    {article.summary}
                  </CardDescription>
                </CardHeader>

                <CardContent className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <ToneBadge
                      label={article.category}
                      icon="tag"
                      tone={KB_CATEGORY_TONE[article.category]}
                    />
                    <Badge variant="outline">{article.entityCode}</Badge>
                    {!article.isPublished ? (
                      <Badge variant="destructive">Draft</Badge>
                    ) : null}
                  </div>
                </CardContent>

                <CardFooter className="flex items-center justify-between border-t border-border/60 pt-3">
                  <div className="flex items-center gap-3 text-xs text-muted-foreground tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <EyeIcon className="size-3.5" />
                      {article.views}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      className="h-6 gap-1 px-1.5 text-xs"
                      onClick={async () => {
                        const dbRes = await markKbArticleHelpfulFromUiAction({
                          id: article.id,
                        });
                        if (!dbRes.ok) {
                          toast.error(dbRes.error);
                          return;
                        }
                        markKbArticleHelpfulInStore(article.id);
                        toast.success("Marked helpful.");
                      }}
                    >
                      <ThumbsUpIcon className="size-3" />
                      {article.helpfulCount}
                    </Button>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button asChild variant="outline" size="xs">
                      <Link href={tenantHref(`/kb/${article.id}`)}>Read</Link>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Delete ${article.code}`}
                      onClick={() => setDeleteTarget(article)}
                    >
                      <Trash2Icon className="size-3.5 text-destructive" />
                    </Button>
                  </div>
                </CardFooter>
              </Card>
            );
          })}
        </div>
      )}

      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Knowledge Base Article?</AlertDialogTitle>
            <AlertDialogDescription>
              Remove <strong>{deleteTarget?.code}</strong> —{" "}
              {deleteTarget?.title}?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (deleteTarget) {
                  const dbRes = await deleteKbArticleFromUiAction({
                    id: deleteTarget.id,
                  });
                  if (!dbRes.ok) {
                    toast.error(dbRes.error);
                    return;
                  }
                  deleteKbArticleInStore(deleteTarget.id);
                  toast.success(`Deleted ${deleteTarget.code}.`);
                  setDeleteTarget(null);
                  if (dbRes.persisted) router.refresh();
                }
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
