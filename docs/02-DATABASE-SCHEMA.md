# Panduan Skema Database PostgreSQL (Konvergensi GLPI + Snipe-IT + Assetika)

Dokumen ini merangkum desain database PostgreSQL dengan **3 prinsip utama** hasil belajar dari ketiga referensi:
1. **Unified & Normal (dari Snipe-IT & Assetika):** Tidak memecah aset ke ratusan tabel seperti 449 tabel GLPI.
2. **Zero `pgEnum` — Behavioral Flags Pattern (dari Assetika `ARCHITECTURE-ITASSETAPP.md`):** Semua status, prioritas, tipe tiket, dan tipe transaksi memakai tabel lookup + boolean behavioral flags sehingga admin bisa mengubah/menambah dari UI tanpa migrasi DB.
3. **REA Immutable Ledger + PostgreSQL Native Power (dari GLPI & Snipe-IT):** Memakai `UUID`, `ltree`, `JSONB + GIN`, `tsvector`, `INSERT ... ON CONFLICT` atomic sequences, dan `Row-Level Security (RLS)`.

---

## 0. Aturan Mutlak: Zero-Enum & Modular Schema
1. **Dilarang `pgEnum` / `CREATE TYPE ... AS ENUM`** di SQL/Drizzle **dan** **dilarang `enum Foo {}`** di TypeScript.
2. Semua klasifikasi dinamis (`statuses`, `priorities`, `ticket_types`, `ticket_sources`, `maintenance_types`, `transaction_types`, `master_categories`) memakai **tabel lookup** + kolom `icon`, `color_tone`, dan **boolean behavioral flags**.
3. Setiap modul di `src/modules/<modul>/schema.ts` hanya mendefinisikan tabel miliknya sendiri; `src/db/schema/index.ts` me-re-export modul yang diaktifkan.

---

## 1. Peta Modul Tabel (~48 Tabel Inti)

### A. Organisasi & IAM (`src/db/schema/org.ts` & `iam.ts`)
- `entities`: Hierarki pohon **Group → Company (PT) → Branch** (`entity_kind`: `'group' | 'company' | 'branch'`, `code` unik mis. `GRPA`, `ABC`, `DEF`, `DB`, `path` `ltree`, `logo_url` untuk kop surat handover).
- `locations`: Lokasi hierarkis per PT (`path` `ltree`).
- `departments`: Departemen per PT dengan kolom `code` wajib (mis. `FAT`, `IT`, `HRD`) untuk generator `Device Name`.
- `positions`: Jabatan karyawan (dari `assetika`, berguna untuk penandatangan handover).
- `users`, `groups`, `group_users`, `roles`, `user_role_assignments`, `api_tokens`.

### B. Master Data Dinamis & Zero-Enum Lookups (`src/db/schema/master.ts`)
- `master_categories`: Domain pengelompokan (`it_asset`, `ga_asset`, `ticket`, `consumable`, `project`, `renewal`).
- `categories`: Kategori item per domain + pengaturan EULA (`eula_text`, `require_acceptance`).
- `brands` (Manufacturers) & `vendors` (Suppliers, lengkap dengan data bank/NPWP seperti `assetika`).
- `operating_systems` & `depreciation_rules`.
- `statuses`: Tabel status dinamis **tanpa `pgEnum`**, memiliki **`icon`** (nama ikon Lucide untuk prefix badge) + **`color_tone`** (`emerald | sky | amber | rose | purple | stone`), dan **behavioral flags**:
  - Untuk ITAM: `is_initial`, `is_deployable`, `is_deployed`, `is_in_repair`, `is_broken`, `is_terminal`
  - Untuk ITSM: `is_paused` (menghentikan timer SLA), `is_closed`
- `priorities`: Master prioritas (`code`, `name`, **`icon`**, **`color_tone`**, `sort_order`, `default_tto_minutes`, `default_ttr_minutes`).
- `transaction_types`: Tipe transaksi stok (`stock_direction`: `-1 | 0 | +1`).
- `custom_fieldsets`, `custom_fields`, `asset_definitions` (ala GLPI 11 untuk tipe CI baru tanpa `ALTER TABLE`).
- `products` (ala `assetika` + `AssetModel` Snipe-IT): Memiliki `product_code` (mis. `NB`, `PC`, `MON`, `VEH`), `product_scope` (`it_asset | ga_asset | consumable | component`), `is_recursive` (bisa dipakai lintas PT di 1 Group).
- `numbering_rules` & `numbering_sequences`: Engine template kode (`asset_tag`, `device_name`, `handover_number`, `ticket_number`, `component_tag`).

### C. Resources: ITAM, GA Assets, Pools & Kits (`src/db/schema/itam.ts`)
- `assets`: Menampung **IT Assets** dan **GA Assets** (atau dipisahkan ekstensi `ga_asset_details` untuk atribut khusus kendaraan seperti `plate_number`, `plate_expiry_date`, `stnk_expiry`, `kir_expiry` ala `GaAssetVehicle` di `assetika`).
  - Kolom kunci: `entity_id`, `product_id`, `status_id`, `department_id`, `location_id`, `asset_tag` (`DB/NB/261207/007`), `device_name` (`DBNBFAT-001`), `serial_number`, `parent_asset_id`, `assigned_type`, `assigned_id`, `custom_values` (`JSONB`), retirement & sale fields.
- `licenses` & `license_seats` (dengan enkripsi `product_key_enc`).
- `accessories`, `components`, `consumables` (dengan `unit`, `qty_available`, `min_amt`).
- `kits` & `kit_items` (Predefined bundles untuk onboarding).

### D. REA Events: Custody, handover, Transfer, Audit, Maintenance (`src/db/schema/events.ts`)
- `custody_transactions`: Ledger keluar/masuk/pakai seluruh resource (`asset`, `consumable`, `accessory`, `component`, `license_seat`).
- `handover_documents` & `handover_items`: Dokumen handover terpadu yang bisa memuat **campuran Asset + Consumable + Accessory + License** sekaligus (`handover | return | transfer | consumable_issue`), tanda tangan Pihak 1 & Pihak 2, foto bukti, `verification_token` QR, dan tautan ke `ticket_id`.
- `asset_transfers`: Mutasi aset lintas PT / Departemen / Lokasi dengan alur approval (dari `assetika`).
- `maintenances`: Riwayat servis IT & GA (`maintenance_types`, biaya, garansi, TCO).
- `stock_counts` & `stock_count_items`: Sesi stock opname fisik Asset & Consumable (dari `assetika`).
- `checkout_requests`, `checkout_acceptances`, `asset_reservations` (`TSTZRANGE` anti double-booking).

### E. ITSM, Projects, Renewals, KB & CMDB (`src/db/schema/itsm.ts`)
- `ticket_types`, `ticket_categories`, `ticket_subcategories`, `ticket_sources`, `ticket_labels`.
- `calendars` & `sla_policies` (TTO/TTR + `is_paused` handling).
- `tickets`, `ticket_actors`, `ticket_items` (link ke banyak Asset/CI), `ticket_activities` (comment/task/solution), `ticket_validations`.
- `problems`, `changes` (CAB & rollback plan), `ci_relations` (CMDB topology graph), `business_rules`.
- `projects` & `project_tasks` (dapat ditautkan ke `ticket_id` seperti `assetika`).
- `renewals` (Domain, SSL, SaaS, Kontrak Vendor dengan pengingat H-30/H-7).
- `kb_categories`, `kb_articles` (`tsvector` full-text search).
- `audit_events` (trigger **append-only**), `webhooks`.

---

## 2. Pola Query Kunci yang Wajib Dipahami

### 2.1 Atomic Numbering (`numbering_sequences`) — Single & Batch Generate
```sql
-- Single generate (1 item) atau Batch generate ($3 = jumlah unit, misal beli 25 laptop sekaligus)
-- Dipanggil di dalam db.transaction() saat membuat Asset, Device Name, handover, atau Tiket
INSERT INTO numbering_sequences (rule_id, scope_key, last_seq)
VALUES ($1, $2, $3)
ON CONFLICT (rule_id, scope_key)
DO UPDATE SET last_seq = numbering_sequences.last_seq + EXCLUDED.last_seq, updated_at = now()
RETURNING last_seq;
-- Jika count = 25 dan RETURNING last_seq = 32, maka nomor yang dialokasikan adalah 8..32 (008..032)!
```
- Untuk `DB/NB/261207/007`: `scope_key = 'DB|NB|261207'` → `last_seq = 7` → diformat `007`.
- Untuk `DBNBFAT-001`: `scope_key = 'DB|NB|FAT'` → `last_seq = 1` → diformat `001`.
- Untuk `HANDOVER/DB/HO/2612/0001` (atau `RET`/`TRF`/`CON`): `scope_key = 'DB|HO|2612'` → `last_seq = 1` → diformat `0001`.
- Untuk `DB-CON-MOU-001` (Consumable SKU) & `TKT/DB/2612/0001` (Ticket Code): memakai mekanisme atomik yang sama.
- **Export & File Safety:** Saat ekspor ke PDF/ZIP/QR, gunakan helper `toSafeFilename(code)` (`/` → `-`, mis. `handover-DB-HO-2612-0001.pdf`); saat ekspor Excel (`exceljs`), seluruh kolom kode ditulis sebagai string text (`numFmt = '@'`) agar leading zero tidak hilang.

### 2.2 Filter Multi-Company (`Group A` → `PT ABC`, `PT DEF`, `PT DB`) + RLS Fail-Closed
Dengan PostgreSQL `ltree` dan role runtime non-superuser (`app_runtime`) + `FORCE ROW LEVEL SECURITY`:
```sql
-- Di dalam withDbContext() setelah validasi actor.allowedEntityPaths:
SELECT set_config('app.entity_path', $1, true);

-- Policy RLS Fail-Closed pada tabel tenant-scoped (mengembalikan FALSE jika app.entity_path kosong):
CREATE POLICY assets_entity_isolation ON assets
USING (
    NULLIF(current_setting('app.entity_path', true), '') IS NOT NULL
    AND EXISTS (
        SELECT 1 FROM entities e
        WHERE e.id = assets.entity_id
          AND e.path <@ NULLIF(current_setting('app.entity_path', true), '')::ltree
    )
);
```
Jika user hanya memilih `PT DB` (`grpa.db`) di Entity Switcher (yang sudah diverifikasi milik `actor`), `app.entity_path` diset ke `'grpa.db'`; jika kosong/lupa memanggil `withDbContext()`, query otomatis mengembalikan **0 baris** (*fail-closed*).

> **Catatan Keamanan Schema:** Gunakan `webhooks.secret_enc` (AES-256-GCM, bukan hash satu arah) agar server dapat menghitung HMAC-SHA256, dan wajib ikat `api_tokens` ke `entity_id` + `revoked_at`.
