# Security Audit Report — Design & Specification Review

> **Metodologi:** Cloudflare `security-audit` skill (Guidance Mode — Design & Trust-Boundary Review terhadap seluruh spesifikasi `.md` sebelum implementasi kode dimulai).  
> **Cakupan Berkas:** `README.md`, `PRD.md`, `FULL_SPECIFICATION.md`, `docs/01-LARAVEL-TO-NEXTJS-GUIDE.md`, `docs/02-DATABASE-SCHEMA.md`, `docs/03-BUILD-PLAYBOOK.md`, `docs/04-DESIGN-SYSTEM.md`, `docs/05-BACKEND-ARCHITECTURE.md`.  
> **Catatan Mode:** Karena belum ada kode aplikasi yang berjalan (`c:\laragon\www\nextjs-itsm` baru berisi dokumen desain), temuan berikut merupakan **Design-Level Trust Boundary Findings** yang langsung ditambal ke dalam spesifikasi agar tidak terbawa menjadi bug keamanan saat Fase 0–5 ditulis.

---

## Ringkasan Eksekutif Temuan

| ID | Tingkat | Ringkasan Celah / Kontradiksi Desain | Dokumen Terdampak | Status Perbaikan |
| :--- | :---: | :--- | :--- | :---: |
| **SEC-01** | **High** | PostgreSQL RLS hanya pada `assets`, belum `FORCE ROW LEVEL SECURITY`, & `current_setting('app.entity_path', true)::ltree` gagal/tidak fail-closed saat session setting kosong; contoh query memakai `actor.activeEntityId` tanpa verifikasi otorisasi server-side | `FULL_SPECIFICATION.md`, `docs/01`, `docs/02` | **Fixed in Docs** |
| **SEC-02** | **High** | Endpoint `POST /api/v1/HANDOVER/:id/sign` & QR `verification_token` belum mengunci principal (`received_by_id`), state transition guard (`FOR UPDATE` anti double-rollback stok), & minimalisasi PII pada QR publik | `FULL_SPECIFICATION.md`, `PRD.md` | **Fixed in Docs** |
| **SEC-03** | **High** | Relasi polimorfik tanpa FK (`assets.assigned_id`, `handover_items.item_id`, `ticket_items.item_id`) memungkinkan penyusupan ID lintas-PT (`PT ABC` ↔ `PT DEF`) | `FULL_SPECIFICATION.md` | **Fixed in Docs** |
| **SEC-04** | **High** | Potensi Stored XSS & SSRF melalui `handover_documents` tanda tangan SVG, `kb_articles.body_markdown` HTML mentah, dan `entities.logo_url` saat render PDF server-side | `FULL_SPECIFICATION.md`, `docs/04` | **Fixed in Docs** |
| **SEC-05** | **Medium-High** | Kontradiksi skema `webhooks.secret_hash` (tidak bisa dipakai menghitung HMAC-SHA256 keluar), proteksi SSRF belum mencakup RFC1918/IPv6/redirect/DNS-rebinding, dan `api_tokens` belum terikat ke `entity_id` | `FULL_SPECIFICATION.md` | **Fixed in Docs** |
| **SEC-06** | **Medium** | Kontradiksi skema status (`status.behavior` vs Zero-Enum `status_labels.is_deployable`) & celah race condition double-checkout saat ada `reservations` aktif | `FULL_SPECIFICATION.md`, `PRD.md` | **Fixed in Docs** |
| **SEC-07** | **Medium** | Kebocoran rahasia ke `audit_events.diff_meta` (custom fields terenkripsi, private ticket notes, token) & risiko CSV/XLSX Formula Injection pada export | `FULL_SPECIFICATION.md`, `docs/03` | **Fixed in Docs** |
| **SEC-08** | **Medium** | Kehilangan konteks tenant pada background worker `pg-boss` & celah upload presigned URL S3/MinIO (path traversal, MIME spoofing, akses lintas-PT) | `docs/03`, `docs/05` | **Fixed in Docs** |

---

## Detail Temuan & Kontrol Wajib

### SEC-01 — Isolasi Multi-Tenant (RLS Fail-Closed & Validasi Entity Switcher)
- **Trust Boundary:** End-user atau Admin PT A (`PT ABC`) ↔ Data milik PT B (`PT DEF`).
- **Masalah yang Ditemukan:**
  1. Kebijakan RLS pada contoh DDL hanya diterapkan di `assets`, belum di tabel tenant-scoped lainnya (`handover_documents`, `tickets`, `consumables`, `licenses`, `custody_transactions`, `users`, `orders`, `contracts`, `audit_events`).
  2. `current_setting('app.entity_path', true)::ltree` menghasilkan error atau perilaku tak terduga saat kosong (`''`), dan pemilik tabel (`table owner`) di PostgreSQL melewati RLS kecuali `FORCE ROW LEVEL SECURITY` diaktifkan dan aplikasi memakai non-superuser role.
  3. Di `docs/01-LARAVEL-TO-NEXTJS-GUIDE.md`, `actor.activeEntityId` dipakai langsung ke query tanpa menegaskan validasi terhadap daftar entity yang memang diizinkan oleh `user_role_assignments`.
- **Kontrol Perbaikan:**
  - Gunakan role DB aplikasi non-bypass (`app_runtime`) + `ENABLE` & `FORCE ROW LEVEL SECURITY` di seluruh tabel tenant-scoped.
  - Gunakan ekspresi **fail-closed**: `NULLIF(current_setting('app.entity_path', true), '')::ltree` (mengembalikan `false` jika setting belum di-set).
  - `activeEntityId` dari switcher/cookie wajib divalidasi server-side terhadap `actor.allowedEntityPaths` sebelum memanggil `set_config('app.entity_path', ..., true)` secara terparameterisasi (tanpa string interpolation).

### SEC-02 — Integritas Penandatanganan handover, Anti-Replay Rollback, & QR Publik
- **Trust Boundary:** Karyawan / pihak eksternal ↔ Transaksi custody & pengurangan stok `consumables`.
- **Masalah yang Ditemukan:**
  1. Tanpa guard transisi status + lock `FOR UPDATE` pada `handover_documents`, dua permintaan paralel (`reject` + `void` atau double `reject`) dapat mengembalikan stok `consumables.qty_available` dua kali lipat.
  2. Jika `POST /api/v1/HANDOVER/:id/sign` tidak memverifikasi `handover.received_by_id === actor.userId` (untuk portal) atau otorisasi saksi/re-auth (untuk tanda tangan di tempat), user lain bisa menandatangani atau menolak handover milik orang lain.
  3. `verification_token` pada QR PDF jika diekspos ke publik tidak boleh membuka unduhan PDF penuh atau PII karyawan (email/telepon/alamat).
- **Kontrol Perbaikan:**
  - Kunci baris `handover_documents` (`SELECT ... FOR UPDATE`), pastikan `status = 'pending_signature'`, verifikasi principal, baru ubah status & kompensasi stok secara idempoten.
  - Endpoint `/verify/[token]` bersifat **data-minimized** (hanya menampilkan nomor handover, nama PT, status `signed/void`, tanggal terbit, dan inisial penerima) serta dilindungi rate-limit.

### SEC-03 — Same-Entity Invariant pada Referensi Polimorfik
- **Trust Boundary:** Admin PT A ↔ Resource / User milik PT B.
- **Masalah yang Ditemukan:** Kolom polimorfik (`assets.assigned_id`, `handover_items.item_id`, `ticket_items.item_id`, `custody_transactions.target_id`) tidak memiliki Foreign Key database. Admin PT A bisa mengirim UUID milik PT B di payload JSON.
- **Kontrol Perbaikan:** Setiap service mutasi wajib memvalidasi di dalam transaksi bahwa seluruh `item_id` dan `target_id` memiliki `entity_id` yang sama (atau merupakan master `is_recursive = true` dari leluhur dalam `ltree` path yang sama). Mutasi lintas PT hanya boleh melalui `asset_transfers` dengan otorisasi di **kedua** entity (`from_entity_id` dan `to_entity_id`).

### SEC-04 — Stored XSS & SSRF pada Signature, Markdown KB, dan Logo PDF
- **Trust Boundary:** Kontributor/Admin PT rendah ↔ Browser Admin lain / Renderer PDF Server-side.
- **Masalah yang Ditemukan:**
  1. Menyimpan tanda tangan sebagai raw SVG (`SVG/PNG`) berisiko Stored XSS jika di-render ulang.
  2. Markdown KB (`kb_articles.body_markdown`) berisiko XSS jika memakai parser HTML mentah (`rehype-raw`) atau mengizinkan link `javascript:`.
  3. `entities.logo_url` jika diisi URL eksternal lalu di-fetch oleh `@react-pdf/renderer` di server berisiko SSRF.
- **Kontrol Perbaikan:**
  - `<SignaturePad />` hanya menyimpan array koordinat stroke JSON tervalidasi Zod atau base64 PNG terverifikasi magic bytes + batas ukuran (mis. max 200 KB) — **dilarang menerima SVG**.
  - Markdown KB dirender aman tanpa `rehype-raw` (hanya `https://`, `http://`, `mailto:` link allowlist).
  - `entities.logo_url` & gambar aset hanya menyimpan **object key S3/MinIO internal** (bukan URL eksternal bebas) yang dibaca langsung oleh server via SDK S3 internal.

### SEC-05 — Webhook Secret, SSRF Lengkap, & Pembatasan `api_tokens`
- **Trust Boundary:** Admin PT ↔ Jaringan internal server / Endpoint API antar-PT.
- **Masalah yang Ditemukan:**
  1. `webhooks.secret_hash` di DDL sebelumnya satu arah (hash), sehingga server tidak mungkin menghasilkan signature `X-Webhook-Signature` HMAC-SHA256 saat mengirim webhook.
  2. Daftar blokir SSRF sebelumnya hanya menyebut `127.0.0.0/8` dan `169.254.0.0/16`, melewatkan `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `0.0.0.0/8`, `::1`, `fc00::/7`, `fe80::/10`, redirect HTTP, dan DNS rebinding.
  3. `api_tokens` belum memiliki kolom `entity_id` & `revoked_at`, sehingga berisiko terlalu luas (*over-scoped*).
- **Kontrol Perbaikan:**
  - Ubah `webhooks.secret_hash` → `secret_enc TEXT NOT NULL` (dienkripsi AES-256-GCM seperti `product_key_enc`).
  - Terapkan DNS resolution pinning + blokir seluruh CIDR privat IPv4/IPv6 + `redirect: 'manual'` saat mengirim webhook.
  - Tambahkan `entity_id UUID NOT NULL` dan `revoked_at TIMESTAMPTZ` pada `api_tokens`.

### SEC-06 — Konsistensi Zero-Enum Status Guard & Anti-Double-Booking
- **Trust Boundary:** Dua Admin bersamaan ↔ Integritas ketersediaan aset.
- **Masalah yang Ditemukan:** `FULL_SPECIFICATION.md` baris REST API sempat masih menyebut `status.behavior === 'deployable'` padahal DDL sudah memakai `status_labels.is_deployable`, dan checkout belum memeriksa `assigned_id IS NULL` serta `reservations` aktif.
- **Kontrol Perbaikan:** Selaraskan seluruh referensi ke behavioral flags (`is_deployable = true`), kunci baris aset (`FOR UPDATE`), pastikan `assigned_id IS NULL`, tidak ada `handover_documents` `pending_signature`, dan tidak ada `reservations` bertipe `confirmed` pada periode aktif.

### SEC-07 — Redaksi `audit_events` & Proteksi Export CSV/XLSX
- **Trust Boundary:** Aktor input / Pemegang izin rendah ↔ Auditor / Excel pengguna lain.
- **Masalah yang Ditemukan:** `custom_fields.is_encrypted` dan `ticket_activities.is_private` belum masuk daftar redaksi sebelum menulis `audit_events.diff_meta`; selain itu export Excel/CSV rentan *Formula Injection* (`=CMD|...`).
- **Kontrol Perbaikan:** `audit.service.ts` wajib melakukan masking `[REDACTED]` **sebelum insert** untuk field `is_encrypted`, `product_key_enc`, `secret_enc`, `password_hash`, `token_hash`, dan memisahkan `is_private` activity. Seluruh sel string pada export CSV/XLSX yang diawali `=`, `+`, `-`, `@`, `\t`, `\r` wajib di-prefix `'`.

### SEC-08 — Konteks Tenant di `pg-boss` & Isolasi Upload S3/MinIO
- **Trust Boundary:** Background Job / Upload Presigned ↔ Storage & Tenant Data.
- **Kontrol Perbaikan:** Setiap job `pg-boss` wajib membawa `entityId` eksplisit dan membuka `withDbContext` sebelum mengakses DB. Setiap lampiran upload disimpan dengan `object_key = <entity_id>/<uuid>.<ext>` yang tervalidasi MIME/magic-bytes dan diunduh via endpoint terotorisasi (`Content-Disposition: attachment` + `X-Content-Type-Options: nosniff`).
