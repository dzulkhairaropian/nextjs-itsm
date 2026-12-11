# Dashboard Content Specifications

Folder ini memuat spesifikasi konten per-dashboard untuk menyamakan **Assetika** (Laravel) dengan **nextjs-itsm** (Next.js). Mulai dari dokumen induk: [../11-DASHBOARD-CONTENT-SYNC.md](../11-DASHBOARD-CONTENT-SYNC.md).

| Dokumen | Dashboard | Assetika Route | Next.js Target | Prioritas |
| :--- | :--- | :--- | :--- | :--- |
| [01-it-assets-dashboard.md](./01-it-assets-dashboard.md) | IT Assets Control | `/` (`dashboard`) | `/dashboard/assets` (+ `/dashboard`) | P0 |
| [02-finance-dashboard.md](./02-finance-dashboard.md) | Financial Valuation | `/finance-dashboard` | `/dashboard/finance` | P1 |
| [03-ga-assets-dashboard.md](./03-ga-assets-dashboard.md) | GA & Facilities | `/ga-dashboard` | (deferred, modul `ga-assets`) | P2 |
| [04-tickets-dashboard.md](./04-tickets-dashboard.md) | Support Tickets | `/ticket-dashboard` | `/dashboard/service-desk` | P1 |
| [05-ecommerce-dashboard.md](./05-ecommerce-dashboard.md) | E-commerce Template | — | (tidak diporting) | Arsip |

## Konvensi Umum

- **Copy UI: English.** Label pada tabel/chart di dokumen adalah copy final.
- **Mata uang: Rupiah** (`formatIdr`, tanpa desimal, pemisah titik).
- **Sumber kebenaran:** file Assetika yang dirujuk di tiap dokumen (`Controller` + `Blade`).
- **Sumber data Next.js:** store modul terkait (`src/modules/...`) + hook `useLiveDashboardMetrics` / util `compute*Metrics`.
- **Format & palet chart:** lihat [../11-DASHBOARD-CONTENT-SYNC.md §3](../11-DASHBOARD-CONTENT-SYNC.md#3-aturan-umum-konten-per-dashboard).
- **Layout & token:** [../10-UIUX-STANDARDIZATION.md](../10-UIUX-STANDARDIZATION.md) dan [../04-DESIGN-SYSTEM.md](../04-DESIGN-SYSTEM.md).
