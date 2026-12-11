# UI/UX Sizing, Layout & Design Standardization

> Standar acuan ukuran, spasi, tipografi, komponen, dan token warna untuk seluruh halaman view di **ITAM & ITSM Portal** (`nextjs-itsm`). Dokumen ini melengkapi [04-DESIGN-SYSTEM.md](./04-DESIGN-SYSTEM.md) sebagai aturan praktis implementasi agar seluruh modul dan portal memiliki proporsi visual yang konsisten, rapi, dan responsif di mode Light maupun Dark.

---

## 1. Tujuan & Prinsip Utama

1. **Proporsional & Konsisten**: Seluruh modul workspace (`/dashboard`, ITAM, Consumables, Components, Licenses, Finance, Service Desk, Operations, Stock Opname, handover, Master Data) memakai ritme vertikal, lebar kontainer, header, dan KPI card yang seragam.
2. **Pastel Light & Twilight Dark**: Permukaan menggunakan palet pastel lembut pada mode terang (`#f8f7fc`) dan twilight plum-slate pada mode gelap (`#161522`). Perubahan warna wajib melewati CSS variables di `src/app/globals.css` dan mapping di `src/lib/design-system.ts`.
3. **Dual Reading vs Operational Mode**:
   - **Operational / Workspace** (`DashboardShell`): Kontainer lebar hingga `max-w-[1440px]` untuk tabel padat, kanban/calendar, dan formulir cepat.
   - **Portal / End-User** (`PortalShell`): Kontainer lebih ringkas `max-w-[1280px]` agar nyaman dibaca pengguna akhir.
4. **No Card Inside a Card**: Hindari membungkus `Card` di dalam `Card` dengan border dan shadow bertingkat. Gunakan kontainer datar (`bg-muted` / `border-border`) atau pemisah baris ringan untuk sub-grup di dalam kartu.

---

## 2. Layout Kontainer & Ritme Vertikal Halaman

| Area | Lokasi Referensi | Class Standar |
| :--- | :--- | :--- |
| **Workspace Topbar** | `src/components/layout/dashboard-shell.tsx` | Sticky header tinggi `h-14` (`56px`), padding horizontal `px-4 md:px-6` |
| **Workspace `<main>`** | `src/components/layout/dashboard-shell.tsx` | `mx-auto flex w-full max-w-[1440px] min-w-0 flex-col gap-5 p-4 md:p-6` |
| **Portal `<main>`** | `src/components/layout/portal-shell.tsx` | `mx-auto flex w-full max-w-[1280px] min-w-0 flex-1 flex-col gap-5 p-4 md:p-6` |
| **Root Stack Halaman View** | Seluruh `*-view.tsx` / `*-dashboard.tsx` | `flex flex-col gap-5` (`20px` antar section utama) |

### Aturan Jarak Halaman
- Gunakan **`gap-5`** (`20px`) sebagai jarak vertikal utama antar section halaman (Header -> KPI Strip -> Filter Bar -> Konten/Tabel/Calendar).
- Jangan gunakan padding ekstra yang menggandakan padding `<main>` (`p-4 md:p-6`).
- Pastikan seluruh kontainer fleksibel memakai `min-w-0` agar tabel atau strip tab horizontal tidak membuat overflow pada viewport sempit.

---

## 3. Header Modul & Tab Strip Standar

Seluruh halaman modul dan sub-halaman operasional **wajib** memakai `ModuleSectionHeader` (`src/components/ds/module-section-header.tsx`) atau wrapper modulnya (`ItamSectionHeader`, `ConsumableSectionHeader`, `ComponentSectionHeader`, `LicenseSectionHeader`, `handoverSectionHeader`, `TicketSectionHeader`, `KbSectionHeader`, `StockCountSectionHeader`, `MasterSectionHeader`, `OperationsSectionHeader`, `DashboardModuleHeader`).

### Anatomi `ModuleSectionHeader`
1. **Breadcrumb**: `Dashboard / <Module> / <Active Tab>` menggunakan teks ringkas dan separator konsisten.
2. **Judul Halaman (`<h1>`)**: `text-2xl font-semibold tracking-tight text-foreground` (`24px`).
3. **Deskripsi Singkat**: `text-sm text-muted-foreground` (`14px`), maksimal 1-2 baris penjelas konteks.
4. **Action Group (Kanan Header)**: Jarak antar tombol `gap-2`. Gunakan tombol primary/secondary berukuran `size="sm"` (`h-7`, ringkas) secara seragam di seluruh aksi header (termasuk `ExportMenuButton`) agar sejajar dan tidak mendominasi judul.
5. **Horizontal Tab Strip** (jika modul memiliki sub-halaman):
   - Wadah strip: `flex items-center gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1`
   - Item tab: `px-3 py-1.5 text-sm font-medium rounded-lg`
   - Tab aktif: `bg-(--pastel-lavender) text-foreground shadow-xs`

> **Catatan Tailwind v4:** Selalu pakai kurung luar `bg-(--pastel-lavender)` atau utilitas yang terdaftar di `@theme inline` (`src/app/globals.css`). Jangan menulis `bg-[--var]` atau kelas arbitrer yang tidak konsisten.

---

## 4. KPI Cards & Keseimbangan Tonal

Gunakan komponen `KpiMetricCard` (`src/components/ds/module-section-header.tsx`) dengan `PASTEL_SURFACE_MAP` dari `src/lib/design-system.ts`.

### Grid & Dimensi KPI
- **4 Kolom (Standar Dashboard & Inventaris)**: `grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4`
- **3 Kolom (Ringkasan Ringkas / Sub-modul)**: `grid gap-3.5 sm:grid-cols-3`
- **Wadah Kartu KPI**: `rounded-2xl border border-border p-4`

### Tipografi di Dalam KPI Card
- **Label Metrik**: `text-xs font-medium text-muted-foreground`
- **Angka Standar (Count / Persentase)**: `text-2xl font-bold`
- **Angka Mata Uang / Kode (`monoValue={true}`)**: `font-mono text-xl font-bold` — **wajib** diaktifkan untuk nilai Rupiah / finansial panjang agar tetap muat rapi tanpa memaksa card melebar.

### Aturan Keseimbangan Pastel (`PastelSurfaceTone`)
- Empat tone yang tersedia: `"lavender"` | `"mint"` | `"peach"` | `"blush"`.
- **Jangan letakkan dua kartu dengan `PastelSurfaceTone` yang sama secara bersebelahan** dalam satu baris KPI. Variasikan berurutan (misalnya `lavender` -> `mint` -> `peach` -> `blush`).

---

## 5. Card, Toolbar Filter, Tabel & Badge Status

### Card (`src/components/ui/card.tsx`)
- Default `Card`: `rounded-xl bg-card py-(--card-spacing) ring-1 ring-foreground/10 [--card-spacing:--spacing(4)]`.
- Mode padat (`size="sm"`): `--card-spacing` turun menjadi `--spacing(3)` — cocok untuk panel ringkas atau summary sidebar.

### Control Bar / Toolbar Filter
Untuk bar filter di atas tabel atau kalender (seperti di `operations-calendar-view.tsx`):
- Wadah: `rounded-xl border border-border bg-card px-3.5 py-2.5 shadow-2xs`
- Pill filter / chip toggle: `h-8 px-2.5 text-xs rounded-lg`
- Input pencarian cepat: `h-8 w-52` (atau responsif `w-full sm:w-52`)
- Input lompat tanggal / select ringkas: `h-8 w-36 font-mono text-xs`
- Tombol aksi sekunder di toolbar: `size="sm"` (`h-8`)

### Tabel Data
- **Header Tabel (`<th>`)**: Gunakan **sentence case** (contoh: `Asset code`, `Assigned to`, `Purchase value`), **bukan** ALL CAPS, agar mudah dipindai.
- **Kolom Kode & Nominal**: Pakai `font-mono` (kode aset, nomor tiket, nomor handover, stok, nilai IDR).
- **Empty State**: Sajikan pesan singkat yang jelas dengan ikon kontekstual dari `ICON_REGISTRY` (`src/lib/design-system.ts`) dan CTA bila relevan.

### Badge & Chip Status
- Gunakan `StatusTone` & `TONE_CLASS_MAP` dari `src/lib/design-system.ts`.
- **Wajib sertakan prefix ikon Lucide** (`size-3` / `12px`) pada status badge sehingga status tidak bergantung pada warna saja (aksesibilitas color-blind & kontras).
- Jangan menaruh `<button>` interaktif di dalam `<button>` (misalnya `CodeChip` copy button di dalam card/row yang berupa `<button>` — gunakan wrapper `div`/`Link` terpisah atau sibling element untuk menghindari React hydration error).

---

## 6. Standar Asset Calendar & Grid Padat

Referensi implementasi: `src/modules/operations/components/operations-calendar-view.tsx`.

1. **Header & Filter**:
   - Gunakan `OperationsSectionHeader` (`activeSection="calendar"`) dengan tombol `+ Add Event` berukuran `size="sm"`.
   - Di bawah header, gunakan toolbar kontrol `rounded-xl border border-border bg-card px-3.5 py-2.5 shadow-2xs` berisi filter tipe event (`h-8 px-2.5 text-xs rounded-lg`), pencarian (`h-8 w-52`), pemilih tanggal (`h-8 w-36 font-mono text-xs`).
2. **Navigasi Kalender**:
   - Padding bar: `px-4 py-3`
   - Tombol `<` / `>`: ukuran `icon-sm`
   - Tombol `Today`: `size="sm"` (`h-8`)
   - Judul bulan/periode: `text-base sm:text-lg font-semibold`
   - Switcher tampilan: `Month | Week | Day | List`
3. **Sel Kalender Bulanan (Grid 7x6)**:
   - Tinggi baris: `gridAutoRows: "minmax(108px, auto)"` dengan `minHeight: "108px"`, padding `p-1.5`, jarak antar item `gap-1`.
   - Penanda angka tanggal: lingkaran `size-6 text-xs`.
   - Tint akhir pekan: `var(--muted)`.
   - Tint hari ini (*Today*): `var(--pastel-lavender)` dengan outline dalam `inset 0 0 0 1.5px var(--primary)`.
4. **Event Pills di Dalam Sel**:
   - Tampilkan maksimal **3 item** per sel (atau 2 pill + `+N more` bila jumlah event `> 3`) agar sel tidak melar ekstrem dan tetap seragam.
   - Bentuk pill: `rounded-md border px-2 py-0.5 text-[11px]` dengan aksen garis kiri `borderLeftWidth: "3px"` menggunakan token semantik `--status-sky-*`, `--status-amber-*`, `--status-rose-*`, `--status-emerald-*`, `--accent`, dan `--status-purple-*` sehingga kontras tetap terjaga di Light maupun Dark mode.

---

## 7. Daftar Token Warna Inti (`src/app/globals.css`)

| Token | Light Mode (`:root`) | Dark Mode (`.dark`) | Kegunaan |
| :--- | :--- | :--- | :--- |
| `--background` | `#f8f7fc` | `#161522` | Latar utama viewport |
| `--card` | `#ffffff` | `#1e1c2e` | Permukaan kartu & panel konten |
| `--foreground` | `#1e1b2e` | *Twilight ink* | Teks utama |
| `--primary` | `#5e5ce6` | `#a5a3f8` | Aksi utama, outline aktif, fokus |
| `--secondary` | `#efecfa` | *Dark plum* | Latar tombol sekunder / kontrol halus |
| `--muted` | `#f2f0f9` | *Muted slate* | Tint sel akhir pekan, sub-panel |
| `--border` | `#e6e2f2` | *Dark border* | Garis pemisah kartu, input, tabel |
| `--pastel-lavender` | `#ece8fc` | *Dark pastel* | Tab aktif, sel Today, KPI tone `lavender` |
| `--pastel-mint` | `#e4f6ef` | *Dark pastel* | KPI tone `mint` |
| `--pastel-peach` | `#fdf1e4` | *Dark pastel* | KPI tone `peach` |
| `--pastel-blush` | `#fce9ef` | *Dark pastel* | KPI tone `blush` |
| `--radius` | `0.75rem` | `0.75rem` | Radius dasar sistem |

---

## 8. Checklist Review UI/UX Sebelum Merge

Sebelum membuat atau memodifikasi halaman view baru, pastikan poin berikut terpenuhi:

- [ ] Container root memakai lebar shell standar (`max-w-[1440px]` untuk workspace atau `max-w-[1280px]` untuk portal) dan stack `flex flex-col gap-5`.
- [ ] Header memakai `ModuleSectionHeader` (atau wrapper modulnya) dengan judul `text-2xl font-semibold`, deskripsi `text-sm`, breadcrumb akurat, dan tombol aksi `size="sm"`.
- [ ] Grid KPI memakai `gap-3.5`, nilai mata uang memakai `monoValue`, dan tidak ada dua `PastelSurfaceTone` identik bersebelahan.
- [ ] Tidak ada `Card` bersarang di dalam `Card`.
- [ ] Header tabel menggunakan sentence case; kolom kode/nominal memakai `font-mono`.
- [ ] Semua status badge memakai `TONE_CLASS_MAP` dengan prefix ikon Lucide, tanpa `<button>` bersarang di dalam `<button>`.
- [ ] Seluruh warna mengacu pada CSS variables / `design-system.ts` (tidak hardcode hex di JSX) dan sudah dicek keterbacaannya pada Light & Dark mode.
