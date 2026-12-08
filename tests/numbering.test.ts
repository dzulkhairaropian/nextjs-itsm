import { describe, expect, it } from "vitest";
import {
  buildScopeKey,
  formatNumberingCode,
  sanitizeCodeToken,
  toSafeFilename,
} from "@/modules/numbering/numbering.service";

describe("Numbering Engine (Phase 1.2)", () => {
  const fixedDate = new Date("2026-12-07T09:00:00+07:00");

  it("formats asset_tag and device_name patterns matching Playbook 1.2", () => {
    const assetTag = formatNumberingCode(
      "{ENTITY_CODE}/{PRODUCT_CODE}/{YYMMDD}/{SEQ:3}",
      7,
      { entityCode: "db", productCode: "nb", date: fixedDate },
    );
    expect(assetTag).toBe("DB/NB/261207/007");

    const deviceName = formatNumberingCode(
      "{ENTITY_CODE}{PRODUCT_CODE}{DEPT_CODE}-{SEQ:3}",
      1,
      { entityCode: "db", productCode: "nb", deptCode: "fat", date: fixedDate },
    );
    expect(deviceName).toBe("DBNBFAT-001");

    const bastNo = formatNumberingCode(
      "BAST/{ENTITY_CODE}/{BAST_TYPE_CODE}/{YYMM}/{SEQ:4}",
      1,
      { entityCode: "DB", bastTypeCode: "HO", date: fixedDate },
    );
    expect(bastNo).toBe("BAST/DB/HO/2612/0001");
  });

  it("computes deterministic scope keys and sanitizes filenames safely", () => {
    expect(
      buildScopeKey(
        "{ENTITY_CODE}/{PRODUCT_CODE}/{YYMMDD}/{SEQ:3}",
        "per_day",
        { entityCode: "db", productCode: "nb", date: fixedDate },
      ),
    ).toBe("DB|NB|261207");

    expect(
      buildScopeKey(
        "{ENTITY_CODE}{PRODUCT_CODE}{DEPT_CODE}-{SEQ:3}",
        "never",
        { entityCode: "db", productCode: "nb", deptCode: "fat", date: fixedDate },
      ),
    ).toBe("DB|NB|FAT");

    expect(sanitizeCodeToken("db-01/x")).toBe("DB01X");
    expect(toSafeFilename("DB/NB/261207/007")).toBe("DB-NB-261207-007");
    expect(toSafeFilename("BAST/DB/HO/2612/0001")).toBe("BAST-DB-HO-2612-0001");
  });
});
