# Blueprint Implementasi Core & Modul Inti (`src/core/` & `src/modules/`)

Dokumen ini menjadi *reference implementation guide* saat Anda mulai menulis kode di Fase 0–3, agar struktur antar-modul seragam, *Zero-Enum*, dan aman secara *trust-boundary*.

---

## 1. `src/core/module-registry.ts` — Kontrak Plug-and-Play

Setiap modul (mis. `itam`, `consumables`, `handover`, `itsm`, dan nanti `ga-assets`) mendaftarkan definisinya ke registry tanpa membuat modul inti bergantung langsung padanya:

```ts
export interface NavItemDef {
  group: 'overview' | 'itam' | 'service_desk' | 'master' | 'admin';
  label: string;
  href: string;
  icon: string; // Nama ikon Lucide allowlisted
  requiredPermission: string;
}

export interface handoverItemProvider {
  itemType: string; // 'asset' | 'consumable' | 'accessory' | 'license_seat' | 'ga_asset'
  label: string;
  searchAvailable: (ctx: DbTx, entityId: string, q: string) => Promise<handoverSelectableItem[]>;
  reserveOrDeduct: (ctx: DbTx, itemId: string, qty: number, targetUserId: string) => Promise<void>;
  rollbackOnReject: (ctx: DbTx, itemId: string, qty: number) => Promise<void>;
}

export interface AppModuleDefinition {
  id: string; // 'itam' | 'consumables' | 'handover' | 'itsm' | 'ga-assets'
  navItems: NavItemDef[];
  handoverProviders?: handoverItemProvider[];
}
```
- **Manfaat Nyata:** Ketika nanti Anda siap mengerjakan **General Affairs (`ga-assets`)**, cukup buat `src/modules/ga-assets/module.ts` yang mengimplementasikan `handoverItemProvider`, lalu tambahkan `ga-assets` ke `ENABLED_MODULES`. Modul `handover` otomatis bisa memilih aset GA tanpa 1 baris pun perubahan di `src/modules/HANDOVER/`!

---

## 2. `src/core/scope.ts` — `ActorContext` & Fail-Closed `withDbContext()`

```ts
export interface ActorContext {
  userId: string;
  homeEntityId: string;
  allowedEntityIds: Set<string>;
  allowedPaths: string[]; // Contoh: ['grpa'] atau ['grpa.db']
  permissions: Set<string>;
}

export function assertAllowedEntity(actor: ActorContext, requestedEntityId: string): string {
  if (!actor.allowedEntityIds.has(requestedEntityId)) {
    throw new ForbiddenError('Entity berada di luar cakupan akses Anda');
  }
  return requestedEntityId;
}

export async function withDbContext<T>(
  actor: ActorContext,
  activePath: string, // Wajib sudah diverifikasi terhadap actor.allowedPaths!
  fn: (tx: DbTransaction) => Promise<T>,
): Promise<T> {
  if (!actor.allowedPaths.some((p) => activePath === p || activePath.startsWith(`${p}.`))) {
    throw new ForbiddenError('Path hierarki entity tidak diizinkan');
  }

  return db.transaction(async (tx) => {
    // Parameterized set_config — aman dari SQL injection & aktif hanya untuk transaksi ini
    await tx.execute(sql`SELECT set_config('app.entity_path', ${activePath}, true)`);
    await tx.execute(sql`SELECT set_config('app.user_id', ${actor.userId}, true)`);
    return fn(tx);
  });
}
```

---

## 3. `src/modules/numbering/numbering.service.ts` — Generator Kode & Safe Filename

### 3.1 Token & Format Standar
- Token di-sanitize menjadi huruf besar alfanumerik (`replace(/[^A-Z0-9]/g, '')`) sebelum substitusi.
- Mendukung **Single (`count = 1`)** maupun **Batch (`count = N`, misal terima 25 laptop sekaligus)** dalam 1 query atomik:

```ts
export function toSafeFilename(code: string): string {
  return code
    .trim()
    .replaceAll('/', '-')
    .replace(/[^A-Za-z0-9._-]/g, '-');
}
// Contoh:
// toSafeFilename('DB/NB/261207/007')     => 'DB-NB-261207-007'
// toSafeFilename('HANDOVER/DB/HO/2612/0001') => 'handover-DB-HO-2612-0001'
```

### 3.2 Contoh Alokasi Batch Atomik
```ts
// Misal pattern: '{ENTITY_CODE}/{PRODUCT_CODE}/{YYMMDD}/{SEQ:3}', count = 10
// 1. Hitung scopeKey: 'DB|NB|261207'
// 2. Jalankan upsert atomik:
const [seqRow] = await tx.execute(sql`
  INSERT INTO numbering_sequences (rule_id, scope_key, last_seq)
  VALUES (${rule.id}, ${scopeKey}, ${count})
  ON CONFLICT (rule_id, scope_key)
  DO UPDATE SET last_seq = numbering_sequences.last_seq + EXCLUDED.last_seq, updated_at = now()
  RETURNING last_seq
`);
const endSeq = Number(seqRow.last_seq);
const startSeq = endSeq - count + 1;
// Hasilkan array ['DB/NB/261207/001', ..., 'DB/NB/261207/010']
```

---

## 4. `src/modules/HANDOVER/handover.service.ts` — Alur Transaksional & Anti-Replay Rollback

1. **`issuehandover(actor, input)`**:
   - Validasi `targetEntityId` via `assertAllowedEntity()`.
   - Verifikasi **Same-Entity Invariant**: seluruh `receivedById`, `departmentId`, dan setiap `itemId` di `input.items` berasal dari `targetEntityId` (atau master `is_recursive`).
   - Generate `handoverNumber` (`HANDOVER/{ENTITY_CODE}/{handover_TYPE_CODE}/{YYMM}/{SEQ:4}`, mis. `HANDOVER/DB/HO/2612/0001`).
   - Untuk setiap item: delegasikan ke `handoverItemProvider` (kunci row `FOR UPDATE`, cek `status.is_deployable && assigned_id === null` untuk asset atau `qty_available >= qty` untuk consumable, lalu update state & catat `custody_transactions`).
   - Simpan `handover_documents` (`status = pending_signature` atau `signed` jika langsung selesai) + `handover_items` + `audit_events`.
2. **`signOrRejecthandover(actor, handoverId, decision, signaturePayload)`**:
   - Kunci baris `handover_documents` dengan `FOR UPDATE`.
   - Cek status saat ini wajib berflag *pending signature* — **tolak jika sudah `signed`, `rejected`, atau `void`** (mencegah *double-rollback* stok consumable!).
   - Verifikasi otorisasi penandatangan (`handover.receivedById === actor.userId` di portal, atau saksi terotorisasi untuk tanda tangan tatap muka).
   - Validasi `signaturePayload` hanya JSON stroke / base64 PNG (tolak SVG).
   - Jika `decision === 'rejected'`: panggil `provider.rollbackOnReject(...)` untuk mengembalikan status aset & stok `consumables.qty_available` di dalam transaksi yang sama.

---

## 5. `src/db/seed.ts` — Baseline Data Awal

Data awal yang langsung dibuat saat menjalankan `npm run db:seed`:
1. **Entities:**
   - `Group A` (`code: 'GRPA'`, `entity_kind: 'group'`, `path: 'grpa'`)
   - `PT ABC` (`code: 'ABC'`, `entity_kind: 'company'`, `path: 'grpa.abc'`)
   - `PT DEF` (`code: 'DEF'`, `entity_kind: 'company'`, `path: 'grpa.def'`)
   - `PT Daya Buana` (`code: 'DB'`, `entity_kind: 'company'`, `path: 'grpa.db'`)
2. **Departments (contoh di PT DB):** `FAT` (Finance Accounting Tax), `IT`, `HRD`.
3. **Asset Definitions & Products:** `NB` (Notebook), `PC` (Desktop), `MON` (Monitor), `PRN` (Printer), `MOU` (Mouse — Consumable).
4. **Status Labels (Zero-Enum + Icon + Tone):**
   - `RTD` (`Ready to Deploy`, `icon: 'check-circle-2'`, `color_tone: 'emerald'`, `is_deployable: true`, `is_initial: true`)
   - `DEPLOYED` (`Deployed`, `icon: 'user-check'`, `color_tone: 'sky'`, `is_deployed: true`)
   - `REPAIR` (`In Repair`, `icon: 'wrench'`, `color_tone: 'amber'`, `is_in_repair: true`)
   - `BROKEN` (`Broken`, `icon: 'alert-octagon'`, `color_tone: 'rose'`, `is_broken: true`)
   - `DISPOSED` (`Disposed`, `icon: 'archive'`, `color_tone: 'stone'`, `is_terminal: true`)
   - Status Tiket (`NEW`, `IN_PROGRESS`, `PENDING` dengan `is_paused: true`, `RESOLVED`, `CLOSED` dengan `is_closed: true`) & Status handover (`DRAFT`, `PENDING_SIG`, `SIGNED`, `REJECTED`, `VOID`).
5. **Priorities (Icon + Tone + SLA):** `P1_CRIT` (`flame`, `rose`, TTO `15m`, TTR `240m`), `P2_HIGH` (`arrow-up`, `amber`, TTO `30m`, TTR `480m`), `P3_MED` (`minus`, `sky`, TTO `60m`, TTR `1440m`), `P4_LOW` (`arrow-down`, `stone`, TTO `120m`, TTR `2880m`).
6. **Numbering Rules:** Default pattern untuk `asset_tag`, `device_name`, `handover_number`, `consumable_sku`, `ticket_code`, dan `stock_count_number`.
