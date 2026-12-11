# Local Setup, Environment & PostgreSQL RLS Bootstrap (`Laragon` / `Docker`)

Panduan ini memastikan environment lokal Anda di Windows (`c:\laragon\www\nextjs-itsm`) berjalan mulus dengan **PostgreSQL 16+**, **MinIO (S3 lokal untuk lampiran handover & logo PT)**, dan **Mailpit (SMTP testing lokal)** sejak hari pertama.

---

## 1. Prasyarat Lokal

- **Node.js:** v20.11+ atau v22 LTS (`node -v`)
- **Package Manager:** `pnpm` (disarankan) atau `npm` *(di Windows PowerShell jika terblokir ExecutionPolicy, jalankan lewat `npx.cmd` / `pnpm.cmd`)*
- **Docker Desktop** (paling mudah untuk PostgreSQL 16 + `ltree` + MinIO + Mailpit) **atau** PostgreSQL 16 native di Windows

---

## 2. `docker-compose.yml` Siap Pakai (Dev Stack)

```yaml
services:
  postgres:
    image: postgres:16-alpine
    container_name: nextjs_itsm_pg
    restart: unless-stopped
    ports:
      - "5432:5432"
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: dev_postgres_password
      POSTGRES_DB: nextjs_itsm
    volumes:
      - pg_data:/var/lib/postgresql/data

  minio:
    image: cgr.dev/chainguard/minio:latest
    container_name: nextjs_itsm_s3
    restart: unless-stopped
    user: "0:0"
    command: server /data --console-address ":9001"
    ports:
      - "9000:9000"
      - "9001:9001"
    environment:
      MINIO_ROOT_USER: minioadmin
      MINIO_ROOT_PASSWORD: minioadmin_dev
    volumes:
      - minio_data:/data

  mailpit:
    image: axllent/mailpit:latest
    container_name: nextjs_itsm_mail
    restart: unless-stopped
    ports:
      - "1025:1025" # SMTP
      - "8025:8025" # Web UI email viewer (http://localhost:8025)

volumes:
  pg_data:
  minio_data:
```

---

## 3. Bootstrap PostgreSQL: Ekstensi & Role Non-Superuser untuk RLS

> **Penting (Hasil Security Audit SEC-01):** Jika aplikasi Next.js login ke PostgreSQL sebagai user `postgres` (table owner/superuser), maka **Row-Level Security (RLS) akan ter-bypass otomatis**! Oleh karena itu, pisahkan 2 user DB:
> 1. `postgres` → dipakai hanya oleh `drizzle-kit migrate` & `seed.ts`
> 2. `app_runtime` → dipakai oleh runtime aplikasi Next.js & worker `pg-boss` (`NOSUPERUSER NOBYPASSRLS`)

Jalankan SQL ini sekali saat inisialisasi database:
```sql
-- 1. Aktifkan ekstensi wajib
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS ltree;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- 2. Buat role runtime yang tunduk pada FORCE ROW LEVEL SECURITY
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_runtime') THEN
    CREATE ROLE app_runtime LOGIN PASSWORD 'dev_runtime_password' NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
  END IF;
END $$;

GRANT USAGE ON SCHEMA public TO app_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_runtime;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_runtime;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO app_runtime;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO app_runtime;
```

---

## 4. Template `.env.example` (Jangan Commit `.env` / `.env.local`)

```env
# App
NEXT_PUBLIC_APP_URL="http://localhost:3000"
APP_TIMEZONE="Asia/Jakarta"

# Feature Toggle Modul (pisahkan koma; ga-assets ditunda dulu)
ENABLED_MODULES="org,iam,master,numbering,itam,consumables,handover,itsm,portal"

# Database
DATABASE_ADMIN_URL="postgresql://postgres:dev_postgres_password@localhost:5432/nextjs_itsm"
DATABASE_URL="postgresql://app_runtime:dev_runtime_password@localhost:5432/nextjs_itsm"

# Auth & Encryption (generate 32+ byte random hex/base64 di produksi)
BETTER_AUTH_SECRET="replace-with-random-64-char-hex-secret"
BETTER_AUTH_URL="http://localhost:3000"
APP_ENCRYPTION_KEY="replace-with-32-byte-base64-key-for-aes-256-gcm"

# Storage S3 / MinIO
S3_ENDPOINT="http://127.0.0.1:9000"
S3_REGION="ap-southeast-3"
S3_BUCKET="itsm-uploads"
S3_ACCESS_KEY="minioadmin"
S3_SECRET_KEY="minioadmin_dev"
S3_FORCE_PATH_STYLE="true"

# Email SMTP (Mailpit lokal)
SMTP_HOST="127.0.0.1"
SMTP_PORT="1025"
SMTP_FROM="IT Service Desk <noreply@local.test>"
```

---

## 5. `drizzle.config.ts` & Scripts `package.json` yang Disarankan

```ts
// drizzle.config.ts
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  schema: './src/db/schema/index.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_ADMIN_URL ?? process.env.DATABASE_URL!,
  },
});
```

Scripts yang direkomendasikan di `package.json`:
```json
{
  "scripts": {
    "dev": "next dev --turbopack",
    "build": "next build",
    "start": "next start",
    "worker": "tsx src/core/jobs/worker.ts",
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:seed": "tsx src/db/seed.ts",
    "db:studio": "drizzle-kit studio",
    "typecheck": "tsc --noEmit",
    "lint": "biome check .",
    "test": "vitest run",
    "test:e2e": "playwright test"
  }
}
```
