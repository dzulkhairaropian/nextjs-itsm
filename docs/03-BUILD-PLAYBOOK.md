# Build Playbook — Panduan Eksekusi Fase 0 s.d. Fase 5

Gunakan checklist ini secara berurutan agar pengembangan dengan Next.js + PostgreSQL tetap fokus, modular, dan mudah diuji di setiap tahap.

> **Status Saat Ini (UI-First Demo Mode):** Seluruh fondasi **UI Preview & Client State** untuk Auth, App Shell, Dashboard, Appearance & Branding Settings, Portal preview, serta modul **IT Assets** lengkap telah berjalan menggunakan Demo Session cookie + `localStorage` store. Langkah koneksi **PostgreSQL 16 + Drizzle ORM + Better Auth + RLS** masih tetap menunggu eksekusi backend di bawah.

---

## Fase 0: Fondasi Proyek, UI Shell, Database & Auth (Minggu 1)
**Tujuan:** Project Next.js berjalan lokal di Laragon/Docker dengan tema Pastel Light/Dark, Auth, Multi-Entity Switcher, serta database PostgreSQL RLS.
*(Panduan setup lengkap ada di [08-LOCAL-SETUP-AND-ENV.md](./08-LOCAL-SETUP-AND-ENV.md) dan blueprint kode inti di [09-MODULE-BLUEPRINTS.md](./09-MODULE-BLUEPRINTS.md).)*

- [x] **0.1 Init Project & UI Foundation:** Next.js `16.5.0` (App Router, `cacheComponents: true`), Tailwind CSS v4, `shadcn/ui` (`radix-nova`), `@tanstack/react-table` v8, `recharts`, `qrcode`, `zod`, `next-themes`, `lucide-react`, `sonner` terpasang. Tema **Pastel Light & Twilight Dark** (`src/app/globals.css`) dan **Appearance & Branding Settings** (`/settings/appearance`, `src/lib/branding.ts`) aktif. *(Paket backend `drizzle-orm`, `drizzle-kit`, `pg`, `better-auth`, `@casl/ability`, `nuqs` dipasang saat masuk 0.2/0.5).*
- [ ] **0.2 Database & RLS Role Setup:** Jalankan Docker Compose (`postgres:16-alpine`, `minio`, `mailpit`), aktifkan ekstensi (`pgcrypto`, `ltree`, `pg_trgm`, `btree_gist`), dan buat role non-superuser `app_runtime` agar `FORCE ROW LEVEL SECURITY` aktif penuh.
- [ ] **0.3 Core & Schema Org/IAM:** Buat `src/core/scope.ts`, `src/core/module-registry.ts`, `src/core/event-bus.ts`, `src/modules/org/schema.ts`, dan `src/modules/iam/schema.ts`.
- [ ] **0.4 Seeder Baseline:** Buat `src/db/seed.ts` berisi `Group A` (`GRPA`) → `PT ABC`, `PT DEF`, `PT DB`, Departments (`FAT`, `IT`, `HRD`), Roles, Statuses (dengan `icon` + `color_tone` + behavioral flags), Priorities, dan Numbering Rules.
- [~] **0.5 Auth, Layout & Entity Switcher:**
  - **Sudah Selesai (UI & Demo Session):** Halaman `/login`, `/forgot-password`, `/reset-password`, `/sso/callback` (2-kolom pastel split), HMAC Demo Session (`src/modules/iam/demo-session.ts`), collapsible icon sidebar (`DashboardShell`), header notifications & profile dropdown (`AppHeaderActions`), `/dashboard` (`DashboardOverview`), `/portal` preview, & `/settings/appearance`.
  - **Pending Backend:** Hubungkan Better Auth + `requireActor()` + `FORCE ROW LEVEL SECURITY` fail-closed (`NULLIF`) + dropdown switcher Group/PT server-validated.
- **Done Criteria:** Login berhasil, pindah konteks `Group A` ↔ `PT DB` tervalidasi server-side; `npm.cmd run typecheck`, `npm.cmd run lint`, & `npm.cmd run build` lulus; query tanpa `withDbContext()` atau lintas-PT mengembalikan 0 baris.

---

## Fase 1: Master Data & Core ITAM + Auto-Numbering (Minggu 2–3)
**Tujuan:** Admin bisa mengelola Master Data dan seluruh lifecycle IT Assets lengkap.

- [ ] **1.1 Master Data CRUD:** Buat modul `src/modules/master/` untuk `Products` (dengan `product_code`), `Statuses` (dengan behavioral flags, tanpa `pgEnum`), `Priorities`, `Brands`, `Vendors`, `Categories`, `Custom Fieldsets`.
- [ ] **1.2 Numbering Engine:** Buat `src/modules/numbering/numbering.service.ts` + UI `/admin/master/numbering`.
  - Uji unit test pola `{ENTITY_CODE}/{PRODUCT_CODE}/{YYMMDD}/{SEQ:3}` → `DB/NB/261207/007`.
  - Uji pola `{ENTITY_CODE}{PRODUCT_CODE}{DEPT_CODE}-{SEQ:3}` → `DBNBFAT-001`.
- [~] **1.3 Core IT Assets UI & Lifecycle Workflows:**
  - **Sudah Selesai (UI & Client Store `src/modules/itam/asset-store.ts`):**
    - `/assets` (**Inventory**): TanStack Table v8, Status Board, Quick Inspect Sheet, QR Label Dialog (`qrcode`), Delete `<AlertDialog>`, Formula-Safe CSV Export, & 4-tile KPI strip (`ItamKpiCard`).
    - `/assets/replacements` (**Replacements Planner**): Prediksi refresh usia/garansi (`3/4/5 Years`), estimasi CapEx, **Order Replacement** (`?clone=`), & **Retire Asset**.
    - `/assets/transactions` (**Transactions Ledger**): Stream event Custody (`Handover`, `Return`, `Transfer`, `Audit`) + `Maintenance`, quick Checkout/Check-in modal, & CSV export.
    - `/assets/transfers` (**Transfers**): Pengajuan & konfirmasi relokasi lokasi/departemen/lintas-PT yang mengupdate placement aset & audit log.
    - `/assets/new` & `/assets/[id]/edit` (**Intake & Edit**): Single/Bulk Receive preview tag atomik, `?clone=`, tombol **Randomize S/N (`dummy_sn_...`)**, & Live QR card.
    - `/assets/[id]` (**Asset Detail**): 6 tab (Overview, Custody & BAST, Maintenance & TCO, Components, Tickets, Audit Trail) + modal Checkout/Check-in/Log Maintenance + **Mark Audited Today**.
  - **Pending Backend:** Ganti `localStorage` client store dengan Server Actions + Drizzle PostgreSQL (server-side pagination/filter & `SELECT ... FOR UPDATE`).
- [ ] **1.4 Audit Ledger (`audit_events`):** Pasang trigger append-only PostgreSQL + helper `recordAuditEvent(tx, ...)`.
- **Done Criteria:** Daftar 10 laptop di `PT DB` menghasilkan 10 tag unik berurutan tanpa duplikat di PostgreSQL dan QR label bisa dicetak.

---

## Fase 2: Consumables, Checkout/Checkin & Modul BAST Terpadu (Minggu 4–5)
**Tujuan:** Siklus serah terima barang (Asset + Consumable) berjalan end-to-end dengan BAST resmi & tanda tangan digital.

- [ ] **2.1 Pools & Inventory:** Implementasi `Consumables` (stok, `unit`, `min_amt`, low-stock alert), `Accessories`, `Components`, `Licenses & Seats` (product key terenkripsi), dan `Predefined Kits`.
- [ ] **2.2 Custody & Transfer Engine:** `custody.service.ts` dengan `SELECT ... FOR UPDATE` untuk checkout/checkin & `AssetTransfer` di level database.
- [ ] **2.3 BAST Wizard & Transaksi Atomik:** Implementasi `/bast/new` yang mendukung penambahan **multiple Assets + Consumables** dalam 1 dokumen.
- [ ] **2.4 Signature Pad & PDF Generator:** Implementasi halaman tanda tangan digital (`/portal/bast/[id]`) dengan verifikasi `received_by_id`, payload JSON stroke / PNG (bukan SVG), state lock `FOR UPDATE` anti-double-rollback, + Route Handler `/api/pdf/bast/[id]` via `@react-pdf/renderer` (kop logo dari object key internal, bukan URL bebas) dan QR `/verify/[token]` data-minimized.
- **Done Criteria:** Satu BAST berisi 1 Laptop (`DB/NB/261207/007` / `DBNBFAT-001`) + 1 Mouse + 1 Tas diterbitkan, stok consumable berkurang atomik, ditandatangani user yang sah, dan penolakan paralel tidak pernah menggandakan stok.

---

## Fase 3: ITSM Service Desk, SLA Engine & Self-Service Portal (Minggu 6–7)
**Tujuan:** Menambahkan kekuatan ITSM GLPI yang terintegrasi penuh dengan ITAM & BAST.

- [ ] **3.1 Service Desk Ticketing:** Buat modul `src/modules/itsm/` (`/tickets` Incident & Service Request), link ke `Asset` / `Device Name`, komentar publik vs *internal note*, dan tombol **"Buat BAST dari Tiket"**.
- [ ] **3.2 Calendar & SLA Engine:** Hitung `time_to_own` & `time_to_resolve` dari Master Priority & Calendar PT; jeda clock otomatis saat tiket berstatus `is_paused` (`Pending`).
- [ ] **3.3 Knowledge Base & Portal Karyawan:** Lengkapi `/portal` untuk End-User (Buat Tiket, Request Barang, Lihat Aset Saya, Tanda Tangan BAST, Cari KB).
- **Done Criteria:** Karyawan request barang dari portal → disetujui Manager → teknisi terbitkan BAST dari tiket → karyawan tanda tangan → tiket otomatis `Resolved`.

---

## Fase 4: Modul Operasional Tambahan — Opsional (Minggu 8)
**Tujuan:** Aktifkan sesuai kebutuhan tanpa mengganggu core ITAM/ITSM.

- [ ] **4.1 Stock Opname (`stock-counts`):** Sesi audit fisik dengan scan QR langsung atau export/import template CSV/XLSX.
- [ ] **4.2 Renewals & Maintenances (`renewals`):** Pencatatan servis (memperbarui TCO) + jadwal perpanjangan Domain/SSL/SaaS/Kontrak + background job reminder via `pg-boss`.
- [ ] **4.3 Projects & Tasks (`projects`):** Manajemen proyek IT yang dapat ditautkan ke `ticket_id`.

---

## Fase 5: Modul Deferred — General Affairs (`ga-assets`), CMDB & Discovery (Nanti / Sesuai Kebutuhan)
**Tujuan:** Modul terpisah yang diaktifkan melalui `ModuleRegistry` (`enabled_modules`) saat sudah siap dikerjakan.

- [ ] **5.1 Modul General Affairs (`src/modules/ga-assets/` — Ditunda):** Tambah tabel ekstensi `ga_asset_details` (kendaraan, plat nomor, STNK/KIR, furnitur) dan daftarkan sebagai *BAST Item Provider* ke `ModuleRegistry` tanpa mengubah kode `bast` maupun `itam`.
- [ ] **5.2 CMDB Topology & Problem/Change (`cmdb`):** Relasi `ci_relations` (`@xyflow/react`), eskalasi Incident → Problem → Change (CAB).
- [ ] **5.3 Business Rules, Webhooks, LDAP & Agent Discovery:** Rule engine otomatis, outbound webhook HMAC-SHA256, sinkronisasi AD (`ldapts`), & endpoint `/api/v1/inventory/ingest`.
