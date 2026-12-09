import type { Point, Stroke } from "./journal";

export type InkFeel = "direct" | "balanced" | "steady";
export type PaperRect = { left: number; top: number; width: number };
type Sample = { clientX: number; clientY: number; pressure: number; pointerType: string };
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));

// Coordinates stay on the original 1200 × 700 scale. No saved marks are moved.
export function samplePoint(sample: Sample, rect: PaperRect, previous?: Point, terminal = false): Point {
  const p = sample.pointerType === "pen"
    ? terminal ? previous?.p ?? 0.35
      : sample.pressure > 0 ? clamp(sample.pressure, 0.05, 1) : previous?.p ?? 0.35
    : 0.5;
  return {
    x: clamp((sample.clientX - rect.left) / rect.width, 0, 1),
    y: clamp((sample.clientY - rect.top) / (rect.width * 700 / 1200), 0, 1600 / 700),
    p,
  };
}

// A small, bounded filter reduces hand tremor without a long trailing line.
// Fast movement and the final pen-up point stay at the actual sample location.
export function smoothPoint(raw: Point, previous: Point | undefined, width: number, feel: InkFeel, terminal = false): Point {
  if (!previous || terminal || feel === "direct") return raw;
  const dx = (raw.x - previous.x) * width;
  const dy = (raw.y - previous.y) * width * 700 / 1200;
  const distance = Math.hypot(dx, dy);
  const alpha = feel === "steady"
    ? 0.35 + 0.65 * Math.min(distance / 10, 1)
    : 0.65 + 0.35 * Math.min(distance / 5, 1);
  const maxLag = feel === "steady" ? 2.5 : 1.25;
  const weight = distance ? Math.max(alpha, 1 - maxLag / distance) : 1;
  return {
    x: previous.x + (raw.x - previous.x) * weight,
    y: previous.y + (raw.y - previous.y) * weight,
    p: previous.p + (raw.p - previous.p) * 0.3,
  };
}

// from is the count of points already painted, so live work is proportional
// only to new samples, regardless of how long the current stroke becomes.
export function drawInk(ctx: CanvasRenderingContext2D, stroke: Stroke, width: number, from = 0): number {
  const scale = width / 1200;
  const points = stroke.points;
  if (!points.length) return 0;
  ctx.globalCompositeOperation = stroke.erase ? "destination-out" : "source-over";
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (from === 0) {
    const p = points[0];
    ctx.beginPath();
    ctx.arc(p.x * width, p.y * 700 * scale, ((stroke.erase ? 26 : stroke.size) * (0.4 + p.p) * scale) / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  let segments = 0;
  for (let i = Math.max(1, from); i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    ctx.lineWidth = (stroke.erase ? 26 : stroke.size) * (0.4 + (a.p + b.p) / 2) * scale;
    ctx.beginPath();
    ctx.moveTo(a.x * width, a.y * 700 * scale);
    ctx.lineTo(b.x * width, b.y * 700 * scale);
    ctx.stroke();
    segments++;
  }
  return segments;
}

export function inputSamples(event: PointerEvent): PointerEvent[] {
  // Some browsers omit this API or return an empty list. Process one source,
  // never both the coalesced samples and their parent event.
  const samples = event.getCoalescedEvents?.();
  return samples?.length ? samples : [event];
}
