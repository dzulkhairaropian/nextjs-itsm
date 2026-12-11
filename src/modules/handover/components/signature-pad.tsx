"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EraserIcon, PenToolIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { SignatureStroke } from "@/modules/HANDOVER/mock-handover";

const CANVAS_WIDTH = 480;
const CANVAS_HEIGHT = 160;

function drawStrokesToCanvas(
  ctx: CanvasRenderingContext2D,
  strokes: SignatureStroke[],
) {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = "#fffefb";
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Subtle baseline guide
  ctx.strokeStyle = "#e5e1f0";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(20, CANVAS_HEIGHT - 32);
  ctx.lineTo(CANVAS_WIDTH - 20, CANVAS_HEIGHT - 32);
  ctx.stroke();

  ctx.strokeStyle = "#1e1b2e";
  ctx.lineWidth = 2.4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  for (const stroke of strokes) {
    if (stroke.length < 2) continue;
    ctx.beginPath();
    ctx.moveTo(stroke[0].x, stroke[0].y);
    for (let i = 1; i < stroke.length; i += 1) {
      ctx.lineTo(stroke[i].x, stroke[i].y);
    }
    ctx.stroke();
  }
}

/**
 * SEC-04 compliant signature pad: captures pointer coordinates as JSON strokes
 * and exports PNG data URL (never SVG).
 */
export function SignaturePad({
  onChange,
  disabled = false,
}: {
  onChange: (value: { strokes: SignatureStroke[]; pngDataUrl: string | null }) => void;
  disabled?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const strokesRef = useRef<SignatureStroke[]>([]);
  const [strokeCount, setStrokeCount] = useState(0);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawStrokesToCanvas(ctx, strokesRef.current);
  }, []);

  useEffect(() => {
    redraw();
  }, [redraw]);

  function getPoint(event: React.PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    return {
      x: Math.round((event.clientX - rect.left) * scaleX),
      y: Math.round((event.clientY - rect.top) * scaleY),
    };
  }

  function emitChange() {
    const canvas = canvasRef.current;
    const hasValidStroke = strokesRef.current.some((s) => s.length >= 2);
    const pngDataUrl =
      hasValidStroke && canvas ? canvas.toDataURL("image/png") : null;
    onChange({
      strokes: strokesRef.current.map((s) => [...s]),
      pngDataUrl,
    });
  }

  function handlePointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    if (disabled) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drawingRef.current = true;
    const pt = getPoint(event);
    strokesRef.current = [...strokesRef.current, [pt]];
    redraw();
  }

  function handlePointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
    if (disabled || !drawingRef.current) return;
    const pt = getPoint(event);
    const strokes = strokesRef.current;
    const active = strokes[strokes.length - 1];
    if (!active) return;
    active.push(pt);
    redraw();
  }

  function handlePointerUp() {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    setStrokeCount(strokesRef.current.filter((s) => s.length >= 2).length);
    emitChange();
  }

  function handleClear() {
    strokesRef.current = [];
    setStrokeCount(0);
    redraw();
    onChange({ strokes: [], pngDataUrl: null });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="overflow-hidden rounded-xl border border-dashed border-border bg-[#fffefb]">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="h-36 w-full touch-none cursor-crosshair"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        />
      </div>
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <PenToolIcon className="size-3.5" />
          {strokeCount > 0
            ? `${strokeCount} stroke(s) captured (PNG + JSON coordinates)`
            : "Draw signature above using mouse, touch, or stylus"}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled || strokeCount === 0}
          onClick={handleClear}
        >
          <EraserIcon data-icon="inline-start" />
          Clear
        </Button>
      </div>
    </div>
  );
}

export function SignaturePreviewCanvas({
  strokes,
  pngDataUrl,
}: {
  strokes: SignatureStroke[];
  pngDataUrl?: string | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (pngDataUrl) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawStrokesToCanvas(ctx, strokes);
  }, [pngDataUrl, strokes]);

  if (pngDataUrl && pngDataUrl.startsWith("data:image/png;base64,")) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={pngDataUrl}
        alt="Verified recipient signature"
        className="h-28 w-full rounded-lg border border-border bg-[#fffefb] object-contain p-2"
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_WIDTH}
      height={CANVAS_HEIGHT}
      className="h-28 w-full rounded-lg border border-border bg-[#fffefb] object-contain"
    />
  );
}
