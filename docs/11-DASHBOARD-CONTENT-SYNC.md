# Dashboard Content Sync — Assetika → Next.js ITSM

> Dokumen ini adalah **kontrak konten** untuk menyamakan isi (content parity) seluruh dashboard legacy **Assetika** (`C:\laragon\www\assetika`) dengan dashboard **nextjs-itsm**. Tujuannya: setiap KPI, chart, tabel, filter, dan aksi di dashboard Next.js memiliki padanan konten yang eksplisit dengan versi Laravel — bukan sekadar "mirip", tetapi angka, label, sumber data, dan perilakunya sama.
>
> Dokumen turunan per-dashboard ada di folder **[dashboards/](./dashboards/README.md)**. Aturan visual/spasial mengacu ke [10-UIUX-STANDARDIZATION.md](./10-UIUX-STANDARDIZATION.md) dan token warna ke [04-DESIGN-SYSTEM.md](./04-DESIGN-SYSTEM.md).

---

## 1. Prinsip Penyelarasan

1. **Content parity, bukan visual copy.** Assetika memakai Tailwind mentah; Next.js memakai `shadcn/ui` + token Pastel/Twilight. Yang wajib sama adalah **isi** (judul, KPI, chart, kolom tabel, angka, sumber data, filter). Tampilan mengikuti design system Next.js.
2. **Bahasa UI tetap English.** Semua label/copy yang tertulis di dokumen ini adalah copy final yang dipakai di UI (mengikuti kebijakan bahasa di [README.md](./README.md#kebijakan-bahasa-aplikasi-application-ui-language)).
3. **Mata uang Rupiah.** Format `Rp {{ number_format($v, 0, ',', '.') }}` di Laravel setara `formatIdr(v)` di Next.js (`id-ID`, tanpa desimal).
4. **Satu sumber angka.** Semua metrik harus diturunkan dari store/DB yang sama dengan halaman modul (ITAM, consumables, components, licenses, tickets) — bukan angka hardcode dummy. Jika data kosong, tampilkan **empty state**, bukan angka palsu.
5. **Aksi harus hidup.** Setiap kartu KPI yang di Assetika punya `:url` wajib menjadi link ke daftar terfilter di Next.js (bukan tombol mati).
6. **Filter global + filter per-chart.** Jika dashboard punya filter status/priority/category/year/month, filter global berlaku ke KPI, chart, dan tabel sekaligus; filter per-chart hanya ke chart itu.
7. **Responsif & dark mode.** Wajib diuji pada breakpoint `sm`, `lg`, `xl` dan mode Light (Pastel) & Dark (Twilight).

---

## 2. Inventaris Dashboard & Pemetaan Rute

| # | Dashboard | Label Sidebar | Rute Assetika | Controller | Blade View | Target Next.js |
| :-: | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | **IT Assets Control** | `IT Assets Control` | `GET /` → `dashboard` | `DashboardController@index` | `pages/dashboard/it-assets.blade.php` | `/dashboard/assets` → `AssetsModuleDashboard` (+ ringkasan di `/dashboard`) |
| 2 | **GA & Facilities** | `GA & Facilities` | `GET /ga-dashboard` → `ga-dashboard` | `GaDashboardController@index` | `pages/dashboard/ga-assets.blade.php` | Belum dibangun (modul `ga-assets` deferred) — lihat catatan §6 |
| 3 | **Financial Valuation** | `Financial Valuation` | `GET /finance-dashboard` → `finance-dashboard` | `FinanceDashboardController@index` | `pages/dashboard/finance.blade.php` | `/dashboard/finance` → `FinanceModuleDashboard` |
| 4 | **Support Tickets** | `Support Tickets` | `GET /ticket-dashboard` → `ticket-dashboard` | `TicketDashboardController@index` | `pages/dashboard/tickets.blade.php` | `/dashboard/service-desk` → `ServiceDeskModuleDashboard` |
| 5 | **E-commerce (Template)** | — (tidak di sidebar) | Tidak ada rute | — | `pages/dashboard/ecommerce.blade.php` | Tidak perlu diporting (template demo TailAdmin) |

**Dashboard aktif yang wajib disamakan: #1, #3, #4.** #2 (GA) hanya diporting ketika modul GA mulai dibangun. #5 diarsipkan sebagai referensi komponen (metrics/sales/target/demographic/recent orders) dan **tidak** menjadi dashboard operasional.

---

## 3. Aturan Umum Konten per Dashboard

Semua dashboard Assetika mengikuti pola tata letak berikut. Next.js wajib mereplikasi **urutan section** ini:

```text
1. Header bar        : Judul + subtitle + action buttons (Add / Export / Filter / dst.)
2. Bento row 1       : Hero card (2/4 kolom) + 2 KPI prioritas
3. KPI row 2         : 4 KPI sekunder (grid 4 kolom)
4. Chart row 1       : 2-3 donut / pie (legend di bawah chart)
5. Chart row 2       : 2 bar / line chart
6. Activity hub      : 1-2 kartu tab (toggle dataset + timeframe 12m/30d/7d/24h)
7. Data tables       : grid 2 kolom (atau 1 kolom penuh untuk tickets)
```

### 3.1 Header
- Judul `text-xl/2xl font-bold`, subtitle `text-xs text-muted-foreground`.
- Grup aksi kanan: primary (`bg-brand-500`) + secondary outline + filter/export.
- Link aksi yang WAJIB ada per dashboard:

| Dashboard | Primary action | Secondary actions |
| :--- | :--- | :--- |
| IT Assets | `Add IT Asset` → `/assets/new` | `Export Data`, `Bulk Checkout` |
| Finance | `Depreciation Config` → `/master/depreciations` | `Export Valuation` → export assets |
| GA | `Add GA Asset` → GA create | `Inventory List` → GA index |
| Tickets | `New Ticket` → ticket create | `Filter Options` (panel), `Export` (with current query) |

### 3.2 Hero Card
- Label kecil uppercase (contoh `Hardware Fleet`, `Financial Valuation`, `Support Operations`).
- Angka besar total (`text-3xl/4xl font-extrabold tabular-nums`).
- **Multi-segment distribution bar** (`h-2.5 rounded-full`) yang memecah total menjadi status.
- Legend di bawah bar: titik warna + label + jumlah, tiap item adalah link ke daftar terfilter.

### 3.3 KPI Card (Small Box)
- Anatomi: icon, title, value (mono untuk uang), description, warna tone (`success`/`danger`/`warning`/`info`/`brand`).
- Jangan dua tone sama bersebelahan (lihat [10-UIUX-STANDARDIZATION.md](./10-UIUX-STANDARDIZATION.md#4-kpi-cards--keseimbangan-tonal)).
- `value` uang wajib `monoValue`/`font-mono tabular-nums`.

### 3.4 Chart
- **Donut**: `cutout: '60%'`, center text menampilkan total, border 2px mengikuti background (dark `#0f172a`, light `#ffffff`), legend kustom di bawah chart (bukan legend bawaan), tooltip `displayColors:false` untuk line/bar.
- **Line**: gradient fill, `tension: 0`, point radius 0 (hover 5), grid Y dash `[4,4]`, tick mata uang disingkat (`Rp 12M`).
- **Bar**: `borderRadius` top 8px, `barThickness: 28`.
- Palet default: `#3b82f6` (blue), `#22c55e` (green), `#f97316` (orange), `#8b5cf6` (purple), `#06b6d4` (cyan), `#ef4444` (red). Status IT memakai palet khusus (lihat dokumen IT Assets).
- **Empty state chart**: teks `No <dataset> data available` di tengah pada tinggi chart.

### 3.5 Data Table
- Komponen `dashboard-table`: title, description, header kolom, body, footer link.
- Kolom utama = identitas (kode/nama + subteks brand/model).
- Badge status memakai warna sumber (`status.color`) fallback `primary`.
- Baris pertama bisa memuat badge tambahan (mis. `Overdue (12d)`, `Due 24 Dec`).
- **Empty state tabel**: icon bulat + judul + deskripsi, `colspan` penuh.

### 3.6 Format & Interaksi
- Tanggal: `M d, Y` (mis. `Dec 10, 2026`) atau `M d, H:i` untuk aktivitas.
- Persentase: integer (`round`) untuk rasio fleet, 1 desimal untuk tren.
- Timeframe chart: tombol `12m / 30d / 7d / 24h`, default `30d` (kecuali tren tahunan default 12 bulan).
- Tooltip/tema chart mengikuti dark mode saat runtime.

---

## 4. Matriks Kesiapan (Parity Matrix)

Status konten Next.js saat dokumen ini dibuat (`src/components/dashboard/`):

| Dashboard | KPI Assetika | Chart Assetika | Tabel Assetika | Filter | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| IT Assets | 6 kartu | 7 chart + 2 activity hub | 4 tabel | Category | Sebagian (KPI 4, chart 2, tabel 2) |
| Finance | 6 kartu | 3 chart (2 donut + 1 line) + 2 tabel | 2 tabel | Year | Sebagian (4 KPI, tabel padanan) |
| GA & Facilities | 6 kartu | 5 chart (3 donut + 1 line + 1 bar) | 2 tabel | Year/Month | Belum ada |
| Support Tickets | 6 kartu | 6 chart + funnel | 1 tabel lebar | Status/Priority/Category/Year/Month | Sebagian (4 KPI, tabel queue) |
| E-commerce | 4 metrik | 4 chart | 1 tabel | — | Tidak diporting |

> Kolom "Status" harus diperbarui setelah implementasi. Detail per-item ada di dokumen masing-masing.

---

## 5. Urutan Pengerjaan (Disarankan)

1. **P0 — IT Assets Control**: modul paling matang, jadi acuan `useLiveDashboardMetrics`.
2. **P1 — Financial Valuation**: reuse `computeFinanceDashboardMetrics` + tambah 3 chart yang belum ada.
3. **P1 — Support Tickets**: tambah funnel + priority/type/category donut + filter global.
4. **P2 — GA & Facilities**: bangun bersama modul `ga-assets` (lihat §6).

---

## 6. Catatan GA & Facilities

`GaDashboardController` saat ini memakai **banyak nilai dummy** (total assets 142, asset value 850jt, vehicle fleet, reservation, condition, maintenance category). Saat diporting:

1. Ganti ke tabel GA asli (`ga_assets`, `ga_asset_assignments`, `ga_maintenance_logs`, `ga_asset_vehicles`, `asset_reservations`).
2. Pertahankan KPI: Total Assets, Asset Value, Active Assignments, Pending Maintenance, Vehicles, Tax Due Alerts (≤30 hari), Active Reservations, Maintenance Spend.
3. Jangan bawa dummy `142`/`850000000`/`[52,48,26,12,4]` ke produksi; sediakan seed demo terpisah bila perlu.

---

## 7. Definisi Selesai (Definition of Done)

Sebuah dashboard dianggap "selaras" bila:

- [ ] Semua KPI pada dokumen dashboard terkait muncul dengan nilai dari sumber data nyata.
- [ ] Semua chart punya judul, deskripsi, palet, tooltip, dan empty state yang sama.
- [ ] Semua tabel punya kolom identik (urutan & label) + footer link.
- [ ] Semua filter berfungsi dan memengaruhi KPI/chart/tabel sesuai cakupan.
- [ ] Semua aksi header berfungsi (create/export/bulk/filter).
- [ ] Semua KPI terkait status dapat diklik menuju daftar terfilter.
- [ ] Tampil rapi di Light/Dark dan breakpoint `sm/lg/xl`.
- [ ] Tidak ada angka dummy tersisa (kecuali di-seed eksplisit sebagai demo).
- [ ] Lulus `npm run lint` dan `npm run typecheck` (atau script proyek yang setara).
