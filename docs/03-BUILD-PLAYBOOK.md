# Build Playbook — Panduan Eksekusi Fase 0 s.d. Fase 5

Gunakan checklist ini secara berurutan agar pengembangan dengan Next.js + PostgreSQL tetap fokus, modular, dan mudah diuji di setiap tahap.

> **Status Saat Ini (UI-First Demo Mode):** Seluruh fondasi **UI Preview & Client State** untuk Auth, App Shell, Dashboard, Appearance & Branding Settings, Portal preview, serta modul **IT Assets** lengkap telah berjalan menggunakan Demo Session cookie + `localStorage` store. Langkah koneksi **PostgreSQL 16 + Drizzle ORM + Better Auth + RLS** masih tetap menunggu eksekusi backend di bawah.

---

## Fase 0: Fondasi Proyek, UI Shell, Database & Auth (Minggu 1)
**Tujuan:** Project Next.js berjalan lokal di Laragon/Docker dengan tema Pastel Light/Dark, Auth, Multi-Entity Switcher, serta database PostgreSQL RLS.
*(Panduan setup lengkap ada di [08-LOCAL-SETUP-AND-ENV.md](./08-LOCAL-SETUP-AND-ENV.md) dan blueprint kode inti di [09-MODULE-BLUEPRINTS.md](./09-MODULE-BLUEPRINTS.md).)*

- [x] **0.1 Init Project & UI Foundation:** Next.js `16.5.0` (App Router, `cacheComponents: true`), Tailwind CSS v4, `shadcn/ui` (`radix-nova`), `@tanstack/react-table` v8, `recharts`, `qrcode`, `bwip-js`, `exceljs`, `zod`, `next-themes`, `lucide-react`, `sonner`, `drizzle-orm`, `drizzle-kit`, `pg`, `better-auth`, `@casl/ability`, `nuqs`, `vitest` terpasang. Tema **Pastel Light & Twilight Dark** dan **Appearance & Branding Settings** (`/settings/appearance`) aktif.
- [x] **0.2 Database & RLS Role Setup:** `docker-compose.yml` (`postgres:16-alpine`, `cgr.dev/chainguard/minio`, `mailpit`), `docker/postgres/init/01-init.sql`, `docker/postgres/rls-policies.sql`, `src/db/bootstrap.ts`, dan `src/db/rls.ts` (`npm run db:rls`) sudah aktif dan terverifikasi (`FORCE ROW LEVEL SECURITY` + `public.rls_entity_matches`).
- [x] **0.3 Core & Schema Org/IAM (+ Full 44 Tables):** `src/core/scope.ts`, `src/core/module-registry.ts`, `src/core/event-bus.ts`, serta 44 tabel Drizzle schema modular (`org`, `iam`, `auth-schema`, `master`, `itam`, `consumables`, `components`, `licenses`, `handover`, `itsm`, `kb`, `stock-counts`, `audit`) + migrasi SQL `drizzle/0000`–`0002` aktif di PostgreSQL lokal.
- [x] **0.4 Seeder Baseline:** `src/db/seed.ts` lengkap (Group A → PT ABC/DEF/DB, Departments, Roles, Better Auth accounts, Statuses, Priorities, Numbering Rules, ITAM, Consumables, Components, Licenses, handover, Tickets, KB, Stock Opname, & baseline `audit_events`) telah dieksekusi (`npm run db:seed`) & terverifikasi via `npm run db:verify`.
- [x] **0.5 Auth, Layout & Entity Switcher:** Auth split UI, Demo Session, Better Auth + CASL (`src/core/auth/auth.ts`, `session.ts`, `ability.ts`), `AbilityProvider`, `WorkspaceShellGuard` (pembatasan scope entitas + blokir `employee`), `DashboardShell` (filter menu RBAC dinamis), `CommandSearch`, & Workspace routing `/g/dashboard` + `/c/[companyCode]/*` berjalan di PostgreSQL lokal & Demo Mode.
- **Done Criteria:** Login berhasil, pindah konteks `Group A` ↔ `PT DB` tervalidasi server-side; `npm.cmd run typecheck`, `npm.cmd run lint`, & `npm.cmd run build` lulus; query tanpa `withDbContext()` atau lintas-PT mengembalikan 0 baris.

---

## Fase 1: Master Data & Core ITAM + Auto-Numbering (Minggu 2–3)
**Tujuan:** Admin bisa mengelola Master Data dan seluruh lifecycle IT Assets lengkap.

- [ ] **1.1 Master Data CRUD:** Buat modul `src/modules/master/` untuk `Products` (dengan `product_code`), `Statuses` (dengan behavioral flags, tanpa `pgEnum`), `Priorities`, `Brands`, `Vendors`, `Categories`, `Custom Fieldsets`.
- [x] **1.2 Numbering Engine:** Core service `src/modules/numbering/numbering.service.ts` (atomic `INSERT ... ON CONFLICT ... RETURNING`, `toSafeFilename()`, `sanitizeCodeToken()`) + unit test `tests/numbering.test.ts` terhubung penuh ke Server Actions ITAM & handover DB.
- [~] **1.3 Core IT Assets UI & Lifecycle Workflows:**
  - **Sudah Selesai (UI, Client Store & PostgreSQL Sync):** `/assets`, `/assets/replacements`, `/assets/transactions`, `/assets/transfers`, `/assets/new`, `/assets/[id]/edit`, `/assets/[id]` kini terhidrasi otomatis dari PostgreSQL saat login Better Auth (`loadWorkspaceAssetsForCurrentActor` + `ItamDbHydrator`) dan aksi Create/Checkout/Check-in/Delete tersinkronisasi ke DB via `src/modules/itam/ui-actions.ts` sambil menjaga Demo Mode (`localStorage`).
- [x] **1.4 Audit Ledger (`audit_events`):** Skema `src/modules/audit/schema.ts`, helper `recordAuditEvent(tx, ...)` di `src/modules/audit/audit.service.ts`, serta trigger append-only PostgreSQL `trg_audit_events_immutable` aktif di PostgreSQL lokal dan terverifikasi (`db:verify`).
- **Done Criteria:** Daftar 10 laptop di `PT DB` menghasilkan 10 tag unik berurutan tanpa duplikat di PostgreSQL dan QR label bisa dicetak.

---

## Fase 2: Consumables, Checkout/Checkin & Modul handover Terpadu (Minggu 4–5)
**Tujuan:** Siklus serah terima barang (Asset + Consumable) berjalan end-to-end dengan handover resmi & tanda tangan digital.

- [ ] **2.1 Pools & Inventory:** Implementasi `Consumables` (stok, `unit`, `min_amt`, low-stock alert), `Accessories`, `Components`, `Licenses & Seats` (product key terenkripsi), dan `Predefined Kits`.
- [ ] **2.2 Custody & Transfer Engine:** `custody.service.ts` dengan `SELECT ... FOR UPDATE` untuk checkout/checkin & `AssetTransfer` di level database.
- [ ] **2.3 handover Wizard & Transaksi Atomik:** Implementasi `/HANDOVER/new` yang mendukung penambahan **multiple Assets + Consumables** dalam 1 dokumen.
- [x] **2.4 Signature Pad & PDF Generator:** Halaman tanda tangan digital (`/portal/HANDOVER/[id]`), validasi signature SEC-04 (`src/modules/HANDOVER/validation.ts` anti-SVG + 200KB PNG), `handover.service.ts` (`issuehandoverInDb` & `signOrRejecthandoverInDb` dengan `FOR UPDATE` anti-double-rollback), MinIO S3 (`src/lib/s3.ts`), Mailpit SMTP (`src/lib/mailer.ts`), & Route Handler `/api/pdf/HANDOVER/[id]` via `@react-pdf/renderer` selesai diimplementasikan.
- **Done Criteria:** Satu handover berisi 1 Laptop (`DB/NB/261207/007` / `DBNBFAT-001`) + 1 Mouse + 1 Tas diterbitkan, stok consumable berkurang atomik, ditandatangani user yang sah, dan penolakan paralel tidak pernah menggandakan stok.

---

## Fase 3: ITSM Service Desk, SLA Engine & Self-Service Portal (Minggu 6–7)
**Tujuan:** Menambahkan kekuatan ITSM GLPI yang terintegrasi penuh dengan ITAM & handover.

- [ ] **3.1 Service Desk Ticketing:** Buat modul `src/modules/itsm/` (`/tickets` Incident & Service Request), link ke `Asset` / `Device Name`, komentar publik vs *internal note*, dan tombol **"Buat handover dari Tiket"**.
- [ ] **3.2 Calendar & SLA Engine:** Hitung `time_to_own` & `time_to_resolve` dari Master Priority & Calendar PT; jeda clock otomatis saat tiket berstatus `is_paused` (`Pending`).
- [ ] **3.3 Knowledge Base & Portal Karyawan:** Lengkapi `/portal` untuk End-User (Buat Tiket, Request Barang, Lihat Aset Saya, Tanda Tangan handover, Cari KB).
- **Done Criteria:** Karyawan request barang dari portal → disetujui Manager → teknisi terbitkan handover dari tiket → karyawan tanda tangan → tiket otomatis `Resolved`.

---

## Fase 4: Modul Operasional Tambahan — Opsional (Minggu 8)
**Tujuan:** Aktifkan sesuai kebutuhan tanpa mengganggu core ITAM/ITSM.

- [ ] **4.1 Stock Opname (`stock-counts`):** Sesi audit fisik dengan scan QR langsung atau export/import template CSV/XLSX.
- [ ] **4.2 Renewals & Maintenances (`renewals`):** Pencatatan servis (memperbarui TCO) + jadwal perpanjangan Domain/SSL/SaaS/Kontrak + background job reminder via `pg-boss`.
- [ ] **4.3 Projects & Tasks (`projects`):** Manajemen proyek IT yang dapat ditautkan ke `ticket_id`.

---

## Fase 5: Modul Deferred — General Affairs (`ga-assets`), CMDB & Discovery (Nanti / Sesuai Kebutuhan)
**Tujuan:** Modul terpisah yang diaktifkan melalui `ModuleRegistry` (`enabled_modules`) saat sudah siap dikerjakan.

- [ ] **5.1 Modul General Affairs (`src/modules/ga-assets/` — Ditunda):** Tambah tabel ekstensi `ga_asset_details` (kendaraan, plat nomor, STNK/KIR, furnitur) dan daftarkan sebagai *handover Item Provider* ke `ModuleRegistry` tanpa mengubah kode `handover` maupun `itam`.
- [ ] **5.2 CMDB Topology & Problem/Change (`cmdb`):** Relasi `ci_relations` (`@xyflow/react`), eskalasi Incident → Problem → Change (CAB).
- [ ] **5.3 Business Rules, Webhooks, LDAP & Agent Discovery:** Rule engine otomatis, outbound webhook HMAC-SHA256, sinkronisasi AD (`ldapts`), & endpoint `/api/v1/inventory/ingest`.
