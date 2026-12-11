# 02 — Financial Valuation Dashboard

> **Sumber Assetika:** `app/Http/Controllers/FinanceDashboardController.php` + `resources/views/pages/dashboard/finance.blade.php`
> **Sumber Next.js:** `/dashboard/finance` → `FinanceModuleDashboard` (`src/components/dashboard/finance-dashboard.tsx`) + `computeFinanceDashboardMetrics` (`src/modules/itam/finance-utils.ts`)
> **Route Assetika:** `GET /finance-dashboard` (`finance-dashboard`) · **Route Next.js target:** `/c/[companyCode]/dashboard/finance`, `/g/dashboard/finance`

Dashboard valuasi modal: biaya perolehan, nilai buku, depresiasi garis lurus, sebaran biaya per kategori/departemen, dan tren belanja.

---

## 1. Header

| Elemen | Copy |
| :--- | :--- |
| Title | `Financial & Capital Valuation` |
| Subtitle | `Real-time asset valuation, capital spend trends, and straight-line depreciation metrics.` |
| Secondary action | `Export Valuation` (ikon `download`) → export aset |
| Primary action | `Depreciation Config` (ikon `settings`) → konfigurasi depresiasi |

---

## 2. Bento Row 1 (Hero + 2 KPI)

### 2.1 Hero Card — `Financial Valuation`
- Eyebrow: `Financial Valuation`
- Title: `Capital Fleet & Book Value`
- Big value: **`totalPurchaseCost`** (`Rp ...`), caption `total historical acquisition cost`
- Rasio:
  - `bookValueRatio = round(totalBookValue / totalPurchaseCost * 100)` (0 bila total = 0)
  - `depreciatedRatio = max(0, 100 - bookValueRatio)`
- Distribution bar — label `Valuation Retained`, kanan `{bookValueRatio}% Book Value`
  - Segmen emerald: Book Value (`totalBookValue`, `bookValueRatio%`)
  - Segmen merah: Depreciated (`totalDepreciated`, `depreciatedRatio%`)
- Legend (2 kolom): `Current Book Value` (emerald) & `Total Depreciated` (merah), masing-masing `Rp ...`, link ke konfigurasi depresiasi.

### 2.2 KPI — `Current Book Value`
- Tone `success`, icon `trending-up`, value `Rp {totalBookValue}`, description `Remaining net value after depreciation`, link depresiasi.

### 2.3 KPI — `Total Depreciated`
- Tone `danger`, icon `trending-down`, value `Rp {totalDepreciated}`, description `Accumulated value loss to date`, link depresiasi.

---

## 3. KPI Row 2 (4 kartu)

| Title | Icon | Value | Description | Tone | Link |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Total Purchase Cost` | `dollar-sign` | `Rp {totalPurchaseCost}` | `Initial acquisition cost of all assets` | brand | `/assets` |
| `Avg Asset Cost` | `pie-chart` | `Rp {avgAssetCost}` | `Average cost per registered unit` | info | `/assets` |
| `Fully Depreciated` | `clock` | `{fullyDepreciatedCount}` | `Units with zero remaining book value` | warning | `/assets` |
| `Depreciation Rate` | `activity` | `{depreciatedRatio}%` | `Overall capital write-off ratio` | info | `/master/depreciations` |

Definisi:
- `totalPurchaseCost = Asset::whereNotNull('purchase_cost')->sum('purchase_cost')`.
- `totalBookValue = sum(a.book_value ?? a.purchase_cost)` untuk aset ber-`purchase_cost`.
- `totalDepreciated = max(0, totalPurchaseCost - totalBookValue)`.
- `avgAssetCost = totalPurchaseCost / count(assets where purchase_cost > 0)`.
- `fullyDepreciatedCount` = jumlah aset dengan `book_value <= 0` (dari koleksi ber-`purchase_cost`).

---

## 4. Chart Row (3 chart)

### 4.1 `Cost by Category` — `Top 5 categories by initial spend`
- Donut top 5 kategori berdasarkan total `purchase_cost`.
- Legend di bawah chart: titik warna + nama kategori + `(Rp ...)`.
- Center text: total spend (disingkat `M`/`B` bila besar).
- Empty state: `No category spend data available`.

### 4.2 `Valuation by Department` — `Top departments by asset allocation capital`
- Donut top 5 departemen berdasarkan total `purchase_cost`.
- Legend: nama departemen + `(Rp ...)`.
- Empty state: `No department spend data available`.

### 4.3 `Acquisition Spend Timeline` — `Monthly capital expenditure ({selectedYear})`
- Line chart 12 bulan (Jan–Des) `SUM(purchase_cost)` untuk tahun terpilih.
- Year selector (dropdown `purchaseYears`, desc) → query `?purchase_year=YYYY`.
- Gradient fill, tick Y disingkat `Rp {n}M`.
- Empty state: `No purchase spend data for {year}`.

---

## 5. Data Tables (2 kolom)

### 5.1 `Highest Value Assets`
- Description: `Top IT assets by initial purchase cost`
- Kolom: `Asset Code / Name` | `Category` | `Purchase Cost` | `Book Value`
- Baris: top 5 aset `orderByDesc('purchase_cost')`.
  - Identitas: `asset_code`/`asset_tag`/`name` + subteks `brand • product`.
  - Category: `product.category.name` (fallback `Uncategorized`).
- Footer: `View All Assets` → `/assets`.
- Empty state: `No asset cost data available` / `High-value acquisitions will be listed here.`

### 5.2 `Fully Depreciated Assets`
- Description: `Assets with zero remaining book value`
- Kolom: `Asset Code / Name` | `Purchase Date` | `Cost` | `Status`
- Baris: hingga 5 aset `book_value <= 0`.
  - Purchase Date: `M d, Y` (fallback `-`).
  - Status: badge danger `Fully Depreciated`.
- Footer: `View All Assets` → `/assets`.
- Empty state: `No fully depreciated assets` / `All registered assets currently hold active book valuation.`

---

## 6. Kontrak Data (Next.js)

| Kebutuhan | Sumber / Util | Catatan |
| :--- | :--- | :--- |
| `totalPurchaseCostIdr` | `computeFinanceDashboardMetrics` | sudah ada |
| `totalBookValueIdr` | idem | sudah ada |
| `totalAccumulatedDepreciationIdr` | idem | padanan `totalDepreciated` |
| `avgAssetCostIdr` | idem | sudah ada |
| `depreciatedPct` | idem | untuk Depreciation Rate |
| `fullyDepreciatedAssets` | idem | untuk count + tabel |
| `costByCategory` | idem | tabel saat ini; tambahkan data donut |
| `costByDepartment` | idem | tabel saat ini; tambahkan data donut |
| `spendByYear` | idem | tambahkan turunan bulanan untuk line chart tahun terpilih |
| `highValueAssets` | idem | sudah ada |

### Pemetaan komponen Next.js yang sudah ada

| Section Assetika | Komponen Next.js | Aksi |
| :--- | :--- | :--- |
| Header + action | `DashboardModuleHeader` (`activeModule="finance"`) | tambah tombol `Export Valuation` + `Depreciation Config` |
| KPI `Total Purchase Cost` | `FinanceModuleDashboard` | Sudah |
| KPI `Current Net Book Value` | `FinanceModuleDashboard` | Sudah (ubah label ke `Current Book Value` bila ingin identik) |
| KPI `Accumulated Depreciation` | `FinanceModuleDashboard` | Sudah (= Total Depreciated) |
| KPI `Consumables, Parts & Licenses` | `FinanceModuleDashboard` | **Pertahankan** sebagai tambahan Next.js (tidak ada di Assetika) |
| KPI `Avg Asset Cost`, `Fully Depreciated`, `Depreciation Rate` | — | **Tambah** |
| Hero distribution bar | — | **Tambah** |
| Donut `Cost by Category`, `Valuation by Department` | Tabel | **Tambah** versi donut |
| Line `Acquisition Spend Timeline` + year selector | `spendByYear` (list) | **Tambah** line chart bulanan |
| `Highest Value Assets` | `Top High-Value Assets` | Sudah |
| `Fully Depreciated Assets` | `CAPEX Timeline & Fully Depreciated` | Sudah (padanan) |

---

## 7. Catatan Teknis Porting

- Laravel memakai `YEAR(purchase_date)`/`MONTH(purchase_date)` (MySQL). Di PostgreSQL/Drizzle gunakan `date_part('year', purchase_date)` / `extract(month ...)`.
- `book_value` di Laravel adalah accessor dari relasi `depreciation`; di Next.js sudah dihitung `finance-utils.ts` (straight-line + salvage floor). Pastikan formula sama: `max(salvage, purchase - ((purchase - salvage) * bulan_terpakai / umur_bulan))`.
- Tahun default = tahun purchase terbaru; jika tidak ada data → tahun berjalan.

---

## 8. Checklist Parity

- [ ] Header + `Export Valuation` + `Depreciation Config`.
- [ ] Hero: total cost, rasio BV/Depresiasi, 2-segmen bar, legend.
- [ ] 6 KPI sesuai copy/tone (4 wajib Assetika + 2 tambahan Next.js opsional).
- [ ] Donut Category + Department + line Spend Timeline (year selector).
- [ ] 2 tabel dengan kolom & empty state identik.
- [ ] Semua nominal `monoValue` Rupiah.
- [ ] Tidak ada data dummy.
