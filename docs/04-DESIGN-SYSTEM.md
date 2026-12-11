# UI/UX Design System — `shadcn/ui` + Tailwind CSS v4 (*Pastel Light & Twilight Dark*)

> **Target Stack:** Next.js 16.5.0 (App Router, Cache Components) · Tailwind CSS v4 · `shadcn/ui` (`radix-nova`, `lucide-react`) · `@tanstack/react-table` v8 · Recharts · `next-themes`  
> **Pinned Visual Identity (House System):** Tema **Pastel Light & Twilight Dark** (default **Lavender Mist**: `#f8f7fc` light canvas, `#5e5ce6` iris primary, `--pastel-lavender/mint/peach/blush` tonal surfaces; `#161522` twilight dark canvas, `#a5a3f8` luminous lavender primary) — dirancang sengaja agar **berbeda total dari tema Warm Paper/Terracotta Assetika** dan dapat disesuaikan secara live melalui `/settings/appearance`.

---

## 1. Prinsip Desain & Batasan Wajib (*The Floor*)

1. **Dual Mode (`Operate` vs `Read`):**
   - **Operate Mode** (`/dashboard`, `/assets`, `/assets/*`, `/settings/*`, `/handover`, `/tickets`): Prioritaskan kejelasan scanability, kepadatan tabel (`13px`–`14px` row), konsistensi kontrol, dan respons cepat (`150–200ms`).
   - **Read Mode** (`/kb/[slug]`, `/portal/kb/[slug]`): Gunakan lebar baca nyaman `max-w-[65ch]`, body `16px` dengan *line-height* `1.6`, tanpa distraksi tabel padat.
2. **Pastel Light & Twilight Dark Surfaces + Theme Toggle Wajib:**
   - Canvas default Light Mode menggunakan `#f8f7fc` dengan kartu `#ffffff` dan band tonal pastel (`--pastel-lavender`, `--pastel-mint`, `--pastel-peach`, `--pastel-blush`).
   - Dark Mode (`next-themes` `class="dark"`) menggunakan `#161522` canvas, `#1e1c2e` kartu, dan surface pastel twilight (`#27233f`, `#1d322e`, `#352921`, `#36222c`).
   - Tersedia `<ThemeToggle />` (`Light` / `Dark` / `System`) di halaman Auth, Admin Console header, Portal header, serta di `/settings/appearance`.
3. **Runtime Customization (`BrandingProvider` + `/settings/appearance`):**
   - Pengguna dapat mengubah **App Name**, **Short Sidebar Name**, **Console Subtitle**, **Portal Title**, **Brand Mark Icon**, **5 Preset Pastel** (*Lavender Mist*, *Mint Breeze*, *Sky Periwinkle*, *Rose Quartz*, *Peach & Sage*), **Custom Accent Hex Generator**, **Corner Radius** (`0.5rem`, `0.75rem`, `1rem`), dan **Font Pairing** (`Plus Jakarta Sans`, `Inter`, `DM Sans`, `Nunito Sans` + `JetBrains Mono`, `IBM Plex Mono`, `Fira Code`) secara live via CSS variables (`--app-font-sans`, `--app-font-mono`, `:root` / `.dark`).
4. **Satu Lapisan Kontainer (No Card Inside a Card):**
   - Gunakan garis batas tipis `1px solid var(--border)` dan `<Separator />`. **Dilarang** menaruh `<Card>` di dalam `<Card>` lain (gunakan tonal background `bg-secondary` atau band `--pastel-*`).
   - Jika `<CardHeader>` memakai background penuh (`bg-(--pastel-lavender)`), `<Card>` wajib menggunakan `pt-0` agar tidak muncul celah putih di atas header.
5. **Tipografi Label & Tabel (Anti Tracked-Caps):**
   - Header tabel `<th>`, `<label>`, dan judul grup sidebar **wajib sentence-case tanpa `uppercase` ataupun `tracking-wider`**.
   - Font monospace (`--font-mono`, `tabular-nums`) **khusus** untuk kode aktual (`DB/NB/261207/007`, `DBNBFAT-001`, `HANDOVER/DB/HO/2612/0001`), serial number, nominal uang, tanggal ISO, dan countdown SLA.
6. **Wajib Prefix Icon pada Badge Status/Priority:**
   - Setiap badge status/priority wajib menampilkan ikon Lucide di sisi kiri (`data-icon="inline-start"`) — bukan titik dekoratif semata.
7. **Layout IT Asset Management yang Seragam (`ItamSectionHeader` + `ItamKpiCard`):**
   - Keempat sub-modul IT Assets (**Inventory** `/assets`, **Replacements Planner** `/assets/replacements`, **Transactions** `/assets/transactions`, **Transfers** `/assets/transfers`) memakai `<ItamSectionHeader />` (Breadcrumb + Title + Actions + section tab switcher) dan 4-tile `<ItamKpiCard />` strip di atas kartu tabel utama.

---

## 2. Design Tokens Aktual (`src/app/globals.css` — Tailwind CSS v4 + `shadcn/ui`)

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css";

@custom-variant dark (&:is(.dark *));

@theme inline {
  --font-sans: var(--app-font-sans, var(--font-plus-jakarta)), ui-sans-serif, system-ui, sans-serif;
  --font-mono: var(--app-font-mono, var(--font-jetbrains-mono)), ui-monospace, monospace;
  --font-heading: var(--font-sans);
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-brand-accent: var(--brand-accent);
  --color-pastel-lavender: var(--pastel-lavender);
  --color-pastel-mint: var(--pastel-mint);
  --color-pastel-peach: var(--pastel-peach);
  --color-pastel-blush: var(--pastel-blush);
  --color-chart-1: var(--chart-1);
  --color-chart-2: var(--chart-2);
  --color-chart-3: var(--chart-3);
  --color-chart-4: var(--chart-4);
  --color-chart-5: var(--chart-5);
  --color-sidebar: var(--sidebar);
  --color-sidebar-foreground: var(--sidebar-foreground);
  --color-sidebar-primary: var(--sidebar-primary);
  --color-sidebar-primary-foreground: var(--sidebar-primary-foreground);
  --color-sidebar-accent: var(--sidebar-accent);
  --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
  --color-sidebar-border: var(--sidebar-border);
  --color-sidebar-ring: var(--sidebar-ring);
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);
  --radius-2xl: calc(var(--radius) * 1.8);
  --radius-3xl: calc(var(--radius) * 2.2);
  --radius-4xl: calc(var(--radius) * 2.6);
}

:root {
  --radius: 0.75rem;
  --background: #f8f7fc;
  --foreground: #1e1b2e;
  --card: #ffffff;
  --card-foreground: #1e1b2e;
  --popover: #ffffff;
  --popover-foreground: #1e1b2e;
  --primary: #5e5ce6;
  --primary-foreground: #ffffff;
  --secondary: #efecfa;
  --secondary-foreground: #2f2a4a;
  --muted: #f2f0f9;
  --muted-foreground: #5c5874;
  --accent: #e7f6f1;
  --accent-foreground: #184a3d;
  --destructive: #d94a64;
  --destructive-foreground: #ffffff;
  --border: #e6e2f2;
  --input: #dad4eb;
  --ring: #6c69ee;
  --brand-accent: #8b7cf6;
  --pastel-lavender: #ece8fc;
  --pastel-mint: #e4f6ef;
  --pastel-peach: #fdf1e4;
  --pastel-blush: #fce9ef;
  --chart-1: #828cf8;
  --chart-2: #6ecab6;
  --chart-3: #f29cb0;
  --chart-4: #f3bd7d;
  --chart-5: #b299e6;
  --sidebar: #f3f1fa;
  --sidebar-foreground: #1e1b2e;
  --sidebar-primary: #5e5ce6;
  --sidebar-primary-foreground: #ffffff;
  --sidebar-accent: #e8e4f8;
  --sidebar-accent-foreground: #1e1b2e;
  --sidebar-border: #e6e2f2;
  --sidebar-ring: #6c69ee;
}

.dark {
  --background: #161522;
  --foreground: #f1effa;
  --card: #1e1c2e;
  --card-foreground: #f1effa;
  --popover: #1e1c2e;
  --popover-foreground: #f1effa;
  --primary: #a5a3f8;
  --primary-foreground: #161522;
  --secondary: #28253c;
  --secondary-foreground: #ebe8fa;
  --muted: #242136;
  --muted-foreground: #afa9c9;
  --accent: #223833;
  --accent-foreground: #a8e8d8;
  --destructive: #f07b90;
  --destructive-foreground: #161522;
  --border: #302c47;
  --input: #393454;
  --ring: #a5a3f8;
  --brand-accent: #b0a3ff;
  --pastel-lavender: #27233f;
  --pastel-mint: #1d322e;
  --pastel-peach: #352921;
  --pastel-blush: #36222c;
  --sidebar: #1a1828;
  --sidebar-foreground: #f1effa;
  --sidebar-primary: #a5a3f8;
  --sidebar-primary-foreground: #161522;
  --sidebar-accent: #28253c;
  --sidebar-accent-foreground: #f1effa;
  --sidebar-border: #302c47;
  --sidebar-ring: #a5a3f8;
}
```

### Semantic Status & Priority Tokens (`--status-*`)

| Tone (`color_tone`) | Light (`bg` / `text` / `border`) | Dark (`bg` / `text` / `border`) | Pemakaian Domain |
| :--- | :--- | :--- | :--- |
| `emerald` | `#e5f6ef` / `#1b5e47` / `#bae4d3` | `rgba(124,217,198,0.16)` / `#92e5d4` / `#2c574e` | `Ready to Deploy`, `In Stock`, `Signed`, `Resolved` |
| `sky` | `#eaeffe` / `#2b4b9c` / `#c9d8fc` | `rgba(158,166,255,0.16)` / `#b8beff` / `#384178` | `Deployed`, `In Progress`, `Handover Issued`, `Medium` |
| `amber` | `#fef3e2` / `#8c5111` / `#fad8ab` | `rgba(245,198,137,0.16)` / `#f7cfa0` / `#614929` | `In Repair`, `Pending Signature`, `Low Stock`, `High` |
| `rose` | `#fdecef` / `#9c2940` / `#f7c3cd` | `rgba(245,168,186,0.16)` / `#f8b8c7` / `#663342` | `Broken`, `Out of Stock`, `SLA Breached`, `Critical` |
| `purple` | `#f1ecfe` / `#543294` / `#dacbfa` | `rgba(195,172,240,0.18)` / `#d4c1f7` / `#4d3c73` | `Loaner / Borrowed`, `Transfer`, `CAB Review` |
| `stone` | `#efedf6` / `#4f4a66` / `#dad5ea` | `rgba(175,169,201,0.14)` / `#c9c3de` / `#39344f` | `Draft`, `Disposed`, `Closed`, `Audit` |

---

## 3. Tipografi & Skala Kepadatan (`next/font/google`)

Font dimuat di `src/app/layout.tsx` dan di-switch live melalui `--app-font-sans` dan `--app-font-mono`:
- **UI Sans Pilihan:** `Plus Jakarta Sans` (default), `Inter`, `DM Sans`, `Nunito Sans`
- **Monospace Pilihan:** `JetBrains Mono` (default), `IBM Plex Mono`, `Fira Code` (`tabular-nums`)

| Elemen | Ukuran / Line Height | Bobot | Class Tailwind |
| :--- | :--- | :---: | :--- |
| **KPI Dashboard / Card** | `24px–28px` | 700 | `text-2xl font-bold tracking-tight tabular-nums` |
| **Page Title** | `24px / 32px` | 600 | `text-2xl font-semibold tracking-tight` |
| **Card / Sheet Title** | `16px / 24px` | 600 | `text-base font-semibold` |
| **Prose Read Mode (KB)** | `16px / 26px` | 400 | `text-base leading-[1.6] max-w-[65ch]` |
| **Body / Input** | `14px / 20px` | 400/500 | `text-sm` |
| **Table Cell / Meta** | `12px–14px` | 400/500 | `text-xs` / `text-sm` |
| **Table Head / Label** | `12px / 16px` | 500/600 | `text-xs font-medium` *(sentence-case, untracked)* |

---

## 4. App Shell & Komponen Domain `shadcn/ui`

### 4.1 Console Layout (`(dashboard)` — `SidebarProvider` Collapsible Icon)
```text
┌──────────────────────────────────────────────────────────────────────────────────┐
│ HEADER (h-14, sticky, bg-card/90 backdrop-blur-md, border-b)                     │
│ [SidebarTrigger] | [Entity Badge] [Demo Mode]     [ThemeToggle] [Bell] [Profile] │
├──────────────────────────┬───────────────────────────────────────────────────────┤
│ SIDEBAR (collapsible)    │ MAIN CANVAS (p-4 md:p-6, max-w-[1600px] mx-auto)      │
│ • Overview               │                                                       │
│   Dashboard              │  <ItamSectionHeader /> (Breadcrumb + CTA + SectionTab)│
│ • IT Asset Management    │  4-Tile <ItamKpiCard /> Grid (lavender/mint/peach/bl) │
│   ▸ IT Assets            │  ┌─────────────────────────────────────────────────┐  │
│     • Inventory          │  │ <Tabs Filter> <ViewMode> | <Search & Filters>   │  │
│     • Replacements Plan  │  ├─────────────────────────────────────────────────┤  │
│     • Transactions       │  │ <DataTable /> / <StatusBoard /> / <Ledger />    │  │
│     • Transfers          │  └─────────────────────────────────────────────────┘  │
│   Consumables / Comp ... │                                                       │
│ • Handover & ServiceDesk │                                                       │
│ • Operations & Admin     │                                                       │
│   Stock Opname           │                                                       │
│   Appearance & Branding  │                                                       │
│   Master Data & IAM      │                                                       │
└──────────────────────────┴───────────────────────────────────────────────────────┘
```

### 4.2 Komponen Domain & Pola Layout Terimplementasi
1. **`<CodeTagBadge />`** (`src/modules/itam/components/asset-badges.tsx`): Pill monospace (`font-mono text-xs bg-secondary border px-2 py-0.5 rounded-md tabular-nums`) dengan tombol copy opsional dan override `className="bg-card"` saat ditaruh di atas header `bg-(--pastel-lavender)`.
2. **`<ItamSectionHeader />` & `<ItamKpiCard />`** (`src/modules/itam/components/itam-section-header.tsx`): Header terpadu + switcher tab 4 halaman IT Assets + 4 kartu KPI pastel seragam.
3. **Asymmetric 2-Column Workspace (`xl:grid-cols-[minmax(0,1fr)_360px]`)**: Dipakai di `/assets/new`, `/assets/[id]/edit`, `/assets/[id]`, dan `/settings/appearance` dengan panel kanan `xl:sticky xl:top-20 xl:self-start` berisi preview live, QR thermal sticker, dan tombol aksi utama.
4. **Auth Split Layout (`(auth)/layout.tsx`)**: Panel kiri pastel lavender (identitas aplikasi dinamis + 3 pilar platform) & panel kanan form terpusat dengan `<ThemeToggle />`.
5. **Quick Inspector & Lifecycle Modals**: `<Sheet>` di `/assets` serta modal `<Dialog>` untuk `CheckoutAssetDialog`, `CheckinAssetDialog`, `LogMaintenanceDialog`, `QrLabelDialog`, dan `NewTransferModalBody`.

---

## 5. Interactive States, Motion, Loading & Aksesibilitas

1. **8 State Wajib di Setiap Kontrol Interaktif:** `default`, `hover`, `focus-visible`, `active`, `disabled` (`opacity-50 pointer-events-none`), `loading`, `error` (`aria-invalid="true"` + pesan field), dan `selected`.
2. **Aturan Motion:** Hindari `transition: all` maupun animasi layout; gunakan `transform`/`opacity` + dukungan `@media (prefers-reduced-motion: reduce)`.
3. **Loading & Overlay Rules:** Gunakan `<Skeleton />` di `<Suspense>` boundary (wajib untuk Next.js 16 `cacheComponents`); semua `<Popover>`, `<DropdownMenu>`, `<Select>` memakai Radix Portal.
4. **Konfirmasi Destruktif:** Aksi destruktif (`Delete Asset`, `Retire Asset`) wajib memakai `<AlertDialog>`.

---

## 6. Komponen `shadcn/ui` Terpasang (`radix-nova`)

Komponen sudah terpasang di `src/components/ui/`:
`alert-dialog`, `alert`, `avatar`, `badge`, `breadcrumb`, `button`, `calendar`, `card`, `chart`, `checkbox`, `command`, `dialog`, `dropdown-menu`, `field`, `input-group`, `input`, `label`, `popover`, `select`, `separator`, `sheet`, `sidebar`, `skeleton`, `sonner`, `spinner`, `switch`, `table`, `tabs`, `textarea`, `tooltip`.

> Catatan Windows CLI: jalankan `.\node_modules\.bin\shadcn.cmd add <komponen>` untuk menambah komponen baru tanpa terkena issue `npm_config_allow_scripts` pada `npx`.
