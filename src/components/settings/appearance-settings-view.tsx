"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
  ArrowLeftIcon,
  CheckIcon,
  MonitorIcon,
  MoonIcon,
  PaletteIcon,
  RotateCcwIcon,
  SaveIcon,
  SparklesIcon,
  SunIcon,
  TypeIcon,
} from "lucide-react";
import { toast } from "sonner";

import { BrandMarkIcon } from "@/components/brand-mark";
import { useBranding } from "@/components/branding-provider";
import { useTenantHref } from "@/components/tenant-context";
import { Badge } from "@/components/ui/badge";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  BRAND_ICON_OPTIONS,
  COLOR_PALETTES,
  DEFAULT_BRANDING,
  MONO_FONT_OPTIONS,
  normalizeHex,
  RADIUS_OPTIONS,
  SANS_FONT_OPTIONS,
} from "@/lib/branding";
import { cn } from "@/lib/utils";

const CUSTOM_HEX_CHIPS = [
  "#5e5ce6",
  "#1f8a70",
  "#3b6fd8",
  "#b5496e",
  "#7c4dff",
  "#0f766e",
];

function emptySubscribe() {
  return () => {};
}

export function AppearanceSettingsView() {
  const { branding, updateBranding, resetBranding } = useBranding();
  const tenantHref = useTenantHref();
  const { theme, setTheme, resolvedTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const [hexDraft, setHexDraft] = useState<string | null>(null);

  const displayedHex = hexDraft ?? branding.customPrimaryHex;
  const isDefault =
    JSON.stringify(branding) === JSON.stringify(DEFAULT_BRANDING);

  function handleHexInputChange(value: string) {
    setHexDraft(value);
    const normalized = normalizeHex(value);
    if (normalized) {
      updateBranding({
        paletteId: "custom",
        customPrimaryHex: normalized,
      });
    }
  }

  function handleHexBlur() {
    setHexDraft(null);
  }

  function handleSaveToast() {
    toast.success("Appearance & branding saved", {
      description: `${branding.appName} preferences are stored locally in this browser.`,
    });
  }

  function handleReset() {
    resetBranding();
    setHexDraft(null);
    toast.info("Restored default branding", {
      description: "Lavender Mist palette, Plus Jakarta Sans, and default app identity restored.",
    });
  }

  const activeSansLabel =
    SANS_FONT_OPTIONS.find((f) => f.id === branding.sansFont)?.label ??
    "Plus Jakarta Sans";
  const activeMonoLabel =
    MONO_FONT_OPTIONS.find((f) => f.id === branding.monoFont)?.label ??
    "JetBrains Mono";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link href={tenantHref("/dashboard")}>Dashboard</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Appearance &amp; Branding</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                Appearance &amp; Branding
              </h1>
              <Badge variant="secondary">Live Workspace Theme</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              Customize application identity, pastel color palette, typography,
              and surface geometry across the Admin Console, Auth, and Portal.
            </p>
          </div>

          <Button variant="outline" size="sm" asChild>
            <Link href={tenantHref("/dashboard")}>
              <ArrowLeftIcon data-icon="inline-start" />
              Back to Dashboard
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader className="border-b border-border pb-4">
              <div className="flex items-center gap-2">
                <SparklesIcon className="size-4 text-primary" />
                <CardTitle>Application Identity</CardTitle>
              </div>
              <CardDescription>
                Displayed in the browser tab title, collapsible sidebar, sign-in
                workspace panel, and Employee Self-Service Portal.
              </CardDescription>
            </CardHeader>

            <CardContent className="flex flex-col gap-5 pt-5">
              <FieldGroup>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field>
                    <FieldLabel htmlFor="branding-app-name">
                      Full Application Name
                    </FieldLabel>
                    <Input
                      id="branding-app-name"
                      value={branding.appName}
                      maxLength={60}
                      onChange={(e) =>
                        updateBranding({
                          appName:
                            e.target.value.length > 0
                              ? e.target.value
                              : DEFAULT_BRANDING.appName,
                        })
                      }
                      placeholder="ITSM & ITAM Platform"
                    />
                    <FieldDescription>
                      Shown on Auth screens and browser tab title.
                    </FieldDescription>
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="branding-short-name">
                      Sidebar Brand Title
                    </FieldLabel>
                    <Input
                      id="branding-short-name"
                      value={branding.shortName}
                      maxLength={32}
                      onChange={(e) =>
                        updateBranding({
                          shortName:
                            e.target.value.length > 0
                              ? e.target.value
                              : DEFAULT_BRANDING.shortName,
                        })
                      }
                      placeholder="ITSM & ITAM"
                    />
                    <FieldDescription>
                      Compact label at the top of the Admin sidebar.
                    </FieldDescription>
                  </Field>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <Field>
                    <FieldLabel htmlFor="branding-console-subtitle">
                      Console Subtitle
                    </FieldLabel>
                    <Input
                      id="branding-console-subtitle"
                      value={branding.consoleSubtitle}
                      maxLength={40}
                      onChange={(e) =>
                        updateBranding({
                          consoleSubtitle:
                            e.target.value.length > 0
                              ? e.target.value
                              : DEFAULT_BRANDING.consoleSubtitle,
                        })
                      }
                      placeholder="Admin Console"
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="branding-portal-title">
                      Employee Portal Title
                    </FieldLabel>
                    <Input
                      id="branding-portal-title"
                      value={branding.portalTitle}
                      maxLength={40}
                      onChange={(e) =>
                        updateBranding({
                          portalTitle:
                            e.target.value.length > 0
                              ? e.target.value
                              : DEFAULT_BRANDING.portalTitle,
                        })
                      }
                      placeholder="Employee Portal"
                    />
                  </Field>

                  <Field>
                    <FieldLabel htmlFor="branding-tagline">
                      Workspace Tagline Badge
                    </FieldLabel>
                    <Input
                      id="branding-tagline"
                      value={branding.workspaceTagline}
                      maxLength={36}
                      onChange={(e) =>
                        updateBranding({
                          workspaceTagline:
                            e.target.value.length > 0
                              ? e.target.value
                              : DEFAULT_BRANDING.workspaceTagline,
                        })
                      }
                      placeholder="Pastel Workspace"
                    />
                  </Field>
                </div>
              </FieldGroup>

              <Separator />

              <div className="flex flex-col gap-2.5">
                <span className="text-sm font-medium text-foreground">
                  Brand Mark Icon
                </span>
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                  {BRAND_ICON_OPTIONS.map((option) => {
                    const active = branding.brandIcon === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => updateBranding({ brandIcon: option.id })}
                        className={cn(
                          "flex flex-col items-center justify-center gap-1.5 rounded-xl border p-3 text-xs font-medium transition-colors",
                          active
                            ? "border-primary bg-(--pastel-lavender) text-foreground ring-1 ring-primary"
                            : "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground",
                        )}
                      >
                        <BrandMarkIcon icon={option.id} className="size-4" />
                        <span>{option.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-border pb-4">
              <div className="flex items-center gap-2">
                <PaletteIcon className="size-4 text-primary" />
                <CardTitle>Pastel Palette &amp; Color Mode</CardTitle>
              </div>
              <CardDescription>
                Every preset calibrates both Pastel Light and Twilight Dark
                surfaces for consistent readability.
              </CardDescription>
            </CardHeader>

            <CardContent className="flex flex-col gap-5 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-secondary p-3.5">
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-medium text-foreground">
                    Surface Mode
                  </span>
                  <span className="text-xs text-muted-foreground">
                    Switch between Pastel Light, Twilight Dark, or OS sync.
                  </span>
                </div>
                <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1">
                  {[
                    { id: "light", label: "Light", icon: SunIcon },
                    { id: "dark", label: "Dark", icon: MoonIcon },
                    { id: "system", label: "System", icon: MonitorIcon },
                  ].map((item) => {
                    const Icon = item.icon;
                    const active = mounted && theme === item.id;
                    return (
                      <Button
                        key={item.id}
                        type="button"
                        size="sm"
                        variant={active ? "default" : "ghost"}
                        onClick={() => setTheme(item.id)}
                      >
                        <Icon data-icon="inline-start" />
                        {item.label}
                      </Button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                <span className="text-sm font-medium text-foreground">
                  Curated Pastel Palettes
                </span>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {COLOR_PALETTES.map((preset) => {
                    const active = branding.paletteId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => updateBranding({ paletteId: preset.id })}
                        className={cn(
                          "flex flex-col items-start gap-2.5 rounded-xl border p-3.5 text-left transition-colors",
                          active
                            ? "border-primary bg-(--pastel-lavender) ring-1 ring-primary"
                            : "border-border bg-card hover:bg-secondary",
                        )}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            {preset.swatches.map((hex, index) => (
                              <span
                                key={`${preset.id}-${index}`}
                                aria-hidden="true"
                                className="size-4 rounded-full border border-border"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                          {active ? (
                            <span className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                              <CheckIcon className="size-3" />
                            </span>
                          ) : null}
                        </div>
                        <div className="flex flex-col gap-0.5">
                          <span className="text-sm font-semibold text-foreground">
                            {preset.name}
                          </span>
                          <span className="text-xs leading-relaxed text-muted-foreground">
                            {preset.description}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <Separator />

              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm font-medium text-foreground">
                      Custom Accent Color Generator
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Pick any brand hex; Light &amp; Dark pastel backgrounds
                      derive automatically.
                    </span>
                  </div>
                  {branding.paletteId === "custom" ? (
                    <Badge variant="outline" className="font-mono">
                      Custom Active ({branding.customPrimaryHex})
                    </Badge>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-medium text-foreground">
                    <input
                      type="color"
                      aria-label="Pick custom primary hex color"
                      value={branding.customPrimaryHex}
                      onChange={(e) => {
                        setHexDraft(null);
                        updateBranding({
                          paletteId: "custom",
                          customPrimaryHex: e.target.value,
                        });
                      }}
                      className="size-6 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <span>Color Picker</span>
                  </label>

                  <Input
                    aria-label="Custom primary hex code"
                    value={displayedHex}
                    onChange={(e) => handleHexInputChange(e.target.value)}
                    onBlur={handleHexBlur}
                    maxLength={7}
                    placeholder="#5e5ce6"
                    className="w-32 font-mono uppercase tabular-nums"
                  />

                  <div className="flex flex-wrap items-center gap-1.5">
                    {CUSTOM_HEX_CHIPS.map((hex) => {
                      const active =
                        branding.paletteId === "custom" &&
                        branding.customPrimaryHex.toLowerCase() ===
                          hex.toLowerCase();
                      return (
                        <button
                          key={hex}
                          type="button"
                          aria-label={`Apply custom accent ${hex}`}
                          onClick={() => {
                            setHexDraft(null);
                            updateBranding({
                              paletteId: "custom",
                              customPrimaryHex: hex,
                            });
                          }}
                          className={cn(
                            "size-7 rounded-full border border-border transition-transform hover:scale-105",
                            active ? "ring-2 ring-ring ring-offset-2" : "",
                          )}
                          style={{ backgroundColor: hex }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              <Separator />

              <div className="flex flex-col gap-2.5">
                <span className="text-sm font-medium text-foreground">
                  Surface Corner Radius
                </span>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {RADIUS_OPTIONS.map((option) => {
                    const active = branding.radius === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => updateBranding({ radius: option.value })}
                        className={cn(
                          "flex flex-col items-start gap-0.5 rounded-xl border p-3 text-left transition-colors",
                          active
                            ? "border-primary bg-(--pastel-lavender) ring-1 ring-primary"
                            : "border-border bg-card hover:bg-secondary",
                        )}
                      >
                        <span className="text-sm font-medium text-foreground">
                          {option.label}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {option.hint}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="border-b border-border pb-4">
              <div className="flex items-center gap-2">
                <TypeIcon className="size-4 text-primary" />
                <CardTitle>Typography Pairing</CardTitle>
              </div>
              <CardDescription>
                Choose your primary UI sans font and monospace typeface for
                asset tags, serial numbers, and handover identifiers.
              </CardDescription>
            </CardHeader>

            <CardContent className="flex flex-col gap-5 pt-5">
              <div className="flex flex-col gap-2.5">
                <span className="text-sm font-medium text-foreground">
                  UI Interface Font
                </span>
                <div className="grid gap-3 sm:grid-cols-2">
                  {SANS_FONT_OPTIONS.map((option) => {
                    const active = branding.sansFont === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => updateBranding({ sansFont: option.id })}
                        className={cn(
                          "flex flex-col items-start gap-1.5 rounded-xl border p-3.5 text-left transition-colors",
                          active
                            ? "border-primary bg-(--pastel-lavender) ring-1 ring-primary"
                            : "border-border bg-card hover:bg-secondary",
                        )}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span
                            className="text-base font-semibold text-foreground"
                            style={{ fontFamily: option.cssVar }}
                          >
                            {option.label}
                          </span>
                          {active ? (
                            <CheckIcon className="size-4 text-primary" />
                          ) : null}
                        </div>
                        <span
                          className="text-xs text-muted-foreground"
                          style={{ fontFamily: option.cssVar }}
                        >
                          {option.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <Separator />

              <div className="flex flex-col gap-2.5">
                <span className="text-sm font-medium text-foreground">
                  Monospace Code &amp; Asset Tag Font
                </span>
                <div className="grid gap-3 sm:grid-cols-3">
                  {MONO_FONT_OPTIONS.map((option) => {
                    const active = branding.monoFont === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => updateBranding({ monoFont: option.id })}
                        className={cn(
                          "flex flex-col items-start gap-1.5 rounded-xl border p-3.5 text-left transition-colors",
                          active
                            ? "border-primary bg-(--pastel-lavender) ring-1 ring-primary"
                            : "border-border bg-card hover:bg-secondary",
                        )}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-foreground">
                            {option.label}
                          </span>
                          {active ? (
                            <CheckIcon className="size-4 text-primary" />
                          ) : null}
                        </div>
                        <code
                          className="rounded border border-border bg-card px-2 py-0.5 text-xs text-foreground tabular-nums"
                          style={{ fontFamily: option.cssVar }}
                        >
                          DB/NB/261207/007
                        </code>
                        <span className="text-xs leading-relaxed text-muted-foreground">
                          {option.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <aside className="flex flex-col gap-6 xl:sticky xl:top-20 xl:self-start">
          <Card className="overflow-hidden pt-0">
            <CardHeader className="border-b border-border bg-(--pastel-lavender) pt-4 pb-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                    <BrandMarkIcon
                      icon={branding.brandIcon}
                      className="size-4"
                    />
                  </span>
                  <div className="flex min-w-0 flex-col">
                    <CardTitle className="truncate">
                      {branding.shortName}
                    </CardTitle>
                    <CardDescription className="truncate">
                      {branding.consoleSubtitle}
                    </CardDescription>
                  </div>
                </div>
                <Badge variant="outline" className="bg-card">
                  {mounted && resolvedTheme === "dark" ? "Dark" : "Light"}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-2">
                <Badge variant="secondary" className="bg-card">
                  {branding.workspaceTagline}
                </Badge>
                <Badge variant="outline" className="bg-card font-mono">
                  {branding.portalTitle}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="flex flex-col gap-4 pt-4 text-xs">
              <div className="flex flex-col gap-2 rounded-xl border border-border bg-secondary p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">
                    Sample Hardware Record
                  </span>
                  <Badge
                    variant="outline"
                    className="border-(--status-emerald-border) bg-(--status-emerald-bg) text-(--status-emerald-fg)"
                  >
                    Ready
                  </Badge>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <code className="rounded-md border border-border bg-card px-2 py-0.5 font-mono text-xs text-foreground tabular-nums">
                    DB/NB/261207/007
                  </code>
                  <code className="rounded-md border border-border bg-card px-2 py-0.5 font-mono text-xs text-foreground tabular-nums">
                    DBNBFAT-001
                  </code>
                </div>
                <p className="text-muted-foreground">
                  Lenovo ThinkPad L14 Gen 4 · Finance, Accounting &amp; Tax
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-lg bg-(--pastel-lavender) p-2.5 text-center">
                  <span className="block font-semibold text-foreground">
                    Lavender
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Hero tint
                  </span>
                </div>
                <div className="rounded-lg bg-(--pastel-mint) p-2.5 text-center">
                  <span className="block font-semibold text-foreground">
                    Mint
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Healthy
                  </span>
                </div>
                <div className="rounded-lg bg-(--pastel-peach) p-2.5 text-center">
                  <span className="block font-semibold text-foreground">
                    Peach
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Attention
                  </span>
                </div>
              </div>

              <dl className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">UI Font</dt>
                  <dd className="font-medium text-foreground">
                    {activeSansLabel}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Mono Font</dt>
                  <dd className="font-mono text-foreground">
                    {activeMonoLabel}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-muted-foreground">Radius</dt>
                  <dd className="font-mono text-foreground">{branding.radius}</dd>
                </div>
              </dl>

              <div className="flex gap-2 pt-1">
                <Button
                  type="button"
                  size="sm"
                  className="flex-1"
                  onClick={handleSaveToast}
                >
                  <SaveIcon data-icon="inline-start" />
                  Save Preferences
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isDefault}
                  onClick={handleReset}
                >
                  <RotateCcwIcon data-icon="inline-start" />
                  Reset
                </Button>
              </div>
            </CardContent>

            <CardFooter className="border-t border-border bg-muted/50 px-4 py-3 text-xs text-muted-foreground">
              Changes apply live across Dashboard, Assets, Auth, and Portal.
            </CardFooter>
          </Card>
        </aside>
      </div>
    </div>
  );
}
