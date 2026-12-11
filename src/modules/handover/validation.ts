export interface SignatureStrokePoint {
  x: number;
  y: number;
}

export type handoverSignatureStroke = SignatureStrokePoint[];

export const MAX_handover_SIGNATURE_PNG_BYTES = 200 * 1024; // 200 KB cap per SEC-04

/**
 * SEC-04 signature validation: rejects SVG / malformed payloads and enforces
 * JSON stroke arrays or base64 PNG <= 200 KB.
 */
export function validatehandoverSignaturePayload(input: {
  strokes: handoverSignatureStroke[];
  pngDataUrl?: string | null;
}): { ok: boolean; error?: string } {
  const hasStrokes =
    Array.isArray(input.strokes) &&
    input.strokes.some((stroke) => Array.isArray(stroke) && stroke.length >= 2);

  if (!hasStrokes && !input.pngDataUrl) {
    return { ok: false, error: "Please draw a signature before submitting." };
  }

  if (input.pngDataUrl) {
    const trimmed = input.pngDataUrl.trim();
    const lowered = trimmed.toLowerCase();
    if (lowered.includes("image/svg") || lowered.includes("<svg")) {
      return {
        ok: false,
        error:
          "SVG signatures are blocked for security (SEC-04). Use PNG or stroke coordinates.",
      };
    }
    if (!trimmed.startsWith("data:image/png;base64,")) {
      return {
        ok: false,
        error: "Signature image must be a valid PNG data URL.",
      };
    }
    const b64Part = trimmed.slice("data:image/png;base64,".length);
    const approxBytes = Math.ceil((b64Part.length * 3) / 4);
    if (approxBytes > MAX_handover_SIGNATURE_PNG_BYTES) {
      return {
        ok: false,
        error: "Signature PNG exceeds the 200 KB maximum payload size.",
      };
    }
  }

  return { ok: true };
}
