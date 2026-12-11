# Session Work Log — Next.js ITSM & ITAM (`nextjs-itsm`)

> **Tanggal:** 2026-12-07
> **Tujuan file:** Ringkasan pekerjaan yang dikerjakan pada sesi ini agar mudah dipantau tanpa harus membaca `git log` / `git diff`.

---

## 1. Status Repository & Commit Terakhir
* **Remote:** `https://github.com/dzulkhairaropian/nextjs-itsm.git` (`branch: main`)
* **Riwayat Commit Sesi Ini:**
  * `4eb6c7c` — `first commit` (Seluruh UI awal: Auth split Pastel, App Shell, Dashboard, Portal, Appearance Settings, IT Assets + handover Export, Consumables, Components, dan Licenses & Seats).
  * `9d3fbca` — `feat: add PostgreSQL ltree type for entity and location hierarchy paths` (Setup Environment, Docker Compose, Drizzle ORM, 29-tabel schema Zero-Enum, migrasi SQL awal, dan Seeder PostgreSQL).
  * **Perubahan Terbaru (Belum di-commit):** Seluruh modul UI **Master Data & IAM (RBAC)** (`/master/*`), pembaruan sidebar `DashboardShell`, instalasi paket `better-auth`, `@casl/ability`, `nuqs`, `vitest`, dan file `docs/log.md` ini.

---

## 2. Pekerjaan Utama yang Diselesaikan di Sesi Ini

### A. Penyelesaian Modul UI **Components** & **Licenses & Seats** *(Commit `4eb6c7c`)*
* **Components (`/components`):**
  * `/components` (Parts Inventory, modal Install ke asset & Receive stok, Quick Inspect sheet)
  * `/components/installations` (Installed Parts ledger + 1-click Detach & CSV export)
  * `/components/new`, `/components/[id]`, `/components/[id]/edit`
  * Store & UI di `src/modules/components/`.
* **Licenses & Seats (`/licenses`):**
  * `/licenses` (License Pools, progress seat, toggle Reveal/Hide key untuk permission `licenses:view_keys`, alokasi seat eksklusif ke User atau Asset)
  * `/licenses/expiring` (Expiring & Renewals + aksi cepat `+1 Year` renew)
  * `/licenses/new`, `/licenses/[id]`, `/licenses/[id]/edit`
  * Store & UI di `src/modules/licenses/`.
* **Sidebar:** Menghubungkan `Components` dan `Licenses & Seats` ke [src/components/layout/dashboard-shell.tsx](../src/components/layout/dashboard-shell.tsx).

### B. Setup Environment, Docker, Drizzle ORM, Schema & Seeder *(Commit `9d3fbca`)*
* **Docker & Bootstrap PostgreSQL RLS:**
  * `docker-compose.yml` (`postgres:16-alpine`, `minio/minio`, `axllent/mailpit`)
  * `docker/postgres/init/01-init.sql` (aktivasi ekstensi `pgcrypto`, `ltree`, `pg_trgm`, `btree_gist` + role non-superuser `app_runtime` dengan `NOSUPERUSER NOBYPASSRLS`)
* **Environment & Validasi:**
  * `.env.example`, `.env.local` (dengan random `BETTER_AUTH_SECRET` & `APP_ENCRYPTION_KEY`), dan `.gitignore` (`!.env.example`)
  * `src/lib/env.ts` (validasi Zod) & `src/lib/crypto.ts` (AES-256-GCM untuk enkripsi `product_key_enc`)
* **Drizzle ORM, Scope RLS & 29 Tabel Zero-Enum:**
  * `drizzle.config.ts`, `src/db/index.ts`, `src/db/cli-client.ts`, `src/db/types.ts` (`ltree`), `src/db/bootstrap.ts`
  * `src/core/scope.ts` (`ActorContext`, `assertAllowedEntity()`, `assertAllowedPath()`, fail-closed `withDbContext()`)
  * Skema modular di:
    * `src/modules/org/schema.ts` (`entities`, `locations`, `departments`, `positions`)
    * `src/modules/iam/schema.ts` (`users`, `groups`, `group_users`, `roles`, `user_role_assignments`, `api_tokens`)
    * `src/modules/master/schema.ts` (`manufacturers`, `suppliers`, `categories`, `master_categories`, `status_labels`, `priorities`, `numbering_rules`, `numbering_sequences`, `depreciation_rules`, `custom_fieldsets`, `custom_fields`, `asset_definitions`, `asset_models`)
    * `src/modules/itam/schema.ts` (`assets`)
    * `src/modules/consumables/schema.ts` (`consumables`)
    * `src/modules/components/schema.ts` (`components`, `component_installations`)
    * `src/modules/licenses/schema.ts` (`licenses`, `license_seats`)
  * Migrasi SQL awal: `drizzle/0000_first_slipstream.sql`
* **Seeder Idempotent (`src/db/seed.ts`):**
  * Menggunakan deterministic UUID + `onConflictDoNothing()` untuk mengisi `Group A` → `PT DB`/`PT ABC`/`PT DEF`, Locations, Departments, Roles, Users, Status Labels, Priorities, Numbering Rules, dan seluruh data demo Assets, Consumables, Components, & Licenses (terenkripsi).

### C. Modul UI **All Master Data & IAM (RBAC)** *(Perubahan Terbaru)*
* **Rute Baru (`src/app/(dashboard)/master/`):**
  * `/master` — **Organization** (`src/modules/master/components/master-organization-view.tsx`): Entities (Group → PT), Locations, Departments, Positions.
  * `/master/catalog` — **Item Catalog** (`src/modules/master/components/master-catalog-view.tsx`): Products & Models, CI Definitions, Categories & EULA, Brands, Vendors.
  * `/master/rules` — **Statuses & Rules** (`src/modules/master/components/master-rules-view.tsx`): Zero-Enum Status Labels (toggle behavioral flags live + icon/tone preview), Priorities, Numbering Rules dengan **Live Code Simulator**, Depreciation Schedules, & Custom JSONB Fieldsets.
  * `/master/iam` — **IAM & RBAC Matrix** (`src/modules/iam/components/iam-rbac-view.tsx`): Users & Tenant Scope, Groups, serta **Role & Permission Matrix** interaktif per modul (`assets:*`, `consumables:*`, `components:*`, `licenses:view_keys`, `master:*`, `iam:*`, `portal:*`).
* **Stores & Header:**
  * `src/modules/master/mock-master.ts`, `src/modules/master/master-store.ts` (`itsm_master_data_v1`)
  * `src/modules/iam/mock-iam.ts`, `src/modules/iam/iam-store.ts` (`itsm_iam_data_v1`)
  * `src/modules/master/components/master-section-header.tsx` + update `src/components/layout/dashboard-shell.tsx`

### D. Paket Tambahan yang Diinstall
* **Database & CLI (`9d3fbca`):** `drizzle-orm`, `pg`, `dotenv`, `drizzle-kit`, `@types/pg`, `tsx`
* **Auth, RBAC, Filter URL, Export, Barcode & Testing:**
  * `better-auth` (`^1.7.30`) — `src/core/auth/auth.ts`, `src/core/auth/auth-client.ts`, `src/core/auth/session.ts`, `src/modules/iam/auth-schema.ts`, `/api/auth/[...all]`, dan Server Actions (`loginAction`, `forgotPasswordAction`, `resetPasswordAction`).
  * `@casl/ability` (`^7.1.4`) — `src/core/auth/ability.ts`, `src/components/ability-context.tsx`, enforcement `licenses:view_keys` / `*:write`, serta live CASL Role Preview di `/master/iam`.
  * `nuqs` (`^2.10.3`) — URL query filters di IT Assets, Asset Transactions, Asset Transfers, Components, Consumables, dan Licenses.
  * `exceljs` (`^4.4.0`) — `src/lib/export-tabular.ts` + `<ExportMenuButton />` untuk export `.xlsx` & `.csv` formula-safe dengan format text `@` pada kolom kode.
  * `bwip-js` (`^4.11.4`) — `src/lib/barcode.ts` + `QrLabelDialog` multi-symbology (QR Code, Code 128, DataMatrix, Combo) + Zebra ZPL.
  * `vitest` (`^4.1.12`) — `vitest.config.mts` + suite unit test di `tests/`.

### E. Modul **Unified handover Documents** (`/handover`, `/portal/HANDOVER/[id]`, `/verify/[token]`)
* **Rute & UI:**
  * `/handover` ([handover-ledger-view.tsx](../src/modules/HANDOVER/components/handover-ledger-view.tsx)): Ledger handover dengan `nuqs` URL filter, TanStack Table v8, KPI strip, Export `.xlsx`/`.csv`, Download A4 handover, serta aksi Void & Rollback.
  * `/HANDOVER/new` ([handover-new-wizard.tsx](../src/modules/HANDOVER/components/handover-new-wizard.tsx)): **Unified handover Builder** yang menggabungkan beberapa **IT Assets + Consumables** dalam 1 dokumen dengan validasi Same-Entity Invariant dan opsi tanda tangan langsung atau kirim ke Employee Portal.
  * `/HANDOVER/[id]` & `/portal/HANDOVER/[id]` ([signature-pad.tsx](../src/modules/HANDOVER/components/signature-pad.tsx), [handover-portal-sign-view.tsx](../src/modules/HANDOVER/components/handover-portal-sign-view.tsx)): `<SignaturePad />` berbasis canvas (stroke JSON + PNG, menolak SVG), verifikasi principal penerima, dan guard anti-double-rollback saat Reject/Void.
  * `/verify/[token]` ([handover-verify-view.tsx](../src/modules/HANDOVER/components/handover-verify-view.tsx)): Halaman verifikasi QR publik *data-minimized* (hanya menampilkan inisial penerima, tanpa email/PII).
  * Menghubungkan **handover Documents** ke sidebar `DashboardShell`, `CommandSearch`, dan kartu interaktif di `/portal`.

### F. Modul **Service Desk Tickets & SLA Engine** (`/tickets`, `/tickets/sla`, `/tickets/new`, `/tickets/[id]`)
* **Model & SLA Engine (`src/modules/itsm/`):**
  * [mock-tickets.ts](../src/modules/itsm/mock-tickets.ts) & [ticket-store.ts](../src/modules/itsm/ticket-store.ts): Status Zero-Enum (`NEW`, `IN_PROGRESS`, `PENDING` dengan `isPaused: true`, `RESOLVED`, `CLOSED`), Priority SLA (`P1_CRIT`–`P4_LOW`), kalkulator `computeTicketSla()` yang menjeda clock otomatis saat status `PENDING`, pemisahan komentar publik vs *internal note* (`isPrivate: true`), dan export `.xlsx`/`.csv`.
* **UI, Portal & Integrasi handover:**
  * `/tickets`, `/tickets/sla`, `/tickets/new`, `/tickets/[id]` beserta tombol **"Buat handover dari Tiket"** yang otomatis mengisi penerima/entitas di `/HANDOVER/new?ticketId=...` dan menautkan nomor handover kembali ke tiket.
  * Portal karyawan (`/portal`) kini menampilkan panel **My Service Desk Tickets** + modal kirim tiket langsung ([portal-tickets-panel.tsx](../src/modules/itsm/components/portal-tickets-panel.tsx)).
  * Terhubung ke sidebar `DashboardShell`, `CommandSearch` (`Ctrl+K`), dan suite unit test [tickets.test.ts](../tests/tickets.test.ts).

### G. Modul **Knowledge Base (`/kb`)** & **Stock Opname (`/stock-counts`)** + Ekstensi Schema 43 Tabel *(Terbaru)*
* **Knowledge Base (`/kb`, `/kb/new`, `/kb/[id]`, `/kb/[id]/edit` + `/c/[companyCode]/kb/*`):**
  * [mock-kb.ts](../src/modules/kb/mock-kb.ts) & [kb-store.ts](../src/modules/kb/kb-store.ts) (`itsm_kb_articles_v1`): Artikel *Portal Self-Service* vs *Internal IT SOP*, `nuqs` search/filter, helpful votes, link *Open Ticket*, Export `.xlsx`/`.csv`, dan panel **IT Self-Service Knowledge Base** ([portal-kb-panel.tsx](../src/modules/kb/components/portal-kb-panel.tsx)) di `/portal`.
* **Stock Opname (`/stock-counts`, `/stock-counts/new`, `/stock-counts/[id]` + `/c/[companyCode]/stock-counts/*`):**
  * [mock-stock-counts.ts](../src/modules/stock-counts/mock-stock-counts.ts) & [stock-count-store.ts](../src/modules/stock-counts/stock-count-store.ts) (`itsm_stock_counts_v1`): Snapshot item aset/consumable per entity/lokasi, input scanner QR/Barcode interaktif, deteksi selisih (*Matched*, *Shortage*, *Surplus*, *Pending*), lock/reopen sesi, dan Export Variance Report `.xlsx`/`.csv`.
* **Sidebar, Tenant Routes & CommandSearch:**
  * 100% menu sidebar `DashboardShell` kini aktif (tanpa placeholder lagi); `tenant-routes.ts` dan `CommandSearch` (`Ctrl+K`) diperbarui untuk `/handover`, `/tickets`, `/kb`, dan `/stock-counts`.
* **Ekstensi Drizzle Schema (43 Tabel), Migrasi SQL & Seeder:**
  * Penambahan schema modular: [HANDOVER/schema.ts](../src/modules/HANDOVER/schema.ts), [itsm/schema.ts](../src/modules/itsm/schema.ts), [kb/schema.ts](../src/modules/kb/schema.ts), [stock-counts/schema.ts](../src/modules/stock-counts/schema.ts), + re-export `auth-schema` di [src/db/schema/index.ts](../src/db/schema/index.ts).
  * Migrasi baru: `drizzle/0001_sticky_mother_askani.sql` (total **43 tabel**).
  * [src/db/seed.ts](../src/db/seed.ts) diperluas untuk ikut mengisi `handover_documents`, `handover_items`, `tickets`, `ticket_activities`, `kb_articles`, `stock_counts`, dan `stock_count_items`.
* **Unit Tests & Verifikasi:**
  * Penambahan [tests/kb.test.ts](../tests/kb.test.ts) dan [tests/stock-counts.test.ts](../tests/stock-counts.test.ts) — total **8 test files, 21 tests lulus** via `npm.cmd run test`, plus `typecheck`, `eslint`, dan `next build` (577 halaman) exit 0.

---

## 3. Catatan Kondisi Saat Ini & Langkah Lanjut
1. **UI Prototype masih pakai `localStorage`:** Halaman ITAM, Consumables, Components, Licenses, handover, Service Tickets, Knowledge Base, Stock Opname, dan Master/IAM saat ini membaca/menulis ke `localStorage` browser (`MOCK_*` / `INITIAL_*`). Skema DB 43 tabel + migrasi + `seed.ts` sudah siap.
2. **Menjalankan PostgreSQL Lokal (setelah membuka Docker Desktop):**
   ```powershell
   npm.cmd run db:up
   npm.cmd run db:check
   npm.cmd run db:migrate
   npm.cmd run db:seed
   ```
3. **Target Pekerjaan Berikutnya:**
   * Migrasi backend Server Actions / Query di masing-masing modul dari `localStorage` ke PostgreSQL + Drizzle ORM (`withDbContext()` + `better-auth` + `@casl/ability`).

---

### H. Live Docker Stack, PostgreSQL RLS, ITAM & Master DB Hydration, RBAC Sidebar & handover PDF/MinIO/Mailpit *(Terbaru)*
* **Docker Stack & Database Lokal:**
  * [docker-compose.yml](../docker-compose.yml) & [08-LOCAL-SETUP-AND-ENV.md](./08-LOCAL-SETUP-AND-ENV.md): Memperbarui image MinIO ke `cgr.dev/chainguard/minio:latest` (`user: "0:0"`) dan menyalakan `postgres:16-alpine`, `minio`, dan `mailpit` secara lokal.
  * `npm.cmd run db:bootstrap`, `db:migrate` (**44 tabel** termasuk `audit_events` + `drizzle/0002_majestic_night_nurse.sql`), `db:rls` (`public.rls_entity_matches` `SECURITY DEFINER`, 25 `FORCE ROW LEVEL SECURITY` policies, & trigger append-only `trg_audit_events_immutable`), `db:seed` (entitas, roles, 3 akun Better Auth credential, master data, ITAM, handover, ITSM, KB, Stock Opname), & `db:verify` lulus.
* **Auth Session, RBAC Sidebar & Multi-Entity Scope Guard:**
  * [session.ts](../src/core/auth/session.ts), [ability-context.tsx](../src/components/ability-context.tsx), [workspace-shell-guard.tsx](../src/components/layout/workspace-shell-guard.tsx), & [dashboard-shell.tsx](../src/components/layout/dashboard-shell.tsx): `getCurrentActor()` memetakan session `better-auth` ke izin CASL dari `user_role_assignments` + RLS scope `GRPA` vs `DB/ABC/DEF`, memblokir akun `employee` dari admin workspace, dan menyaring menu sidebar secara dinamis berdasarkan `can(...)`.
* **Hydration PostgreSQL & Server Actions untuk IT Assets & Master Data:**
  * [itam/queries.ts](../src/modules/itam/queries.ts), [asset-store.ts](../src/modules/itam/asset-store.ts), [itam-db-hydrator.tsx](../src/modules/itam/components/itam-db-hydrator.tsx), & [itam/ui-actions.ts](../src/modules/itam/ui-actions.ts): Auto-hidrasi aset dari PostgreSQL saat login `better-auth` dan sinkronisasi aksi Create, Checkout, Check-in, serta Soft Delete langsung ke PostgreSQL (tetap kompatibel dengan Demo Mode).
  * [master/queries.ts](../src/modules/master/queries.ts), [master-store.ts](../src/modules/master/master-store.ts), [master-db-hydrator.tsx](../src/modules/master/components/master-db-hydrator.tsx): Auto-hidrasi Master Data dari PostgreSQL di `/c/[companyCode]/master/*`.
* **handover Atomic Service, PDF Generator, MinIO S3 & Mailpit Email:**
  * [handover.service.ts](../src/modules/HANDOVER/handover.service.ts) & [validation.ts](../src/modules/HANDOVER/validation.ts): Transaksi atomik `issuehandoverInDb` dan `signOrRejecthandoverInDb` (`FOR UPDATE` anti-double-rollback, Same-Entity Invariant, validasi PNG/stroke anti-SVG SEC-04).
  * [handover-pdf-document.tsx](../src/modules/HANDOVER/handover-pdf-document.tsx) & `/api/pdf/HANDOVER/[id]` ([route.ts](../src/app/api/pdf/HANDOVER/[id]/route.ts)): Render PDF A4 via `@react-pdf/renderer`, opsional arsip ke MinIO S3 ([s3.ts](../src/lib/s3.ts)), dan integrasi Mailpit SMTP ([mailer.ts](../src/lib/mailer.ts)) pada reset password Better Auth & notifikasi handover.

### I. Polish User Portal Role-Aware, Standardisasi *Handover Notes*, & Sinkronisasi End-to-End handover + Portal ke PostgreSQL *(Terbaru)*
* **Standardisasi Istilah Bahasa Inggris (`Handover Notes`):**
  * Mengubah seluruh label UI user-facing, judul/footer PDF (@react-pdf/renderer & export HTML), serta isi email Mailpit dari *"handover / Berita Acara Serah Terima"* menjadi istilah Inggris murni (**Handover Notes**, **Handover Ledger**, **New Handover Note**, **Equipment Handover Note**) tanpa memecah URL internal maupun skema DB.
* **User Portal (`/portal` & `/portal/HANDOVER/[id]`) dengan Sidebar Role-Aware:**
  * [portal-shell-guard.tsx](../src/components/layout/portal-shell-guard.tsx), [portal-shell.tsx](../src/components/layout/portal-shell.tsx), [portal-dashboard-view.tsx](../src/components/portal/portal-dashboard-view.tsx), & [(portal)/layout.tsx](../src/app/(portal)/layout.tsx): Menambahkan sidebar terpadu pada portal karyawan yang memfilter grup `Self-Service` vs `IT Operations` dinamis berdasarkan permission CASL (`tickets:manage`, `handover:issue`, `assets:read`, dll. di [ability.ts](../src/core/auth/ability.ts)), lengkap dengan 4 KPI cards, alert tanda tangan tertunda, dan pemilih **Preview Portal by Role** untuk admin.
* **Sinkronisasi End-to-End Handover Notes & Portal ke PostgreSQL:**
  * [HANDOVER/queries.ts](../src/modules/HANDOVER/queries.ts), [handover-db-hydrator.tsx](../src/modules/HANDOVER/components/handover-db-hydrator.tsx), [/c/[companyCode]/HANDOVER/layout.tsx](../src/app/(workspace)/c/[companyCode]/HANDOVER/layout.tsx), & [HANDOVER/ui-actions.ts](../src/modules/HANDOVER/ui-actions.ts): Auto-hidrasi data aset & handover notes dari PostgreSQL di `/c/[companyCode]/HANDOVER/*` maupun `/portal/*`, menyambungkan penerbitan ([handover-new-wizard.tsx](../src/modules/HANDOVER/components/handover-new-wizard.tsx)), tanda tangan/penolakan ([handover-portal-sign-view.tsx](../src/modules/HANDOVER/components/handover-portal-sign-view.tsx)), void & witness ([handover-detail-view.tsx](../src/modules/HANDOVER/components/handover-detail-view.tsx), [handover-ledger-view.tsx](../src/modules/HANDOVER/components/handover-ledger-view.tsx)), unduh PDF resmi `/api/pdf/HANDOVER/[id]?download=1&archive=1`, serta verifikasi QR publik DB di [/verify/[token]](../src/app/verify/[token]/page.tsx).
  * Perbaikan Next.js 16.5 `cacheComponents` & *instant UI validation*: menambahkan `unstable_rethrow(error)` di helper sesi/query serta `experimental.instantInsights.validationLevel: "manual-warning"` di [next.config.ts](../next.config.ts).

### J. Modular Category Code & Product/Asset Entry (`Master Catalog` + `Asset Intake`) *(Terbaru)*
* **Skema, Migrasi & Seeder Kategori Modular:**
  * Menambahkan kolom `code` (`varchar(20)`) pada tabel `categories` di [master/schema.ts](../src/modules/master/schema.ts), migrasi SQL `drizzle/0003_mysterious_jazinda.sql` + backfill otomatis (`NB`, `PC`, `MON`, `PRN`, `PER`, `RAM`, `SSD`, `PRD`, `SEC`), helper `deriveCategoryCode()` di [mock-master.ts](../src/modules/master/mock-master.ts) (termasuk kategori `Printer / PRN` & brand `Epson`), [master-store.ts](../src/modules/master/master-store.ts), [master/queries.ts](../src/modules/master/queries.ts), dan [src/db/seed.ts](../src/db/seed.ts).
* **Master Catalog Modular & Persistensi PostgreSQL:**
  * Menambahkan Server Actions [master/ui-actions.ts](../src/modules/master/ui-actions.ts) (`saveCatalogEntryFromUiAction`, `toggleCatalogFlagFromUiAction`, `deleteCatalogEntryFromUiAction` dengan `withDbContext` + audit trail) serta memperbarui [master-catalog-view.tsx](../src/modules/master/components/master-catalog-view.tsx) agar tab **Categories** memiliki kolom/input `Code` (auto-suggest) serta tombol Edit, dan form **Product Model** menggunakan dropdown modular (`Category` `[CODE] Name` → auto-fill `Product Code` & `CI Definition`, `Brand`, `EOL Months`).
* **Asset / Product Intake (`/assets/new` & `/c/[companyCode]/assets/new`):**
  * Menambahkan hidrasi `MasterDbHydrator` di [/c/[companyCode]/assets/layout.tsx](../src/app/(workspace)/c/[companyCode]/assets/layout.tsx), memperbarui [itam/ui-actions.ts](../src/modules/itam/ui-actions.ts) untuk menerima `modelId` & `productName` yang presisi, serta merefaktor [asset-create-form.tsx](../src/modules/itam/components/asset-create-form.tsx) agar **Entity**, **Asset Category** (`[CODE] Name`), **Product Model** (terfilter otomatis per kategori + fallback kode kategori), **Department**, **Physical Location**, **Vendor**, dan **Depreciation Profile** seluruhnya terhubung ke `useMasterDataset()`.

### K. Visibilitas Riwayat Pemakai Sebelumnya & Keterangan Aset, Lisensi, Komponen, & Consumables *(Terbaru)*
* **IT Assets (`src/modules/itam/`):**
  * Menambahkan helper `getPreviousAssetHolder()` di [mock-assets.ts](../src/modules/itam/mock-assets.ts), memperbarui `checkinAssetFromUiAction` di [itam/ui-actions.ts](../src/modules/itam/ui-actions.ts) agar mencatat pemegang sebelumnya (`Location (from Holder Name)`) ke `custody_transactions` sebelum kolom pemegang dikosongkan, memperbarui `retireAssetInStore` serta kolom ekspor CSV/XLSX (`Previously Used By` & `Remarks / Notes`) di [asset-store.ts](../src/modules/itam/asset-store.ts).
  * Menampilkan info **Previously Used By** dan **Notes & Remarks** secara konsisten di [assets-data-table.tsx](../src/modules/itam/components/assets-data-table.tsx) (termasuk pencarian nama pemakai sebelumnya), [asset-quick-inspect-sheet.tsx](../src/modules/itam/components/asset-quick-inspect-sheet.tsx), [asset-detail-view.tsx](../src/modules/itam/components/asset-detail-view.tsx), [asset-detail-tabs.tsx](../src/modules/itam/components/asset-detail-tabs.tsx), dan [asset-kanban-board.tsx](../src/modules/itam/components/asset-kanban-board.tsx).
* **Licenses, Components & Consumables:**
  * **Licenses:** Menyimpan `previousAssigneeName`, `previousAssignedMeta`, dan `previousAssignedAt` saat *seat* dicabut di [license-store.ts](../src/modules/licenses/license-store.ts) & [mock-licenses.ts](../src/modules/licenses/mock-licenses.ts), serta menampilkannya di [license-detail-view.tsx](../src/modules/licenses/license-detail-view.tsx) & [licenses-pools-view.tsx](../src/modules/licenses/licenses-pools-view.tsx).
  * **Components:** Mengarsipkan histori pelepasan (*detachmentHistory*) di [component-store.ts](../src/modules/components/component-store.ts) & [mock-components.ts](../src/modules/components/mock-components.ts), serta menampilkan tabel **Previously Installed In** di [component-detail-view.tsx](../src/modules/components/component-detail-view.tsx) dan info host/notes di [components-inventory-view.tsx](../src/modules/components/components-inventory-view.tsx).
  * **Consumables:** Menampilkan penerima terakhir (**Last used by** / **Last Issued To**) dan **Remarks / Notes** di [consumables-inventory-view.tsx](../src/modules/consumables/components/consumables-inventory-view.tsx) serta [consumable-detail-view.tsx](../src/modules/consumables/components/consumable-detail-view.tsx).
  * Menambahkan unit test [tests/custody-history.test.ts](../tests/custody-history.test.ts).

### L. Dedicated Per-Module Live Dashboards (`Overview` + `IT Assets` + `Inventory` + `Licenses` + `Service Desk`) *(Terbaru)*
* **Hidrasi PostgreSQL & Tenant Switching untuk Dashboard per Modul:**
  * Memperbarui [/c/[companyCode]/dashboard/layout.tsx](../src/app/(workspace)/c/[companyCode]/dashboard/layout.tsx) dan [/g/dashboard/layout.tsx](../src/app/(workspace)/g/dashboard/layout.tsx) agar menghidrasi `ItamDbHydrator` & `handoverDbHydrator` untuk seluruh sub-halaman dashboard, serta memperbarui [tenant-routes.ts](../src/lib/tenant-routes.ts) & [dashboard-shell.tsx](../src/components/layout/dashboard-shell.tsx) dengan sub-menu `Dashboards` per modul terfilter CASL (`Executive Overview`, `IT Assets`, `Consumables & Parts`, `Licenses & Seats`, `Service Desk & handover`).
* **Dedicated Module Dashboards (`src/components/dashboard/`):**
  * [use-live-dashboard-metrics.ts](../src/components/dashboard/use-live-dashboard-metrics.ts): Hook terpusat menghitung metrik *real-time* lintas 8 modul per entitas (`DB`/`ABC`/`DEF`) maupun holding (`GRPA`).
  * [module-dashboards.tsx](../src/components/dashboard/module-dashboards.tsx): Dashboard terpisah yang fokus & rapi untuk masing-masing domain — `AssetsModuleDashboard` (`/dashboard/assets`), `InventoryModuleDashboard` (`/dashboard/inventory`), `LicensesModuleDashboard` (`/dashboard/licenses`), dan `ServiceDeskModuleDashboard` (`/dashboard/service-desk`), lengkap dengan navigasi antar-modul & scope switcher.
  * Memperbarui [dashboard-overview.tsx](../src/components/dashboard/dashboard-overview.tsx), [group-dashboard-view.tsx](../src/components/dashboard/group-dashboard-view.tsx), [fleet-charts.tsx](../src/components/dashboard/fleet-charts.tsx), dan [fleet-tables.tsx](../src/components/dashboard/fleet-tables.tsx) dengan 100% data live & kartu akses ke dashboard tiap modul.

### M. Full Assetika Parity (Non-GA) & Persistensi PostgreSQL End-to-End *(Terbaru)*
* **Persistensi PostgreSQL Lintas Seluruh Modul Non-GA (`queries.ts`, `*-db-hydrator.tsx`, `ui-actions.ts`):**
  * Menambahkan helper bersama [action-context.ts](../src/core/auth/action-context.ts) dan loader terpadu [workspace-all-db-loader.tsx](../src/components/layout/workspace-all-db-loader.tsx) serta layout DB hydrator untuk **Service Tickets** (`itsm`), **Consumables** (`consumables`), **Components** (`components`), **Licenses & Seats** (`licenses`), **Knowledge Base** (`kb`), **Stock Opname** (`stock-counts`), **Asset Requests & Kits** (`requests`), `/c/[companyCode]/dashboard`, `/g/dashboard`, dan `/portal`.
  * Menyambungkan seluruh form, modal aksi, dan detail view (Ticket create/status/comment/assign, Consumable CRUD/restock/issue/adjust, Component CRUD/install/detach/restock, License CRUD/allocate/revoke/renew, KB publish/edit/helpful/delete, Stock Opname create/scan/qty/lock/delete) ke PostgreSQL Server Actions dengan RLS (`withDbContext`) & CASL (`assertPermission`) serta mempertahankan Demo Mode (`localStorage`).
* **Auto-Ticketing & Lifecycle Enhancements (`AssetTicketService` Parity):**
  * [auto-ticket.service.ts](../src/modules/itsm/auto-ticket.service.ts) otomatis membuat tiket Service Desk terhubung (`asset_id`, `handover_id`) saat **Checkout** (`expectedReturnDate`), **Check-in**, **Maintenance** (`createMaintenanceLogFromUiAction`), serta **1-Click Kit Checkout**, dan menampilkan status *Expected Return / Overdue* di [asset-detail-view.tsx](../src/modules/itam/components/asset-detail-view.tsx).
  * Memperluas skema Drizzle ([requests/schema.ts](../src/modules/requests/schema.ts), `depreciation_id`, `expected_return_date`, `detached_at`, `previous_assignee_name`/`previous_assigned_at`), RLS ([rls-policies.sql](../docker/postgres/rls-policies.sql)), migrasi SQL `drizzle/0004_acoustic_colossus.sql`, dan seeder [seed.ts](../src/db/seed.ts) (`depreciation_rules`, `asset_kits`, `asset_requests`).
* **Modul Baru Assetika Parity (tanpa GA module):**
  * **Financial & Book Value Dashboard (`/dashboard/finance` & `/g/dashboard/finance`):** [finance-utils.ts](../src/modules/itam/finance-utils.ts) & [finance-dashboard.tsx](../src/components/dashboard/finance-dashboard.tsx) menghitung depresiasi garis lurus (*straight-line* vs *salvage floor*), Net Book Value, Cost by Category/Department, High-Value & Fully Depreciated assets.
  * **Asset Requests & Onboarding Kits (`/requests`, `/kits`, & `/portal#requests`):** Katalog request self-service karyawan di portal + approval workflow Admin/IT ([requests-queue-view.tsx](../src/modules/requests/components/requests-queue-view.tsx), [portal-requests-panel.tsx](../src/modules/requests/components/portal-requests-panel.tsx)) dan template Onboarding Kits dengan 1-click checkout atomik ([kits-catalog-view.tsx](../src/modules/requests/components/kits-catalog-view.tsx)).
  * **Operations Calendar & Bulk CSV/XLSX Import (`/calendar`, `/import`):** Jadwal terpusat *loan return/overdue*, garansi, & *license expiry* ([operations-calendar-view.tsx](../src/modules/operations/components/operations-calendar-view.tsx)) serta import batch `.csv`/`.xlsx` via `exceljs` dengan preview validasi ([import-parser.ts](../src/modules/operations/import-parser.ts), [bulk-import-view.tsx](../src/modules/operations/components/bulk-import-view.tsx)).
  * Menambahkan unit tests [finance-book-value.test.ts](../tests/finance-book-value.test.ts) dan [requests-kits.test.ts](../tests/requests-kits.test.ts).
