# Next.js ITSM & ITAM Platform (GLPI + Snipe-IT + Assetika Convergence)

Platform terpadu **IT Service Management (ITSM)** dan **IT Asset Management (ITAM)** berbasis **Modular Monolith** menggunakan **Next.js 16.5.0 (App Router + TypeScript)**, **shadcn/ui (`radix-nova`)**, dan **PostgreSQL**, yang menggabungkan:
- **`glpi-project/glpi`** — Kedalaman ITIL Service Desk, SLA/OLA, Business Rules, Knowledge Base, CMDB Topology, & Generic Asset Definitions
- **`grokability/snipe-it`** — Ergonomi Asset Lifecycle, Checkout/Checkin, EULA Acceptance, License Seats, Kits, & Audit QR
- **Multi-Entity Governance & Reference Patterns** — Hierarki **Group → PT**, Master Data Zero-Enum (*Behavioral Flags*), Asset Transfer antar-PT, Stock Opname, & Replacement Planning (dengan identitas visual **Pastel Light & Twilight Dark** tersendiri yang terpisah dari referensi Assetika)

---

## Peta Dokumentasi (Baca Berurutan saat Development)

| Urutan | Dokumen | Tujuan Utama |
| :---: | :--- | :--- |
| **1** | **[PRD.md](./PRD.md)** | Product Requirements Document: struktur Group → PT, auto-numbering (`DB/NB/261207/007`, `DBNBFAT-001`), modul handover campuran Asset + Consumable, serta batasan Core v1.0 vs Modul Deferred (`ga-assets`). |
| **2** | **[FULL_SPECIFICATION.md](./FULL_SPECIFICATION.md)** | Blueprint lengkap: Reverse Engineering 3 repo, Pemodelan Domain REA, PostgreSQL DDL (Zero-Enum), Modular Monolith, RBAC & RLS. |
| **3** | **[01-LARAVEL-TO-NEXTJS-GUIDE.md](./01-LARAVEL-TO-NEXTJS-GUIDE.md)** | Panduan belajar cepat bagi developer Laravel: peta konsep `Controller/Blade/Eloquent` → `RSC/Server Actions/Drizzle` + contoh `FOR UPDATE`. |
| **4** | **[02-DATABASE-SCHEMA.md](./02-DATABASE-SCHEMA.md)** | Ringkasan peta tabel PostgreSQL, pola *Zero-Enum Behavioral Flags*, query `ltree` multi-PT, & atomic `numbering_sequences`. |
| **5** | **[03-BUILD-PLAYBOOK.md](./03-BUILD-PLAYBOOK.md)** | Checklist langkah demi langkah **Fase 0 s.d. Fase 5** serta status progres UI Prototype vs Backend Wiring. |
| **6** | **[04-DESIGN-SYSTEM.md](./04-DESIGN-SYSTEM.md)** | **UI/UX Design System** untuk Tailwind v4 + `shadcn/ui` (**Pastel Light & Twilight Dark**), tokens `globals.css`, runtime branding engine (`/settings/appearance`), DataTable, & HANDOVER/QR spec. |
| **7** | **[05-BACKEND-ARCHITECTURE.md](./05-BACKEND-ARCHITECTURE.md)** | Rekomendasi & perbandingan arsitektur backend (Next.js Server Actions + Drizzle + `pg-boss` + opsi Hono `/api/v1`). |
| **8** | **[06-SECURITY-AUDIT.md](./06-SECURITY-AUDIT.md)** | Laporan **Security Audit** (metodologi Cloudflare `security-audit` skill) terhadap seluruh spesifikasi `.md` & perbaikan trust-boundary yang diterapkan. |
| **9** | **[07-UIUX-DESIGN-AUDIT.md](./07-UIUX-DESIGN-AUDIT.md)** | Laporan **UI/UX & Design System Audit** (`impeccable` + `hallmark`) beserta pembaruan post-prototype (*Pastel Theme*, Sidebar Collapsible, & Appearance Settings). |
| **10** | **[08-LOCAL-SETUP-AND-ENV.md](./08-LOCAL-SETUP-AND-ENV.md)** | Panduan **Local Dev Setup** (`docker-compose.yml` Postgres 16 + MinIO + Mailpit, `.env.example`, role `app_runtime` RLS, & scripts `package.json`). |
| **11** | **[09-MODULE-BLUEPRINTS.md](./09-MODULE-BLUEPRINTS.md)** | Blueprint kode inti siap tulis: `ModuleRegistry`, `withDbContext()`, `numbering.service.ts` (batch + `toSafeFilename`), `handover.service.ts`, & baseline `seed.ts`. |
| **12** | **[10-UIUX-STANDARDIZATION.md](./10-UIUX-STANDARDIZATION.md)** | Standarisasi **Ukuran, Spasi, Layout & UI/UX** untuk seluruh halaman view (container, header, KPI strip, tabel, badge, & Asset Calendar grid). |
| **13** | **[11-DASHBOARD-CONTENT-SYNC.md](./11-DASHBOARD-CONTENT-SYNC.md)** | **Dashboard Content Sync** Assetika → Next.js: inventaris & pemetaan rute, aturan umum konten, parity matrix, dan checklist. Spesifikasi per-dashboard di **[dashboards/](./dashboards/README.md)** (IT Assets, Finance, GA, Tickets, E-commerce). |

---

## Ringkasan Tech Stack

- **Frontend & UI (Terpasang):** Next.js `16.5.0` (App Router, Cache Components, React `19.3.1`, TypeScript 5) · Tailwind CSS v4 · `shadcn/ui` (`radix-nova`) · `@tanstack/react-table` v8 · `recharts` · `next-themes` · `qrcode` · `sonner` · `zod` v4
- **Backend & Jobs (Target Fase 0.2–3):** Next.js Server Actions + Route Handlers (opsional Hono `/api/v1`) · `pg-boss`
- **Database & ORM (Target Fase 0.2):** PostgreSQL 16+ (`pgcrypto`, `ltree`, `pg_trgm`, `btree_gist`) + **Drizzle ORM**
- **Auth & RBAC:** Better Auth + `@casl/ability` + PostgreSQL RLS *(saat ini memakai Demo Session HMAC-signed HTTP-only cookie untuk UI preview)*
- **PDF, QR & Export:** `@react-pdf/renderer` (handover PDF) + `qrcode` + Formula-Safe CSV Export (sudah aktif di ITAM)

---

## Status Progres Saat Ini

- **Fase UI Preview Selesai:**
  - **Auth (`(auth)`):** Split 2-column Pastel layout (`/login`, `/forgot-password`, `/reset-password`, `/sso/callback`) + Demo Admin & Demo User login.
  - **App Shell & Branding:** Collapsible icon sidebar (`SidebarProvider`), header notifications/profile dropdown, `ThemeToggle` (Light/Dark/System), dan live **Appearance & Branding** (`/settings/appearance`).
  - **Dashboard & Portal:** `/dashboard` (Recharts velocity/readiness charts, Action Queue, Inventory Radar) & `/portal` (Employee Portal preview).
  - **IT Asset Management (`src/modules/itam/`):** Store persisten demo (`localStorage`), Inventory `/assets`, Replacements Planner `/assets/replacements`, Transactions `/assets/transactions`, Transfers `/assets/transfers`, Register/Bulk Receive `/assets/new` (plus `?clone=` & `dummy_sn_...` randomizer), Detail `/assets/[id]`, dan Edit `/assets/[id]/edit`, lengkap dengan dialog Checkout/handover, Check-in, Maintenance & TCO, QR Print, serta Formula-Safe CSV Export.
- **Belum Dikerjakan (Menunggu Database/Backend):** PostgreSQL + Drizzle setup, Better Auth, RLS `withDbContext()`, Master Data CRUD, Consumables/Components/Licenses, handover PDF/Signature Pad, & ITSM Ticketing/SLA.

---

## Kebijakan Bahasa Aplikasi (Application UI Language)

- **Bahasa Antarmuka Utama (`lang="en"`):** **English** — seluruh copy UI aplikasi (navigasi, label form, placeholder, pesan validasi, alert, status, dan metadata halaman) wajib ditulis dalam **Bahasa Inggris**.
- **Istilah Domain Lokal:** Istilah/kode dokumen operasional spesifik organisasi (seperti `handover`, `PT`, `DB/NB/261207/007`) dapat tetap digunakan sebagai pengenal domain bisnis.
- **Root Entry:** Halaman `/` langsung diarahkan (*redirect*) ke `/login` untuk alur masuk utama.
