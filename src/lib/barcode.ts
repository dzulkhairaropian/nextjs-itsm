import bwipjs from "bwip-js";

export type BarcodeSymbology = "qr" | "code128" | "datamatrix" | "combo";

export interface BarcodeAssetPayload {
  id: string;
  entityCode: string;
  assetTag: string;
  deviceName: string;
  productName: string;
  serialNumber: string;
}

export function toSafeFilename(code: string): string {
  return code
    .trim()
    .replaceAll("/", "-")
    .replace(/[^A-Za-z0-9._-]/g, "-");
}

export function buildAssetScanUrl(
  origin: string,
  entityCode: string,
  assetId: string,
): string {
  const normalizedOrigin = origin.replace(/\/+$/, "");
  return `${normalizedOrigin}/c/${entityCode}/assets/${assetId}`;
}

export function buildAssetZpl(
  asset: BarcodeAssetPayload,
  symbology: BarcodeSymbology = "qr",
): string {
  const qrPayload = `/c/${asset.entityCode}/assets/${asset.id}`;
  const productShort = asset.productName.slice(0, 24);

  if (symbology === "code128") {
    return [
      "^XA",
      "^PW400^LL240",
      `^FO24,20^A0N,20,20^FD${asset.entityCode} ITAM · ${asset.deviceName}^FS`,
      `^FO24,52^BY2,2,64^BCN,64,Y,N,N^FD${asset.assetTag}^FS`,
      `^FO24,152^A0N,16,16^FD${productShort}^FS`,
      `^FO24,178^A0N,16,16^FDSN: ${asset.serialNumber}^FS`,
      "^XZ",
    ].join("\n");
  }

  if (symbology === "datamatrix") {
    return [
      "^XA",
      "^PW400^LL240",
      `^FO20,24^BXN,5,200^FD${asset.assetTag}|${asset.serialNumber}^FS`,
      `^FO136,24^A0N,22,22^FD${asset.entityCode} ITAM^FS`,
      `^FO136,54^A0N,26,26^FD${asset.assetTag}^FS`,
      `^FO136,90^A0N,18,18^FD${asset.deviceName}^FS`,
      `^FO136,118^A0N,16,16^FD${productShort}^FS`,
      `^FO136,144^A0N,16,16^FDSN: ${asset.serialNumber}^FS`,
      "^XZ",
    ].join("\n");
  }

  if (symbology === "combo") {
    return [
      "^XA",
      "^PW400^LL240",
      `^FO16,16^BQN,2,3^FDQA,${qrPayload}^FS`,
      `^FO132,18^A0N,20,20^FD${asset.entityCode} ITAM^FS`,
      `^FO132,44^A0N,22,22^FD${asset.assetTag}^FS`,
      `^FO132,72^A0N,16,16^FD${asset.deviceName}^FS`,
      `^FO132,96^A0N,15,15^FDSN: ${asset.serialNumber}^FS`,
      `^FO16,142^BY2,2,46^BCN,46,N,N,N^FD${asset.assetTag}^FS`,
      "^XZ",
    ].join("\n");
  }

  return [
    "^XA",
    "^PW400^LL240",
    `^FO16,20^BQN,2,3^FDQA,${qrPayload}^FS`,
    `^FO136,24^A0N,22,22^FD${asset.entityCode} ITAM^FS`,
    `^FO136,54^A0N,26,26^FD${asset.assetTag}^FS`,
    `^FO136,90^A0N,18,18^FD${asset.deviceName}^FS`,
    `^FO136,118^A0N,16,16^FD${productShort}^FS`,
    `^FO136,144^A0N,16,16^FDSN: ${asset.serialNumber}^FS`,
    "^XZ",
  ].join("\n");
}

export type BwipBcid = "code128" | "datamatrix" | "qrcode";

export interface BwipRenderOptions {
  bcid: BwipBcid;
  text: string;
  scale?: number;
  height?: number;
  includetext?: boolean;
}

type BwipRenderParams = Parameters<typeof bwipjs.toSVG>[0];

function buildBwipRenderOptions(options: BwipRenderOptions): BwipRenderParams {
  const renderOpts: BwipRenderParams = {
    bcid: options.bcid,
    text: options.text,
    scale: options.scale ?? (options.bcid === "code128" ? 2 : 3),
    includetext: options.includetext ?? options.bcid === "code128",
    textxalign: "center",
    textsize: 9,
    paddingwidth: 4,
    paddingheight: 4,
    backgroundcolor: "fffefb",
    barcolor: "141413",
  };
  const resolvedHeight =
    options.height ?? (options.bcid === "code128" ? 11 : undefined);
  if (resolvedHeight !== undefined) {
    renderOpts.height = resolvedHeight;
  }
  return renderOpts;
}

/**
 * Renders a 1D/2D barcode to PNG Data URL in the browser via `bwip-js`.
 */
export function renderBarcodePngDataUrl(options: BwipRenderOptions): string {
  if (typeof document === "undefined") {
    throw new Error("renderBarcodePngDataUrl requires a browser DOM canvas.");
  }
  const canvas = document.createElement("canvas");
  bwipjs.toCanvas(canvas, buildBwipRenderOptions(options));
  return canvas.toDataURL("image/png");
}

/**
 * Renders a 1D/2D barcode as crisp vector SVG using `bwip-js` (works in Node & browser).
 */
export function renderBarcodeSvg(options: BwipRenderOptions): string {
  return bwipjs.toSVG(buildBwipRenderOptions(options));
}
