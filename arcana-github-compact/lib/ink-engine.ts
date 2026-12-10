import type { Point, Stroke } from "./journal";

export type PaperRect = { left: number; top: number; width: number };
type Sample = { clientX: number; clientY: number; pressure: number; pointerType: string };
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));

// Coordinates stay on the original 1200 × 700 scale. No saved marks are moved.
export function samplePoint(sample: Sample, rect: PaperRect, previous?: Point, terminal = false): Point {
  const p = sample.pointerType === "pen"
    ? terminal ? previous?.p ?? 0.35
      : sample.pressure > 0 ? clamp(sample.pressure, 0, 1) : previous?.p ?? 0.35
    : 0.5;
  return {
    x: clamp((sample.clientX - rect.left) / rect.width, 0, 1),
    y: clamp((sample.clientY - rect.top) / (rect.width * 700 / 1200), 0, 1600 / 700),
    p,
  };
}

// Preserve every distinct measured point. Split a long physical stroke into
// overlapping storage chunks rather than silently dropping the rest of it.
export function appendDirectPoint(stroke: Stroke, point: Point): {stroke:Stroke;completed:Stroke|null} {
  const last=stroke.points[stroke.points.length-1];
  if(last && last.x===point.x && last.y===point.y && last.p===point.p) return {stroke,completed:null};
  if(stroke.points.length>=12000) {
    return {completed:stroke,stroke:{...stroke,points:[last,point]}};
  }
  stroke.points.push(point);
  return {stroke,completed:null};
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
  try {
    const samples = event.getCoalescedEvents?.();
    return samples?.length ? samples : [event];
  } catch {return [event];}
}

// Window capture is a fallback when the browser releases element capture or
// the tip leaves the paper. Losing capture alone is not a pen-up event.
export function listenForInk(target:EventTarget, callbacks:{
  isActive:(id:number)=>boolean;
  isWriting:()=>boolean;
  move:(event:PointerEvent)=>void;
  end:(event:PointerEvent,terminal:boolean)=>void;
  interrupt:()=>void;
}) {
  const move=(event:Event)=>{
    const e=event as PointerEvent;
    if(!callbacks.isActive(e.pointerId)) return;
    if(e.buttons===0 && e.pressure===0 && e.pointerType!=='touch') {callbacks.end(e,false);return;}
    if(e.cancelable) e.preventDefault();
    callbacks.move(e);
  };
  const up=(event:Event)=>{const e=event as PointerEvent;if(callbacks.isActive(e.pointerId)) callbacks.end(e,true);};
  const cancel=(event:Event)=>{const e=event as PointerEvent;if(callbacks.isActive(e.pointerId)) callbacks.end(e,false);};
  const touch=(e:Event)=>{if(callbacks.isWriting() && e.cancelable) e.preventDefault();};
  const selection=(e:Event)=>{if(callbacks.isWriting() && e.cancelable) e.preventDefault();};
  const blur=()=>callbacks.interrupt();
  const capture={capture:true,passive:false};
  target.addEventListener('pointermove',move,capture);
  target.addEventListener('pointerup',up,capture);
  target.addEventListener('pointercancel',cancel,capture);
  target.addEventListener('touchmove',touch,capture);
  target.addEventListener('selectstart',selection,capture);
  target.addEventListener('blur',blur);
  return ()=>{
    target.removeEventListener('pointermove',move,capture);
    target.removeEventListener('pointerup',up,capture);
    target.removeEventListener('pointercancel',cancel,capture);
    target.removeEventListener('touchmove',touch,capture);
    target.removeEventListener('selectstart',selection,capture);
    target.removeEventListener('blur',blur);
  };
}
