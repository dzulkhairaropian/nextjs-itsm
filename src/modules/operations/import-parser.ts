export type ImportKind = "assets" | "consumables";

export interface ParsedImportRow {
  rowNumber: number;
  entityCode: "DB" | "ABC" | "DEF";
  valid: boolean;
  error?: string;
  assetPayload?: {
    entityCode: "DB" | "ABC" | "DEF";
    productCode: string;
    productName: string;
    category: "Notebook" | "Desktop" | "Monitor" | "Printer";
    brand: string;
    serialNumber: string;
    departmentCode: string;
    locationName: string;
    purchaseDate: string;
    purchaseCostIdr: number;
    notes: string | null;
  };
  consumablePayload?: {
    entityCode: "DB" | "ABC" | "DEF";
    sku?: string;
    itemCode: string;
    name: string;
    category:
      | "Peripherals"
      | "Cables & Adapters"
      | "Printing & Toner"
      | "Storage & Media"
      | "Networking";
    manufacturer: string;
    locationName: string;
    unit: "pcs" | "box" | "pack" | "rim" | "roll";
    qtyAvailable: number;
    minAmt: number;
    unitCostIdr: number;
  };
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeEntity(raw: string | undefined): "DB" | "ABC" | "DEF" {
  const upper = (raw ?? "DB").trim().toUpperCase();
  if (upper === "ABC") return "ABC";
  if (upper === "DEF") return "DEF";
  return "DB";
}

function normalizeAssetCategory(
  raw: string | undefined,
): "Notebook" | "Desktop" | "Monitor" | "Printer" {
  const v = (raw ?? "Notebook").trim().toLowerCase();
  if (v.includes("desk") || v === "pc") return "Desktop";
  if (v.includes("mon")) return "Monitor";
  if (v.includes("print")) return "Printer";
  return "Notebook";
}

function normalizeConsumableCategory(
  raw: string | undefined,
):
  | "Peripherals"
  | "Cables & Adapters"
  | "Printing & Toner"
  | "Storage & Media"
  | "Networking" {
  const v = (raw ?? "Peripherals").trim().toLowerCase();
  if (v.includes("cable") || v.includes("adapter")) return "Cables & Adapters";
  if (v.includes("toner") || v.includes("print")) return "Printing & Toner";
  if (v.includes("stor") || v.includes("media")) return "Storage & Media";
  if (v.includes("net")) return "Networking";
  return "Peripherals";
}

export function parseCsvImportText(
  csvText: string,
  kind: ImportKind,
): ParsedImportRow[] {
  const lines = csvText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];

  const headers = splitCsvLine(lines[0]).map((h) =>
    h.toLowerCase().replace(/[^a-z0-9]/g, ""),
  );

  const getCol = (cols: string[], ...candidates: string[]) => {
    for (const c of candidates) {
      const idx = headers.indexOf(c);
      if (idx !== -1) return (cols[idx] ?? "").trim();
    }
    return "";
  };

  return lines.slice(1).map((line, idx) => {
    const cols = splitCsvLine(line);
    const entityCode = normalizeEntity(getCol(cols, "entitycode", "entity"));

    if (kind === "assets") {
      const serial = getCol(cols, "serialnumber", "serial", "sn");
      const productName = getCol(cols, "productname", "model", "name");
      const productCode = getCol(cols, "productcode", "code") || "NB";
      const brand = getCol(cols, "brand", "manufacturer") || "Lenovo";
      const category = normalizeAssetCategory(getCol(cols, "category"));
      const departmentCode = getCol(cols, "departmentcode", "dept") || "IT";
      const locationName =
        getCol(cols, "locationname", "location") || "IT Storage Room A";
      const purchaseDate =
        getCol(cols, "purchasedate", "date") ||
        new Date().toISOString().slice(0, 10);
      const purchaseCostIdr = Math.max(
        0,
        Number(getCol(cols, "purchasecostidr", "purchasecost", "cost")) || 0,
      );

      if (!serial || !productName) {
        return {
          rowNumber: idx + 2,
          entityCode,
          valid: false,
          error: "Missing serialNumber or productName",
        };
      }

      return {
        rowNumber: idx + 2,
        entityCode,
        valid: true,
        assetPayload: {
          entityCode,
          productCode: productCode.toUpperCase(),
          productName,
          category,
          brand,
          serialNumber: serial,
          departmentCode: departmentCode.toUpperCase(),
          locationName,
          purchaseDate,
          purchaseCostIdr,
          notes: getCol(cols, "notes") || "Imported via Bulk CSV Import",
        },
      };
    }

    const name = getCol(cols, "name", "itemname");
    const itemCode = getCol(cols, "itemcode", "code", "sku");
    const qtyAvailable = Math.max(
      0,
      Math.round(Number(getCol(cols, "qtyavailable", "qty", "quantity")) || 0),
    );
    const minAmt = Math.max(
      0,
      Math.round(Number(getCol(cols, "minamt", "minalert", "min")) || 5),
    );
    const unitCostIdr = Math.max(
      0,
      Number(getCol(cols, "unitcostidr", "cost")) || 0,
    );
    const rawUnit = getCol(cols, "unit").toLowerCase();
    const unit: "pcs" | "box" | "pack" | "rim" | "roll" =
      rawUnit === "rim" ||
      rawUnit === "pack" ||
      rawUnit === "roll" ||
      rawUnit === "box"
        ? rawUnit
        : "pcs";

    if (!name || !itemCode) {
      return {
        rowNumber: idx + 2,
        entityCode,
        valid: false,
        error: "Missing itemCode or name",
      };
    }

    return {
      rowNumber: idx + 2,
      entityCode,
      valid: true,
      consumablePayload: {
        entityCode,
        sku: getCol(cols, "sku") || undefined,
        itemCode,
        name,
        category: normalizeConsumableCategory(getCol(cols, "category")),
        manufacturer: getCol(cols, "manufacturer", "brand") || "Logitech",
        locationName:
          getCol(cols, "locationname", "location") || "IT Storage Room A",
        unit,
        qtyAvailable,
        minAmt,
        unitCostIdr,
      },
    };
  });
}
