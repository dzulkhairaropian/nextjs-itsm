# ITSM & ITAM Platform (`nextjs-itsm`)

Unified **IT Service Management (ITSM)** and **IT Asset Management (ITAM)** platform built as a vertical-slice Modular Monolith with **Next.js 16.5.0** (App Router, Cache Components, React 19, TypeScript), **Tailwind CSS v4**, and **shadcn/ui (`radix-nova`)**.

## Implemented UI Modules & Routes (Demo Preview Ready)

- **Root & Authentication (`(auth)`):**
  - `/` redirects to `/login`
  - `/login`, `/forgot-password`, `/reset-password`, `/sso/callback`
  - Two-column Pastel split Auth layout with Demo Admin (`/dashboard`) & Demo User (`/portal`) sessions (`src/modules/iam/demo-session.ts`)
- **Admin Console (`(dashboard)`):**
  - `/dashboard` — Unified Service & Asset Workspace with Recharts velocity/readiness visualizations, Action Queue, and Inventory Radar
  - **IT Assets (`src/modules/itam/`):**
    - `/assets` — Inventory & Custody Registry (TanStack Table v8, Status Board, Quick Inspect Sheet, QR Labels, Formula-Safe CSV Export)
    - `/assets/replacements` — Replacements Planner (lifecycle threshold tuning, EOL/warranty forecast, CapEx budget, one-click Clone or Retire)
    - `/assets/transactions` — Asset Transactions Ledger (Handover/handover, Check-in, Transfer, Audit, Maintenance stream + quick modals)
    - `/assets/transfers` — Asset Transfers & Relocations (inter-location, department, inter-entity workflow with live asset placement updates)
    - `/assets/new` — Single & Bulk Asset Intake with Atomic Code preview, `?clone=` prefill, and `dummy_sn_...` S/N randomizer
    - `/assets/[id]` & `/assets/[id]/edit` — Full Asset Lifecycle Workspace (Specs, Custody & handover, Maintenance & TCO, Components, Tickets, Audit Trail) and Edit form
  - **Settings & Branding:**
    - `/settings/appearance` (and `/settings` redirect) — Live workspace customization for App Name, Brand Mark Icon, 5 Pastel Palettes + Custom Hex Generator (Light & Twilight Dark), Corner Radius, and Font Pairing (`Plus Jakarta Sans`, `Inter`, `DM Sans`, `Nunito Sans`, `JetBrains Mono`, `IBM Plex Mono`, `Fira Code`)
- **Employee Portal (`(portal)`):**
  - `/portal` — Self-Service Employee Portal preview

## Tech Stack

- **Framework:** Next.js `16.5.0` (Turbopack, `cacheComponents: true`) · React `19.3.1` · TypeScript 5
- **Styling & UI:** Tailwind CSS v4 (`@tailwindcss/turbopack`) · `shadcn/ui` · `lucide-react` · `next-themes` · `sonner`
- **Data, Charts & Utilities:** `@tanstack/react-table` v8 · `recharts` · `zod` v4 · `qrcode` · `date-fns`
- **Planned Backend Target:** PostgreSQL 16 (`ltree` Multi-Entity RLS + Zero-Enum flags) · Drizzle ORM · Better Auth · `pg-boss`

## Local Development

```bash
npm.cmd run dev        # Start Next.js dev server on http://localhost:3000
npm.cmd run typecheck  # next typegen && tsc --noEmit
npm.cmd run lint       # ESLint check
npm.cmd run build      # Production build verification
```

> Note on Windows PowerShell: use `npm.cmd` and `.\node_modules\.bin\shadcn.cmd` if script execution policy blocks `.ps1` shims.

## Documentation

Start with [`docs/README.md`](./docs/README.md) for the full architecture map, domain specs, design system, and phased build playbook.
