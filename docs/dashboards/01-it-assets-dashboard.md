# 01 — IT Assets Control Dashboard

> **Sumber Assetika:** `app/Http/Controllers/DashboardController.php` + `resources/views/pages/dashboard/it-assets.blade.php`
> **Sumber Next.js:** `/dashboard/assets` → `AssetsModuleDashboard` (`src/components/dashboard/module-dashboards.tsx`) + ringkasan `/dashboard` (`dashboard-overview.tsx`)
> **Route Assetika:** `GET /` (`dashboard`) · **Route Next.js target:** `/c/[companyCode]/dashboard/assets`, `/g/dashboard/assets`

Dashboard operasional armada hardware. Fokus: status deployment, lifecycle & usia, komponen/consumable, dan aktivitas checkout-maintenance-pembelian.

---

## 1. Header

| Elemen | Copy |
| :--- | :--- |
| Title | `IT Fleet Operations` |
| Subtitle | `Real-time deployment status, hardware lifecycle monitoring, and equipment inventory allocation.` |
| Primary action | `Add IT Asset` → `/assets/new` (ikon `plus`) |
| Secondary action | `Export Data` (ikon `download`) → export assets |
| Secondary action | `Bulk Checkout` (ikon `log-out`) → bulk checkout form |

---

## 2. Bento Row 1 (Hero + 2 KPI)

### 2.1 Hero Card — `Hardware Fleet`
- Eyebrow: `Hardware Fleet`
- Title: `Fleet Inventory & Deployment`
- Big value: **`totalAssets`** (count aset; `number_format`) + caption `total units cataloged`
- Kanan atas (bila `totalBookValue > 0`): `Book Value: Rp {totalBookValue}`
- Distribution bar — label `Deployment Ratio`, kanan `{deploymentRate}% Allocated` (`deploymentRate = round(deployed/totalAssets*100)`)
  - Segmen 1 (brand `#465fff`): `Deployed` = status `Deployed`
  - Segmen 2 (emerald `#12b76a`): `Ready` = status `Ready to Deploy`
  - Segmen 3 (amber `#f79009`): `Service` = status `Service`
  - Segmen 4 (red `#f04438`): `Broken` = status `Broken` + `Retired` (lihat variabel `brokenDisposal`; label legend `Broken`)
- Legend (4 kolom, tiap item link ke `/assets?status_id=<id>`): `Deployed`, `Ready`, `Service`, `Broken` (+ count).

### 2.2 KPI — `Ready to Deploy`
- Tone `success`, value `readyToDeploy`, description `Available for immediate allocation`, link `/assets?status_id=<ready>`.

### 2.3 KPI — `Active Loans`
- Tone `info` (atau `danger` bila ada overdue), value `activeLoansCount`, description dinamis:
  - jika `overdueLoansCount > 0`: `"{n} overdue loan(s)"`
  - selain itu: `All loans on schedule`
- Link ke transaksi aset tab `overdue`/`active`.
- Definisi: `activeLoansCount = AssetCheckout::currentlyCheckedOut()->whereNotNull('expected_return_date')->count()`; `overdueLoansCount = AssetCheckout::overdue()->count()`.

---

## 3. KPI Row 2 (4 kartu)

| Title | Icon | Value | Description | Tone | Link |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Hardware Components` | `cpu` | `totalComponentUnits` (count komponen) | `{installedComponents} installed • {readyComponents} in stock` | brand | `/components` |
| `Consumables Stock` | `package` | `totalConsumables` (sum qty) | `{lowCount} low stock item(s)` | brand, `danger` bila low > 0 | `/consumables` |
| `Aging Hardware (4+ Yrs)` | `clock` | count aset > 4 tahun | `Reached replacement lifecycle` | warning | `/assets/replacements` |
| `Ready for Sale` | `shopping-bag` | `readyForSale` | `Approved for liquidation & sale` | success | `/assets?status_id=<readyForSale>` |

Catatan definisi:
- `readyComponents` = komponen tanpa `assigned_asset_id`; `installedComponents` = komponen dengan `assigned_asset_id`.
- `totalConsumables` = `Consumable::sum('quantity')`.
- Aging: `purchase_date <= now-4y`, fallback `release_date`, fallback `created_at`.
- `readyForSale` = status `Ready for Sale` / `For Sale` / `Available for Sale`.

---

## 4. Chart Row 1 — 3 Donut

### 4.1 `Status Breakdown` — `Availability ratio`
- Donut status aset (hanya status dengan master category `IT Asset`).
- Filter dropdown: `All Categories` + daftar kategori IT (memfilter chart via `product.category_id`). Nilai dihitung ulang per kategori.
- Legend: titik warna + nama status + `(count)`.
- Palet status (khusus):
  - `Ready to Deploy` `#12b76a`, `Deployed` `#465fff`, `Borrowed` `#8b5cf6`, `Service` `#f79009`, `In Repair` `#f59e0b`, `Maintenance` `#d97706`, `Draft` `#06b6d4`, `Broken` `#f04438`, `Retired` `#64748b`, `Disposal` `#475569`, `Checked Out` `#3b82f6`, `Returned` `#10b981`, `Ready for Sale` `#ec4899`, `For Sale` `#f43f5e`, `Sold` `#059669`.
- Center text: total unit. Empty state: `No asset status data available`.

### 4.2 `Assets by Department` — `Top allocated departments`
- Donut top 5 departemen berdasarkan jumlah aset (`Department::withCount('assets')` desc).
- Tautan `View All` → `/master/departments`.
- Legend: nama departemen + `(count)`.
- Empty state: `No department asset data available`.

### 4.3 `Components Allocation` — `Stock & installation status ratio`
- Donut komponen 4 segmen:
  - `Ready in Stock` (`#12b76a`), `Installed on Asset` (`#465fff`), `Under Repair` (`#f79009`), `Retired / Scrapped` (`#ef4444`).
- `Under Repair` = status komponen `In Repair`/`Service`/`Maintenance`; `Retired / Scrapped` = `Scrapped`/`Broken`/`Retired`.
- Tautan `View All` → `/components`.
- Empty state: `No component unit data available`.

---

## 5. Chart Row 2 — 2 Bar

### 5.1 `Hardware Lifecycle & Age` — `Inventory unit count by age bracket`
- Bar chart bucket usia (dari `purchase_date ?? release_date ?? created_at`):
  `"< 1 Year"`, `"1-2 Years"`, `"2-3 Years"`, `"3-4 Years"`, `"4+ Years"`.
- Empty state: `No lifecycle data available`.

### 5.2 `Top Hardware Vendors` — `Inventory volume by brand / vendor`
- Bar top 5 brand berdasarkan jumlah aset (`Brand` → produk → aset, `whereNull(deleted_at)`).
- Fallback bila kosong: hitung produk per brand.
- Empty state: `No vendor volume data available`.

---

## 6. Activity Hub (2 kartu tab)

### 6.1 `Activity Hub` — tab `Checkouts & Returns` | `Maintenance & Service`
- Eyebrow `Activity Hub`.
- Timeframe toggle: `12m` / `30d` / `7d` / `24h` (default `30d`).
- Dataset `Checkouts & Returns`: 2 garis `checkouts` & `checkins` per periode.
- Dataset `Maintenance & Service`: hitung maintenance per periode (`start_date ?? created_at`).
- Empty state per tab: `No checkout/checkin timeline data available` / `No maintenance timeline data available`.

### 6.2 `Inflow & Usage` — tab `Asset Acquisitions` | `Consumable Distribution`
- Eyebrow `Inflow & Usage`.
- Timeframe toggle sama (`12m/30d/7d/24h`, default `30d`).
- Dataset `Asset Acquisitions`: jumlah aset per tanggal `purchase_date ?? release_date`.
- Dataset `Consumable Distribution`: total `quantity` transaksi `checkout` per tanggal `transaction_date` (24h memakai `created_at`).
- Empty state: `No purchase timeline data available` / `No consumable timeline data available`.

---

## 7. Data Tables (grid 2x2)

### 7.1 `Recent Asset Checkouts`
- Description: `Latest IT asset assignments to users`
- Kolom: `Item` | `Status` | `To User` | `Date`
- Baris: 5 checkout terbaru (`checked_out_at` desc).
  - Item: `asset_tag`/`name` + subteks `brand • product`.
  - Status: badge status aset; tambahan `Overdue ({n}d)` (merah) atau `Due {d M}` (biru) dari `expected_return_date`.
  - To User: nama + departemen.
  - Date: `M d, H:i`.
- Footer: `View All Assets` → `/assets`.
- Empty state: `No recent asset checkouts` / `All equipment movements will appear here.`

### 7.2 `Aging Assets (4+ Years)`
- Description: `Hardware reaching end-of-life cycle`
- Kolom: `Item` | `Status` | `User` | `Acquisition`
- Baris: aset > 4 tahun (terbaru dulu), semua (bukan limit 5).
  - User: `checkedOutToUser` → `currentCheckout.checkedOutToUser` → `Unassigned`; subteks department.
  - Acquisition: `purchase_date` (`M d, Y`), fallback `created_at`.
- Footer: `View Replacement Planner` → `/assets/replacements`.
- Empty state: `No aging assets detected` / `All active inventory is within current lifecycle limits.`

### 7.3 `Installed Component Units`
- Description: `Hardware parts (RAM, SSD, GPU) attached to assets`
- Kolom: `Component` | `Installed Asset` | `Category`
- Baris: 5 komponen terbaru dengan `assigned_asset_id` (`updated_at` desc).
  - Component: `component_tag` (mono) + nama (link detail).
  - Installed Asset: link `asset_tag` + nama produk/`device_name`; `Unassigned` bila kosong.
  - Category: badge nama kategori (fallback `Part`).
- Footer: `View All Components` → `/components?tab=installed`.
- Empty state: `No components installed yet` / `RAM, SSD, and upgrade parts will appear when assigned.`

### 7.4 `Consumable Checkouts`
- Description: `Latest consumable dispatches to employees`
- Kolom: `Item` | `Qty` | `To User` | `Date`
- Baris: 5 transaksi consumable `type = checkout` terbaru.
  - Item: nama consumable + `item_number` (mono).
  - Qty: `{qty} pcs` (badge abu).
  - To User: nama + departemen.
  - Date: `M d, H:i` (fallback `-`).
- Footer: `View All Consumables` → `/consumables`.
- Empty state: `No recent consumable checkouts` / `Consumable usage history will appear here.`

---

## 8. Kontrak Data (Next.js)

Semua angka diturunkan dari store nyata + hook:

| Kebutuhan | Sumber Next.js | Catatan |
| :--- | :--- | :--- |
| `totalAssets`, `deployed`, `ready`, `repair`, `broken/retired` | `useLiveDashboardMetrics` (`metrics.assets`, `deployedAssets`, `readyAssets`, `repairAssets`, `brokenOrRetiredAssets`) | pastikan kategori status konsisten dengan `AssetStatusBadge` |
| `deploymentRate` | `metrics.utilizationPct` | `round(deployed/total*100)` |
| `totalBookValue` | `computeFinanceDashboardMetrics(...).totalBookValueIdr` | reuse util finance |
| `totalComponentUnits`, `installedComponents`, `readyComponents` | `useComponents` | filter `assignedAssetId` |
| `totalConsumables`, `lowStockConsumables` | `useConsumables` | `quantity <= lowThreshold` |
| `activeLoans`, `overdueLoans` | data checkout ITAM (expected return) | tambahkan selector ke hook bila belum ada |
| `readyForSale` | aset status sale | tambahkan status map |
| Chart status/department/category | turunan `metrics.assets` + `metrics.departmentBreakdown` | agregasi di `useMemo` |
| Age distribution | `getAssetAgeYears` (`modules/itam/mock-assets`) | bucket 1-4+ tahun |
| Vendor volume | data brand/model aset | top 5 |
| Timeline (4 dataset) | riwayat checkout, maintenance, purchase, consumable | sediakan agregator timeframe `12m/30d/7d/24h` |
| 4 tabel | `useAssets`, `useComponents`, `useConsumables`, checkout history | sorting desc by tanggal |

### Pemetaan komponen Next.js yang sudah ada

| Section Assetika | Komponen Next.js saat ini | Aksi |
| :--- | :--- | :--- |
| Header + tabs modul | `DashboardModuleHeader` (`activeModule="assets"`) | Pertahankan |
| KPI `Total Cataloged Assets` | `AssetsModuleDashboard` | Sudah |
| KPI `Deployed & In Use` | `AssetsModuleDashboard` | Sudah |
| KPI `Ready to Deploy` | `AssetsModuleDashboard` | Sudah |
| KPI `Repair & Refresh Watch` | `AssetsModuleDashboard` | Sudah (= Service + aging) |
| `Recent Asset Custody & Previous Holders` | `AssetsModuleDashboard` | Sudah (padanan Recent Checkouts) |
| `Assets by Category` | `AssetsModuleDashboard` | Sudah (padanan chart/department) |
| `Refresh & Replacement Candidates` | `AssetsModuleDashboard` | Sudah (padanan Aging Assets) |
| Hero distribution bar + Book Value | — | **Tambah** |
| KPI `Active Loans` | — | **Tambah** |
| KPI `Hardware Components`, `Consumables Stock`, `Ready for Sale` | — | **Tambah** |
| 3 donut + 2 bar + 2 activity hub | — | **Tambah** |
| Tabel `Installed Component Units`, `Consumable Checkouts` | — | **Tambah** |

---

## 9. Checklist Parity

- [ ] Header + 3 aksi (Add, Export, Bulk Checkout) berfungsi.
- [ ] Hero total + Book Value + 4-segmen bar + legend link status.
- [ ] 6 KPI (2 primary + 4 secondary) sesuai copy & tone.
- [ ] Donut Status (dengan filter kategori), Department, Components.
- [ ] Bar Lifecycle Age + Top Vendors.
- [ ] Activity Hub (2 tab) + Inflow Hub (2 tab) dengan toggle timeframe.
- [ ] 4 tabel dengan kolom & empty state identik.
- [ ] Semua nominal Rupiah `monoValue`.
- [ ] Tidak ada data dummy; empty state muncul saat kosong.
