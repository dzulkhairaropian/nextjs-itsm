# 05 — E-commerce Template Dashboard (Arsip)

> **Sumber Assetika:** `resources/views/pages/dashboard/ecommerce.blade.php` + `resources/views/components/ecommerce/*.blade.php`
> **Status:** **Tidak diporting** ke Next.js. Dokumen ini hanya arsip referensi komponen TailAdmin; bukan dashboard operasional ITSM/ITAM.
> **Route:** tidak ada (tidak terdaftar di `routes/web.php`, tidak ada di sidebar).

Dashboard template bawaan TailAdmin (e-commerce) yang masih tersisa di proyek Assetika. Tidak relevan untuk kebutuhan ITSM/ITAM; disimpan agar keputusan "tidak diporting" terdokumentasi.

---

## 1. Struktur Layout

```
Grid 12 kolom:
- col-span-12 xl:col-span-7  → Ecommerce Metrics + Monthly Sales
- col-span-12 xl:col-span-5  → Monthly Target
- col-span-12               → Statistics
- col-span-12 xl:col-span-5 → Customers Demographic
- col-span-12 xl:col-span-7 → Recent Orders
```

---

## 2. Komponen & Konten

| Komponen | Isi Konten | Data |
| :--- | :--- | :--- |
| `ecommerce-metrics` | Dua kartu: `Customers` (`3,782`, tren `11.01%` naik) dan `Orders` (`5,359`, tren `9.05%` turun) | Dummy statis |
| `monthly-sale` | Judul `Monthly Sales` + chart penjualan bulanan | Dummy |
| `monthly-target` | Judul `Monthly Target`; metrik `Target`, `Revenue`, `Today`; badge `+10%` | Dummy |
| `statistics-chart` | Judul `Statistics`; toggle `Overview` / `Sales` / `Revenue` | Dummy |
| `customer-demographic` | Judul `Customers Demographic`, subjudul `Number of customer based on country`; daftar negara + bendera + jumlah + progress bar % | Dummy |
| `recent-orders` | Judul `Recent Orders`; tombol `Filter`, `See all`; kolom `Products`, `Category`, `Price`, `Status` | Dummy |

---

## 3. Keputusan

- **Jangan porting** komponen ini ke Next.js.
- Jika suatu saat butuh visual "commerce-style" (mis. katalog request/consumable), gunakan design system Next.js (Pastel/Twilight) dan komponen `Card`, `Table`, `KpiMetricCard` yang sudah ada — bukan menyalin markup TailAdmin ini.
- Tidak perlu menambah rute `/dashboard/ecommerce` atau entri sidebar.
