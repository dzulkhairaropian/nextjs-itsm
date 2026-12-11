# Panduan Belajar: Migrasi Mindset Laravel (`assetika` / `snipe-it`) ke Next.js App Router + PostgreSQL

Dokumen ini khusus disiapkan agar transisi Anda dari **Laravel (Blade + Eloquent + MySQL)** di `assetika` ke **Next.js (App Router + Drizzle ORM + PostgreSQL)** terasa natural dan tidak membingungkan.

---

## 1. Peta Konsep: Laravel → Next.js + Drizzle

| Konsep di Laravel (`assetika`) | Padanan di Next.js + Drizzle | Catatan Penting |
| :--- | :--- | :--- |
| `routes/web.php` | Struktur folder `src/app/**/page.tsx` | Nama folder = URL route. Folder dalam kurung `(app)` tidak masuk URL (hanya grouping layout). |
| `routes/api.php` | `src/app/api/**/route.ts` | Dipakai untuk REST API eksternal, PDF streaming, CSV export, presigned upload, & agent ingest. |
| Controller `store()` / `update()` (Form POST) | **Server Actions** (`"use server"` di `actions.ts`) | Dipanggil langsung dari form/tombol React tanpa bikin endpoint REST manual, tetap type-safe! |
| Blade Views (`*.blade.php`) | **React Server Components (RSC)** | Default di `src/app/**/page.tsx` adalah Server Component — bisa query PostgreSQL langsung tanpa `useEffect`/fetch! |
| Alpine.js / jQuery / Livewire | **Client Components** (`"use client"`) | Hanya dipakai untuk bagian interaktif: modal, filter table, Signature Pad, form state, dropdown dinamis. |
| Eloquent Model (`Asset.php`) | **Drizzle Schema** (`src/db/schema/*.ts`) + **Domain Service** (`*.service.ts`) | Drizzle tidak memakai class ActiveRecord yang gemuk; schema hanya definisi tabel, logic bisnis taruh di `services/`. |
| `php artisan migrate` | `npx drizzle-kit generate` & `npx drizzle-kit migrate` | Menghasilkan file SQL migrasi bersih untuk PostgreSQL. |
| Form Request Validation | **Zod Schema** (`zod`) | Satu schema Zod bisa dipakai di client (`react-hook-form`) **dan** divalidasi ulang di server. |
| Spatie Permission / Laravel Policy | **Better Auth** + **CASL (`@casl/ability`)** + `withOrgScope()` | Cek izin di setiap Server Action & RSC query (jangan hanya menyembunyikan tombol di UI). |
| Laravel Queue (`jobs` table) | **`pg-boss`** | Worker berbasis PostgreSQL untuk SLA checker, email notifikasi, renewal reminder, & backup. |
| DomPDF / Snappy PDF | **`@react-pdf/renderer`** | Render handover PDF memakai komponen JSX langsung di server Route Handler `/api/pdf/HANDOVER/[id]`. |

---

## 2. Aturan Emas Next.js App Router (Supaya Tidak Bingung saat Ngoding)

### Aturan 1: Server Component (Default) vs Client Component (`"use client"`)
- **Server Component (`page.tsx`)**:
  - Bisa `async function Page()` dan langsung `await db.select()...`
  - **Tidak boleh** pakai `useState`, `useEffect`, `onClick`, atau `window`.
  - Tugasnya: cek session login, ambil data awal dari DB, lalu oper `props` ke Client Component.
- **Client Component (`_components/asset-table.tsx`)**:
  - Wajib tulis `"use client"` di baris paling atas.
  - Tugasnya: handle interaksi user (klik tombol checkout, isi form handover, buka dialog, tanda tangan di canvas), lalu memanggil **Server Action**.

### Aturan 2: Jangan Pernah Taruh Secret atau Query DB di File `"use client"`
Semua akses `db` dan logic sensitif hanya boleh ada di:
- `src/app/**/page.tsx` (Server Component)
- `src/server/**` (`services/`, `actions/`, `auth/`)
- `src/app/api/**/route.ts`

### Aturan 3: Pola 4 Langkah Wajib di Setiap Server Action (`actions.ts`)
Setiap aksi mutasi (misal `createAsset`, `issuehandover`, `checkoutAsset`) harus selalu mengikuti pola ini:
1. **Authenticate:** `const actor = await requireActor();`
2. **Authorize:** `assertAbility(actor.ability, 'create', 'handoverDocument');`
3. **Validate:** `const input = createhandoverSchema.parse(rawData);`
4. **Execute Transactional Service:** `const result = await handoverService.issuehandover(actor, input);` lalu `revalidatePath('/handover')`.

---

## 3. Contoh Nyata Perbandingan Kode

### Di Laravel (`assetika`):
```php
DB::transaction(function () use ($request) {
    $asset = Asset::lockForUpdate()->findOrFail($request->asset_id);
    // update status & create checkout
});
```

### Di Next.js + Drizzle (`custody.service.ts` / `handover.service.ts`):
```ts
export async function issuehandover(actor: ActorContext, input: IssuehandoverInput) {
  // 0. Validasi entity switcher / input entityId terhadap daftar entity yang sah untuk actor
  const targetEntityId = assertAllowedEntity(actor, input.entityId);

  return withDbContext(actor, targetEntityId, async (tx) => {
    // 1. Kunci baris aset agar tidak di-checkout 2 admin sekaligus (dan pastikan same-entity)
    const [asset] = await tx
      .select()
      .from(assets)
      .where(and(eq(assets.id, input.assetId), eq(assets.entityId, targetEntityId)))
      .for('update');

    if (!asset) throw new Error('Asset tidak ditemukan di PT ini');

    // 2. Generate nomor handover atomik tanpa race condition (mis. HANDOVER/DB/HO/2612/0001)
    const handoverNumber = await generateNextCode(tx, targetEntityId, 'handover_number', {
      ENTITY_CODE: entity.code,
      handover_TYPE_CODE: handoverTypeCodeMap[input.docType], // HO | RET | TRF | CON
    });

    // 3. Insert handover + potong stok consumable (FOR UPDATE) + tulis audit_events (redacted)
    // ...
  });
}
```

---

## 4. Walkthrough 1 Fitur Utuh End-to-End: Modul `Master Products`

Bayangkan Anda ingin membuat halaman CRUD **Master Products** (seperti `ProductController.php` + `products/index.blade.php` di `assetika`). Begini aliran 6 file di Next.js Modular Monolith:

```text
1. src/modules/master/schema.ts       -> Definisi tabel PostgreSQL `products` (Drizzle)
2. src/modules/master/validators.ts   -> Schema Zod (`createProductSchema`: wajib `productCode` ^[A-Z0-9]{2,6}$)
3. src/modules/master/queries.ts      -> `listProducts(actor, entityPath)` (Read-only untuk RSC)
4. src/modules/master/service.ts      -> `createProduct(actor, input)` (cek izin + transaksi + audit_events)
5. src/modules/master/actions.ts      -> `"use server"` `createProductAction()` -> panggil service -> `revalidatePath('/admin/master/products')`
6. src/app/(dashboard)/admin/master/products/page.tsx -> Async Server Component: fetch `listProducts()`, oper ke `<ProductTable />` & `<ProductDialog />` (`"use client"`)
```

**Kenapa ini nyaman sekali bagi developer Laravel?**
- Tidak perlu membuat route API `POST /api/products`, tidak perlu `axios`/`fetch` di React, dan tidak perlu `useEffect` untuk load daftar produk!
- Jika validasi Zod gagal di server, `createProductAction` mengembalikan `{ ok: false, fieldErrors }` yang langsung ditampilkan oleh `react-hook-form` di modal `shadcn/ui`.

---

## 5. 6 Jebakan Umum Developer Laravel saat Belajar Next.js

1. **Menaruh `useState` / `onClick` di `page.tsx` tanpa `"use client"`:** Akan langsung error build. Solusi: biarkan `page.tsx` tetap Server Component untuk query DB, lalu buat komponen anak di `components/` dengan `"use client"` untuk form/tabel interaktif.
2. **Melakukan `fetch('/api/...')` dari Server Component:** Tidak perlu! Di Server Component (`page.tsx`), langsung panggil fungsi `queries.ts` (Drizzle) secara asynchronous.
3. **Lupa `revalidatePath()` setelah mutasi Server Action:** Data sudah masuk PostgreSQL, tapi tabel di layar tidak berubah. Wajib panggil `revalidatePath(...)` di akhir Server Action yang sukses.
4. **Menganggap `middleware.ts` saja sudah cukup untuk otorisasi:** Di Next.js modern, **setiap Server Action (`actions.ts`) dan Server Component (`page.tsx`) tetap wajib memanggil `requireActor()` + `assertAbility()`** karena Server Action adalah endpoint HTTP `POST` yang bisa dipanggil langsung.
5. **Membocorkan env rahasia ke browser:** Variabel env yang diawali `NEXT_PUBLIC_` akan masuk ke bundle JavaScript browser! Jadi `DATABASE_URL`, `BETTER_AUTH_SECRET`, dan `APP_ENCRYPTION_KEY` **tidak boleh** memakai prefiks `NEXT_PUBLIC_`.
6. **Mengabaikan `overflow-x: clip` & `min-w-0` di grid/flex:** Tabel lebar seperti `/assets` bisa merusak layout mobile jika wrapper grid tidak diberi `min-w-0` dan container scroll internal.
