"use client";

import { SaveIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  createKbArticleInStore,
  updateKbArticleInStore,
} from "@/modules/kb/kb-store";
import {
  createKbArticleFromUiAction,
  updateKbArticleFromUiAction,
} from "@/modules/kb/ui-actions";
import type {
  KbArticleRecord,
  KbAudience,
  KbCategory,
} from "@/modules/kb/mock-kb";
import { KbSectionHeader } from "./kb-section-header";

export function KbArticleForm({
  mode,
  editArticle,
}: {
  mode: "create" | "edit";
  editArticle?: KbArticleRecord;
}) {
  const router = useRouter();
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();

  const [title, setTitle] = useState(editArticle?.title ?? "");
  const [category, setCategory] = useState<KbCategory>(
    editArticle?.category ?? "Hardware & Laptops",
  );
  const [audience, setAudience] = useState<KbAudience>(
    editArticle?.audience ?? "public_portal",
  );
  const [entityCode, setEntityCode] = useState<"GRPA" | "DB" | "ABC" | "DEF">(
    editArticle?.entityCode ??
      (tenant.isGroupMode ? "GRPA" : (tenant.companyCode ?? "DB")),
  );
  const [summary, setSummary] = useState(editArticle?.summary ?? "");
  const [stepsText, setStepsText] = useState(
    editArticle?.steps.join("\n") ?? "",
  );
  const [tagsText, setTagsText] = useState(
    editArticle?.tags.join(", ") ?? "",
  );
  const [isPinned, setIsPinned] = useState(editArticle?.isPinned ?? false);
  const [isPublished, setIsPublished] = useState(
    editArticle?.isPublished ?? true,
  );

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim() || !summary.trim()) {
      toast.error("Title and Summary are required.");
      return;
    }

    const steps = stepsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    const tags = tagsText
      .split(",")
      .map((tag) => tag.trim().toLowerCase())
      .filter(Boolean);

    const finalSteps =
      steps.length > 0
        ? steps
        : ["Review affected asset or configuration and verify network access."];

    if (mode === "edit" && editArticle) {
      const dbRes = await updateKbArticleFromUiAction({
        id: editArticle.id,
        patch: {
          title: title.trim(),
          category,
          audience,
          entityCode,
          summary: summary.trim(),
          steps: finalSteps,
          tags,
          isPinned,
          isPublished,
        },
      });
      if (!dbRes.ok) {
        toast.error("Update failed", { description: dbRes.error });
        return;
      }
      updateKbArticleInStore(editArticle.id, {
        title: title.trim(),
        category,
        audience,
        entityCode,
        summary: summary.trim(),
        steps: finalSteps,
        tags,
        isPinned,
        isPublished,
      });
      if (dbRes.persisted) router.refresh();
      toast.success(`Updated ${editArticle.code}.`);
      router.push(tenantHref(`/kb/${editArticle.id}`));
      return;
    }

    const dbRes = await createKbArticleFromUiAction({
      title: title.trim(),
      category,
      audience,
      entityCode,
      summary: summary.trim(),
      steps: finalSteps,
      tags,
      isPinned,
      isPublished,
    });
    if (!dbRes.ok) {
      toast.error("Publish failed", { description: dbRes.error });
      return;
    }

    const created = createKbArticleInStore({
      title,
      category,
      audience,
      entityCode,
      summary,
      steps: finalSteps,
      tags,
      authorName: "Alex Pratama",
      isPinned,
      isPublished,
    });
    if (dbRes.persisted) router.refresh();
    toast.success(`Published ${dbRes.persisted ? dbRes.code : created.code}.`);
    router.push(tenantHref(`/kb/${dbRes.persisted ? dbRes.id : created.id}`));
  }

  return (
    <div className="flex flex-col gap-5">
      <KbSectionHeader
        activeSection="new"
        title={
          mode === "edit" && editArticle
            ? `Edit ${editArticle.code}`
            : "Write Knowledge Base Article"
        }
        description="Document repeatable troubleshooting steps for employees or internal IT operations."
      />

      <Card>
        <CardHeader>
          <CardTitle>Article Content & Visibility</CardTitle>
          <CardDescription>
            Choose whether this guide appears in the Employee Self-Service Portal or stays internal to IT technicians.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="kb-title">Article Title *</Label>
              <Input
                id="kb-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. How to Configure Outlook Mobile & Corporate VPN"
              />
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <Label>Category</Label>
                <Select
                  value={category}
                  onValueChange={(v) => setCategory(v as KbCategory)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="Hardware & Laptops">
                        Hardware & Laptops
                      </SelectItem>
                      <SelectItem value="Network & VPN">Network & VPN</SelectItem>
                      <SelectItem value="Software & Licensing">
                        Software & Licensing
                      </SelectItem>
                      <SelectItem value="Security & Access">
                        Security & Access
                      </SelectItem>
                      <SelectItem value="Handover & handover">
                        Handover &amp; Custody
                      </SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label>Audience Scope</Label>
                <Select
                  value={audience}
                  onValueChange={(v) => setAudience(v as KbAudience)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="public_portal">
                        Portal & Staff (Public)
                      </SelectItem>
                      <SelectItem value="internal_it">
                        Internal IT Only
                      </SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label>Entity Applicability</Label>
                <Select
                  value={entityCode}
                  onValueChange={(v) =>
                    setEntityCode(v as "GRPA" | "DB" | "ABC" | "DEF")
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="GRPA">GRPA — All Companies</SelectItem>
                      <SelectItem value="DB">DB — PT Daya Buana</SelectItem>
                      <SelectItem value="ABC">ABC — PT ABC</SelectItem>
                      <SelectItem value="DEF">DEF — PT DEF</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="kb-summary">Short Summary *</Label>
              <Textarea
                id="kb-summary"
                required
                rows={2}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Brief overview shown in search results and portal suggestions..."
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="kb-steps">
                Resolution Steps (one step per line)
              </Label>
              <Textarea
                id="kb-steps"
                rows={6}
                value={stepsText}
                onChange={(e) => setStepsText(e.target.value)}
                placeholder={"1. Check physical cable or VPN profile...\n2. Verify credentials..."}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="kb-tags">Search Tags (comma-separated)</Label>
              <Input
                id="kb-tags"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="vpn, bitlocker, thinkpad, m365"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-lg border border-border px-3.5 py-2.5">
                <Label htmlFor="kb-pin" className="text-sm font-normal">
                  Pin article to top of Knowledge Base
                </Label>
                <Switch
                  id="kb-pin"
                  checked={isPinned}
                  onCheckedChange={setIsPinned}
                />
              </div>
              <div className="flex items-center justify-between rounded-lg border border-border px-3.5 py-2.5">
                <Label htmlFor="kb-pub" className="text-sm font-normal">
                  Published (immediately visible)
                </Label>
                <Switch
                  id="kb-pub"
                  checked={isPublished}
                  onCheckedChange={setIsPublished}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push(tenantHref("/kb"))}
              >
                Cancel
              </Button>
              <Button type="submit">
                <SaveIcon data-icon="inline-start" />
                {mode === "edit" ? "Save Changes" : "Publish Article"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
