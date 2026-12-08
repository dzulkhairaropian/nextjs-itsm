import { describe, expect, it } from "vitest";

import {
  buildAssetScanUrl,
  buildAssetZpl,
  renderBarcodeSvg,
  toSafeFilename,
} from "@/lib/barcode";

const SAMPLE_ASSET = {
  id: "asset-1",
  entityCode: "DB",
  assetTag: "DB/NB/261207/007",
  deviceName: "DBNBFAT-001",
  productName: "ThinkPad X1 Carbon Gen 12",
  serialNumber: "PF4X9012",
};

describe("barcode utilities (bwip-js & ZPL)", () => {
  it("sanitizes slash-delimited codes for download filenames", () => {
    expect(toSafeFilename("DB/NB/261207/007")).toBe("DB-NB-261207-007");
    expect(toSafeFilename("BAST/DB/HO/2612/0001")).toBe("BAST-DB-HO-2612-0001");
  });

  it("builds tenant-scoped asset scan URLs", () => {
    expect(buildAssetScanUrl("http://localhost:3000/", "DB", "asset-1")).toBe(
      "http://localhost:3000/c/DB/assets/asset-1",
    );
  });

  it("generates Zebra ZPL templates for QR, Code 128, DataMatrix, and Combo", () => {
    expect(buildAssetZpl(SAMPLE_ASSET, "qr")).toContain("^BQN,2,3^FDQA,/c/DB/assets/asset-1");
    expect(buildAssetZpl(SAMPLE_ASSET, "code128")).toContain("^BCN,64,Y,N,N^FDDB/NB/261207/007");
    expect(buildAssetZpl(SAMPLE_ASSET, "datamatrix")).toContain("^BXN,5,200^FDDB/NB/261207/007|PF4X9012");
    const combo = buildAssetZpl(SAMPLE_ASSET, "combo");
    expect(combo).toContain("^BQN,2,3");
    expect(combo).toContain("^BCN,46,N,N,N");
  });

  it("renders valid vector SVG via bwip-js for Code 128, DataMatrix, and QR", () => {
    const code128 = renderBarcodeSvg({
      bcid: "code128",
      text: "DB/NB/261207/007",
    });
    const datamatrix = renderBarcodeSvg({
      bcid: "datamatrix",
      text: "DB/NB/261207/007|PF4X9012",
    });
    const qr = renderBarcodeSvg({
      bcid: "qrcode",
      text: "http://localhost:3000/c/DB/assets/asset-1",
    });

    expect(code128).toContain("<svg");
    expect(datamatrix).toContain("<svg");
    expect(qr).toContain("<svg");
  });
});
