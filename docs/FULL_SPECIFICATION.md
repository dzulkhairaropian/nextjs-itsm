# Unified ITSM & ITAM Platform — Full Reverse Engineering, REA Domain Model, PostgreSQL Schema & Next.js Blueprint

> **Referensi Sumber:**
> - **GLPI** (`glpi-project/glpi`) — Open-Source IT Service Management (ITSM), CMDB, & Enterprise ITAM
> - **Snipe-IT** (`grokability/snipe-it`) — Open-Source IT Asset Management (ITAM), Checkout Lifecycle, & License/Consumable Tracking
> - **Assetika** (`dzulkhairaropian/assetika`) — Aplikasi Laravel ITAM/GA/ITSM eksisting + blueprint Zero-Enum Modular Monolith
> - **Target Stack:** Next.js (App Router + TypeScript) + PostgreSQL + Drizzle ORM + Tailwind/shadcn-ui

---

## Daftar Isi

1. [Ringkasan Eksekutif & Visi Arsitektur](#1-ringkasan-eksekutif--visi-arsitektur)
2. [Reverse Engineering & Architecture Analysis (REA): GLPI vs Snipe-IT](#2-reverse-engineering--architecture-analysis-rea-glpi-vs-snipe-it)
3. [Pemodelan Domain REA (Resource–Event–Agent)](#3-pemodelan-domain-rea-resourceeventagent)
4. [Arsitektur Database PostgreSQL (DDL Lengkap & Strategi Migrasi)](#4-arsitektur-database-postgresql-ddl-lengkap--strategi-migrasi)
5. [Arsitektur Full-Stack Next.js (App Router)](#5-arsitektur-full-stack-nextjs-app-router)
6. [Alur Kerja Inti, State Machine & Kontrak API](#6-alur-kerja-inti-state-machine--kontrak-api)
7. [Keamanan, RBAC Multi-Entity & Row-Level Security (RLS)](#7-keamanan-rbac-multi-entity--row-level-security-rls)
8. [Roadmap Implementasi Bertahap](#8-roadmap-implementasi-bertahap)

---

## 1. Ringkasan Eksekutif & Visi Arsitektur

Membangun platform **ITSM + ITAM** modern tidak perlu mewarisi utang teknis (*technical debt*) PHP/MySQL monolitik dari dua sistem legacy sekaligus. Sebaliknya, proyek ini menggabungkan dua keunggulan paling matang dari kedua ekosistem:

- **Dari GLPI (`glpi-project/glpi`)**: Kedalaman **ITIL Service Desk** (Incident, Request, Problem, Change, SLA/OLA dengan kalender kerja, Business Rules Engine, Knowledge Base, Approval/Validation, CMDB Impact Graph, Hierarchical Multi-Entity, serta arsitektur *Generic Custom Asset Engine* terbaru di GLPI 11).
- **Dari Snipe-IT (`grokability/snipe-it`)**: Ergonomi **Asset Lifecycle** yang sangat intuitif (Asset Tagging & QR/Barcode Label, Status Label semantik, Checkout/Checkin polimorfik ke User/Asset/Location, Digital EULA Acceptance + Signature, Self-Service Checkout Request, Stock Pools untuk License Seats / Accessories / Consumables / Components / Kits, Physical Audit, dan Straight-Line Depreciation).

Keduanya disatukan di atas **domain model REA (Resource–Event–Agent)** menggunakan **PostgreSQL** (memanfaatkan `JSONB`, `ltree` / materialized path, `TIMESTAMPTZ`, `tsvector`, dan *Row-Level Security*) serta **Next.js App Router** (RSC, Server Actions, REST API v1, dan background worker).

---

## 2. Reverse Engineering & Architecture Analysis (REA): GLPI vs Snipe-IT

Bagian ini merangkum hasil inspeksi langsung terhadap struktur repositori, model, controller, migrasi, dan skema SQL dari kedua proyek GitHub tersebut.

### 2.1 Bedah Arsitektur `glpi-project/glpi`

Dari hasil inspeksi `src/`, `src/Glpi/`, dan `install/mysql/glpi-empty.sql`:

1. **Skala & Kompleksitas Skema:**
   - Skema instalasi bersih (`install/mysql/glpi-empty.sql`) mendefinisikan **449 tabel** dengan prefiks `glpi_` dan konvensi nama jamak (*plural*) yang memetakan 1:1 ke class PHP di `src/` (619+ file).
   - Contoh entitas inti: `Computer.php` (`glpi_computers`), `Ticket.php` (`glpi_tickets`), `Problem.php` (`glpi_problems`), `Change.php` (`glpi_changes`), `SoftwareLicense.php` (`glpi_softwarelicenses`), `Entity.php` (`glpi_entities`), `Profile.php` (`glpi_profiles`), `SLA.php` (`glpi_slas`).
2. **Pola Desain Kunci di GLPI:**
   - **Polymorphic `itemtype` + `items_id`:** Hampir seluruh relasi lintas-aset menggunakan pasangan kolom `(itemtype VARCHAR, items_id INT)`. Contoh nyata pada `glpi_logs`, `glpi_documents_items`, `glpi_contracts_items`, `glpi_items_tickets`, `glpi_impactitems`.
   - **Hierarchical Multi-Tenancy (`glpi_entities`):** Menggunakan self-referential tree (`entities_id`, `level`, `completename`, `ancestors_cache`, `sons_cache`) plus flag `is_recursive` pada hampir semua tabel master/aset agar entitas induk dapat membagikan katalog, kontrak, atau SLA ke sub-entitas di bawahnya.
   - **Bitwise ACL (`glpi_profiles` + `glpi_profilerights`):** Hak akses dikodekan sebagai bitmask integer per modul (READ, UPDATE, CREATE, DELETE, PURGE, ASSIGN, VALIDATE, dsb.).
   - **Generic Custom Asset Engine (GLPI 11 — `glpi_assets_*`):** GLPI modern mulai meninggalkan pembuatan tabel terpisah per jenis hardware menuju tabel meta-definisi: `glpi_assets_assetdefinitions` (menyimpan `capacities`, `profiles`, `fields_display` dalam JSON), `glpi_assets_assets`, dan `glpi_assets_customfielddefinitions`.
   - **High-Level API (`src/Glpi/Api/HL/Controller/`):** Tersedia controller modern terpisah untuk `AssetController`, `CustomAssetController`, `ITILController`, `InventoryController`, `RuleController`, `GraphQLController`.
   - **ITIL Engine Lengkap:** `glpi_tickets` menyimpan timestamp & metrik SLA secara eksplisit (`takeintoaccountdate`, `solvedate`, `closedate`, `time_to_own`, `time_to_resolve`, `begin_waiting_date`, `sla_waiting_duration`, `slas_id_tto`, `slas_id_ttr`).
   - **Rule Engine (`glpi_rules`, `glpi_rulecriterias`, `glpi_ruleactions`):** Mengotomasi routing tiket, pengisian kategori/prioritas, import entitas LDAP, dan pencocokan aset dari Inventory Agent (`glpi_agents`, `glpi_refusedequipments`, `glpi_unmanageds`).
3. **Keterbatasan yang Harus Ditinggalkan saat Rewrite:**
   - Fragmentasi tabel hardware legacy (`glpi_computers`, `glpi_monitors`, `glpi_printers`, `glpi_peripherals`, `glpi_networkequipments`, `glpi_phones`, serta puluhan tabel `glpi_device*`) menyulitkan query lintas aset dan memaksa penggunaan `UNION` / `AllAssets`.
   - Relasi polimorfik `itemtype` berbasis nama class PHP tanpa *foreign key constraint* di level database rentan terhadap *orphan records*.
   - Ketergantungan penuh pada MySQL/MariaDB dan `INT UNSIGNED` auto-increment.

### 2.2 Bedah Arsitektur `grokability/snipe-it`

Dari hasil inspeksi `app/Models/`, `app/Http/Controllers/`, `routes/api.php`, dan `database/migrations/` (**521 file migrasi**):

1. **Model Inti & Hirarki OOP (`app/Models/`):**
   - `Asset.php` mewarisi `Depreciable` dan mengimplementasikan kontrak `Checkoutable`, `HasCustomFields`, `Importable`, serta trait `CompanyableTrait`, `Acceptable`, `Requestable`, `HasOrders`, `Loggable`, `HasCalendarEvents`.
   - **Pemisahan Katalog vs Fisik:** `AssetModel` mendefinisikan spesifikasi model (manufacturer, category, EOL, depreciation, `fieldset_id`), sedangkan `Asset` adalah unit fisik individual (`asset_tag`, `serial`, `status_id`, `rtd_location_id`, `location_id`, `assigned_to` + `assigned_type`).
   - **6 Kategori Inventaris ITAM yang Jelas:**
     1. `Asset` (unit serial unik; checkout ke `User | Asset | Location`)
     2. `License` + `LicenseSeat` (pool lisensi dengan kursi individual yang dapat di-checkout ke `User` atau `Asset`, lengkap dengan masking `product_key` berbasis permission `viewKeys`)
     3. `Accessory` + `AccessoryCheckout` (item non-serial dengan kuantitas stok)
     4. `Component` + `ComponentAssignment` (komponen internal seperti RAM/SSD yang dipasang ke `Asset`)
     5. `Consumable` + `ConsumableAssignment` (barang habis pakai seperti tinta/kabel yang dikonsumsi oleh `User`)
     6. `PredefinedKit` (bundel berisi kombinasi model/license/accessory/consumable untuk onboarding karyawan baru)
2. **Mekanisme Operasional Unggulan Snipe-IT:**
   - **Status Label Semantik (`Statuslabel`):** Mengklasifikasikan status ke 4 tipe perilaku: *Deployable* (siap dipinjamkan), *Pending* (dalam perbaikan/pengiriman), *Archived* (rusak/dihapusbukukan), *Undeployable*.
   - **Checkout Acceptance (`CheckoutAcceptance`):** Ketika aset di-checkout, sistem dapat mewajibkan user menerima EULA dan membubuhkan tanda tangan digital; jika ditolak (`declinedCheckout`), kepemilikan otomatis dibatalkan.
   - **Checkout Request (`CheckoutRequest`):** Karyawan bisa mengajukan permintaan aset/lisensi/komponen/consumable yang ditandai `requestable = true` melalui self-service portal (`/api/v1/account/request/*`).
   - **Actionlog (`Actionlog.php`):** Audit trail terpusat dengan kolom `item_type`/`item_id`, `target_type`/`target_id`, `action_type`, `log_meta` (diff JSON `old`/`new` yang otomatis mem-masking *license serial* bila viewer tidak punya izin), `action_source` (`gui`, `api`, `Snipe-IT MCP`, `sync_adapter`), dan `user_agent`.
   - **Procurement Tracking (`Order`, `OrderItem`):** Pelacakan line-item pengadaan barang.
   - **Enterprise Auth & Sync:** LDAP, SAML 2.0 (`SamlNonce`), SCIM (`SnipeSCIMConfig`, `SCIMUser`, `SCIMGroup`), `SyncAdapterConfig` (MDM/Intune/Jamf/Kandji sync).
3. **Keterbatasan Snipe-IT:**
   - **Tidak ada modul ITSM sama sekali** (tidak ada Ticketing, Incident/Problem/Change, SLA/OLA, atau Knowledge Base).
   - **Multi-company datar (`CompanyableScope`):** Hanya 1 level `company_id`, bukan hierarki organisasi/cabang bertingkat seperti `glpi_entities`.
   - **Custom fields** diimplementasikan sebagai kolom dinamis `_snipeit_*` langsung pada tabel `assets` (menyebabkan DDL `ALTER TABLE` saat admin menambah custom field).

### 2.3 Matriks Perbandingan & Keputusan Konvergensi

| Aspek | GLPI (`glpi-project/glpi`) | Snipe-IT (`grokability/snipe-it`) | Keputusan Desain Target (Next.js + Postgres) |
| :--- | :--- | :--- | :--- |
| **Model Aset Hardware** | Terpecah (`computers`, `monitors`, dll.) + baru mulai migrasi ke `glpi_assets_assets` | Terpusat di `assets` + `models` + `categories` | **Unified `assets` table** dengan `asset_definition_id` (mengadopsi konsep GLPI 11) + `asset_model_id` (Snipe-IT) |
| **Custom Fields** | Tabel definisi JSON + tabel relasi | Menambah kolom `_snipeit_*` via `ALTER TABLE` | **PostgreSQL `JSONB` (`custom_values`) + GIN Index** tervalidasi schema Zod dari `custom_fields` |
| **Multi-Tenancy** | Hierarki pohon (`glpi_entities` + `is_recursive`) | Datar 1 level (`company_id` + `CompanyableScope`) | **Hierarchical `entities` (`ltree` / path) + PostgreSQL RLS** + opsi `is_recursive` |
| **Checkout & Custody** | `users_id` & `Reservation` (sederhana) | Polymorphic `Checkoutable` + EULA `CheckoutAcceptance` + `PredefinedKit` | **Adopsi penuh pola Snipe-IT** lewat tabel event `custody_transactions` & `checkout_acceptances` |
| **Software & Lisensi** | `Software`, `SoftwareVersion`, `SoftwareLicense` (agent-centric) | `License` + `LicenseSeat` (seat-allocation centric) | **Gabungkan:** Katalog `software_titles`/`versions` (discovery) + `licenses` & `license_seats` (compliance & checkout) |
| **ITSM / Service Desk** | Sangat lengkap (Ticket, Problem, Change, SLA/OLA, KB, Form, Validation) | Tidak ada | **Adopsi inti ITIL GLPI** yang dirampingkan menjadi skema relasional bersih + Rule Engine |
| **Audit Trail** | `glpi_logs` (per field `old_value`/`new_value`) | `action_logs` (`log_meta` diff JSON + `action_source` + masking) | **Append-only `audit_events`** dengan JSONB diff, actor, source (`web`/`api`/`agent`/`mcp`), & masking sensitif |
| **CMDB & Topology** | `glpi_impactrelations`, `datacenters`, `racks`, `networkports` | Hanya relasi checkout Asset-to-Asset | **`ci_relations` graph table** (untuk Impact Analysis & Rack/Network mapping) |

---

## 3. Pemodelan Domain REA (Resource–Event–Agent)

Pendekatan **REA (Resource–Event–Agent)** memandang sistem bisnis bukan sekadar kumpulan tabel CRUD, melainkan **jaringan peristiwa ekonomi dan operasional (*Events*)** yang mengubah status atau penguasaan atas **sumber daya (*Resources*)** oleh **pelaku (*Agents*)**.

Dengan menerapkan REA, kita menghilangkan duplikasi logika antara modul ITAM (Snipe-IT) dan ITSM (GLPI).

### 3.1 Klasifikasi Tiga Pilar REA

#### A. Resources (Sumber Daya yang Dikelola & Bernilai)
1. **Tracked Individual Resources (`assets`):** Laptop, server, monitor, router, VM, atau custom CI yang memiliki identitas unik (`asset_tag`, `serial`, `uuid`), status siklus hidup, nilai finansial/depresiasi, dan atribut teknis.
2. **Pooled / Quantifiable Resources:**
   - `licenses` & `license_seats` (kapasitas kursi software)
   - `accessories` (stok aksesori non-serial)
   - `components` (stok komponen upgrade seperti RAM/SSD)
   - `consumables` (stok habis pakai)
3. **Intangible / Governance Resources:**
   - `contracts` & `budgets` (kontrak vendor, garansi, alokasi anggaran)
   - `sla_policies` & `ola_policies` (komitmen waktu layanan)
   - `kb_articles` (aset pengetahuan operasional)

#### B. Events (Peristiwa Pengubah Keadaan & Duality)
Dalam REA, setiap perpindahan nilai atau layanan dicatat sebagai **Event** yang *immutable* (tidak boleh dihapus, hanya dikompensasi oleh event baru seperti `checkin` mengompensasi `checkout`):

- **Aliran ITAM (Custody & Lifecycle Events):**
  1. `PROCUREMENT_ORDERED` / `ITEM_RECEIVED` (`orders`, `order_items`) → menambah stok/aset baru.
  2. `ASSET_CHECKED_OUT` → memindahkan *custody* dari Pool/Gudang ke `Agent` (User/Location/Parent Asset).
  3. `EULA_ACCEPTED` / `EULA_DECLINED` → konfirmasi hukum oleh penerima; jika ditolak memicu kompensasi `CHECKOUT_REVERTED`.
  4. `ASSET_CHECKED_IN` → mengembalikan *custody* ke gudang/status *Deployable*.
  5. `COMPONENT_INSTALLED` / `COMPONENT_REMOVED` → menggabungkan atau melepas komponen ke/dari aset induk.
  6. `CONSUMABLE_ISSUED` → pengurangan stok permanen (*stock depletion*).
  7. `MAINTENANCE_LOGGED` → peristiwa perbaikan/kalibrasi yang memengaruhi TCO (*Total Cost of Ownership*).
  8. `PHYSICAL_AUDIT_RECORDED` → verifikasi eksistensi fisik dan lokasi aset pada waktu $t$.
  9. `INVENTORY_DISCOVERED` → pembaruan state perangkat oleh Discovery Agent.
  10. `ASSET_DISPOSED` → akhir siklus hidup (*Archived/Retired*).

- **Aliran ITSM (Service & Change Events):**
  1. `TICKET_OPENED` (Incident / Service Request) → tercipta dari portal user, email, form, atau alert.
  2. `TICKET_TRIAGED` → evaluasi *Business Rules* untuk menentukan kategori, prioritas, group, dan SLA (`time_to_own`, `time_to_resolve`).
  3. `TICKET_WORK_LOGGED` (`followup` / `task` / `pending_pause`) → aktivitas teknisi dan jeda clock SLA.
  4. `VALIDATION_REQUESTED` / `VALIDATION_DECIDED` → persetujuan manajer/CAB sebelum pemenuhan request atau eksekusi Change.
  5. `TICKET_RESOLVED` / `CLOSED` → penyelesaian disertai tautan solusi/KB dan survei kepuasan (CSAT).
  6. `PROBLEM_ESCALATED` / `CHANGE_EXECUTED` → investigasi *root cause* dan perubahan terkendali terhadap Resource (CI) di CMDB.

#### C. Agents (Pelaku yang Berpartisipasi)
- **Internal Human Agents:** `users` (Requester, Technician, Approver, Asset Manager, Auditor), `groups` (L1/L2 Support, Infrastructure, CAB), `departments`.
- **Organizational Scope Agents:** `entities` (Multi-company / cabang hierarkis).
- **External Agents:** `suppliers` (Vendor pengadaan & servis), `manufacturers`.
- **Non-Human / System Agents:** `discovery_agents` (endpoint scanner), `automation_rules`, `sync_adapters` (SCIM/LDAP/MDM), `mcp_clients`.

### 3.2 Diagram Alur Domain REA & Integrasi ITAM–ITSM

```mermaid
flowchart LR
    subgraph AGENTS ["AGENTS (Pelaku)"]
        U["User / Requester"]
        T["Technician / Asset Admin"]
        E["Entity / Department"]
        S["Supplier / Vendor"]
        DA["Discovery Agent / Sync"]
    end

    subgraph EVENTS ["EVENTS (Immutable Operational & Economic Events)"]
        ORD["Order / Receiving"]
        REQ["Checkout Request / Ticket Request"]
        CHK["Checkout / Checkin Event"]
        ACC["EULA Acceptance"]
        AUD["Physical Audit"]
        MNT["Maintenance / Repair"]
        INC["Incident / Problem / Change"]
        LOG["Audit Event Ledger"]
    end

    subgraph RESOURCES ["RESOURCES (ITAM & ITSM Assets)"]
        AST["Tracked Assets (Hardware / VM / CI)"]
        LIC["Licenses & Seats"]
        POOL["Accessories / Components / Consumables"]
        CNT["Contracts & Budgets"]
        SLA["SLA / OLA & Knowledge Base"]
    end

    S -->|"supplies"| ORD
    ORD -->|"creates / stocks"| AST
    ORD -->|"adds seats"| LIC
    ORD -->|"replenishes"| POOL

    U -->|"submits"| REQ
    REQ -->|"triggers"| INC
    T -->|"fulfills via"| CHK
    CHK -->|"transfers custody"| AST
    CHK -->|"allocates seat"| LIC
    CHK -->|"issues / assigns"| POOL
    U -->|"signs"| ACC

    T -->|"performs"| AUD
    T -->|"records"| MNT
    MNT -->|"links"| CNT
    MNT -->|"updates TCO"| AST

    DA -->|"updates state"| AST
    INC -->|"impacts / links"| AST
    INC -->|"governed by"| SLA

    ORD -.-> LOG
    CHK -.-> LOG
    ACC -.-> LOG
    AUD -.-> LOG
    MNT -.-> LOG
    INC -.-> LOG
```

---

## 4. Arsitektur Database PostgreSQL (DDL Lengkap & Strategi Migrasi)

Alih-alih 449 tabel seperti GLPI yang terfragmentasi, desain PostgreSQL ini **mengkonsolidasi seluruh kemampuan GLPI + Snipe-IT ke dalam ~42 tabel inti** yang sangat terstruktur, bertipe kuat, memakai `UUID` (atau `UUIDv7` untuk pengurutan kronologis yang ramah B-Tree index), `ltree` untuk hierarki, `JSONB` untuk atribut dinamis, dan *foreign key* yang ketat.

### 4.1 Diagram Hubungan Entitas (ERD Ringkas)

```mermaid
erDiagram
    entities ||--o{ entities : "parent_id (ltree path)"
    entities ||--o{ users : "scopes"
    entities ||--o{ locations : "owns"
    entities ||--o{ assets : "owns"
    entities ||--o{ tickets : "scopes"

    asset_definitions ||--o{ asset_models : "classifies"
    custom_fieldsets ||--o{ custom_fields : "contains"
    custom_fieldsets ||--o{ asset_models : "applies_to"
    manufacturers ||--o{ asset_models : "makes"
    categories ||--o{ asset_models : "groups"
    depreciation_rules ||--o{ asset_models : "depreciates"

    asset_models ||--o{ assets : "instantiates"
    status_labels ||--o{ assets : "governs_state"
    locations ||--o{ assets : "stores"
    assets ||--o{ custody_transactions : "moves"
    custody_transactions ||--o| checkout_acceptances : "requires_eula"
    assets ||--o{ maintenances : "undergoes"
    assets ||--o{ asset_audits : "verified_by"
    assets ||--o{ ci_relations : "topology"

    licenses ||--o{ license_seats : "allocates"
    tickets ||--o{ ticket_items : "impacts_ci"
    assets ||--o{ ticket_items : "linked_to"
    tickets ||--o{ ticket_activities : "logs_work"
    sla_policies ||--o{ tickets : "governs_ttr_tto"
    tickets ||--o{ problems : "escalates_to"
    problems ||--o{ changes : "resolved_by"
```

### 4.2 PostgreSQL DDL Skema Inti

> **Catatan Implementasi:** Ekstensi `pgcrypto`, `ltree`, `pg_trgm`, dan `btree_gist` diaktifkan untuk mendukung UUID, hierarki pohon cepat, pencarian fuzzy/full-text, dan validasi overlap reservasi.

```sql
-- ============================================================================
-- EKSTENSI POSTGRESQL
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS ltree;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- ============================================================================
-- ZERO-ENUM PRINCIPLE (Terinspirasi dari Assetika ARCHITECTURE-ITASSETAPP.md)
-- ============================================================================
-- Skema ini SENGAJA TIDAK memakai PostgreSQL `CREATE TYPE ... AS ENUM` agar
-- admin dapat menambah/mengubah Status, Priority, Tipe Tiket, dan Tipe Aset
-- langsung dari Master Data UI tanpa `ALTER TYPE` migrasi DDL. Validasi perilaku
-- dikendalikan lewat kolom boolean behavioral flags pada tabel lookup.

-- ============================================================================
-- 1. MULTI-TENANCY (GROUP -> PT -> CABANG), ORGANISASI & IAM / RBAC
-- ============================================================================
CREATE TABLE entities (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_id       UUID REFERENCES entities(id) ON DELETE RESTRICT,
    entity_kind     VARCHAR(20) NOT NULL DEFAULT 'company', -- group (Holding) | company (PT) | branch
    name            VARCHAR(180) NOT NULL,
    code            VARCHAR(20) NOT NULL UNIQUE,   -- Kode singkat unik, mis: 'GRPA', 'ABC', 'DEF', 'DB'
    path            ltree NOT NULL,                -- Contoh: 'grpa.db.jkt'
    level           INT NOT NULL DEFAULT 0,
    tax_id          VARCHAR(100),
    email           VARCHAR(255),
    phone           VARCHAR(50),
    address         TEXT,
    logo_url        TEXT,                          -- Dipakai pada kop surat handover PDF & label QR
    settings        JSONB NOT NULL DEFAULT '{}'::jsonb,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_entities_path ON entities USING GIST (path);

CREATE TABLE locations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    parent_id       UUID REFERENCES locations(id) ON DELETE SET NULL,
    code            VARCHAR(20),
    name            VARCHAR(180) NOT NULL,
    path            ltree NOT NULL,
    address         TEXT,
    city            VARCHAR(100),
    country         VARCHAR(100),
    postal_code     VARCHAR(30),
    is_recursive    BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_locations_path ON locations USING GIST (path);

CREATE TABLE departments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    location_id     UUID REFERENCES locations(id) ON DELETE SET NULL,
    code            VARCHAR(20) NOT NULL,          -- Kode departemen untuk Device Name, mis: 'FAT', 'IT', 'HRD'
    name            VARCHAR(150) NOT NULL,
    manager_user_id UUID, -- FK ditambahkan setelah tabel users dibuat
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (entity_id, code)
);

CREATE TABLE positions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID REFERENCES entities(id) ON DELETE CASCADE,
    is_recursive    BOOLEAN NOT NULL DEFAULT TRUE,
    name            VARCHAR(120) NOT NULL          -- Jabatan karyawan (untuk profil & penandatangan handover)
);

CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
    department_id   UUID REFERENCES departments(id) ON DELETE SET NULL,
    position_id     UUID REFERENCES positions(id) ON DELETE SET NULL,
    location_id     UUID REFERENCES locations(id) ON DELETE SET NULL,
    manager_id      UUID REFERENCES users(id) ON DELETE SET NULL,
    username        VARCHAR(120) NOT NULL UNIQUE,
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   TEXT,
    first_name      VARCHAR(120) NOT NULL,
    last_name       VARCHAR(120),
    employee_number VARCHAR(80),
    job_title       VARCHAR(120),
    phone           VARCHAR(50),
    avatar_url      TEXT,
    auth_provider   VARCHAR(40) NOT NULL DEFAULT 'local', -- local | oidc | saml | ldap
    external_id     VARCHAR(255),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    can_login       BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at   TIMESTAMPTZ,
    deleted_at      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE departments ADD CONSTRAINT fk_dept_manager FOREIGN KEY (manager_user_id) REFERENCES users(id) ON DELETE SET NULL;

CREATE TABLE groups (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    name            VARCHAR(150) NOT NULL,
    is_recursive    BOOLEAN NOT NULL DEFAULT FALSE,
    is_requester    BOOLEAN NOT NULL DEFAULT TRUE,
    is_assignable   BOOLEAN NOT NULL DEFAULT TRUE,  -- Untuk grup teknisi / ITIL
    is_approver     BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE group_users (
    group_id        UUID NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    is_manager      BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (group_id, user_id)
);

CREATE TABLE roles (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug            VARCHAR(80) NOT NULL UNIQUE,    -- super_admin, itam_admin, agent_l1, agent_l2, auditor, end_user
    name            VARCHAR(120) NOT NULL,
    description     TEXT,
    permissions     JSONB NOT NULL DEFAULT '[]'::jsonb, -- Granular array: ["assets:read", "assets:checkout", "tickets:assign", "licenses:view_keys"]
    is_system       BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE user_role_assignments (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id         UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    is_recursive    BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (user_id, role_id, entity_id)
);

CREATE TABLE api_tokens (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE, -- Ikat token ke PT/Group tertentu
    user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
    name            VARCHAR(120) NOT NULL,
    token_hash      CHAR(64) NOT NULL UNIQUE,
    scopes          JSONB NOT NULL DEFAULT '[]'::jsonb,
    expires_at      TIMESTAMPTZ,
    revoked_at      TIMESTAMPTZ,
    last_used_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 2. KATALOG MASTER, CUSTOM FIELDS & EXTENSIBLE ASSET DEFINITIONS
-- ============================================================================
CREATE TABLE manufacturers (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(150) NOT NULL UNIQUE,
    support_url     TEXT,
    support_phone   VARCHAR(50),
    support_email   VARCHAR(255),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE suppliers (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    is_recursive    BOOLEAN NOT NULL DEFAULT TRUE,
    name            VARCHAR(180) NOT NULL,
    contact_name    VARCHAR(150),
    email           VARCHAR(255),
    phone           VARCHAR(50),
    address         TEXT,
    website         TEXT,
    notes           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE categories (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    is_recursive    BOOLEAN NOT NULL DEFAULT TRUE,
    name            VARCHAR(150) NOT NULL,
    category_type   VARCHAR(40) NOT NULL,           -- asset | accessory | component | consumable | license
    eula_text       TEXT,
    require_acceptance BOOLEAN NOT NULL DEFAULT FALSE,
    checkin_email   BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE master_categories (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code            VARCHAR(40) NOT NULL UNIQUE,   -- it_asset | ga_asset | ticket | consumable | project | renewal
    name            VARCHAR(120) NOT NULL
);

CREATE TABLE status_labels (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID REFERENCES entities(id) ON DELETE CASCADE,
    master_category_id UUID REFERENCES master_categories(id) ON DELETE SET NULL,
    is_recursive    BOOLEAN NOT NULL DEFAULT TRUE,
    code            VARCHAR(30) NOT NULL,          -- RTD | DEPLOYED | REPAIR | BROKEN | DISPOSED | PENDING | RESOLVED
    name            VARCHAR(100) NOT NULL,
    icon            VARCHAR(60) NOT NULL DEFAULT 'circle-dot', -- Nama ikon Lucide untuk prefix badge (wajib)
    color_tone      VARCHAR(20) NOT NULL DEFAULT 'stone',      -- Semantic token: emerald | sky | amber | rose | purple | stone
    -- Behavioral Flags (Zero-Enum pattern dari Assetika)
    is_initial      BOOLEAN NOT NULL DEFAULT FALSE,
    is_deployable   BOOLEAN NOT NULL DEFAULT FALSE,
    is_deployed     BOOLEAN NOT NULL DEFAULT FALSE,
    is_in_repair    BOOLEAN NOT NULL DEFAULT FALSE,
    is_broken       BOOLEAN NOT NULL DEFAULT FALSE,
    is_paused       BOOLEAN NOT NULL DEFAULT FALSE, -- Menghentikan clock SLA jika dipakai di tiket
    is_closed       BOOLEAN NOT NULL DEFAULT FALSE,
    is_terminal     BOOLEAN NOT NULL DEFAULT FALSE,
    show_in_nav     BOOLEAN NOT NULL DEFAULT TRUE,
    notes           TEXT
);

CREATE TABLE priorities (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID REFERENCES entities(id) ON DELETE CASCADE,
    is_recursive    BOOLEAN NOT NULL DEFAULT TRUE,
    code            VARCHAR(30) NOT NULL,          -- P1_CRIT | P2_HIGH | P3_MED | P4_LOW
    name            VARCHAR(100) NOT NULL,
    icon            VARCHAR(60) NOT NULL DEFAULT 'minus',      -- Nama ikon Lucide untuk prefix badge (wajib)
    color_tone      VARCHAR(20) NOT NULL DEFAULT 'stone',      -- Semantic token: emerald | sky | amber | rose | purple | stone
    sort_order      INT NOT NULL DEFAULT 0,
    default_tto_minutes INT NOT NULL DEFAULT 60,
    default_ttr_minutes INT NOT NULL DEFAULT 480,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE
);

-- Master aturan auto-numbering & generator kode (Asset Tag, Device Name, handover)
CREATE TABLE numbering_rules (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    is_recursive    BOOLEAN NOT NULL DEFAULT TRUE,
    target_field    VARCHAR(40) NOT NULL,          -- asset_tag | device_name | handover_number | ticket_number
    pattern         VARCHAR(180) NOT NULL,         -- Mis: '{ENTITY_CODE}/{PRODUCT_CODE}/{YYMMDD}/{SEQ:3}', '{ENTITY_CODE}{PRODUCT_CODE}{DEPT_CODE}-{SEQ:3}', 'HANDOVER/{ENTITY_CODE}/{handover_TYPE_CODE}/{YYMM}/{SEQ:4}'
    reset_scope     VARCHAR(20) NOT NULL DEFAULT 'per_day', -- per_day | per_month | per_year | never
    is_active       BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE numbering_sequences (
    rule_id         UUID NOT NULL REFERENCES numbering_rules(id) ON DELETE CASCADE,
    scope_key       VARCHAR(180) NOT NULL,         -- Mis: 'DB|NB|261207', 'DB|NB|FAT', atau 'DB|HO|2612'
    last_seq        INT NOT NULL DEFAULT 0,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (rule_id, scope_key)
);

CREATE TABLE depreciation_rules (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(120) NOT NULL,
    months          INT NOT NULL CHECK (months > 0),
    minimum_value   NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    method          VARCHAR(30) NOT NULL DEFAULT 'straight_line' -- straight_line | declining_balance
);

CREATE TABLE custom_fieldsets (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(150) NOT NULL UNIQUE,
    description     TEXT
);

CREATE TABLE custom_fields (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    fieldset_id     UUID NOT NULL REFERENCES custom_fieldsets(id) ON DELETE CASCADE,
    field_key       VARCHAR(80) NOT NULL,           -- Key di dalam JSONB custom_values
    label           VARCHAR(120) NOT NULL,
    field_type      VARCHAR(40) NOT NULL,           -- text | number | date | boolean | select | multi_select | regex
    options         JSONB NOT NULL DEFAULT '[]'::jsonb,
    validation_rule TEXT,
    is_required     BOOLEAN NOT NULL DEFAULT FALSE,
    is_encrypted    BOOLEAN NOT NULL DEFAULT FALSE,
    display_order   INT NOT NULL DEFAULT 0,
    UNIQUE (fieldset_id, field_key)
);

-- Mengadopsi GLPI 11 AssetDefinitions: memungkinkan pembuatan tipe CI baru tanpa DDL
CREATE TABLE asset_definitions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    system_name     VARCHAR(80) NOT NULL UNIQUE,    -- computer, monitor, network_device, vm, vehicle, cctv
    code            VARCHAR(20) NOT NULL UNIQUE,    -- Kode singkat default: 'NB', 'PC', 'MON', 'NET', 'PRN'
    label           VARCHAR(120) NOT NULL,
    icon            VARCHAR(80),
    fieldset_id     UUID REFERENCES custom_fieldsets(id) ON DELETE SET NULL,
    capacities      JSONB NOT NULL DEFAULT '{"checkoutable":true,"auditable":true,"inventory_agent":false,"itsm_linkable":true}'::jsonb,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE
);

-- Master Products (katalog model & produk aset)
CREATE TABLE asset_models (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID REFERENCES entities(id) ON DELETE CASCADE,
    is_recursive    BOOLEAN NOT NULL DEFAULT TRUE,
    definition_id   UUID NOT NULL REFERENCES asset_definitions(id) ON DELETE RESTRICT,
    manufacturer_id UUID REFERENCES manufacturers(id) ON DELETE SET NULL,
    category_id     UUID REFERENCES categories(id) ON DELETE SET NULL,
    fieldset_id     UUID REFERENCES custom_fieldsets(id) ON DELETE SET NULL,
    depreciation_id UUID REFERENCES depreciation_rules(id) ON DELETE SET NULL,
    product_code    VARCHAR(20) NOT NULL,           -- Override kode produk untuk Asset Tag / Device Name (mis: 'NB', 'MAC', 'SVR')
    name            VARCHAR(180) NOT NULL,
    model_number    VARCHAR(120),
    eol_months      INT,
    requestable     BOOLEAN NOT NULL DEFAULT FALSE,
    image_url       TEXT,
    notes           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 3. UNIFIED RESOURCES: ASSETS, LICENSES, ACCESSORIES, COMPONENTS, CONSUMABLES
-- ============================================================================
CREATE TABLE assets (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
    definition_id   UUID NOT NULL REFERENCES asset_definitions(id) ON DELETE RESTRICT,
    model_id        UUID REFERENCES asset_models(id) ON DELETE RESTRICT,
    status_id       UUID NOT NULL REFERENCES status_labels(id) ON DELETE RESTRICT,
    department_id   UUID REFERENCES departments(id) ON DELETE SET NULL, -- Dipakai juga untuk Device Name ({DEPT_CODE})
    rtd_location_id UUID REFERENCES locations(id) ON DELETE SET NULL, -- Ready-to-deploy / home location
    location_id     UUID REFERENCES locations(id) ON DELETE SET NULL, -- Current physical location
    supplier_id     UUID REFERENCES suppliers(id) ON DELETE SET NULL,
    asset_tag       VARCHAR(100) NOT NULL,          -- Contoh auto-generated: 'DB/NB/261207/007'
    device_name     VARCHAR(120),                   -- Contoh auto-generated: 'DBNBFAT-001'
    name            VARCHAR(200),
    serial          VARCHAR(200),
    system_uuid     VARCHAR(120),                   -- UUID hardware dari agent discovery
    assigned_type   VARCHAR(20),                   -- user | asset | location
    assigned_id     UUID,                           -- Polymorphic target (user/asset/location)
    accepted_at     TIMESTAMPTZ,
    requestable     BOOLEAN NOT NULL DEFAULT FALSE,
    is_dynamic      BOOLEAN NOT NULL DEFAULT FALSE, -- TRUE jika dikelola auto-discovery agent
    purchase_date   DATE,
    purchase_cost   NUMERIC(15,2),
    warranty_months INT,
    eol_date        DATE,
    order_number    VARCHAR(100),
    last_checkin_at TIMESTAMPTZ,
    last_audit_at   TIMESTAMPTZ,
    next_audit_date DATE,
    last_inventory_at TIMESTAMPTZ,
    custom_values   JSONB NOT NULL DEFAULT '{}'::jsonb,
    notes           TEXT,
    deleted_at      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX uq_assets_tag_entity ON assets(entity_id, asset_tag) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX uq_assets_device_name_entity ON assets(entity_id, device_name) WHERE device_name IS NOT NULL AND deleted_at IS NULL;
CREATE INDEX idx_assets_serial ON assets(serial) WHERE serial IS NOT NULL;
CREATE INDEX idx_assets_assigned ON assets(assigned_type, assigned_id) WHERE assigned_id IS NOT NULL;
CREATE INDEX idx_assets_custom_values ON assets USING GIN (custom_values);
CREATE INDEX idx_assets_search_trgm ON assets USING GIN ((coalesce(name,'') || ' ' || asset_tag || ' ' || coalesce(serial,'')) gin_trgm_ops);

CREATE TABLE licenses (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
    category_id     UUID REFERENCES categories(id) ON DELETE SET NULL,
    manufacturer_id UUID REFERENCES manufacturers(id) ON DELETE SET NULL,
    supplier_id     UUID REFERENCES suppliers(id) ON DELETE SET NULL,
    name            VARCHAR(200) NOT NULL,
    product_key_enc TEXT,                           -- Terenkripsi aplikasi; hanya dibuka jika punya permission licenses:view_keys
    total_seats     INT NOT NULL DEFAULT 1 CHECK (total_seats >= 0),
    licensed_to_name  VARCHAR(180),
    licensed_to_email VARCHAR(255),
    purchase_date   DATE,
    purchase_cost   NUMERIC(15,2),
    expiration_date DATE,
    termination_date DATE,
    maintained      BOOLEAN NOT NULL DEFAULT FALSE,
    reassignable    BOOLEAN NOT NULL DEFAULT TRUE,
    notes           TEXT,
    deleted_at      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE license_seats (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    license_id      UUID NOT NULL REFERENCES licenses(id) ON DELETE CASCADE,
    assigned_user_id  UUID REFERENCES users(id) ON DELETE SET NULL,
    assigned_asset_id UUID REFERENCES assets(id) ON DELETE SET NULL,
    notes           TEXT,
    assigned_at     TIMESTAMPTZ,
    CHECK (NOT (assigned_user_id IS NOT NULL AND assigned_asset_id IS NOT NULL))
);

CREATE TABLE accessories (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
    category_id     UUID REFERENCES categories(id) ON DELETE SET NULL,
    manufacturer_id UUID REFERENCES manufacturers(id) ON DELETE SET NULL,
    supplier_id     UUID REFERENCES suppliers(id) ON DELETE SET NULL,
    location_id     UUID REFERENCES locations(id) ON DELETE SET NULL,
    name            VARCHAR(180) NOT NULL,
    model_number    VARCHAR(120),
    qty_total       INT NOT NULL DEFAULT 0 CHECK (qty_total >= 0),
    min_amt         INT NOT NULL DEFAULT 0,
    purchase_cost   NUMERIC(15,2),
    requestable     BOOLEAN NOT NULL DEFAULT FALSE,
    deleted_at      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE components (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
    category_id     UUID REFERENCES categories(id) ON DELETE SET NULL,
    location_id     UUID REFERENCES locations(id) ON DELETE SET NULL,
    name            VARCHAR(180) NOT NULL,
    serial          VARCHAR(150),
    qty_total       INT NOT NULL DEFAULT 0 CHECK (qty_total >= 0),
    min_amt         INT NOT NULL DEFAULT 0,
    purchase_cost   NUMERIC(15,2),
    deleted_at      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE consumables (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
    category_id     UUID REFERENCES categories(id) ON DELETE SET NULL,
    manufacturer_id UUID REFERENCES manufacturers(id) ON DELETE SET NULL,
    location_id     UUID REFERENCES locations(id) ON DELETE SET NULL,
    code            VARCHAR(40),
    name            VARCHAR(180) NOT NULL,
    item_no         VARCHAR(100),
    unit            VARCHAR(30) NOT NULL DEFAULT 'pcs', -- pcs | box | pack | rim | roll
    qty_available   INT NOT NULL DEFAULT 0 CHECK (qty_available >= 0),
    min_amt         INT NOT NULL DEFAULT 0,
    purchase_cost   NUMERIC(15,2),
    requestable     BOOLEAN NOT NULL DEFAULT FALSE,
    deleted_at      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE predefined_kits (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    name            VARCHAR(150) NOT NULL,
    description     TEXT
);

CREATE TABLE kit_items (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kit_id          UUID NOT NULL REFERENCES predefined_kits(id) ON DELETE CASCADE,
    item_type       VARCHAR(40) NOT NULL,           -- asset_model | license | accessory | consumable
    item_id         UUID NOT NULL,
    quantity        INT NOT NULL DEFAULT 1 CHECK (quantity > 0)
);

-- ============================================================================
-- 4. REA EVENTS: CUSTODY, EULA ACCEPTANCE, MAINTENANCE, AUDIT, RESERVATION
-- ============================================================================
CREATE TABLE custody_transactions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
    action          VARCHAR(30) NOT NULL,           -- checkout | checkin | transfer | consume | install | remove
    resource_type   VARCHAR(40) NOT NULL,           -- asset | license_seat | accessory | component | consumable
    resource_id     UUID NOT NULL,
    target_type     VARCHAR(20),                    -- user | asset | location
    target_id       UUID,
    quantity        INT NOT NULL DEFAULT 1,
    actor_user_id   UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    expected_checkin_date DATE,
    note            TEXT,
    occurred_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_custody_resource ON custody_transactions(resource_type, resource_id, occurred_at DESC);

CREATE TABLE checkout_requests (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    requester_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_type       VARCHAR(40) NOT NULL,           -- asset | asset_model | license | accessory | consumable
    item_id         UUID NOT NULL,
    quantity        INT NOT NULL DEFAULT 1,
    status          VARCHAR(30) NOT NULL DEFAULT 'pending', -- pending | approved | fulfilled | rejected | cancelled
    reviewed_by_id  UUID REFERENCES users(id) ON DELETE SET NULL,
    notes           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE checkout_acceptances (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    custody_tx_id   UUID NOT NULL REFERENCES custody_transactions(id) ON DELETE CASCADE,
    assigned_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status          VARCHAR(20) NOT NULL DEFAULT 'pending', -- pending | accepted | declined | expired
    eula_snapshot   TEXT NOT NULL,
    signature_data  TEXT,                           -- Payload stroke JSON / PNG base64 tervalidasi (DILARANG raw SVG)
    responded_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Berita Acara Serah Terima (handover) — Mendukung gabungan Tracked Asset, GA Asset & Consumable
CREATE TABLE handover_documents (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
    handover_number     VARCHAR(100) NOT NULL,          -- Contoh: 'HANDOVER/DB/HO/2612/0001' atau 'HANDOVER/DB/RET/2612/0001'
    doc_type_id     UUID REFERENCES master_categories(id) ON DELETE RESTRICT, -- Lookup tipe handover (HO, RET, TRF, CON, dll.)
    doc_type_code   VARCHAR(30) NOT NULL DEFAULT 'HO', -- Kode dinamis tipe handover dari Master Data
    status_id       UUID REFERENCES status_labels(id) ON DELETE RESTRICT,     -- Zero-Enum status via status_labels (behavioral flags)
    ticket_id       UUID,                           -- Opsional ditautkan ke Service Request ticket
    handover_by_id  UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT, -- Pihak Pertama
    received_by_id  UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT, -- Pihak Kedua
    department_id   UUID REFERENCES departments(id) ON DELETE SET NULL,
    location_id     UUID REFERENCES locations(id) ON DELETE SET NULL,
    eula_clause     TEXT,
    notes           TEXT,
    handover_sig    TEXT,                           -- Payload stroke JSON / PNG base64 tervalidasi (DILARANG raw SVG)
    receiver_sig    TEXT,                           -- Payload stroke JSON / PNG base64 tervalidasi (DILARANG raw SVG)
    verification_token UUID NOT NULL DEFAULT gen_random_uuid(), -- Untuk QR verifikasi keaslian (data-minimized)
    attachments     JSONB NOT NULL DEFAULT '[]'::jsonb, -- Foto bukti serah terima
    issued_at       TIMESTAMPTZ,
    signed_at       TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (entity_id, handover_number)
);

CREATE TABLE handover_items (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    handover_id         UUID NOT NULL REFERENCES handover_documents(id) ON DELETE CASCADE,
    custody_tx_id   UUID REFERENCES custody_transactions(id) ON DELETE SET NULL,
    item_type       VARCHAR(40) NOT NULL,           -- asset | consumable | accessory | license_seat
    item_id         UUID NOT NULL,
    snapshot_label  VARCHAR(255) NOT NULL,          -- Snapshot nama / Asset Tag + Device Name saat handover terbit
    snapshot_serial VARCHAR(180),
    quantity        INT NOT NULL DEFAULT 1 CHECK (quantity > 0),
    unit            VARCHAR(30) DEFAULT 'unit',
    condition_note  VARCHAR(150) DEFAULT 'Baik / Normal'
);

CREATE TABLE maintenance_types (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID REFERENCES entities(id) ON DELETE CASCADE,
    is_recursive    BOOLEAN NOT NULL DEFAULT TRUE,
    code            VARCHAR(30) NOT NULL,
    name            VARCHAR(100) NOT NULL,
    icon            VARCHAR(60) NOT NULL DEFAULT 'wrench',
    color_tone      VARCHAR(20) NOT NULL DEFAULT 'amber'
);

CREATE TABLE maintenances (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
    asset_id        UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    supplier_id     UUID REFERENCES suppliers(id) ON DELETE SET NULL,
    created_by_id   UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    maintenance_type_id UUID NOT NULL REFERENCES maintenance_types(id) ON DELETE RESTRICT,
    title           VARCHAR(200) NOT NULL,
    is_warranty     BOOLEAN NOT NULL DEFAULT FALSE,
    start_date      DATE NOT NULL,
    completion_date DATE,
    cost            NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    notes           TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE asset_audits (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
    asset_id        UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    auditor_id      UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    location_id     UUID REFERENCES locations(id) ON DELETE SET NULL,
    audited_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    next_audit_date DATE,
    condition_note  TEXT,
    discrepancy_found BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE reservations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    asset_id        UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    period          TSTZRANGE NOT NULL,
    status          VARCHAR(30) NOT NULL DEFAULT 'confirmed', -- confirmed | cancelled | completed
    comment         TEXT,
    EXCLUDE USING GIST (asset_id WITH =, period WITH &&) WHERE (status = 'confirmed')
);

-- Ekstensi hasil adopsi Assetika: Mutasi Lintas PT, GA/Kendaraan, Stock Opname, Renewals & Projects
CREATE TABLE ga_asset_details (
    asset_id        UUID PRIMARY KEY REFERENCES assets(id) ON DELETE CASCADE,
    ga_category     VARCHAR(60) NOT NULL,           -- vehicle | furniture | building_eq | electronics
    plate_number    VARCHAR(30),
    plate_expiry_date DATE,
    stnk_expiry_date DATE,
    kir_expiry_date DATE,
    chassis_number  VARCHAR(80),
    engine_number   VARCHAR(80),
    extra_meta      JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE asset_transfers (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_id        UUID NOT NULL REFERENCES assets(id) ON DELETE RESTRICT,
    from_entity_id  UUID NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
    from_department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    from_location_id UUID REFERENCES locations(id) ON DELETE SET NULL,
    to_entity_id    UUID NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
    to_department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    to_location_id  UUID REFERENCES locations(id) ON DELETE SET NULL,
    requested_by_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    approved_by_id  UUID REFERENCES users(id) ON DELETE SET NULL,
    status          VARCHAR(30) NOT NULL DEFAULT 'pending', -- pending | approved | completed | rejected
    reason          TEXT,
    transferred_at  TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE stock_counts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    count_number    VARCHAR(80) NOT NULL,           -- Contoh: 'SO/DB/2612/001'
    title           VARCHAR(180) NOT NULL,
    scope_type      VARCHAR(30) NOT NULL DEFAULT 'mixed', -- asset | consumable | mixed
    status          VARCHAR(30) NOT NULL DEFAULT 'open',  -- open | in_review | finalized
    created_by_id   UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    finalized_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (entity_id, count_number)
);

CREATE TABLE stock_count_items (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    stock_count_id  UUID NOT NULL REFERENCES stock_counts(id) ON DELETE CASCADE,
    item_type       VARCHAR(30) NOT NULL,           -- asset | consumable
    item_id         UUID NOT NULL,
    expected_qty    INT NOT NULL DEFAULT 1,
    counted_qty     INT,
    discrepancy     INT GENERATED ALWAYS AS (coalesce(counted_qty, 0) - expected_qty) STORED,
    verified_by_id  UUID REFERENCES users(id) ON DELETE SET NULL,
    verified_at     TIMESTAMPTZ,
    note            TEXT
);

CREATE TABLE renewals (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    renewal_type    VARCHAR(40) NOT NULL,           -- domain | ssl | saas | contract | vehicle_tax
    name            VARCHAR(180) NOT NULL,
    vendor_id       UUID REFERENCES suppliers(id) ON DELETE SET NULL,
    linked_asset_id UUID REFERENCES assets(id) ON DELETE SET NULL,
    expiry_date     DATE NOT NULL,
    reminder_days   INT NOT NULL DEFAULT 30,
    estimated_cost  NUMERIC(15,2) DEFAULT 0.00,
    auto_renew      BOOLEAN NOT NULL DEFAULT FALSE,
    status          VARCHAR(30) NOT NULL DEFAULT 'active'
);

CREATE TABLE projects (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    ticket_id       UUID,                           -- Opsional ditautkan ke Tiket ITSM
    status_id       UUID REFERENCES status_labels(id) ON DELETE SET NULL,
    owner_id        UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    name            VARCHAR(200) NOT NULL,
    description     TEXT,
    start_date      DATE,
    target_date     DATE,
    progress_pct    SMALLINT NOT NULL DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE project_tasks (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id      UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    status_id       UUID REFERENCES status_labels(id) ON DELETE SET NULL,
    assignee_id     UUID REFERENCES users(id) ON DELETE SET NULL,
    title           VARCHAR(200) NOT NULL,
    weight          INT NOT NULL DEFAULT 1,
    due_date        DATE,
    completed_at    TIMESTAMPTZ
);

-- ============================================================================
-- 5. FINANCIALS, PROCUREMENT, CMDB TOPOLOGY & AUTO-DISCOVERY
-- ============================================================================
CREATE TABLE budgets (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    name            VARCHAR(150) NOT NULL,
    code            VARCHAR(60),
    fiscal_year     INT NOT NULL,
    allocated_amount NUMERIC(15,2) NOT NULL DEFAULT 0.00,
    start_date      DATE,
    end_date        DATE
);

CREATE TABLE contracts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
    supplier_id     UUID NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
    budget_id       UUID REFERENCES budgets(id) ON DELETE SET NULL,
    name            VARCHAR(180) NOT NULL,
    contract_number VARCHAR(100),
    contract_type   VARCHAR(60) NOT NULL,           -- maintenance | lease | support | saas
    start_date      DATE NOT NULL,
    end_date        DATE,
    renewal_notice_days INT NOT NULL DEFAULT 30,
    cost_amount     NUMERIC(15,2) DEFAULT 0.00,
    notes           TEXT
);

CREATE TABLE contract_items (
    contract_id     UUID NOT NULL REFERENCES contracts(id) ON DELETE CASCADE,
    item_type       VARCHAR(40) NOT NULL,           -- asset | license
    item_id         UUID NOT NULL,
    PRIMARY KEY (contract_id, item_type, item_id)
);

CREATE TABLE orders (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
    supplier_id     UUID REFERENCES suppliers(id) ON DELETE SET NULL,
    budget_id       UUID REFERENCES budgets(id) ON DELETE SET NULL,
    po_number       VARCHAR(100) NOT NULL,
    ordered_at      DATE NOT NULL,
    status          VARCHAR(40) NOT NULL DEFAULT 'ordered', -- draft | ordered | partially_received | received
    notes           TEXT
);

CREATE TABLE order_items (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id        UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    item_type       VARCHAR(40) NOT NULL,
    item_id         UUID NOT NULL,
    quantity        INT NOT NULL CHECK (quantity > 0),
    unit_cost       NUMERIC(15,2) NOT NULL DEFAULT 0.00
);

CREATE TABLE ci_relations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    source_asset_id UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    target_asset_id UUID NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
    relation_type   VARCHAR(60) NOT NULL,           -- depends_on | hosts | connects_to | powered_by | mounted_in
    metadata        JSONB NOT NULL DEFAULT '{}'::jsonb,
    CHECK (source_asset_id <> target_asset_id),
    UNIQUE (source_asset_id, target_asset_id, relation_type)
);

CREATE TABLE discovery_agents (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    asset_id        UUID REFERENCES assets(id) ON DELETE SET NULL,
    agent_device_id VARCHAR(180) NOT NULL UNIQUE,
    agent_version   VARCHAR(60),
    ip_address      INET,
    last_contact_at TIMESTAMPTZ,
    raw_fingerprint JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE inventory_snapshots (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    agent_id        UUID NOT NULL REFERENCES discovery_agents(id) ON DELETE CASCADE,
    asset_id        UUID REFERENCES assets(id) ON DELETE SET NULL,
    status          VARCHAR(30) NOT NULL DEFAULT 'matched', -- matched | quarantined | refused
    payload         JSONB NOT NULL,                 -- Hardware, OS, disks, RAM, installed software
    received_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 6. ITSM / ITIL SERVICE DESK (TICKETS, SLA/OLA, PROBLEMS, CHANGES, KB, RULES)
-- ============================================================================
CREATE TABLE calendars (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    name            VARCHAR(120) NOT NULL,
    timezone        VARCHAR(80) NOT NULL DEFAULT 'Asia/Jakarta',
    working_hours   JSONB NOT NULL,                 -- Jadwal Senin-Minggu {"1":{"start":"08:00","end":"17:00"},...}
    holidays        JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE TABLE sla_policies (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    calendar_id     UUID REFERENCES calendars(id) ON DELETE SET NULL,
    name            VARCHAR(150) NOT NULL,
    tto_minutes     INT NOT NULL CHECK (tto_minutes > 0), -- Time To Own
    ttr_minutes     INT NOT NULL CHECK (ttr_minutes > 0), -- Time To Resolve
    escalation_rules JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE itil_categories (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    parent_id       UUID REFERENCES itil_categories(id) ON DELETE SET NULL,
    name            VARCHAR(150) NOT NULL,
    path            ltree NOT NULL,
    default_sla_id  UUID REFERENCES sla_policies(id) ON DELETE SET NULL,
    default_group_id UUID REFERENCES groups(id) ON DELETE SET NULL,
    is_incident     BOOLEAN NOT NULL DEFAULT TRUE,
    is_request      BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE ticket_types (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID REFERENCES entities(id) ON DELETE CASCADE,
    is_recursive    BOOLEAN NOT NULL DEFAULT TRUE,
    code            VARCHAR(30) NOT NULL,          -- INC | REQ | CHG
    name            VARCHAR(100) NOT NULL,
    icon            VARCHAR(60) NOT NULL DEFAULT 'ticket',
    color_tone      VARCHAR(20) NOT NULL DEFAULT 'sky',
    is_incident     BOOLEAN NOT NULL DEFAULT FALSE,
    is_request      BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE ticket_sources (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code            VARCHAR(30) NOT NULL UNIQUE,   -- portal | email | api | phone | alert
    name            VARCHAR(100) NOT NULL
);

CREATE TABLE tickets (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_number   BIGSERIAL UNIQUE,
    ticket_code     VARCHAR(80) NOT NULL UNIQUE,    -- Contoh auto-generated: 'TKT/DB/2612/0001' (rapi untuk export & email)
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
    category_id     UUID REFERENCES itil_categories(id) ON DELETE SET NULL,
    sla_policy_id   UUID REFERENCES sla_policies(id) ON DELETE SET NULL,
    location_id     UUID REFERENCES locations(id) ON DELETE SET NULL,
    status_id       UUID NOT NULL REFERENCES status_labels(id) ON DELETE RESTRICT,
    priority_id     UUID REFERENCES priorities(id) ON DELETE SET NULL,
    ticket_type_id  UUID NOT NULL REFERENCES ticket_types(id) ON DELETE RESTRICT,
    source_id       UUID REFERENCES ticket_sources(id) ON DELETE SET NULL,
    urgency_id      UUID REFERENCES priorities(id) ON DELETE SET NULL,
    impact_id       UUID REFERENCES priorities(id) ON DELETE SET NULL,
    title           VARCHAR(255) NOT NULL,
    description     TEXT NOT NULL,
    time_to_own     TIMESTAMPTZ,
    time_to_resolve TIMESTAMPTZ,
    first_owned_at  TIMESTAMPTZ,
    pending_started_at TIMESTAMPTZ,
    sla_paused_seconds INT NOT NULL DEFAULT 0,
    resolved_at     TIMESTAMPTZ,
    closed_at       TIMESTAMPTZ,
    solution_summary TEXT,
    csat_rating     SMALLINT CHECK (csat_rating BETWEEN 1 AND 5),
    csat_comment    TEXT,
    custom_values   JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_by_id   UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_tickets_status_entity ON tickets(entity_id, status_id, priority_id);
CREATE INDEX idx_tickets_ttr ON tickets(time_to_resolve) WHERE closed_at IS NULL;

CREATE TABLE ticket_actors (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id       UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    actor_role      VARCHAR(30) NOT NULL,           -- requester | observer | assignee | supplier
    user_id         UUID REFERENCES users(id) ON DELETE CASCADE,
    group_id        UUID REFERENCES groups(id) ON DELETE CASCADE,
    supplier_id     UUID REFERENCES suppliers(id) ON DELETE CASCADE
);

CREATE TABLE ticket_items (
    ticket_id       UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    item_type       VARCHAR(40) NOT NULL,           -- asset | license | software
    item_id         UUID NOT NULL,
    PRIMARY KEY (ticket_id, item_type, item_id)
);

CREATE TABLE ticket_activities (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id       UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    author_id       UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    activity_type   VARCHAR(30) NOT NULL,           -- comment | task | solution | status_change
    is_private      BOOLEAN NOT NULL DEFAULT FALSE,
    content         TEXT NOT NULL,
    time_spent_minutes INT NOT NULL DEFAULT 0,
    attachments     JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE ticket_validations (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ticket_id       UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
    requester_id    UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    approver_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    approver_group_id UUID REFERENCES groups(id) ON DELETE SET NULL,
    status          VARCHAR(30) NOT NULL DEFAULT 'waiting', -- waiting | approved | rejected
    request_note    TEXT,
    decision_note   TEXT,
    decided_at      TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE problems (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
    title           VARCHAR(255) NOT NULL,
    status          VARCHAR(40) NOT NULL DEFAULT 'new', -- new | investigating | known_error | resolved | closed
    root_cause      TEXT,
    workaround      TEXT,
    assigned_group_id UUID REFERENCES groups(id) ON DELETE SET NULL,
    created_by_id   UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE changes (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE RESTRICT,
    problem_id      UUID REFERENCES problems(id) ON DELETE SET NULL,
    title           VARCHAR(255) NOT NULL,
    change_type     VARCHAR(30) NOT NULL DEFAULT 'normal', -- standard | normal | emergency
    status          VARCHAR(40) NOT NULL DEFAULT 'draft',  -- draft | cab_review | approved | scheduled | implementing | completed | rolled_back
    risk_level      VARCHAR(30) NOT NULL DEFAULT 'medium',
    implementation_plan TEXT,
    rollback_plan   TEXT,
    scheduled_start TIMESTAMPTZ,
    scheduled_end   TIMESTAMPTZ,
    created_by_id   UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE kb_articles (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    is_recursive    BOOLEAN NOT NULL DEFAULT TRUE,
    is_public_faq   BOOLEAN NOT NULL DEFAULT FALSE,
    title           VARCHAR(255) NOT NULL,
    slug            VARCHAR(255) NOT NULL,
    body_markdown   TEXT NOT NULL,
    tags            TEXT[] NOT NULL DEFAULT '{}',
    search_vector   tsvector GENERATED ALWAYS AS (to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(body_markdown,''))) STORED,
    author_id       UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_kb_search ON kb_articles USING GIN (search_vector);

CREATE TABLE business_rules (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    target_domain   VARCHAR(40) NOT NULL,           -- ticket | asset_import | entity_mapping
    name            VARCHAR(150) NOT NULL,
    execution_order INT NOT NULL DEFAULT 0,
    match_mode      VARCHAR(10) NOT NULL DEFAULT 'ALL', -- ALL | ANY
    criteria        JSONB NOT NULL,                 -- [{"field":"title","op":"contains","value":"VPN"}]
    actions         JSONB NOT NULL,                 -- [{"action":"assign_group","value":"uuid"}, {"action":"set_sla","value":"uuid"}]
    is_active       BOOLEAN NOT NULL DEFAULT TRUE
);

-- ============================================================================
-- 7. IMMUTABLE AUDIT EVENT LEDGER & WEBHOOKS
-- ============================================================================
CREATE TABLE audit_events (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID REFERENCES entities(id) ON DELETE SET NULL,
    actor_user_id   UUID REFERENCES users(id) ON DELETE SET NULL,
    source          VARCHAR(30) NOT NULL DEFAULT 'web', -- web | api | agent | ldap_sync | scim | rule_engine | mcp
    user_agent      TEXT,
    ip_address      INET,
    action_type     VARCHAR(60) NOT NULL,           -- created | updated | checkout | checkin | audit | ticket_resolved | etc.
    item_type       VARCHAR(60) NOT NULL,
    item_id         UUID NOT NULL,
    target_type     VARCHAR(60),
    target_id       UUID,
    diff_meta       JSONB NOT NULL DEFAULT '{}'::jsonb,
    occurred_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_item ON audit_events(item_type, item_id, occurred_at DESC);
CREATE INDEX idx_audit_time ON audit_events(occurred_at DESC);

-- Proteksi Immutability: cegah UPDATE/DELETE pada audit_events
CREATE OR REPLACE FUNCTION prevent_audit_mutation() RETURNS trigger AS $$
BEGIN
    RAISE EXCEPTION 'audit_events is append-only and cannot be modified or deleted';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_audit_events_immutable
    BEFORE UPDATE OR DELETE ON audit_events
    FOR EACH ROW EXECUTE FUNCTION prevent_audit_mutation();

CREATE TABLE webhooks (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_id       UUID NOT NULL REFERENCES entities(id) ON DELETE CASCADE,
    name            VARCHAR(150) NOT NULL,
    url             TEXT NOT NULL,
    secret_enc      TEXT NOT NULL,                  -- Dienkripsi AES-256-GCM agar server bisa hitung HMAC-SHA256
    subscribed_events TEXT[] NOT NULL,              -- {"asset.checked_out", "ticket.created", "sla.breached"}
    is_active       BOOLEAN NOT NULL DEFAULT TRUE
);
```

---

## 5. Arsitektur Full-Stack Next.js (App Router)

### 5.1 Rekomendasi Stack Teknis

| Lapisan | Teknologi | Alasan Pemilihan |
| :--- | :--- | :--- |
| **Framework** | Next.js 16.5+ (App Router, Cache Components, React 19, TypeScript strict) | RSC untuk render cepat data tabel/detail, Server Actions untuk form mutasi aman, Route Handlers untuk REST API v1 & Agent Ingestion. |
| **Database & ORM** | PostgreSQL 16+ & **Drizzle ORM** | Drizzle mendukung native PostgreSQL (`ltree`, `jsonb`, `tsvector`, `TSTZRANGE`, CTE rekursif, RLS session variables) dengan type-safety penuh tanpa overhead runtime besar. |
| **Validasi** | Zod (berbagi skema Client ↔ Server Actions ↔ REST API) | Juga digunakan untuk memvalidasi `custom_values` JSONB secara dinamis berdasarkan definisi `custom_fields`. |
| **Auth & SSO** | Better Auth / Auth.js v5 + Node `ldapjs` + SAML/OIDC | Mendukung multi-provider enterprise sekaligus PAT/API Token hashing SHA-256 untuk agent & integrasi eksternal. |
| **UI System** | Tailwind CSS + shadcn/ui + TanStack Table v8 | Mendukung data table ribuan aset dengan server-side pagination/filter, keyboard command palette (`cmdk`), dan tema gelap/terang. |
| **Visual & Label** | `qrcode` / `bwip-js` + `@xyflow/react` + Recharts | Cetak label QR/Barcode ala Snipe-IT, visualisasi CMDB Impact Topology ala GLPI, dan dashboard SLA/Depresiasi. |
| **Background Jobs** | `pg-boss` (PostgreSQL-backed Job Queue) | Tidak perlu infrastruktur broker tambahan di awal; menangani SLA breach scanner, reminder EULA, depreciation rollup, webhook delivery, dan email ingestion. |

### 5.2 Arsitektur Modular Monolith, Zero-Enum Discipline & Feature Toggle

Aplikasi dirancang sebagai **Modular Monolith** dengan **aturan Zero-Enum mutlak di 3 lapisan**:
1. **Database Layer:** Dilarang keras memakai PostgreSQL `CREATE TYPE ... AS ENUM` atau Drizzle `pgEnum()`. Seluruh status, prioritas, tipe tiket, tipe transaksi, tipe maintenance, dan tipe handover disimpan di **tabel lookup** dengan *behavioral flags* (`is_deployable`, `is_deployed`, `is_paused`, `is_terminal`, `stock_direction`, `icon`, `color_tone`).
2. **TypeScript / Domain Layer:** Dilarang memakai `enum Foo {}` di TypeScript (cek otomatis via lint/Biome). State machine dan UI selalu mengevaluasi *behavioral flags*, bukan mencocokkan nama string statis.
3. **Module Boundary (`src/modules/<nama-modul>/` + `ModuleRegistry`):** Setiap modul adalah *vertical slice* mandiri (`schema.ts`, `validators.ts`, `service.ts`, `queries.ts`, `actions.ts`, `module.ts`, `components/`). Antar-modul hanya berinteraksi melalui `src/core/module-registry.ts` (registrasi sidebar, *handover Item Provider*, *Search Provider*, *Calendar Provider*, & *Audit Resolver*) dan `src/core/event-bus.ts`.

**Manfaat Langsung:** Anda bisa membangun dan mengaktifkan modul satu per satu. Modul opsional seperti **General Affairs (`ga-assets`)** atau **`cmdb`** dapat ditunda/dimatikan lewat konfigurasi `enabled_modules` (di `entities.settings` atau `.env`) — menu sidebar, rute, dan provider pencarian/handover otomatis menyesuaikan tanpa perlu merombak modul inti (`org`, `master`, `itam`, `handover`, `itsm`).

| Modul | Status | Keterangan |
| :--- | :---: | :--- |
| `org`, `iam`, `master`, `numbering` | **Core (Wajib)** | Fondasi Group/PT, RBAC, Master Data Zero-Enum, Auto-Numbering |
| `itam`, `consumables`, `handover` | **Core (Wajib)** | Aset IT, Stok Habis Pakai, Lisensi, Checkout, & handover PDF/TTD |
| `itsm`, `portal` | **Core (Tahap 2)** | Service Desk Tiket, SLA, KB, & Self-Service Portal |
| `stock-counts`, `renewals`, `projects` | **Opsional** | Aktifkan saat tim IT membutuhkan Stock Opname / Tracking Renewal |
| `ga-assets` (General Affairs) | **Deferred (Nanti)** | Modul terpisah untuk aset non-IT/kendaraan; tinggal aktifkan saat siap |
| `cmdb`, `discovery` | **Deferred (Nanti)** | Topology Graph & Inventory Agent auto-discovery |

### 5.3 Struktur Direktori Proyek (`c:\laragon\www\nextjs-itsm`)

```text
nextjs-itsm/
├── drizzle/                        # SQL migrations & snapshots
├── src/
│   ├── app/                        # Thin Routing Layer (hanya layout & page yang memanggil module)
│   │   ├── (auth)/                 # /login, /forgot-password, /reset-password, /sso/callback
│   │   ├── (portal)/               # Self-service portal end-user: /portal, /portal/assets, /portal/handover, /portal/tickets
│   │   ├── (dashboard)/            # Console admin/teknisi: /dashboard, /assets/*, /settings/appearance, /handover, /tickets
│   │   └── api/v1/                 # REST API berversi, PDF handover streaming, Export XLSX/CSV, Agent ingest
│   ├── lib/
│   │   └── branding.ts             # Pastel presets, custom hex color generator, & typography configuration
│   ├── core/                       # Cross-cutting infrastructure (tidak tergantung modul opsional)
│   │   ├── module-registry.ts      # Registry modul aktif (feature flags, sidebar nav, handover item providers, search)
│   │   ├── event-bus.ts            # Typed event bus -> audit_events & notifications
│   │   ├── scope.ts                # ActorContext & withEntityContext() untuk PostgreSQL RLS
│   │   ├── auth/                   # Better Auth + CASL ability factory
│   │   └── jobs/                   # Worker pg-boss (sla-monitor, eula-reminder, webhook-dispatcher)
│   ├── db/
│   │   ├── index.ts                # Pool PostgreSQL + Drizzle client
│   │   ├── schema/                 # Re-export schema dari tiap modul yang aktif
│   │   └── seed.ts                 # Seeder baseline
│   └── modules/                    # Setiap modul berdiri sendiri (Vertical Slice)
│       ├── org/                    # Entities (Group/PT), Locations, Departments, Positions
│       ├── master/                 # Products, Statuses (behavioral flags), Priorities, Categories, Custom Fields
│       ├── numbering/              # Generator atomik DB/NB/261207/007, DBNBFAT-001, HANDOVER/...
│       ├── itam/                   # Assets, Licenses, Accessories, Components, Kits, Transfers, Maintenances
│       ├── consumables/            # Consumables, unit, low-stock, ledger keluar-masuk
│       ├── HANDOVER/                   # handover Wizard campuran Asset + Consumable, Signature Pad, PDF & QR
│       ├── itsm/                   # Tickets, SLA/Calendar, KB, Business Rules
│       ├── stock-counts/           # [Opsional] Stock Opname
│       ├── renewals/               # [Opsional] Domain/SSL/Contract Renewals
│       └── ga-assets/              # [Deferred - Nanti] General Affairs & Kendaraan
├── package.json
└── FULL_SPECIFICATION.md
```

---

## 6. Alur Kerja Inti, State Machine & Kontrak API

### 6.1 State Machine Siklus Hidup Aset & Custody (Snipe-IT + GLPI)

```mermaid
stateDiagram-v2
    [*] --> Pending_Receiving : Order / PO Created
    Pending_Receiving --> Ready_To_Deploy : Status=Deployable
    Ready_To_Deploy --> Checked_Out_Pending_EULA : Checkout (Require Acceptance)
    Ready_To_Deploy --> Deployed : Checkout (No EULA)
    Checked_Out_Pending_EULA --> Deployed : User Signs EULA
    Checked_Out_Pending_EULA --> Ready_To_Deploy : User Declines (Auto-Revert)
    Deployed --> In_Maintenance : Maintenance Logged
    In_Maintenance --> Ready_To_Deploy : Repair Completed
    Deployed --> Ready_To_Deploy : Checkin
    Ready_To_Deploy --> Archived : Disposed / EOL
    In_Maintenance --> Archived : Write-off
```

### 6.2 Alur Terintegrasi: Service Request → Validation → Kit Checkout → EULA

1. HR atau Manager membuka `/portal` dan memilih **Request Onboarding Kit** (membuat `tickets` bertipe `service_request` + `ticket_validations` untuk persetujuan atasan).
2. `business_rules` mendeteksi kategori *Onboarding*, otomatis mengisi `sla_policy_id` dan menetapkan grup *IT Provisioning*.
3. Setelah `ticket_validations` disetujui (`approved`), teknisi mengeklik **"Fulfill with Predefined Kit"** di detail tiket.
4. `custody.service.ts` dalam **satu transaksi database PostgreSQL**:
   - Memilih `assets` berstatus `deployable`, mengalokasikan `license_seats`, mengurangi stok `consumables`/`accessories`.
   - Membuat baris `custody_transactions` untuk tiap item.
   - Membuat `checkout_acceptances` (status `pending`) jika kategori mensyaratkan EULA.
   - Menautkan aset ke `ticket_items` dan menulis `audit_events`.
5. Karyawan baru login ke `/portal/acceptances`, membaca EULA, menandatangani secara digital → status aset terkonfirmasi `accepted_at`, dan tiket otomatis bertransisi ke `resolved`.

### 6.3 Kontrak Endpoint REST API v1 (`/api/v1/*`)

| Method & Endpoint | Fungsi | Catatan Keamanan |
| :--- | :--- | :--- |
| `GET / POST /api/v1/assets` | List & buat aset baru (filter `entity_id`, `status_id`, `search`) | RBAC `assets:read` / `assets:create` + Entity RLS |
| `POST /api/v1/assets/:id/checkout` | Checkout aset ke `user \| asset \| location` | `FOR UPDATE` + cek `status.is_deployable`, `assigned_id IS NULL`, & tidak ada reservasi bentrok |
| `POST /api/v1/assets/:id/checkin` | Checkin aset kembali ke `rtd_location_id` | Mengompensasi custody aktif + trigger email opsional |
| `POST /api/v1/assets/:id/audit` | Catat audit fisik barcode/QR | Memperbarui `last_audit_at` & `next_audit_date` |
| `GET / POST /api/v1/handover` | List & terbitkan handover (Asset + Consumable) | Validasi atomik same-entity, stok/status, & auto-generate `handover_number` |
| `POST /api/v1/HANDOVER/:id/sign` | Tanda tangan digital Pihak Kedua & cetak PDF | `FOR UPDATE`, cek `status = 'pending_signature'`, verifikasi `received_by_id === actor.userId` (atau saksi berwenang), rollback idempoten jika ditolak |
| `GET / POST /api/v1/tickets` | List & buat tiket ITSM (Incident / Request) | Menjalankan `rule.service` + kalkulasi awal SLA |
| `POST /api/v1/tickets/:id/activities` | Tambah comment, task, atau solution | Mengelola status `is_paused` (pause/resume SLA clock) |
| `POST /api/v1/inventory/ingest` | Endpoint Discovery Agent (JSON payload hardware/OS) | Auth via Agent Token terikat `entity_id`; batas ukuran payload; matching `system_uuid`/`serial` |
| `GET /api/v1/account/acceptances` | Daftar EULA tertunda milik user login | Self-service portal |

---

## 7. Keamanan, RBAC Multi-Entity & Row-Level Security (RLS)

1. **Hierarki Entity dengan `ltree` (Fail-Closed):**
   - User yang diberi role pada `entity` `grpa` dengan `is_recursive = true` otomatis berhak melihat data semua PT turunannya (`path <@ 'grpa'`).
   - Setiap query berjalan di dalam `withDbContext({ actor, requestedEntityId })`: server memvalidasi `requestedEntityId` terhadap `actor.allowedEntityPaths` sebelum mengeksekusi `SELECT set_config('app.entity_path', $1, true)` secara terparameterisasi.
2. **Row-Level Security (RLS) Wajib di Seluruh Tabel Tenant-Scoped:**
   - Aplikasi konek ke PostgreSQL menggunakan role non-superuser (`app_runtime`) agar tidak pernah mem-bypass RLS, dan setiap tabel tenant-scoped (`assets`, `consumables`, `licenses`, `handover_documents`, `custody_transactions`, `tickets`, `orders`, `contracts`, `users`, `audit_events`) mengaktifkan `FORCE ROW LEVEL SECURITY`:
   ```sql
   ALTER TABLE assets ENABLE ROW LEVEL SECURITY;
   ALTER TABLE assets FORCE ROW LEVEL SECURITY;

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
3. **Same-Entity Invariant untuk Relasi Polimorfik:**
   - Karena `assets.assigned_id`, `handover_items.item_id`, `ticket_items.item_id`, dan `custody_transactions.target_id` tidak memakai FK database, setiap Domain Service wajib memverifikasi seluruh target/item berasal dari `entity_id` yang sama (kecuali master `is_recursive = true` dari leluhur yang sah).
4. **Proteksi Data Sensitif & Audit Redaction:**
   - `licenses.product_key_enc`, `webhooks.secret_enc`, dan `custom_fields.is_encrypted` dienkripsi AES-256-GCM sebelum disimpan.
   - `audit.service.ts` menyamarkan (`[REDACTED]`) seluruh field sensitif/terenkripsi **sebelum menulis** `diff_meta`, serta melakukan fail-closed masking saat dibaca jika viewer tidak punya permission `licenses:view_keys`.
5. **Proteksi XSS, Upload, Export & SSRF:**
   - **Tanda tangan handover & Markdown KB:** `<SignaturePad />` hanya menerima JSON stroke atau PNG base64 tervalidasi (dilarang raw SVG); KB Markdown dirender tanpa `rehype-raw`; `entities.logo_url` hanya memakai key S3/MinIO internal (tidak fetch URL eksternal saat render PDF).
   - **Export CSV/XLSX:** Prefix `'` untuk sel teks yang diawali `=`, `+`, `-`, `@`, `\t`, `\r` guna mencegah Formula Injection.
   - **SSRF Webhook:** Validasi DNS resolution pinning, tolak semua IP privat/loopback/link-local IPv4 & IPv6 (`127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, `0.0.0.0/8`, `::1`, `fc00::/7`, `fe80::/10`), dan nonaktifkan auto-redirect (`redirect: 'manual'`).
   - **S3/MinIO Uploads:** Gunakan object key acak `<entity_id>/<uuid>.<ext>`, validasi magic-bytes + size limit, dan sajikan unduhan dengan `Content-Disposition: attachment` + `X-Content-Type-Options: nosniff`.

---

## 8. Roadmap Implementasi Bertahap

| Fase | Fokus Utama | Deliverable Utama |
| :--- | :--- | :--- |
| **Fase 0: Fondasi** | Setup repo Next.js, PostgreSQL, Drizzle, Auth, Multi-Entity | Project scaffold, Docker Compose Postgres 16, skema `entities`/`users`/`roles`, seed data, login & switcher entity |
| **Fase 1: Core ITAM (Snipe-IT Parity)** | Katalog, Custom Fields JSONB, Assets, Status Label | CRUD Asset Definitions, Models, Assets, TanStack Table, QR/Barcode label generator, Audit trail `audit_events` |
| **Fase 2: Custody, Pools & Portal** | REA Custody Lifecycle & Self-Service | Checkout/Checkin, EULA Digital Signature, Licenses & Seats, Accessories, Components, Consumables, Kits, `/portal` |
| **Fase 3: ITSM Core (GLPI Parity)** | Service Desk, SLA, & Business Rules | Tickets (Incident/Request), Ticket–Asset Linking, Calendar-aware SLA/OLA (`pg-boss`), Validation/Approval, Knowledge Base, Business Rules |
| **Fase 4: CMDB, Discovery & Finance** | Topologi, Agent Ingestion, & Procurement | `ci_relations` Graph UI, `/api/v1/inventory/ingest`, Contracts, Budgets, PO/Orders, Depreciation Engine |
| **Fase 5: Enterprise & Ekosistem** | SSO, Sync, Webhooks & Automation | LDAP/SAML/OIDC, SCIM provisioning, Outbound Webhooks, Email-to-Ticket collector, & API Token/MCP readiness |
