import { and, eq, sql } from "drizzle-orm";
import type { DbTransaction } from "@/db";
import { numberingRules } from "@/modules/master/schema";

export interface NumberingTokens {
  entityCode?: string;
  productCode?: string;
  deptCode?: string;
  catCode?: string;
  handoverTypeCode?: string;
  date?: Date;
}

/**
 * Sanitizes code tokens before substitution into Asset Tags, Device Names,
 * or handover numbers (uppercase alphanumeric only).
 */
export function sanitizeCodeToken(raw: string | undefined, fallback = "XX"): string {
  const cleaned = (raw ?? "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  return cleaned.length > 0 ? cleaned : fallback;
}

/**
 * Converts slash-delimited business codes (e.g. `DB/NB/261207/007`) into
 * filesystem-safe download filenames (`DB-NB-261207-007`).
 */
export function toSafeFilename(code: string): string {
  return code
    .trim()
    .replaceAll("/", "-")
    .replace(/[^A-Za-z0-9._-]/g, "-");
}

function formatDateTokens(date: Date): { yymmdd: string; yymm: string; yyyy: string } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  const yy = year.slice(-2);

  return {
    yyyy: year,
    yymm: `${yy}${month}`,
    yymmdd: `${yy}${month}${day}`,
  };
}

/**
 * Builds the deterministic `scope_key` used in `numbering_sequences`
 * so daily/monthly/never counters stay isolated by Entity/Product/Department.
 */
export function buildScopeKey(
  pattern: string,
  resetScope: string,
  tokens: NumberingTokens,
): string {
  const keys: string[] = [];
  if (pattern.includes("{ENTITY_CODE}")) {
    keys.push(sanitizeCodeToken(tokens.entityCode, "GRPA"));
  }
  if (pattern.includes("{PRODUCT_CODE}")) {
    keys.push(sanitizeCodeToken(tokens.productCode, "GEN"));
  }
  if (pattern.includes("{DEPT_CODE}")) {
    keys.push(sanitizeCodeToken(tokens.deptCode, "IT"));
  }
  if (pattern.includes("{CAT}")) {
    keys.push(sanitizeCodeToken(tokens.catCode, "GEN"));
  }
  if (pattern.includes("{handover_TYPE_CODE}")) {
    keys.push(sanitizeCodeToken(tokens.handoverTypeCode, "HO"));
  }

  const dates = formatDateTokens(tokens.date ?? new Date());
  if (resetScope === "per_day") {
    keys.push(dates.yymmdd);
  } else if (resetScope === "per_month") {
    keys.push(dates.yymm);
  } else if (resetScope === "per_year") {
    keys.push(dates.yyyy);
  }

  return keys.join("|") || "GLOBAL";
}

export function formatNumberingCode(
  pattern: string,
  seq: number,
  tokens: NumberingTokens,
): string {
  const dates = formatDateTokens(tokens.date ?? new Date());
  return pattern
    .replaceAll("{ENTITY_CODE}", sanitizeCodeToken(tokens.entityCode, "GRPA"))
    .replaceAll("{PRODUCT_CODE}", sanitizeCodeToken(tokens.productCode, "GEN"))
    .replaceAll("{DEPT_CODE}", sanitizeCodeToken(tokens.deptCode, "IT"))
    .replaceAll("{CAT}", sanitizeCodeToken(tokens.catCode, "GEN"))
    .replaceAll("{handover_TYPE_CODE}", sanitizeCodeToken(tokens.handoverTypeCode, "HO"))
    .replaceAll("{YYMMDD}", dates.yymmdd)
    .replaceAll("{YYMM}", dates.yymm)
    .replaceAll("{YYYY}", dates.yyyy)
    .replace(/\{SEQ:(\d+)\}/g, (_, width) =>
      String(Math.max(1, seq)).padStart(Number(width), "0"),
    );
}

/**
 * Atomically reserves `count` consecutive sequence numbers in PostgreSQL
 * (`INSERT ... ON CONFLICT DO UPDATE ... RETURNING last_seq`) inside an active transaction.
 */
export async function allocateNumberingBatch(
  tx: DbTransaction,
  ruleId: string,
  scopeKey: string,
  count: number,
): Promise<number[]> {
  if (!Number.isInteger(count) || count < 1 || count > 500) {
    throw new Error("Batch count must be an integer between 1 and 500.");
  }

  const result = await tx.execute(sql`
    INSERT INTO numbering_sequences (rule_id, scope_key, last_seq)
    VALUES (${ruleId}, ${scopeKey}, ${count})
    ON CONFLICT (rule_id, scope_key)
    DO UPDATE SET
      last_seq = numbering_sequences.last_seq + EXCLUDED.last_seq,
      updated_at = now()
    RETURNING last_seq
  `);

  const row = result.rows[0] as { last_seq?: number | string } | undefined;
  const endSeq = Number(row?.last_seq ?? 0);
  if (!Number.isFinite(endSeq) || endSeq < count) {
    throw new Error("Failed to allocate numbering sequence.");
  }

  const startSeq = endSeq - count + 1;
  return Array.from({ length: count }, (_, idx) => startSeq + idx);
}

/**
 * Looks up the active `numbering_rules` row for `targetField` and generates
 * `count` formatted sequential codes atomically inside `tx`.
 */
export async function generateNextCodes(
  tx: DbTransaction,
  targetField: string,
  tokens: NumberingTokens,
  count = 1,
): Promise<string[]> {
  const [rule] = await tx
    .select()
    .from(numberingRules)
    .where(
      and(
        eq(numberingRules.targetField, targetField),
        eq(numberingRules.isActive, true),
      ),
    )
    .limit(1);

  if (!rule) {
    throw new Error(`No active numbering rule found for "${targetField}".`);
  }

  const scopeKey = buildScopeKey(rule.pattern, rule.resetScope, tokens);
  const seqs = await allocateNumberingBatch(tx, rule.id, scopeKey, count);
  return seqs.map((seq) => formatNumberingCode(rule.pattern, seq, tokens));
}
