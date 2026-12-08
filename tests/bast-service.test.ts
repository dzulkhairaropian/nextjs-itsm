import { describe, expect, it } from "vitest";
import {
  MAX_BAST_SIGNATURE_PNG_BYTES,
  validateBastSignaturePayload,
} from "@/modules/bast/validation";

describe("BAST signature payload & security validation", () => {
  it("accepts non-empty stroke coordinates without PNG", () => {
    const result = validateBastSignaturePayload({
      strokes: [
        [
          { x: 10, y: 12 },
          { x: 24, y: 30 },
        ],
      ],
      pngDataUrl: null,
    });
    expect(result).toEqual({ ok: true });
  });

  it("rejects empty strokes when pngDataUrl is absent", () => {
    const result = validateBastSignaturePayload({
      strokes: [[{ x: 10, y: 10 }]],
      pngDataUrl: null,
    });
    expect(result.ok).toBe(false);
  });

  it("blocks SVG payloads in signature image data URLs (SEC-04)", () => {
    const svgResult = validateBastSignaturePayload({
      strokes: [],
      pngDataUrl: "data:image/svg+xml;base64,PHN2Zz48c2NyaXB0Lz48L3N2Zz4=",
    });
    expect(svgResult.ok).toBe(false);
    expect(svgResult.error).toContain("SVG");

    const inlineSvgResult = validateBastSignaturePayload({
      strokes: [],
      pngDataUrl: "<svg onload=alert(1)></svg>",
    });
    expect(inlineSvgResult.ok).toBe(false);
  });

  it("rejects non-PNG data URLs and PNGs exceeding 200 KB", () => {
    const jpegResult = validateBastSignaturePayload({
      strokes: [],
      pngDataUrl: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
    });
    expect(jpegResult.ok).toBe(false);

    const oversizedBase64 = "A".repeat(
      Math.ceil((MAX_BAST_SIGNATURE_PNG_BYTES + 1024) * (4 / 3)),
    );
    const oversizedResult = validateBastSignaturePayload({
      strokes: [],
      pngDataUrl: `data:image/png;base64,${oversizedBase64}`,
    });
    expect(oversizedResult.ok).toBe(false);
    expect(oversizedResult.error).toContain("200 KB");
  });

  it("accepts valid PNG signature within 200 KB limit", () => {
    const result = validateBastSignaturePayload({
      strokes: [],
      pngDataUrl: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    });
    expect(result).toEqual({ ok: true });
  });
});
