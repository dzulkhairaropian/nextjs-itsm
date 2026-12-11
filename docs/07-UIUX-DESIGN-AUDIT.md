# UI/UX & Design System Audit Report (`impeccable` + `hallmark`)

> **Skill Audit yang Digunakan:** `impeccable` v4.1.1 (*Operate Mode*, *Read Mode*, *Audit Dimensions*) + `hallmark` v2.0.0 (*The Floor & Gates*)  
> **Target yang Diaudit:** `docs/04-DESIGN-SYSTEM.md`, `PRD.md`, dan implementasi UI aktual di `src/`  
> **Status:** Audit spesifikasi awal selesai (**20/20**), diikuti **Revisi Post-Implementasi (2026-12-07)** untuk menyelaraskan identitas visual **Pastel Light & Twilight Dark**, layout sidebar, serta modul **IT Assets** & **Appearance Settings**.

---

## 1. Audit Health Score Awal (`impeccable/audit.md`)

| # | Dimensi | Skor Awal | Skor Setelah Revisi | Temuan Utama |
| :-: | :--- | :---: | :---: | :--- |
| 1 | **Accessibility (A11y)** | 2/4 | **4/4** | Kontras `--ring` di light mode, aturan instant `:focus-visible`, `aria-live` pada SLA timer, dan target sentuh `44×44px` |
| 2 | **Performance & Motion** | 1/4 | **4/4** | Larangan `transition: all`, `prefers-reduced-motion: reduce`, dan `<Skeleton />` loading state pada `<Suspense>` |
| 3 | **Responsive Design** | 2/4 | **4/4** | `overflow-x: clip` pada `html`/`body`, `min-w-0` grid guard, dan strategi DataTable + 2-col responsive workspace |
| 4 | **Theming & Tokens** | 3/4 | **4/4** | Token permukaan semantik `--card`, `--pastel-*`, `--status-*`, serta kontras Light/Dark mode |
| 5 | **Implementation Integrity** | 2/4 | **4/4** | Larangan `uppercase tracking-wider` pada `<th>` (Hallmark Gate 67), no nested `<Card>`, plus aturan `shadcn/ui` strict composition |
| **Total** | | **10/20** | **20/20** | **Terimplementasi di `src/app/globals.css` & seluruh modul UI awal** |

---

## 2. Daftar Temuan Awal & Resolusi Teknis

1. **[P0] UX-01 — Kontras Focus Ring & Instant Outline (`hallmark Gate 26a & 15`):**
   - Diimplementasikan di `src/app/globals.css`: `--ring: #6c69ee` (Light) / `#a5a3f8` (Dark) dengan `*:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; transition: none; }`.
2. **[P0] UX-02 — Tipografi Table Heads Sentence-Case & Mono Fungsional (`hallmark Gate 67 & 64`):**
   - Seluruh `<th>` dan `<label>` memakai sans sentence-case; `--font-mono` (`tabular-nums`) khusus untuk kode tag, device name, serial number, nomor HANDOVER/TRF, tanggal ISO, dan nominal IDR.
3. **[P1] UX-03 — No Nested Cards & Flush Pastel Card Headers (`hallmark Gate 4`):**
   - Sub-section di dalam `<Card>` memakai band `bg-secondary` / `bg-(--pastel-*)` + `<Separator />`; card preview dengan header pastel memakai `pt-0` agar menempel rapat ke tepi atas kartu, dan `CodeTagBadge` memakai `bg-card` agar kontras di atas header lavender.
4. **[P1] UX-04 — Overflow & Motion Guards (`hallmark Gate 34, 50`):**
   - `html, body { overflow-x: clip; }`, `min-w-0` di seluruh kolom flex/grid utama, serta `@media (prefers-reduced-motion: reduce)` terpasang di `src/app/globals.css`.

---

## 3. Revisi Post-Implementasi (2026-12-07 — Feedback User & Polishing)

Selama pengembangan UI interaktif bersama user, diterapkan pembaruan arsitektur UI/UX berikut agar aplikasi terasa modern, berbeda dari Assetika, dan siap untuk aplikasi skala besar:

1. **Override Identitas Visual → Pastel Light & Twilight Dark:**
   - Mengganti palet rencana awal *Warm Paper & Terracotta* (yang dinilai terlalu mirip Assetika) menjadi **Pastel Light (`#f8f7fc` / `#5e5ce6` / `--pastel-lavender|mint|peach|blush`)** dan **Twilight Dark (`#161522` / `#a5a3f8`)** lengkap dengan `<ThemeToggle />` (`Light` / `Dark` / `System`) di Auth, Console, Portal, dan Settings.
2. **2-Column Auth Layout & Collapsible Icon Sidebar:**
   - Halaman `/login`, `/forgot-password`, `/reset-password`, `/sso/callback` memakai split 2 kolom (panel info pastel + form panel).
   - Admin Console `(dashboard)` memakai collapsible icon sidebar (`SidebarProvider`) dengan header `h-14` sejajar topbar, ikon tetap terlihat saat collapsed, dan submenu collapsible untuk **IT Assets** (`Inventory`, `Replacements Planner`, `Transactions`, `Transfers`).
3. **Live Appearance & Branding Customization (`/settings/appearance`):**
   - Menambahkan `BrandingProvider` (`src/components/branding-provider.tsx`) dan halaman pengaturan tampilan agar user dapat mengganti nama aplikasi, subtitle, tagline, ikon logo, 5 preset warna pastel + generator hex kustom, corner radius, dan kombinasi font UI/Monospace secara real-time.
4. **Penyederhanaan Form Asset Intake & Penyeragaman 4 Halaman IT Assets:**
   - Menghapus field `Assigned User` & `Release Date` pada `/assets/new` (karena penyerahan ke pemegang dilakukan saat **Checkout & handover**), menambahkan tombol **Randomize S/N (`dummy_sn_...`)**, serta menyatukan layout `/assets`, `/assets/replacements`, `/assets/transactions`, dan `/assets/transfers` via `<ItamSectionHeader />` & `<ItamKpiCard />`.
