# Product Requirements Document (PRD) — Unified ITSM & ITAM Platform

> **Referensi Konvergensi:** `glpi-project/glpi` + `grokability/snipe-it` + `dzulkhairaropian/assetika`  
> **Dokumen Pendamping:** [FULL_SPECIFICATION.md](./FULL_SPECIFICATION.md) · [Panduan Laravel → Next.js](./docs/01-LARAVEL-TO-NEXTJS-GUIDE.md) · [Database Schema](./docs/02-DATABASE-SCHEMA.md) · [Build Playbook](./docs/03-BUILD-PLAYBOOK.md)  
> **Stack:** Next.js (App Router + TypeScript) + PostgreSQL + Drizzle ORM + Better Auth + CASL  
> **Status:** Draft v1.1 (Konvergensi 3 Repo — Siap Eksekusi Fase 0)

---

## 1. Ringkasan Eksekutif & Tujuan Bisnis

### 1.1 Masalah yang Diselesaikan
Perusahaan bertipe **holding / multi-company group** (misalnya `Group A` yang membawahi `PT ABC`, `PT DEF`, dst.) sering menghadapi tiga celah operasional saat mengelola IT:
1. **Aset & Service Desk Terpisah:** Tim memakai Snipe-IT untuk mencatat aset fisik dan GLPI/spreadsheet untuk tiket masalah, sehingga riwayat perangkat, kontrak vendor, dan tiket insiden tidak terhubung otomatis.
2. **Penamaan & Penomoran Manual Rawan Duplikat:** Asset tag (seperti `DB/NB/261207/007`) dan hostname/device name (seperti `DBNBFAT-001`) masih diketik manual di Excel, sering salah format atau ganda antar-PT.
3. **Administrasi Serah Terima (handover) Lambat:** Pembuatan Berita Acara Serah Terima (handover) masih memakai template Word manual—terutama jika satu kali serah terima mencakup perangkat utama (*tracked asset*) sekaligus barang habis pakai (*consumable*) seperti mouse, kabel, tinta, atau token.

### 1.2 Sasaran Produk & Success Metrics (KPI)

| KPI | Target Rilis v1.0 | Cara Mengukur |
| :--- | :--- | :--- |
| **Akurasi Penomoran Aset & Device Name** | 100% sesuai pola per PT/Produk/Dept (0 duplikat) | Unique constraint + atomic counter PostgreSQL |
| **Waktu Penerbitan handover** | < 1 menit dari checkout hingga handover PDF/Digital siap | Timestamp `custody_tx` → `handover_documents.issued_at` |
| **Kepatuhan SLA Tiket (TTO / TTR)** | ≥ 90% tiket selesai dalam target SLA per Priority | Dashboard SLA bulanan |
| **Cakupan Audit Fisik Aset** | ≥ 98% aset terverifikasi QR/barcode per kuartal | Rasio `asset_audits` terhadap aset aktif |
| **Visibilitas Cross-Company** | Admin Group bisa memfilter 1 PT atau seluruh Group dalam 1 klik | Switcher konteks Group/PT (RLS PostgreSQL) |

---

## 2. Struktur Organisasi (Group & Company) & User Personas

### 2.1 Model Hierarki Group → Perusahaan (Entity Tree)
Sistem wajib mendukung struktur multi-level:
- **Level 0 — Group / Holding** (contoh: `Group A`, kode: `GRPA`)
  - **Level 1 — Subsidiary / PT** (contoh: `PT ABC` kode `ABC`, `PT DEF` kode `DEF`, `PT Daya Buana` kode `DB`)
    - **Level 2 (Opsional) — Cabang / Site / Warehouse** (contoh: `Jakarta HQ` kode `JKT`, `Surabaya Plant` kode `SBY`)

**Aturan Bisnis Multi-Group:**
- Master data tertentu (seperti *Products*, *Statuses*, *Priorities*, *Manufacturers*, *Suppliers*) dapat dibuat di level **Group** (`is_recursive = true`) agar otomatis dipakai oleh seluruh PT di bawahnya, **atau** dibuat khusus di level PT tertentu.
- Data transaksional (`Assets`, `Consumables`, `handover`, `Tickets`) selalu terikat ke **PT (`entity_id`)** pemiliknya, sementara user dengan peran **Group Admin / Group Auditor** dapat melihat agregat lintas PT di dalam Group yang sama.

### 2.2 User Personas

| Persona | Peran di Organisasi | Kebutuhan Utama |
| :--- | :--- | :--- |
| **Group IT Director / Super Admin** | Pengelola IT Holding (`Group A`) | Mengatur master data global, struktur Group/PT, format kode aset, SLA/Prioritas, dan memantau laporan lintas PT. |
| **IT Asset & Inventory Admin** | Staff ITAM per PT (`PT ABC`, `PT DEF`) | Mendaftarkan produk & aset baru (auto-tag), mengelola stok consumable/license, melakukan checkout/checkin, dan menerbitkan handover. |
| **IT Support Agent (L1/L2)** | Helpdesk / Teknisi ITSM | Menangani tiket insiden & permintaan layanan, melihat aset terkait pelapor, mencatat worklog, dan menjaga target SLA. |
| **Department Head / Approver** | Kepala Departemen / CAB | Menyetujui permintaan aset (`Checkout Request`), validasi tiket (`Approval`), dan menandatangani/mengetahui handover lintas departemen. |
| **End-User / Employee** | Karyawan di PT ABC / PT DEF | Membuat tiket kendala, mengajukan permintaan perangkat/consumable, dan menandatangani HANDOVER/EULA secara digital di Self-Service Portal. |
| **Internal / External Auditor** | Tim Audit / Finance | Membaca jejak audit *immutable*, memverifikasi dokumen handover & stok opname, serta memantau nilai buku/depresiasi aset (read-only). |

---

## 3. Scope Produk (MVP vs Fase Lanjutan)

### 3.1 In-Scope Rilis v1.0 (Core Modules — Dibangun Bertahap per Modul)
1. **Modul `org` & `iam`:** Multi-Group & Multi-Company (`Group → PT → Cabang`) lengkap dengan `code` unik per node, Entity Switcher, dan RBAC.
2. **Modul `master` & `numbering`:** Master Data Dinamis Zero-Enum (Products dengan `product_code`, Statuses dengan *behavioral flags*, Priorities dengan matriks TTO/TTR, Departments dengan `code`, Locations, Brands, Vendors, Categories) + Auto-Numbering Engine (`DB/NB/261207/007`, `DBNBFAT-001`, `HANDOVER/...`).
3. **Modul `itam`:** Tracked IT Assets, Consumables, Accessories, Components, Licenses & Seats, Kits, Asset Transfers antar-PT, Stock Count / Opname, Maintenance, & Physical Audit (QR/Barcode).
4. **Modul `handover`:** Berita Acara Serah Terima (HANDOVER/return/transfer/consumable_issue) yang mendukung **gabungan Tracked Asset dan Consumable** dalam satu dokumen, tanda tangan digital, QR verifikasi, dan ekspor PDF.
5. **Modul `itsm` & `portal`:** Service Desk Ticketing (Incident & Service Request), link tiket ke Asset/handover, SLA TTO/TTR berbasis kalender kerja & Priority (`is_paused`), Knowledge Base, serta Self-Service Portal karyawan.

### 3.2 Out-of-Scope v1.0 / Modul Plug-in Opsional (Ditunda & Bisa Diaktifkan Menyusul)
Karena arsitektur dibangun berbasis **Modular Monolith + Feature Toggle (`enabled_modules`)**, modul berikut **tidak perlu dibuat di v1.0** dan dapat ditambahkan belakangan tanpa mengubah kode inti:
- **Modul `ga-assets` (General Affairs & Kendaraan):** Inventaris non-IT, pelacakan plat nomor, STNK, KIR, dan handover khusus GA *(ditunda sesuai prioritas Anda, skema ekstensi `ga_asset_details` disiapkan terpisah)*.
- **Modul `projects` & `renewals`:** Manajemen proyek IT dan reminder perpanjangan domain/SSL/pajak kendaraan.
- **Modul `cmdb` & `discovery`:** Topology Graph (`@xyflow/react`), Auto-Discovery Agent daemon, & SNMP sweep.
- **ITIL Lanjutan & Integrasi:** Change Advisory Board (CAB), Problem Management penuh, Email-to-Ticket IMAP, dan SCIM/LDAP/SAML otomatis.

---

## 4. Functional Requirements (FR) & Acceptance Criteria

### 4.1 Modul A — Multi-Group, Perusahaan & Master Data (`FR-MST`)

| ID | Kebutuhan Fungsional | Acceptance Criteria |
| :--- | :--- | :--- |
| **FR-MST-01** | **Manajemen Hierarki Group & PT** | Admin dapat membuat `Group` (mis. `Group A`, code `GRPA`) lalu menambahkan anak perusahaan (`PT ABC` code `ABC`, `PT DEF` code `DEF`, dst.). Sistem menolak penghapusan PT jika masih memiliki aset/tiket aktif. |
| **FR-MST-02** | **Entity Context Switcher** | User dengan akses multi-PT melihat dropdown switcher di header (`Semua di Group A` atau `PT ABC` saja). Mengubah konteks langsung memfilter seluruh daftar aset, consumable, handover, dan tiket. |
| **FR-MST-03** | **Master Products (Katalog Produk/Model)** | Admin dapat mengelola `Products` (gabungan jenis, brand, model, kategori, EOL, depresiasi, dan **`product_code`** seperti `NB`, `PC`, `MON`, `PRN`, `MOU`, `INK`). Mendukung flag `is_recursive` agar bisa dipakai lintas PT dalam 1 Group. |
| **FR-MST-04** | **Master Statuses (Zero-Enum + Prefix Icon)** | Admin dapat membuat/mengedit status (mis. `Ready to Deploy`, `Deployed`, `In Repair`, `Broken`, `Disposed`) dengan **`code`**, **prefix ikon Lucide (`icon`)**, **warna semantik (`color_tone`)**, dan *behavioral flags* (`is_deployable`, `is_deployed`, `is_in_repair`, `is_broken`, `is_paused`, `is_terminal`). Hanya aset dengan `is_deployable = true` dan `assigned_id IS NULL` yang boleh di-checkout. |
| **FR-MST-05** | **Master Priorities & Matriks SLA** | Admin dapat mengonfigurasi daftar Priorities (`Low`, `Medium`, `High`, `Critical`, dll.) lengkap dengan `code`, **prefix ikon Lucide (`icon`)**, **warna semantik (`color_tone`)**, bobot urutan, serta target default **TTO** (Time To Own) dan **TTR** (Time To Resolve) dalam menit/jam kerja. |
| **FR-MST-06** | **Master Departments & Locations** | Setiap PT memiliki `Departments` (mis. Finance Accounting Tax kode `FAT`, IT kode `IT`, HRD kode `HRD`) dan `Locations` hierarkis (Gedung → Lantai → Ruang). Kode departemen digunakan dalam generator `Device Name`. |
| **FR-MST-07** | **Custom Fields Dinamis per Produk/Kategori** | Admin dapat mendefinisikan field tambahan (Processor, RAM, OS, IMEI, Nomor Plat) melalui UI tanpa migrasi database. Nilai disimpan dan dapat difilter di tabel aset. |

---

### 4.2 Modul B — Auto-Numbering Engine & Standar Format Kode (`FR-NUM`)

#### Tabel Standar Format Penomoran (Default Master Settings)

| Target | Template Default | Contoh Output | Reset Scope & `scope_key` | Aturan Validasi / Export |
| :--- | :--- | :--- | :--- | :--- |
| **Entity / PT Code** | Manual saat buat Group/PT | `GRPA`, `ABC`, `DB` | Unik global | Wajib `^[A-Z0-9]{2,8}$` (huruf besar, tanpa spasi/slash) |
| **Product Code** | Manual di Master Products | `NB`, `PC`, `MON`, `MOU` | Unik per entity | Wajib `^[A-Z0-9]{2,6}$` |
| **Department Code** | Manual di Master Departments | `FAT`, `IT`, `HRD` | Unik per PT | Wajib `^[A-Z0-9]{2,6}$` |
| **Asset Tag** | `{ENTITY_CODE}/{PRODUCT_CODE}/{YYMMDD}/{SEQ:3}` | `DB/NB/261207/007` | `per_day` (`DB\|NB\|261207`) | Zero-padded 3 digit; file/QR pakai `DB-NB-261207-007.png` |
| **Device Name** | `{ENTITY_CODE}{PRODUCT_CODE}{DEPT_CODE}-{SEQ:3}` | `DBNBFAT-001` | `never` (`DB\|NB\|FAT`) | Unik selamanya per PT; aman sebagai hostname Windows/AD |
| **handover Number** | `HANDOVER/{ENTITY_CODE}/{handover_TYPE_CODE}/{YYMM}/{SEQ:4}` | `HANDOVER/DB/HO/2612/0001` | `per_month` (`DB\|HO\|2612`) | `HO` (Handover), `RET` (Return), `TRF` (Transfer), `CON` (Consumable) |
| **Consumable SKU** | `{ENTITY_CODE}-CON-{PRODUCT_CODE}-{SEQ:3}` | `DB-CON-MOU-001` | `never` (`DB\|CON\|MOU`) | Memudahkan sort & scan barcode rak gudang |
| **Ticket Code** | `TKT/{ENTITY_CODE}/{YYMM}/{SEQ:4}` | `TKT/DB/2612/0001` | `per_month` (`DB\|TKT\|2612`) | Dipakai di UI, export Excel, & subjek notifikasi email |
| **Stock Count No.** | `SO/{ENTITY_CODE}/{YYMM}/{SEQ:3}` | `SO/DB/2612/001` | `per_month` (`DB\|SO\|2612`) | Untuk file export template & laporan Stock Opname |

| ID | Kebutuhan Fungsional | Acceptance Criteria |
| :--- | :--- | :--- |
| **FR-NUM-01** | **Template Pattern Configurable** | Admin dapat mengatur template penomoran per Group/PT melalui token variabel: `{ENTITY_CODE}`, `{PRODUCT_CODE}`, `{DEPT_CODE}`, `{handover_TYPE_CODE}`, `{YY}`, `{YYYY}`, `{MM}`, `{DD}`, `{YYMM}`, `{YYMMDD}`, `{SEQ:N}`. Seluruh komponen kode (`entity_code`, `product_code`, `dept_code`, `handover_type_code`) dibersihkan otomatis (*uppercase alphanumeric only*, tanpa spasi atau `/`). |
| **FR-NUM-02** | **Generator Asset Tag (Single & Batch)** | Dengan template `{ENTITY_CODE}/{PRODUCT_CODE}/{YYMMDD}/{SEQ:3}`, saat PT `DB` menerima 10 unit produk `NB` pada `2026-12-07`, sistem memesan rentang `SEQ` dalam **1 query atomik** (`last_seq + 10`) dan langsung menghasilkan `001` s.d. `010` tanpa loop atau bentrok. |
| **FR-NUM-03** | **Generator Device Name** | Dengan template `{ENTITY_CODE}{PRODUCT_CODE}{DEPT_CODE}-{SEQ:3}`, saat aset `NB` milik PT `DB` dialokasikan ke departemen `FAT` urutan ke-1, sistem menghasilkan **`DBNBFAT-001`**. Jika aset dimutasi ke departemen lain, admin diberi opsi mempertahankan atau meregenerasi Device Name (riwayat nama lama tercatat di audit log). |
| **FR-NUM-04** | **Konkurensi & Reset Scope** | Nomor urut (`SEQ`) dikelola secara transaksional di PostgreSQL berdasarkan *reset scope* (`per_day`, `per_month`, `per_year`, `never`) dan *grouping key*. Dua request bersamaan tidak boleh menghasilkan nomor identik. |
| **FR-NUM-05** | **Preview, Manual Override & Export-Safe Formatting** | Form pendaftaran aset menampilkan preview nomor otomatis secara real-time. Role tertentu (`itam_admin`) dapat melakukan override manual selama tetap unik per PT. Pada **Export Excel/CSV**, seluruh kolom kode diekspor sebagai **kolom terpisah bertipe Text** (agar leading zero `007` dan slash tidak rusak oleh Excel), sedangkan **Export PDF/QR** menggunakan helper `toSafeFilename()` (`/` → `-`, mis. `handover-DB-HO-2612-0001.pdf`, `QR-DB-NB-261207-007.png`). |

---

### 4.3 Modul C — Asset & Consumable Management (`FR-ITAM`)

| ID | Kebutuhan Fungsional | Acceptance Criteria |
| :--- | :--- | :--- |
| **FR-ITAM-01** | **Registrasi Aset Tunggal & Massal (Bulk Receive)** | User dapat mendaftarkan 1 atau banyak unit sekaligus (mis. beli 10 laptop → sistem otomatis mencetak 10 Asset Tag berurutan `001..010` dan QR Code label masing-masing). |
| **FR-ITAM-02** | **Manajemen Consumables & Stok Minimum** | Sistem mencatat `qty_on_hand`, `unit` (`pcs`, `box`, `pack`, `rim`), `min_qty`, lokasi gudang, dan PT pemilik. Dashboard memberi peringatan (*Low Stock Alert*) jika `qty_on_hand <= min_qty`. |
| **FR-ITAM-03** | **Checkout / Checkin & Mutasi Aset** | Aset berstatus `deployable` dapat di-checkout ke **User**, **Location**, atau **Parent Asset**. Checkin mengembalikan aset ke lokasi gudang (`rtd_location_id`) dan mengubah status kembali ke `deployable` (atau `pending` jika butuh inspeksi). |
| **FR-ITAM-04** | **Manajemen Lisensi & Komponen** | Mendukung alokasi kursi lisensi (`LicenseSeat`) dan pemasangan komponen (`RAM`/`SSD`) ke aset induk dengan pelacakan stok tersisa. |
| **FR-ITAM-05** | **Audit Fisik & Cetak Label QR** | Tersedia halaman cetak label QR/Barcode (menampilkan QR URL aset, Asset Tag, Device Name, dan logo PT). Tim audit dapat memindai QR untuk mencatat hasil stock opname. |
| **FR-ITAM-06** | **Maintenance & Depresiasi** | Pencatatan biaya servis/garansi yang terakumulasi ke TCO aset, serta perhitungan nilai buku depresiasi otomatis per aset. |

---

### 4.4 Modul D — Berita Acara Serah Terima (handover) (`FR-handover`)

| ID | Kebutuhan Fungsional | Acceptance Criteria |
| :--- | :--- | :--- |
| **FR-handover-01** | **Jenis & Nomor handover Otomatis (`HANDOVER/{ENTITY_CODE}/{handover_TYPE_CODE}/{YYMM}/{SEQ:4}`)** | Mendukung 4 jenis handover: `handover` (kode default `HO` / `HANDOVER`), `return` (`RET` / `RETURN`), `transfer` (`TRF`), dan `consumable_issue` (`CON`). Nomor handover dibuat otomatis sesuai pola `HANDOVER/companycode/type/thnbln/seq`, misalnya **`HANDOVER/DB/HO/2612/0001`** (penyerahan) atau **`HANDOVER/DB/RET/2612/0001`** (pengembalian), dengan reset counter per PT + jenis handover + bulan (`DB|HO|2612`). Kode jenis handover dapat dikustomisasi di Master Settings. |
| **FR-handover-02** | **Multi-Item Campuran (Asset + Consumable)** | Dalam **satu dokumen handover**, petugas dapat menambahkan baris item dari berbagai tipe: Tracked Assets (menampilkan Asset Tag, Device Name, Serial Number, Kondisi), Consumables (menampilkan Nama Item, Qty diserahkan, Satuan), Accessories, dan Licenses. |
| **FR-handover-03** | **Validasi Stok Atomik & Same-Entity saat Terbit** | Saat handover tipe `handover` atau `consumable_issue` diterbitkan (*issued*), sistem secara atomik (`FOR UPDATE`): (1) memvalidasi seluruh item & penerima berasal dari PT (`entity_id`) yang sah, status aset `is_deployable = true`, & stok `consumables.qty_available` mencukupi, (2) memotong stok `consumables.qty_available`, (3) mengubah custody `assets` ke penerima, dan (4) mencatat `custody_transactions` serta `audit_events`. Jika ada 1 item gagal, seluruh transaksi dibatalkan (*rollback*). |
| **FR-handover-04** | **Tanda Tangan Digital & Anti-Replay Rollback** | handover memiliki status: `draft` → `pending_signature` → `signed` (atau `rejected` / `void`). Penandatanganan/penolakan di Portal wajib memverifikasi `received_by_id === actor.userId` (atau saksi terotorisasi untuk tanda tangan di tempat). Sistem mengunci baris handover (`FOR UPDATE`) dan hanya mengizinkan transisi dari `pending_signature` (mencegah double-rollback stok). Payload tanda tangan hanya berupa JSON stroke atau PNG tervalidasi (bukan SVG). |
| **FR-handover-05** | **Dokumen PDF Siap Cetak & QR Verifikasi Minimalis** | Setiap handover dapat diunduh sebagai **PDF resmi** oleh pihak berwenang di PT terkait, berisi kop surat PT pemilik, nomor handover, tanggal, identitas Pihak Pertama & Pihak Kedua, tabel rincian Asset & Consumable, klausul tanggung jawab/EULA, dan QR code verifikasi. Endpoint publik QR (`/verify/[token]`) bersifat *data-minimized* (hanya menampilkan nomor handover, nama PT, status, tanggal, dan inisial penerima — tanpa PII atau akses unduh PDF). |
| **FR-handover-06** | **Lampiran Foto Bukti Serah Terima** | Petugas dapat mengunggah foto kondisi barang saat serah terima/pengembalian yang tersimpan permanen di arsip handover tersebut. |

---

### 4.5 Modul E — ITSM Service Desk & Self-Service Portal (`FR-ITSM`)

| ID | Kebutuhan Fungsional | Acceptance Criteria |
| :--- | :--- | :--- |
| **FR-ITSM-01** | **Pembuatan Tiket (Incident & Request)** | Karyawan dan teknisi dapat membuat tiket dari Portal atau Console dengan memilih PT, Kategori ITIL, Priority (otomatis terhitung dari Impact × Urgency atau dipilih sesuai izin), serta menautkan **Asset / Device Name** yang bermasalah. |
| **FR-ITSM-02** | **Integrasi Tiket Request → handover** | Dari tiket `service_request` (mis. pengajuan laptop + mouse + tinta), teknisi dapat mengeklik **"Buat handover dari Tiket"** sehingga item yang disetujui langsung mengisi draft handover dan nomor handover tertaut ke riwayat tiket. |
| **FR-ITSM-03** | **SLA Engine Berbasis Priority & Kalender Kerja** | Sistem menghitung deadline `time_to_own` dan `time_to_resolve` dari Master Priority & Calendar PT (mengabaikan akhir pekan/hari libur). Saat status tiket `pending` (menunggu user/vendor), timer SLA otomatis berhenti (*pause*) dan melanjutkan saat kembali aktif. |
| **FR-ITSM-04** | **Aktivitas Tiket, Catatan Internal & Solusi** | Mendukung balasan publik ke pelapor, *internal private note* khusus teknisi, pencatatan durasi kerja (*time spent*), serta penandaan solusi final yang bisa dipromosikan ke Knowledge Base. |
| **FR-ITSM-05** | **Approval / Validation Workflow** | Tiket permintaan barang/akses dapat dikirim untuk persetujuan Manager sebelum berlanjut ke fulfillment/handover. |

---

## 5. Non-Functional Requirements (NFR)

| Kategori | Spesifikasi Target |
| :--- | :--- |
| **Performa UI & Query** | Waktu muat daftar tabel (10.000+ aset / 50.000+ tiket) dengan server-side pagination & filter < 300ms (p95). |
| **Integritas & Konkurensi** | Generator Asset Tag, Device Name, pemotongan stok Consumable, dan penerbitan handover wajib berjalan dalam transaksi ACID PostgreSQL (`SELECT ... FOR UPDATE` / atomic counter). |
| **Keamanan & Isolasi Tenant** | Multi-company diisolasi dengan **PostgreSQL Row-Level Security (RLS)** berdasarkan hierarki `ltree` PT/Group; API dilindungi autentikasi session/token + RBAC granular. |
| **Auditability** | Tabel `audit_events` bersifat **append-only** (dilindungi trigger DB agar tidak bisa diubah/dihapus), mencatat aktor, waktu, IP, sumber (`web`/`api`), dan diff JSON sebelum-sesudah. |
| **Ketersediaan & Backup** | Dukungan automated daily `pg_dump` + penyimpanan file lampiran/PDF handover terstruktur (S3-compatible atau volume lokal terenkripsi). |
| **Lokalisasi** | Antarmuka utama aplikasi menggunakan **Bahasa Inggris (`en`)**; format tanggal/angka lokal (`Asia/Jakarta` default, dapat diatur per PT), dan mata uang `IDR` / multi-currency. *(Opsional dukungan multi-bahasa di fase lanjutan.)* |

---

## 6. Inventaris Layar Utama (Screen Inventory)

1. **Auth & Portal (`/` → `/login`, `/forgot-password`, `/reset-password`, `/sso/callback`, `/portal`)** — Split 2-column Pastel Auth layout (plus Demo Admin & Demo User preview), dan Self-Service Karyawan (Tiket Saya, Aset Saya, Pending HANDOVER/EULA untuk ditandatangani, Request Aset/Consumable, FAQ/KB).
2. **`/dashboard`** — Workspace terpadu Service & Asset per PT atau Group (Status Fleet, Velocity & Readiness Recharts, Tabbed Action Queue, Inventory Radar).
3. **IT Assets (`src/modules/itam/` — Terimplementasi di Demo Store):**
   - **`/assets` (Inventory):** Data grid TanStack Table v8 + Status Board view, Quick Inspect Sheet, QR Thermal Label Dialog, modal Checkout/Check-in, dan Formula-Safe CSV Export.
   - **`/assets/replacements` (Replacements Planner):** Prediksi refresh siklus hidup berdasarkan usia (`3/4/5 Years`) & garansi, estimasi CapEx, aksi Order Replacement (`?clone=`), serta Retire Asset.
   - **`/assets/transactions` (Transactions Ledger):** Stream event terpadu Custody (`Handover/handover`, `Return`, `Transfer`, `Audit`) & `Maintenance` dengan quick Checkout/Check-in.
   - **`/assets/transfers` (Transfers):** Pengajuan & penyelesaian mutasi lokasi, departemen, atau lintas-entitas (`In Transit` / `Pending Approval` / `Completed`).
   - **`/assets/new` & `/assets/[id]/edit`:** Form intake tunggal/massal (*Bulk Receive*) dengan auto-preview `DB/NB/261207/007` & `DBNBFAT-001`, `?clone=`, dan tombol randomizer `dummy_sn_...` untuk S/N (tanpa field Assigned User/Release Date karena assignment dilakukan lewat Checkout/handover).
   - **`/assets/[id]`:** Halaman detail lengkap dengan tab Overview & Specs, Custody & handover, Maintenance & TCO, Components, Tickets, Audit Trail, serta tombol Mark Audited Today.
4. **`/settings/appearance`** — Pengaturan live **Appearance & Branding** (App Name, Sidebar Title, Console/Portal Subtitle, Brand Icon, 5 Preset Pastel + Custom Accent Color Generator untuk Light/Dark, Corner Radius, serta UI Sans & Monospace Font Pairing).
5. **`/consumables` *(Fase 2)*** — Daftar stok consumable per PT/lokasi, tombol distribusi cepat atau buat handover, riwayat keluar-masuk stok.
6. **`/handover` & `/HANDOVER/[id]` *(Fase 2)*** — Daftar seluruh handover, Wizard pembuatan handover (pilih jenis, PT, pihak penyerah & penerima, tambah multiple Asset & Consumable), layar Signature Pad, dan tombol Download/Print PDF.
7. **`/tickets` & `/tickets/[id]` *(Fase 3)*** — Antrean tiket, indikator countdown SLA, panel detail aset pelapor, timeline diskusi/task, dan aksi "Buat handover".
8. **`/admin/master/*` *(Fase 1)*** — Pengelolaan **Groups & Companies (PT)**, **Products**, **Statuses**, **Priorities**, **Departments**, **Locations**, **Numbering Templates**, **Roles & Permissions**, dan **Calendars/SLA**.

---

## 7. Contoh Skenario End-to-End (Acceptance Test Case)

**Skenario: Onboarding Karyawan Baru di PT Daya Buana (`DB`) — Departemen FAT (`FAT`)**
1. Admin membuat Group `Group A` (`GRPA`) dan anak perusahaan `PT Daya Buana` (`DB`), lalu memastikan Master Product `Notebook Lenovo ThinkPad` berkode `NB`, Status `Ready to Deploy` (`deployable`), dan Departemen `Finance Accounting Tax` berkode `FAT` tersedia.
2. Admin menerima 1 unit laptop baru → sistem otomatis men-generate **Asset Tag: `DB/NB/261207/007`** dan status awal `Ready to Deploy`.
3. HR/User mengajukan tiket Request Onboarding (Priority `Medium`). Teknisi membuka tiket → klik **"Buat handover"**.
4. Pada form handover (`handover`), sistem memetakan penerima di departemen `FAT` → Device Name ter-generate otomatis **`DBNBFAT-001`**. Teknisi menambahkan:
   - Item 1 (Asset): `DB/NB/261207/007` (`DBNBFAT-001`)
   - Item 2 (Consumable): `Wireless Mouse Logitech` — Qty `1 pcs`
   - Item 3 (Consumable): `Laptop Bag` — Qty `1 pcs`
5. handover diterbitkan dengan nomor **`HANDOVER/DB/HO/2612/0001`** (`doc_type = handover`). Stok mouse dan tas masing-masing berkurang 1 secara atomik, status laptop berubah menjadi `Deployed` (assigned ke karyawan).
6. Karyawan menandatangani handover via Signature Pad/Portal → status handover menjadi `signed`, dokumen PDF resmi tersedia untuk diunduh, dan tiket onboarding otomatis selesai (`resolved`).
