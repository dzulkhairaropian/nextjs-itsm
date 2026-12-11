# Keputusan Arsitektur Backend: Next.js Full-Stack vs Separate Backend

Dokumen ini menjawab pertanyaan kritis sebelum mulai coding: **"Dengan Next.js + shadcn/ui + PostgreSQL, backend-nya sebaiknya pakai apa?"**

---

## 1. Perbandingan Opsi Backend untuk Proyek Ini

| Opsi Backend | Arsitektur | Kelebihan | Kekurangan | Kecocokan untuk Project Ini |
| :--- | :--- | :--- | :--- | :---: |
| **Opsi A: Next.js Modular Monolith** *(Server Actions + Route Handlers + Drizzle + `pg-boss`)* | 1 Repo Next.js menangani UI (`shadcn/ui`), mutasi internal (Server Actions), REST API eksternal (`/api/v1/*`), & PDF/Export | - Zero duplication type Zod & Drizzle (Client ↔ Server 1 bahasa TS)<br>- Paling cepat untuk belajar Next.js dari Laravel<br>- Deploy paling sederhana (1 app + 1 worker) | Route Handler mentah agak verbose jika nanti butuh ratusan endpoint REST kompleks | **Sangat Direkomendasikan (Sweet Spot v1.0)** |
| **Opsi B: Next.js + Hono di dalam `/api/[[...route]]`** | UI & form internal pakai Server Actions/RSC; seluruh REST API eksternal (`/api/v1/*`) pakai **Hono** di dalam Next.js | - Routing API, middleware auth bearer, validasi OpenAPI/Swagger jauh lebih rapi daripada Route Handler polos<br>- Tetap 1 repo & share DB Drizzle | Tambah 1 library tipis (`hono`) untuk dipelajari | **Sangat Baik jika butuh REST API / Mobile / Agent berat** |
| **Opsi C: Backend Terpisah (NestJS / Fastify / Go / Laravel API)** | Repo 1 = Next.js UI; Repo 2 = NestJS/Laravel API | Pemisahan tim FE & BE secara fisik | - Harus duplikasi auth/CORS, DTO/validasi, & 2 proses deploy<br>- Kehilangan kekuatan utama Next.js RSC & Server Actions | **Overkill** untuk tim kecil / belajar Next.js |

---

## 2. Rekomendasi Terbaik: **Opsi A (+ Hono Opsional untuk `/api/v1`)**

Karena Anda datang dari **Laravel (`assetika`)** dan ingin belajar ekosistem **Next.js + shadcn/ui + PostgreSQL**, pilihan terbaik adalah **Next.js Full-Stack Modular Monolith**:

1. **Data Fetching Halaman (`GET`):** Langsung di **React Server Components (`page.tsx`)** memanggil **Query Service** (`src/modules/<mod>/queries.ts`) via Drizzle ORM — tanpa perlu bikin API endpoint + `fetch()` + `useEffect`.
2. **Form & Tombol Aksi UI (`POST`/`PATCH`/`DELETE`):** Pakai **Next.js Server Actions** (`actions.ts`) yang memvalidasi **Zod** lalu memanggil **Domain Service** (`service.ts`). Hasilnya langsung ter-type-check oleh TypeScript sampai ke komponen `shadcn/ui`!
3. **File Streaming, Webhooks & Integrasi Eksternal:**
   - `/api/pdf/HANDOVER/[id]` → Route Handler streaming PDF (`@react-pdf/renderer`)
   - `/api/export/*` → Route Handler streaming Excel/CSV (`exceljs`)
   - `/api/v1/*` → Bisa memakai Route Handler Next.js standar (atau dibungkus **Hono** di `/api/v1/[[...route]]/route.ts` jika nanti ingin dokumentasi OpenAPI otomatis untuk mobile app & discovery agent).
4. **Background Jobs & Cron (`pg-boss`):**
   - Dijalankan sebagai proses worker terpisah ringan (`npm run worker`) yang membaca **PostgreSQL yang sama** (tidak perlu pasang Redis dulu!).
   - Tugasnya: cek SLA breach tiap menit, kirim email reminder EULA/Renewal, dan dispatch webhook.

---

## 3. Aturan Modularitas & Zero-Enum (Wajib di Setiap Modul)

Jangan menaruh query database langsung di file JSX atau Server Action, dan **jangan pernah memakai `pgEnum` di DB maupun `enum` di TypeScript**! Gunakan pola *Vertical Slice Module* di `src/modules/<module>/`:

```text
src/modules/HANDOVER/
├── module.ts        # Registrasi modul ke ModuleRegistry (nav, feature flag, search, event listeners)
├── schema.ts        # Definisi tabel Drizzle (tanpa pgEnum; pakai FK ke statuses / lookup tables)
├── validators.ts    # Schema Zod (dipakai bersama Form UI & Server Action)
├── service.ts       # Pure Business Logic + db.transaction() + FOR UPDATE (evaluasi behavioral flags!)
├── queries.ts       # Read-only queries untuk Server Component / DataTable
├── actions.ts       # "use server": auth -> RBAC -> Zod -> panggil service -> revalidatePath
└── components/      # Komponen shadcn/ui khusus modul ini (handoverBuilder, handoverTable, SignaturePad)
```

**Keuntungan besar pola ini:**
1. **Bebas Migrasi Enum:** Tambah status, priority, tipe tiket, atau tipe handover baru cukup lewat Master Data UI tanpa `ALTER TYPE`.
2. **Plug-and-Play per Modul:** Modul seperti `ga-assets` bisa dibuat nanti di `src/modules/ga-assets/` dan didaftarkan di `module-registry.ts` tanpa menyentuh kode `itam`, `handover`, atau `itsm`.
3. **Siap Dipisah Kapan Saja:** Jika suatu hari backend dipindah ke server API terpisah (mis. Hono standalone / Fastify), seluruh `service.ts` dan `schema.ts` bisa langsung diangkat.

---

## 4. Checklist Keamanan Backend Wajib (Hasil Security Audit)

- **Validasi Entity Context di Server:** Jangan pernah mempercayai `entityId` dari cookie, query param, atau body form tanpa memverifikasinya terhadap `actor.allowedEntityPaths` sebelum memanggil `withDbContext()`.
- **Worker `pg-boss`:** Setiap payload job wajib menyertakan `entityId` eksplisit dan membuka `withDbContext()` di dalam transaksi agar tetap tunduk pada PostgreSQL RLS.
- **Upload & Export Aman & Rapi:** Presigned upload S3/MinIO harus memakai object key acak `<entity_id>/<uuid>.<ext>` + validasi magic-bytes; setiap export `.csv`/`.xlsx` wajib men-escape awal `=`, `+`, `-`, `@`, `\t`, `\r` dengan prefix `'`, memformat kolom kode (`asset_tag`, `device_name`, `handover_number`, `ticket_code`) sebagai tipe **Text (`@`)** agar leading zero tidak terpotong Excel, serta menyertakan kolom pemecah (`entity_code`, `product_code`, `dept_code`) untuk kemudahan pivot/filter. Untuk nama file PDF/QR unduhan, gunakan `toSafeFilename()` (`/` → `-`).
- **Outbound Webhook Anti-SSRF:** Simpan rahasia webhook sebagai `secret_enc` (AES-256-GCM), lakukan DNS pinning untuk memblokir seluruh CIDR privat IPv4/IPv6, dan set `redirect: 'manual'`.
