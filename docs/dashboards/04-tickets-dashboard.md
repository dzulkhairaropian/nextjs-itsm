# 04 — Support Tickets Dashboard

> **Sumber Assetika:** `app/Http/Controllers/TicketDashboardController.php` + `resources/views/pages/dashboard/tickets.blade.php`
> **Sumber Next.js:** `/dashboard/service-desk` → `ServiceDeskModuleDashboard` (`src/components/dashboard/module-dashboards.tsx`)
> **Route Assetika:** `GET /ticket-dashboard` (`ticket-dashboard`) · **Route Next.js target:** `/c/[companyCode]/dashboard/service-desk`, `/g/dashboard/service-desk`

Dashboard service desk: volume tiket, SLA & MTTR/MTTA, workload, funnel resolusi, dan distribusi kategori/priority/type.

---

## 1. Header

| Elemen | Copy |
| :--- | :--- |
| Title | `Support Operations` |
| Subtitle | `Live tracking of service desk tickets, SLA response times, and staff workload.` |
| Action | `Filter Options` (ikon `filter`, badge jumlah filter aktif) → panel filter |
| Secondary action | `Export` (ikon `download`) → export tiket dengan query aktif |
| Primary action | `New Ticket` (ikon `plus`) → buat tiket |

### Panel `Filter Options`
- Field: `Status` (`status_id`), `Priority` (`priority_id`), `ITSM Category` (`category_id`).
- Tombol: `Clear All` (reset ke `/ticket-dashboard`) dan `Apply` (submit GET).
- Controller juga mendukung `year` & `month`, tetapi panel blade belum menampilkannya. Untuk parity penuh, tambahkan `Year` & `Month` di panel Next.js (`All Months` + Jan–Des).
- Filter global memengaruhi **KPI, chart, dan tabel** sekaligus. Setiap chart juga menerima filter per-chart (`status_year`, `status_month`, `priority_year`, dst.) yang fallback ke filter global.

---

## 2. Bento Row 1 (Hero + 2 KPI)

### 2.1 Hero Card — `Support Operations`
- Eyebrow: `Support Operations`
- Title: `Ticket Resolution & SLA Velocity`
- Big value: **`totalTickets`** + caption `total support cases`
- Kanan atas: `MTTR: {round(avgResolution,1)} hrs` (`avgResolution` = rata-rata `resolution_time_hours` untuk tiket closed).
- Rasio: `ticketResolutionRate = round(resolved / totalTickets * 100)`
- Distribution bar — label `Resolution Rate`, kanan `{ticketResolutionRate}% Resolved`
  - Segmen emerald: `Resolved` = status `is_closed = true`
  - Segmen brand: `Open` = status `is_closed = false`
  - Segmen amber: `Unassigned` = `assigned_to_id IS NULL`
- Legend (3 kolom): `Resolved`, `Open`, `Unassigned` (+ count), link ke daftar tiket.

### 2.2 KPI — `Open Tickets`
- Tone `danger`, icon `alert-circle`, value `openTickets`, description `Active tickets needing resolution`.

### 2.3 KPI — `Resolved Tickets`
- Tone `success`, icon `circle-check`, value `resolved`, description `Closed tickets this period`.

---

## 3. KPI Row 2 (4 kartu)

| Title | Icon | Value | Description | Tone |
| :--- | :--- | :--- | :--- | :--- |
| `Unassigned Tickets` | `user-x` | `unassigned` | `Awaiting staff allocation` | warning |
| `My Assigned Tickets` | `user` | `myTickets` | `{myOpenTickets} open tickets pending` | info |
| `Avg First Response` | `message-square` | `avgRespFormatted` | `Mean Time to Acknowledge (MTTA)` | info |
| `SLA Resolution Rate` | `activity` | `{ticketResolutionRate}%` | `Overall ticket completion efficiency` | success |

Format `Avg First Response`: jika `avgResponse >= 60` → `{round(avgResponse/60,1)} hrs`, selain itu `{round(avgResponse)} mins` (`avgResponse` = rata-rata `response_time_minutes`).

Definisi status: `openStatusIds = TicketStatus::where('is_closed', false)`; `completedStatusIds = where('is_closed', true)`.

---

## 4. Chart Row 1 (2 chart)

### 4.1 `Ticket Volume Trend` — `Tickets created and resolved over time`
- Line chart jumlah tiket per bulan (Jan–Des) untuk `trend_year` (default tahun teratas / filter year).
- Toggle timeframe UI: `12m` / `30d` / `7d` / `24h` (default `30d` di markup; data controller saat ini bulanan — untuk parity, sediakan agregator timeframe).
- Empty state bila tidak ada data.

### 4.2 `Status Breakdown` — `Distribution across lifecycle`
- Donut tiket per `status_id` (dengan filter per-chart).
- Warna: dari `status.color` bila hex; nama `new/open` → cyan, `progress` → orange, `pending/hold` → purple, `resolved/closed/done` → green; fallback palet `#3b82f6,#22c55e,#f97316,#06b6d4,#8b5cf6,#ef4444`.
- Legend: nama status + `(count)`.

---

## 5. Conversion Funnel Card

- Title: `Ticket Resolution Conversion Funnel` (ikon `filter`)
- Subtitle: `Stage-by-stage progression from intake to resolution`
- Badge kanan: `Conversion Rate: {rates[3]}%`
- Funnel (chart) + panel `Funnel Stages Breakdown`:

| Stage | Warna | Data |
| :--- | :--- | :--- |
| `1. Received` | blue `#3b82f6` | `totalF` (rate 100%) |
| `2. Assigned` | cyan `#06b6d4` | `assignedF` = punya `assigned_to_id` |
| `3. In Progress` | amber `#f59e0b` | `inProgressF` = status `In Progress`/`Pending` |
| `4. Resolved & Closed` | emerald `#22c55e` | `resolvedF` = status `Resolved`/`Closed`/`Completed` atau `is_closed` |

`rates[i] = round(data[i] / totalF * 100, 1)` (rate[0] = 100).

---

## 6. Chart Row 3 — 3 Donut

### 6.1 `Top Categories` — `By issue category`
- Donut top 5 tiket berdasarkan `COALESCE(ticket_category_id, category_id)`.
- Label: nama `TicketCategory` → fallback nama `Category` aset → `General`.
- Warna: `#3b82f6, #22c55e, #f97316, #06b6d4, #8b5cf6`.
- Legend: nama kategori + `(count)`.

### 6.2 `Priority Distribution` — `Urgency breakdown`
- Donut tiket per `priority_id` (desc).
- Warna: `#ef4444, #f97316, #3b82f6, #22c55e, #8b5cf6`.
- Legend: nama priority + `(count)`.

### 6.3 `Classification` — `Incident vs Request`
- Donut tiket per `ticket_type_id`.
- Warna: `#06b6d4, #8b5cf6, #3b82f6, #f97316, #22c55e`.
- Legend: nama tipe + `(count)`.

---

## 7. Data Table (1 kolom penuh)

### `Recent Support Tickets`
- Description: `Live feed of incoming tickets`
- Kolom (8): `ID` | `Requester` | `Category` | `Linked Asset` | `Priority` | `Status` | `Assigned To` | `Created`
- Baris: 8 tiket terbaru (`latest()`), mengikuti filter global.
  - ID: `#{request_id}` (link detail).
  - Requester: `requester_name ?? requesterUser.name` + subteks department (uppercase kecil).
  - Category: badge nama `ticketCategory` → `category` → `-`.
  - Linked Asset: `asset_tag`/`name` (link) + subteks `brand • product`; `-` bila kosong.
  - Priority: badge `priority.color` + nama.
  - Status: badge `status.color` + nama.
  - Assigned To: nama (atau `Unassigned`) + subteks department.
  - Created: `M d, H:i`.
- Footer: `View All Tickets` → `/tickets`.
- Empty state: `No support tickets found` / `New support requests and incidents will appear here.`

---

## 8. Data Controller yang Belum Dirender di Blade

`TicketDashboardController` menghitung data berikut tetapi blade belum menampilkannya. **Rekomendasi: tampilkan di Next.js** agar dashboard lebih lengkap (dan hilangkan perhitungan sia-sia):

| Data | Isi | Saran UI |
| :--- | :--- | :--- |
| `unassignedTickets` | 5 tiket open tanpa assignee | tabel/aksi cepat `Unassigned Queue` |
| `requesterChart` | top 5 requester | donut/bar `Top Requesters` |
| `workload` + `staffNames` | 8 staff dengan tiket open terbanyak | bar `Staff Workload` |
| `problemAssets` + `assetDetails` | 5 aset paling sering bermasalah | tabel `Top Problematic Assets` |
| `*Trend` (total/open/unassigned/resolved) | perubahan vs bulan lalu | badge tren pada KPI |

---

## 9. Kontrak Data (Next.js)

| Kebutuhan | Sumber Next.js | Catatan |
| :--- | :--- | :--- |
| Tiket, status, priority, category, type | store modul tickets (`useTickets` / API ITSM) | samakan status `isClosed` |
| `openTickets`, `resolved`, `unassigned` | turunan store | `assignedToId == null` |
| `myTickets`, `myOpenTickets` | filter `assignedToId == currentUser` | butuh sesi aktor |
| `avgResolution` (MTTR) | rata-rata `resolutionTimeHours` | tiket closed |
| `avgResponse` (MTTA) | rata-rata `responseTimeMinutes` | |
| `slaCompliancePct` | sudah ada di `useLiveDashboardMetrics` | dipakai untuk `SLA Resolution Rate` |
| `funnelChart` | hitung 4 stage | lihat §5 |
| Chart status/priority/category/type/requester | agregasi `useMemo` | filter global + per-chart |
| Tabel recent | 8 tiket terbaru | kolom 8 |

### Pemetaan komponen Next.js yang sudah ada

| Section Assetika | Komponen Next.js | Aksi |
| :--- | :--- | :--- |
| Header + tabs | `DashboardModuleHeader` (`activeModule="service-desk"`) | Sudah |
| KPI `Open Service Tickets` | `ServiceDeskModuleDashboard` | Sudah |
| KPI `SLA Compliance` | `ServiceDeskModuleDashboard` | Sudah (padanan SLA Resolution Rate) |
| KPI `Pending Handover Notes` | `ServiceDeskModuleDashboard` | Pertahankan (tambahan Next.js) |
| KPI `Knowledge Base SOPs` | `ServiceDeskModuleDashboard` | Pertahankan (tambahan Next.js) |
| Hero MTTR + resolution bar | — | **Tambah** |
| KPI `Resolved`, `Unassigned`, `My Assigned`, `Avg First Response` | — | **Tambah** |
| Chart Volume Trend, Status Donut, Funnel | — | **Tambah** |
| Donut Category, Priority, Type | — | **Tambah** |
| Tabel `Active Service Queue & SLA` | `ServiceDeskModuleDashboard` | Sudah (padanan recent tickets; perluas ke 8 kolom) |
| `Pending Handovers & Top KB` | `ServiceDeskModuleDashboard` | Pertahankan |

---

## 10. Checklist Parity

- [ ] Header + panel filter (Status/Priority/Category/Year/Month) + Export + New Ticket.
- [ ] Filter global memengaruhi KPI/chart/tabel; per-chart filter berfungsi.
- [ ] Hero total + MTTR + resolution bar + legend.
- [ ] 6 KPI sesuai copy/tone.
- [ ] Trend line, Status donut, Funnel 4 stage (+ rate).
- [ ] Donut Category, Priority, Type.
- [ ] Tabel 8 kolom dengan empty state.
- [ ] (Rekomendasi) tabel unassigned, workload, problem assets.
- [ ] Angka dari store nyata; tidak ada dummy.
