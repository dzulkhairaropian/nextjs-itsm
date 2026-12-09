"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SearchIcon } from "lucide-react";

import { DynamicIcon } from "@/components/ds/dynamic-icon";
import { useTenantHref, useTenantScope } from "@/components/tenant-context";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { GROUP_ENTITY, TENANT_ENTITIES } from "@/lib/design-system";
import { useBastDocuments } from "@/modules/bast/bast-store";
import { useComponents } from "@/modules/components/component-store";
import { useConsumables } from "@/modules/consumables/consumable-store";
import { useAssets } from "@/modules/itam/asset-store";
import { useTickets } from "@/modules/itsm/ticket-store";
import { useKbArticles } from "@/modules/kb/kb-store";
import { useLicenses } from "@/modules/licenses/license-store";
import { useStockCounts } from "@/modules/stock-counts/stock-count-store";

export function CommandSearch() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const tenant = useTenantScope();
  const tenantHref = useTenantHref();

  const assets = useAssets();
  const consumables = useConsumables();
  const components = useComponents();
  const licenses = useLicenses();
  const basts = useBastDocuments();
  const tickets = useTickets();
  const kbArticles = useKbArticles();
  const stockCounts = useStockCounts();

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function navigate(href: string) {
    setOpen(false);
    router.push(href);
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
        className="hidden h-8 w-56 justify-between gap-2 border-border bg-muted/40 px-2.5 text-xs text-muted-foreground hover:bg-muted md:inline-flex lg:w-72"
      >
        <span className="flex items-center gap-2 truncate">
          <SearchIcon className="size-3.5 shrink-0" />
          <span className="truncate">Search assets, SKUs, companies...</span>
        </span>
        <kbd className="rounded border border-border bg-background px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
          Ctrl K
        </kbd>
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Global search"
        onClick={() => setOpen(true)}
        className="md:hidden"
      >
        <SearchIcon className="size-4" />
      </Button>

      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Global ITSM & ITAM Search"
        description="Search assets, consumables, licenses, modules, or switch workspace scope"
      >
        <CommandInput placeholder="Search asset tag, serial, SKU, license, or module..." />
        <CommandList>
          <CommandEmpty>No matching records or modules found.</CommandEmpty>

          <CommandGroup heading="IT Assets">
            {assets.slice(0, 6).map((asset) => (
              <CommandItem
                key={asset.id}
                value={`${asset.assetTag} ${asset.deviceName} ${asset.serialNumber} ${asset.brand} ${asset.productName} ${asset.entityCode}`}
                onSelect={() =>
                  navigate(`/c/${asset.entityCode}/assets/${asset.id}`)
                }
              >
                <DynamicIcon name="laptop" className="size-4 text-muted-foreground" />
                <span className="font-mono text-xs font-medium">
                  {asset.assetTag}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {asset.brand} {asset.productName} · {asset.entityCode}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Consumables, Components & Licenses">
            {consumables.slice(0, 3).map((item) => (
              <CommandItem
                key={item.id}
                value={`${item.sku} ${item.name} ${item.entityCode}`}
                onSelect={() =>
                  navigate(`/c/${item.entityCode}/consumables/${item.id}`)
                }
              >
                <DynamicIcon name="package" className="size-4 text-muted-foreground" />
                <span className="font-mono text-xs font-medium">{item.sku}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {item.name} ({item.qtyAvailable} {item.unit})
                </span>
              </CommandItem>
            ))}
            {components.slice(0, 2).map((cmp) => (
              <CommandItem
                key={cmp.id}
                value={`${cmp.partCode} ${cmp.name} ${cmp.entityCode}`}
                onSelect={() =>
                  navigate(`/c/${cmp.entityCode}/components/${cmp.id}`)
                }
              >
                <DynamicIcon name="cpu" className="size-4 text-muted-foreground" />
                <span className="font-mono text-xs font-medium">
                  {cmp.partCode}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {cmp.name}
                </span>
              </CommandItem>
            ))}
            {licenses.slice(0, 2).map((lic) => (
              <CommandItem
                key={lic.id}
                value={`${lic.licenseCode} ${lic.name} ${lic.entityCode}`}
                onSelect={() =>
                  navigate(`/c/${lic.entityCode}/licenses/${lic.id}`)
                }
              >
                <DynamicIcon name="key-round" className="size-4 text-muted-foreground" />
                <span className="font-mono text-xs font-medium">
                  {lic.licenseCode}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {lic.name} ({lic.totalSeats} seats)
                </span>
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Handover Notes">
            {basts.slice(0, 5).map((doc) => (
              <CommandItem
                key={doc.id}
                value={`${doc.bastNumber} ${doc.receivedByName} ${doc.entityCode} ${doc.status.label}`}
                onSelect={() => navigate(tenantHref(`/bast/${doc.id}`))}
              >
                <DynamicIcon name="file-edit" className="size-4 text-muted-foreground" />
                <span className="font-mono text-xs font-medium">
                  {doc.bastNumber}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {doc.receivedByName} · {doc.status.label}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Service Tickets">
            {tickets.slice(0, 5).map((t) => (
              <CommandItem
                key={t.id}
                value={`${t.ticketCode} ${t.subject} ${t.requesterName} ${t.entityCode} ${t.status.label}`}
                onSelect={() => navigate(tenantHref(`/tickets/${t.id}`))}
              >
                <DynamicIcon name="life-buoy" className="size-4 text-muted-foreground" />
                <span className="font-mono text-xs font-medium">
                  {t.ticketCode}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {t.subject} · {t.status.label}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading={`Modules (${tenant.scopeCode})`}>
            <CommandItem onSelect={() => navigate(tenantHref("/tickets"))}>
              <DynamicIcon name="life-buoy" className="size-4 text-muted-foreground" />
              <span>Service Desk Tickets</span>
            </CommandItem>
            <CommandItem onSelect={() => navigate(tenantHref("/kb"))}>
              <DynamicIcon name="book-open" className="size-4 text-muted-foreground" />
              <span>Knowledge Base</span>
            </CommandItem>
            <CommandItem onSelect={() => navigate(tenantHref("/stock-counts"))}>
              <DynamicIcon name="clipboard-check" className="size-4 text-muted-foreground" />
              <span>Stock Opname &amp; QR Audits</span>
            </CommandItem>
            <CommandItem onSelect={() => navigate(tenantHref("/bast"))}>
              <DynamicIcon name="file-edit" className="size-4 text-muted-foreground" />
              <span>Handover Notes</span>
            </CommandItem>
            <CommandItem onSelect={() => navigate(tenantHref("/assets"))}>
              <DynamicIcon name="laptop" className="size-4 text-muted-foreground" />
              <span>IT Assets Registry</span>
            </CommandItem>
            <CommandItem
              onSelect={() => navigate(tenantHref("/assets/replacements"))}
            >
              <DynamicIcon name="refresh-cw" className="size-4 text-muted-foreground" />
              <span>Replacements Planner</span>
            </CommandItem>
            <CommandItem onSelect={() => navigate(tenantHref("/consumables"))}>
              <DynamicIcon name="package" className="size-4 text-muted-foreground" />
              <span>Consumables Stock</span>
            </CommandItem>
            <CommandItem onSelect={() => navigate(tenantHref("/components"))}>
              <DynamicIcon name="cpu" className="size-4 text-muted-foreground" />
              <span>Hardware Components</span>
            </CommandItem>
            <CommandItem onSelect={() => navigate(tenantHref("/licenses"))}>
              <DynamicIcon name="key-round" className="size-4 text-muted-foreground" />
              <span>Licenses &amp; Seats</span>
            </CommandItem>
            <CommandItem onSelect={() => navigate(tenantHref("/dashboard/finance"))}>
              <DynamicIcon name="landmark" className="size-4 text-muted-foreground" />
              <span>Financial &amp; Book Value Dashboard</span>
            </CommandItem>
            <CommandItem onSelect={() => navigate(tenantHref("/requests"))}>
              <DynamicIcon name="clipboard-list" className="size-4 text-muted-foreground" />
              <span>Asset &amp; Consumable Requests</span>
            </CommandItem>
            <CommandItem onSelect={() => navigate(tenantHref("/kits"))}>
              <DynamicIcon name="boxes" className="size-4 text-muted-foreground" />
              <span>Onboarding Asset Kits</span>
            </CommandItem>
            <CommandItem onSelect={() => navigate(tenantHref("/calendar"))}>
              <DynamicIcon name="calendar-clock" className="size-4 text-muted-foreground" />
              <span>Operations &amp; Renewal Calendar</span>
            </CommandItem>
            <CommandItem onSelect={() => navigate(tenantHref("/import"))}>
              <DynamicIcon name="file-spreadsheet" className="size-4 text-muted-foreground" />
              <span>Bulk CSV / Excel Import</span>
            </CommandItem>
            <CommandItem onSelect={() => navigate(tenantHref("/master/rules"))}>
              <DynamicIcon
                name="sliders-horizontal"
                className="size-4 text-muted-foreground"
              />
              <span>Statuses, Numbering &amp; Rules</span>
            </CommandItem>
            <CommandItem onSelect={() => navigate(tenantHref("/master/iam"))}>
              <DynamicIcon
                name="shield-check"
                className="size-4 text-muted-foreground"
              />
              <span>IAM &amp; RBAC Matrix</span>
            </CommandItem>
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Knowledge Base & Stock Opname">
            {kbArticles.slice(0, 4).map((kb) => (
              <CommandItem
                key={kb.id}
                value={`${kb.code} ${kb.title} ${kb.category} ${kb.tags.join(" ")}`}
                onSelect={() => navigate(tenantHref(`/kb/${kb.id}`))}
              >
                <DynamicIcon name="book-open" className="size-4 text-muted-foreground" />
                <span className="font-mono text-xs font-medium">{kb.code}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {kb.title}
                </span>
              </CommandItem>
            ))}
            {stockCounts.slice(0, 3).map((opn) => (
              <CommandItem
                key={opn.id}
                value={`${opn.countNumber} ${opn.title} ${opn.locationName}`}
                onSelect={() => navigate(tenantHref(`/stock-counts/${opn.id}`))}
              >
                <DynamicIcon name="clipboard-check" className="size-4 text-muted-foreground" />
                <span className="font-mono text-xs font-medium">{opn.countNumber}</span>
                <span className="truncate text-xs text-muted-foreground">
                  {opn.title}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Switch Workspace Scope">
            <CommandItem onSelect={() => navigate("/g/dashboard")}>
              <DynamicIcon name={GROUP_ENTITY.icon} className="size-4 text-muted-foreground" />
              <span>{GROUP_ENTITY.name}</span>
              <span className="ml-auto font-mono text-xs text-muted-foreground">
                /g/dashboard
              </span>
            </CommandItem>
            {TENANT_ENTITIES.map((entity) => (
              <CommandItem
                key={entity.code}
                onSelect={() => navigate(`/c/${entity.code}/dashboard`)}
              >
                <DynamicIcon
                  name={entity.icon}
                  className="size-4 text-muted-foreground"
                />
                <span>{entity.name}</span>
                <span className="ml-auto font-mono text-xs text-muted-foreground">
                  /c/{entity.code}
                </span>
              </CommandItem>
            ))}
            <CommandItem onSelect={() => navigate("/portal")}>
              <DynamicIcon name="user-check" className="size-4 text-muted-foreground" />
              <span>Employee Portal Preview</span>
              <span className="ml-auto font-mono text-xs text-muted-foreground">
                /portal
              </span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
