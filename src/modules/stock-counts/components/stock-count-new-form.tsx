"use client";

import { ClipboardCheckIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
import { Badge } from "@/components/ui/badge";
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
import { Textarea } from "@/components/ui/textarea";
import { useConsumables } from "@/modules/consumables/consumable-store";
import { useAssets } from "@/modules/itam/asset-store";
import type {
  StockCountItemRecord,
  StockCountScopeType,
} from "@/modules/stock-counts/mock-stock-counts";
import { createStockCountSessionInStore } from "@/modules/stock-counts/stock-count-store";
import { createStockCountFromUiAction } from "@/modules/stock-counts/ui-actions";
import { StockCountSectionHeader } from "./stock-count-section-header";

export function StockCountNewForm() {
  const router = useRouter();
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();

  const assets = useAssets();
  const consumables = useConsumables();

  const defaultCompany = tenant.companyCode ?? "DB";
  const [entityCode, setEntityCode] = useState<"DB" | "ABC" | "DEF">(
    defaultCompany,
  );
  const [locationName, setLocationName] = useState("ALL");
  const [scopeType, setScopeType] = useState<StockCountScopeType>("mixed");
  const [title, setTitle] = useState(
    `Physical QR Audit (${defaultCompany})`,
  );
  const [notes, setNotes] = useState(
    "Routine physical verification of shelf units against ITSM ledger.",
  );

  const availableLocations = useMemo(() => {
    const locs = new Set<string>();
    for (const a of assets) {
      if (a.entityCode === entityCode) locs.add(a.locationName);
    }
    for (const c of consumables) {
      if (c.entityCode === entityCode) locs.add(c.locationName);
    }
    return Array.from(locs).sort();
  }, [assets, consumables, entityCode]);

  const snapshotItems: StockCountItemRecord[] = useMemo(() => {
    const list: StockCountItemRecord[] = [];
    if (scopeType === "assets" || scopeType === "mixed") {
      assets
        .filter(
          (a) =>
            a.entityCode === entityCode &&
            (locationName === "ALL" || a.locationName === locationName) &&
            !a.status.isTerminal,
        )
        .forEach((a) => {
          list.push({
            id: `snap-a-${a.id}`,
            itemType: "asset",
            code: a.assetTag,
            secondaryCode: a.serialNumber,
            name: `${a.productName} (${a.deviceName})`,
            locationName: a.locationName,
            expectedQty: 1,
            countedQty: 0,
            scannedAt: null,
            verifiedBy: null,
            notes: null,
          });
        });
    }

    if (scopeType === "consumables" || scopeType === "mixed") {
      consumables
        .filter(
          (c) =>
            c.entityCode === entityCode &&
            (locationName === "ALL" || c.locationName === locationName),
        )
        .forEach((c) => {
          list.push({
            id: `snap-c-${c.id}`,
            itemType: "consumable",
            code: c.sku,
            secondaryCode: c.itemCode,
            name: `${c.name} (${c.unit})`,
            locationName: c.locationName,
            expectedQty: c.qtyAvailable,
            countedQty: 0,
            scannedAt: null,
            verifiedBy: null,
            notes: null,
          });
        });
    }
    return list;
  }, [assets, consumables, entityCode, locationName, scopeType]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!title.trim()) {
      toast.error("Session title is required.");
      return;
    }
    if (snapshotItems.length === 0) {
      toast.error("No matching assets or consumables found for this scope.");
      return;
    }

    const resolvedLoc =
      locationName === "ALL" ? `${entityCode} — All Locations` : locationName;
    const dbRes = await createStockCountFromUiAction({
      title: title.trim(),
      entityCode,
      locationName: resolvedLoc,
      scopeType,
      notes,
      items: snapshotItems.map((i) => ({
        itemType: i.itemType,
        code: i.code,
        secondaryCode: i.secondaryCode,
        name: i.name,
        locationName: i.locationName,
        expectedQty: i.expectedQty,
      })),
    });
    if (!dbRes.ok) {
      toast.error("Failed to create opname session", { description: dbRes.error });
      return;
    }

    const created = createStockCountSessionInStore({
      title,
      entityCode,
      locationName: resolvedLoc,
      scopeType,
      auditorName: "Alex Pratama",
      notes,
      items: snapshotItems,
    });
    if (dbRes.persisted) router.refresh();
    toast.success(
      `Started ${dbRes.persisted ? dbRes.countNumber : created.countNumber} with ${snapshotItems.length} snapshot items.`,
    );
    router.push(tenantHref(`/stock-counts/${dbRes.persisted ? dbRes.id : created.id}`));
  }

  return (
    <div className="flex flex-col gap-5">
      <StockCountSectionHeader
        activeSection="new"
        title="Start Physical Stock Opname"
        description="Snapshot active IT Assets and Consumables at an entity or location to begin barcode verification."
      />

      <Card>
        <CardHeader>
          <CardTitle>Audit Scope & Snapshot Configuration</CardTitle>
          <CardDescription>
            Ledger quantities are snapshotted at creation time so physical discrepancies can be measured cleanly.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="opn-title">Audit Session Title *</Label>
              <Input
                id="opn-title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <Label>Entity</Label>
                <Select
                  value={entityCode}
                  onValueChange={(v) => {
                    setEntityCode(v as "DB" | "ABC" | "DEF");
                    setLocationName("ALL");
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="DB">DB — PT Daya Buana</SelectItem>
                      <SelectItem value="ABC">ABC — PT ABC</SelectItem>
                      <SelectItem value="DEF">DEF — PT DEF</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label>Location Scope</Label>
                <Select value={locationName} onValueChange={setLocationName}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="ALL">All Entity Locations</SelectItem>
                      {availableLocations.map((loc) => (
                        <SelectItem key={loc} value={loc}>
                          {loc}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label>Inventory Scope</Label>
                <Select
                  value={scopeType}
                  onValueChange={(v) => setScopeType(v as StockCountScopeType)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="mixed">
                        Mixed (Assets + Consumables)
                      </SelectItem>
                      <SelectItem value="assets">IT Assets Only</SelectItem>
                      <SelectItem value="consumables">
                        Consumables Only
                      </SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="opn-notes">Audit Notes</Label>
              <Textarea
                id="opn-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/35 p-4">
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-foreground">
                  Snapshot Preview
                </span>
                <span className="text-xs text-muted-foreground">
                  Ready to include matching active items in this audit checklist.
                </span>
              </div>
              <Badge variant="secondary" className="text-sm tabular-nums">
                {snapshotItems.length} items will be snapshotted
              </Badge>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push(tenantHref("/stock-counts"))}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={snapshotItems.length === 0}>
                <ClipboardCheckIcon data-icon="inline-start" />
                Create &amp; Start Scanning
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
