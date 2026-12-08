export type TabularCellValue = string | number | boolean | null | undefined;

export interface ExportColumnDef {
  header: string;
  width?: number;
  /**
   * Forces Excel Text format (`@`) so leading zeros and slash-delimited
   * asset tags / SKUs / serial numbers are never altered by Excel.
   */
  isTextCode?: boolean;
  /**
   * Optional Excel number format (e.g. `"#,##0"` for IDR currency or integers).
   */
  numFmt?: string;
}

export interface XlsxExportSpec {
  sheetName: string;
  columns: ExportColumnDef[];
  rows: TabularCellValue[][];
}

/**
 * Neutralizes spreadsheet formula injection (OWASP / SEC-07) by prefixing
 * leading `=`, `+`, `-`, `@`, `\t`, or `\r` characters with an apostrophe.
 */
export function neutralizeFormulaCell(raw: TabularCellValue): string {
  if (raw === null || raw === undefined) return "";
  const str = typeof raw === "boolean" ? (raw ? "Yes" : "No") : String(raw);
  return /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
}

function escapeCsvCell(raw: TabularCellValue): string {
  const safe = neutralizeFormulaCell(raw);
  return `"${safe.replaceAll('"', '""')}"`;
}

function triggerBrowserDownload(filename: string, blob: Blob): void {
  if (typeof window === "undefined") return;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadFormulaSafeCsv(
  filename: string,
  headers: string[],
  rows: TabularCellValue[][],
): void {
  if (typeof window === "undefined") return;
  const csvContent = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((r) => r.map(escapeCsvCell).join(",")),
  ].join("\r\n");

  const blob = new Blob([`\uFEFF${csvContent}`], {
    type: "text/csv;charset=utf-8;",
  });
  triggerBrowserDownload(filename, blob);
}

function sanitizeSheetName(raw: string): string {
  const cleaned = raw.replace(/[\\/*?:[\]]/g, " ").trim() || "Export";
  return cleaned.slice(0, 31);
}

/**
 * Builds a styled, formula-safe `.xlsx` workbook buffer using `exceljs`.
 * Code columns marked `isTextCode: true` receive Excel `@` text formatting
 * to preserve leading zeros and prevent auto-date conversion.
 */
export async function buildXlsxBuffer(spec: XlsxExportSpec): Promise<Uint8Array> {
  const excelModule = await import("exceljs");
  const ExcelJS =
    (excelModule as unknown as { default?: typeof excelModule }).default ??
    excelModule;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "ITSM & ITAM Platform";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(sanitizeSheetName(spec.sheetName), {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  const colCount = spec.columns.length;
  sheet.columns = spec.columns.map((col, idx) => {
    let maxLen = col.header.length;
    for (const row of spec.rows) {
      const cellStr = neutralizeFormulaCell(row[idx]);
      if (cellStr.length > maxLen) {
        maxLen = cellStr.length;
      }
    }
    return {
      header: neutralizeFormulaCell(col.header),
      key: `col_${idx}`,
      width: col.width ?? Math.min(Math.max(maxLen + 4, 12), 42),
    };
  });

  const headerRow = sheet.getRow(1);
  headerRow.height = 24;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, size: 10, color: { argb: "FF1E1B4B" } };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFEDE9FE" },
    };
    cell.alignment = { vertical: "middle", horizontal: "left" };
    cell.border = {
      bottom: { style: "thin", color: { argb: "FFC4B5FD" } },
    };
  });

  spec.rows.forEach((rowValues, rowIdx) => {
    const row = sheet.addRow(
      spec.columns.map((col, colIdx) => {
        const raw = rowValues[colIdx];
        if (col.isTextCode) {
          return neutralizeFormulaCell(raw);
        }
        if (typeof raw === "number" && Number.isFinite(raw)) {
          return raw;
        }
        if (typeof raw === "boolean") {
          return raw ? "Yes" : "No";
        }
        return neutralizeFormulaCell(raw);
      }),
    );

    const isEvenRow = rowIdx % 2 === 1;
    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
      const colDef = spec.columns[colNumber - 1];
      if (!colDef) return;

      if (colDef.isTextCode) {
        cell.numFmt = "@";
      } else if (colDef.numFmt) {
        cell.numFmt = colDef.numFmt;
      }

      cell.alignment = {
        vertical: "middle",
        horizontal:
          !colDef.isTextCode && typeof rowValues[colNumber - 1] === "number"
            ? "right"
            : "left",
      };

      if (isEvenRow) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFFAF9F7" },
        };
      }
    });
  });

  if (colCount > 0) {
    sheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: colCount },
    };
  }

  const rawBuffer = await workbook.xlsx.writeBuffer();
  return rawBuffer instanceof Uint8Array
    ? rawBuffer
    : new Uint8Array(rawBuffer as ArrayBuffer);
}

export async function downloadFormulaSafeXlsx(
  filename: string,
  spec: XlsxExportSpec,
): Promise<void> {
  if (typeof window === "undefined") return;
  const bytes = await buildXlsxBuffer(spec);
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy.buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  triggerBrowserDownload(filename, blob);
}
