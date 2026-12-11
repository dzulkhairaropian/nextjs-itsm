# 03 — GA & Facilities Dashboard

> **Sumber Assetika:** `app/Http/Controllers/GaDashboardController.php` + `resources/views/pages/dashboard/ga-assets.blade.php`
> **Sumber Next.js:** Belum dibangun (modul GA deferred). Rencana: `/dashboard/ga-assets` atau sub-tab Overview di modul GA.
> **Route Assetika:** `GET /ga-dashboard` (`ga-dashboard`)
>
> **Peringatan dummy:** `GaDashboardController` saat ini mengisi banyak metrik dengan nilai statis (total aset `142`, nilai `850000000`, fleet kendaraan, reservasi, kondisi, biaya maintenance). Nilai tersebut **tidak boleh** diporting ke produksi — lihat §7.

Dashboard aset fisik General Affairs: inventaris fasilitas, assignment, kendaraan, reservasi ruangan, dan maintenance.

---

## 1. Header

| Elemen | Copy |
| :--- | :--- |
| Title | `Facilities & Physical Assets` |
| Subtitle | `Live monitoring of physical assets, vehicle fleet, room reservations, and facility maintenance.` |
| Primary action | `Add GA Asset` (ikon `plus`) → GA create |
| Secondary action | `Inventory List` (ikon `briefcase`) → GA index |

---

## 2. Bento Row 1 (Hero + 2 KPI)

### 2.1 Hero Card — `GA Physical Fleet`
- Eyebrow: `GA Physical Fleet`
- Title: `Facilities & Asset Inventory`
- Big value: **`totalAssets`** (`sum(qty)`) + caption `total physical items`
- Kanan atas (bila `totalAssetValue > 0`): `Capital Value: Rp {totalAssetValue}`
- Rasio: `gaDeploymentRate = round(activeAssignments / totalAssets * 100)`
- Distribution bar — label `Assignment Rate`, kanan `{gaDeploymentRate}% Assigned`
  - Segmen brand: `Assigned` = `activeAssignments` (assignment `returned_at IS NULL`)
  - Segmen emerald: `Available` = `max(0, totalAssets - activeAssignments - pendingMaintenance)`
  - Segmen amber: `Maintenance` = `pendingMaintenance` (log `completed_date IS NULL`)
- Legend (3 kolom): `Assigned`, `Available`, `Maintenance` (+ count), link ke GA inventory.

### 2.2 KPI — `Active Assignments`
- Tone `info`, icon `user-check`, value `activeAssignments`, description `Assets currently checked out`, link GA index.

### 2.3 KPI — `Pending Maintenance`
- Tone `warning`, icon `wrench`, value `pendingMaintenance`, description `Scheduled repairs & servicing`, link GA index.

---

## 3. KPI Row 2 (4 kartu)

| Title | Icon | Value | Description | Tone | Link |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `Vehicles Fleet` | `truck` | `totalVehicles` | `Cars, vans & delivery bikes` | brand | GA index |
| `Tax Due Alerts` | `alert-triangle` | `upcomingVehicleTaxes` | `Vehicle taxes expiring in 30 days` | danger | GA index |
| `Active Reservations` | `calendar` | `activeReservations` | `Room & vehicle schedules` | info | GA index |
| `Maintenance Spend` | `activity` | `Rp {monthlyMaintenanceSpend}` | `Total repairs expenditure` | warning | GA index |

Definisi nyata (target porting):
- `totalAssets = GaAsset::sum('qty')`.
- `totalAssetValue = Σ (total_asset_value * qty)`.
- `activeAssignments = GaAssetAssignment::whereNull('returned_at')->count()`.
- `pendingMaintenance = GaMaintenanceLog::whereNull('completed_date')->count()`.
- `totalVehicles`, `upcomingVehicleTaxes` (pajak ≤30 hari), `activeReservations`, `monthlyMaintenanceSpend` → turunkan dari tabel GA (vehicles, reservations, maintenance logs), bukan konstanta.

---

## 4. Chart Row 1 — 3 Donut

### 4.1 `Status Breakdown` — `GA Asset availability`
- Donut status GA, `SUM(qty)` per `status`.
- Filter opsional per-chart: `status_year` / `status_month` (default `all`).
- Warna status: available/ready `#22c55e`, deployed/in use/assigned `#3b82f6`, maintenance/service `#f97316`, retired/disposal/broken `#ef4444`, default `#8b5cf6`.
- Legend: nama status + `(count)`. Center text: total.
- Data dummy saat kosong: `Available/Deployed/Maintenance/Retired` = `65/45/18/14` (JANGAN dipakai di produksi — pakai empty state).

### 4.2 `Assets by Category` — `Facilities vs Furniture`
- Donut `SUM(qty)` per kategori GA.
- Filter opsional: `category_year` / `category_month`.
- Legend: nama kategori + `(count)`.
- Data dummy saat kosong: `Office Furniture/Vehicles & Fleet/HVAC & Aircon/Facility & Safety/Building Fixtures` = `48/24/32/20/18`.

### 4.3 `Asset Condition` — `Physical rating`
- Donut kondisi fisik: `Excellent` `#22c55e`, `Good` `#3b82f6`, `Fair` `#06b6d4`, `Needs Repair` `#f97316`, `Critical` `#ef4444`.
- Saat ini **selalu dummy** (`52/48/26/12/4`); saat porting ganti dengan field kondisi GA asli.

---

## 5. Chart Row 2 — 2 Chart

### 5.1 `Investment Spend Timeline` — `Monthly expenditure`
- Line chart 12 bulan `SUM(total_asset_value * qty)` untuk `purchase_year` terpilih.
- Gradient hijau (`#12b76a`), tick Y disingkat `Rp {n}M`.
- Bila bulan bernilai 0 memakai sampel dummy `[45jt,32jt,78jt,25jt,92jt,60jt,48jt,115jt,38jt,54jt,82jt,67jt]` — ganti dengan nol/empty state di produksi.

### 5.2 `Maintenance Cost by Category` — `Repair expenditure`
- Bar chart biaya maintenance per kategori.
- Saat ini dummy: `AC & HVAC Servicing 18.500.000`, `Vehicle Maintenance 34.000.000`, `Plumbing & Water 8.500.000`, `Electrical & Generator 22.000.000`, `Building & Paint Work 14.200.000`.
- Saat porting: agregasi `SUM(cost)` dari `ga_maintenance_logs` per kategori aset.

---

## 6. Data Tables (2 kolom)

### 6.1 `Recent Assignments`
- Description: `Latest GA asset assignments to staff`
- Kolom: `Asset` | `Assigned To` | `Date` | `Status`
- Baris: 5 assignment terbaru (`assigned_at` desc).
  - Asset: nama + `asset_code` (subteks).
  - Date: `assigned_at` (`M d, Y`) atau `N/A`.
  - Status: `Returned` (success) bila `returned_at` ada, selain itu `Active` (primary).
- Footer: `View GA Inventory`.
- Empty state: `No recent assignments found` / `Physical equipment checkouts will appear here.`

### 6.2 `Recent Maintenance Logs`
- Description: `Latest scheduled repairs & servicing`
- Kolom: `Asset` | `Scheduled` | `Cost` | `Status`
- Baris: 5 maintenance terbaru (`created_at` desc).
  - Scheduled: `scheduled_date` (`M d, Y`) atau `N/A`.
  - Cost: `Rp {cost}`.
  - Status: `Completed` (success) bila `completed_date` ada, selain itu `Scheduled` (warning).
- Footer: `View GA Maintenance`.
- Empty state: `No maintenance logs found` / `Scheduled facility and vehicle servicing will be logged here.`

> Controller juga menyiapkan `$vehicleFleet` dan `$facilityReservations`, tetapi **tidak dirender** di blade. Bila ingin menampilkan tabel kendaraan/pajak & reservasi (direkomendasikan agar KPI `Vehicles Fleet`, `Tax Due Alerts`, `Active Reservations` punya detail), tambahkan dua tabel ini di bawah §6 dengan data nyata.

---

## 7. Rencana Porting (tanpa dummy)

1. Bangun modul `ga-assets` (schema `ga_assets`, `ga_asset_assignments`, `ga_maintenance_logs`, `ga_asset_vehicles`, `asset_reservations`).
2. Ganti seluruh fallback dummy menjadi query nyata; sediakan empty state.
3. Tambahkan tabel `Vehicle Fleet & Tax Expiry` (kolom: `Vehicle`, `Plate`, `Type`, `Tax Expiry`, `Status`) dan `Active Facility Reservations` (kolom: `Facility`, `Reserved By`, `Schedule`, `Purpose`, `Status`).
4. Pakai ulang pola chart donut dari dashboard IT/Finance agar konsisten.

---

## 8. Checklist Parity (saat modul GA dibangun)

- [ ] Header + 2 aksi.
- [ ] Hero total/asset value/assignment rate + 3-segmen bar + legend.
- [ ] 6 KPI dengan sumber data nyata.
- [ ] 3 donut (status, category, condition) + line spend + bar maintenance.
- [ ] 2 tabel wajib + (opsional) kendaraan & reservasi.
- [ ] Tidak ada konstanta dummy (`142`, `850000000`, `28`, `6`, `12`, `3`, `9`, `24500000`, dsb.).
- [ ] Semua nominal `monoValue`.
