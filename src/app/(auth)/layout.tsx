import Link from "next/link";
import {
  Building2Icon,
  FileCheck2Icon,
  LifeBuoyIcon,
} from "lucide-react";

import {
  AuthBrandDesktopHeader,
  AuthBrandMobileHeader,
} from "@/components/brand-lockup";
import { ThemeToggle } from "@/components/theme-toggle";
import { Separator } from "@/components/ui/separator";

const PLATFORM_PILLARS = [
  {
    icon: Building2Icon,
    title: "Multi-Entity Group and Company Isolation",
    description:
      "Separated operational scopes per company with Row-Level Security and cross-department asset tracking.",
  },
  {
    icon: FileCheck2Icon,
    title: "Atomic Numbering & Handover Notes",
    description:
      "Combined handover documents for tracked hardware and consumables with digital signatures and verifiable codes.",
    codes: ["DB/NB/261207/007", "DBNBFAT-001", "HANDOVER/DB/HO/2612/0001"],
  },
  {
    icon: LifeBuoyIcon,
    title: "Service Desk and Measurable SLAs",
    description:
      "Incident tickets, hardware requests, and employee self-service portal directly linked to asset lifecycle.",
  },
];

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-dvh w-full bg-background text-foreground lg:grid-cols-[minmax(0,1.08fr)_minmax(420px,.92fr)]">
      <aside className="relative hidden min-w-0 flex-col justify-between overflow-hidden border-r border-border bg-gradient-to-br from-(--pastel-lavender) via-background to-(--pastel-mint) p-10 lg:flex xl:p-14">
        <div className="pointer-events-none absolute -left-32 top-1/4 size-[28rem] rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 bottom-0 size-80 rounded-full bg-(--pastel-peach) blur-3xl" />
        <div className="relative">
        <AuthBrandDesktopHeader />
        </div>

        <div className="relative my-auto flex max-w-xl flex-col gap-9 py-12">
          <div className="flex flex-col gap-3">
            <span className="w-fit rounded-md border border-border/80 bg-card/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[.18em] text-muted-foreground">IT operations platform</span>
            <h1 className="text-3xl font-semibold tracking-tight text-foreground xl:text-[40px] xl:leading-[1.12]">
              Unified control for IT assets, equipment handovers, and service desk
              SLAs.
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Built for multi-entity operations from holding group to subsidiary
              companies with a traceable audit trail.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {PLATFORM_PILLARS.map((pillar, index) => {
              const Icon = pillar.icon;
              return (
                <div key={pillar.title} className="flex flex-col gap-5">
                  {index > 0 ? <Separator /> : null}
                  <div className="flex items-start gap-3.5 rounded-lg border border-border/70 bg-card/65 p-4 shadow-sm backdrop-blur-sm">
                    <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-md border border-border bg-background text-primary">
                      <Icon className="size-4" />
                    </span>
                    <div className="flex min-w-0 flex-col gap-1.5">
                      <h2 className="text-sm font-semibold text-foreground">
                        {pillar.title}
                      </h2>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        {pillar.description}
                      </p>
                      {pillar.codes ? (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {pillar.codes.map((code) => (
                            <code
                              key={code}
                              className="rounded-md border border-border bg-card px-2 py-0.5 font-mono text-xs text-foreground tabular-nums"
                            >
                              {code}
                            </code>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="relative mt-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-border/80 pt-6 text-xs text-muted-foreground">
          <span>Admin Console and Employee Portal</span>
          <span className="sm:ml-auto">OIDC / SAML 2.0 Ready</span>
        </div>
      </aside>

      <main className="flex min-w-0 flex-col justify-between bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-(--pastel-lavender)/35 via-background to-background p-4 sm:p-8 lg:p-12">
        <div className="flex items-center justify-between gap-3">
          <AuthBrandMobileHeader />
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
          </div>
        </div>

        <div className="mx-auto my-auto w-full max-w-[460px] py-8 [&_[data-slot=card]]:rounded-lg [&_[data-slot=card]]:border-border/80 [&_[data-slot=card]]:bg-card/90 [&_[data-slot=card]]:shadow-xl [&_[data-slot=card]]:shadow-primary/5">
          {children}
        </div>

        <footer className="mx-auto flex w-full max-w-[440px] flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-xs text-muted-foreground">
          <span>Need access help? Contact your internal IT Service Desk.</span>
          <Link
            href="/login"
            className="font-medium text-foreground underline-offset-4 hover:underline"
          >
            Sign In
          </Link>
        </footer>
      </main>
    </div>
  );
}
