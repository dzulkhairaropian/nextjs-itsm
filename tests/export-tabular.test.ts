import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";

import { buildXlsxBuffer, neutralizeFormulaCell } from "@/lib/export-tabular";

describe("export-tabular (exceljs & formula safety)", () => {
  it("neutralizes dangerous leading spreadsheet formula characters", () => {
    expect(neutralizeFormulaCell("=CMD|'/C calc'!A0")).toBe("'=CMD|'/C calc'!A0");
    expect(neutralizeFormulaCell("+1234")).toBe("'+1234");
    expect(neutralizeFormulaCell("-1+1")).toBe("'-1+1");
    expect(neutralizeFormulaCell("@SUM(A1:A2)")).toBe("'@SUM(A1:A2)");
    expect(neutralizeFormulaCell("\t=1")).toBe("'\t=1");
    expect(neutralizeFormulaCell("\r=1")).toBe("'\r=1");
    expect(neutralizeFormulaCell("DB/NB/261207/007")).toBe("DB/NB/261207/007");
    expect(neutralizeFormulaCell(null)).toBe("");
    expect(neutralizeFormulaCell(true)).toBe("Yes");
  });

  it("generates an xlsx workbook with @ text formatting on code columns and numeric totals", async () => {
    const bytes = await buildXlsxBuffer({
      sheetName: "IT Assets / Export",
      columns: [
        { header: "Asset Tag", isTextCode: true },
        { header: "Sequence", isTextCode: true },
        { header: "Notes" },
        { header: "Purchase Cost (IDR)", numFmt: "#,##0" },
      ],
      rows: [
        ["DB/NB/261207/007", "0007", "=HYPERLINK(\"http://bad.test\")", 21500000],
      ],
    });

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(Buffer.from(bytes) as never);

    const sheet = workbook.getWorksheet("IT Assets   Export");
    expect(sheet).toBeDefined();
    expect(sheet?.views?.[0]).toMatchObject({ state: "frozen", ySplit: 1 });

    const dataRow = sheet!.getRow(2);
    expect(dataRow.getCell(1).value).toBe("DB/NB/261207/007");
    expect(dataRow.getCell(1).numFmt).toBe("@");
    expect(dataRow.getCell(2).value).toBe("0007");
    expect(dataRow.getCell(2).numFmt).toBe("@");
    expect(dataRow.getCell(3).value).toBe("'=HYPERLINK(\"http://bad.test\")");
    expect(dataRow.getCell(4).value).toBe(21500000);
    expect(dataRow.getCell(4).numFmt).toBe("#,##0");
  });
});
