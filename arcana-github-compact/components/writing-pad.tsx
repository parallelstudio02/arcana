"use client";
import { useEffect, useRef, useState } from "react";
import {
  Undo2,
  Redo2,
  Eraser,
  PenLine,
  Hand,
  Maximize2,
  X,
  Cloud,
  LoaderCircle,
} from "lucide-react";
import type { Point, Stroke } from "@/lib/journal";
const colors: Stroke["color"][] = ["#2563eb", "#161616", "#dc2626", "#15803d"];
const colorNames = ["Blue", "Black", "Red", "Green"];
const PAGE_HEIGHT = 1600;
// Keep the original 1200×700 coordinate scale so old handwriting retains its
// proportions. The taller page simply permits y values beyond the old edge.
const LEGACY_HEIGHT = 700;
type Props = {
  strokes: Stroke[];
  onChange: (strokes: Stroke[]) => void;
  onSave?: () => void | Promise<void>;
  canSave?: boolean;
  saving?: boolean;
  dirty?: boolean;
  feedback?: string;
  feedbackError?: boolean;
  saveLabel?: string;
  storageLabel?: string;
  label?: string;
  compact?: boolean;
};
export default function WritingPad({
  strokes,
  onChange,
  onSave,
  canSave = true,
  saving = false,
  dirty = false,
  feedback = "",
  feedbackError = false,
  saveLabel = "Save",
  storageLabel = "Saved",
  label = "Handwriting & sketches",
  compact = false,
}: Props) {
  const canvas = useRef<HTMLCanvasElement>(null),
    dialog = useRef<HTMLDialogElement>(null),
    launch = useRef<HTMLButtonElement>(null),
    scroller = useRef<HTMLDivElement>(null),
    scrollFraction = useRef(0),
    wasExpanded = useRef(false),
    active = useRef<Stroke | null>(null),
    pointer = useRef<number | null>(null),
    frame = useRef<number | null>(null);
  const fingerScroll = useRef<{id:number;y:number;scroll:number} | null>(null);
  const inkCache = useRef<{canvas:HTMLCanvasElement; strokes:Stroke[]; w:number; h:number} | null>(null);
  const latest = useRef(strokes);
  latest.current = strokes;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [color, setColor] = useState<Stroke["color"]>(colors[0]),
    [size, setSize] = useState(5),
    [erase, setErase] = useState(false),
    [finger, setFinger] = useState(false),
    [move, setMove] = useState(false),
    [expanded, setExpanded] = useState(false),
    [redo, setRedo] = useState<Stroke[]>([]),
    [paper, setPaper] = useState("ruled"),
    [drawing, setDrawing] = useState(false);
  function paint() {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const box = el.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2),
      w = Math.round(box.width * ratio),
      h = Math.round(box.height * ratio);
    if (el.width !== w || el.height !== h) {
      el.width = w;
      el.height = h;
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, box.width, box.height);
    const scale = box.width / 1200;
    el.parentElement?.style.setProperty("--rule-spacing", `${40 * scale}px`);
    function render(target: CanvasRenderingContext2D, strokesToRender:Stroke[]) {
    for (const s of strokesToRender) {
      const ctx=target;
      ctx.globalCompositeOperation = s.erase
        ? "destination-out"
        : "source-over";
      ctx.strokeStyle = s.color;
      ctx.fillStyle = s.color;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      if (s.points.length === 1) {
        const p = s.points[0];
        ctx.beginPath();
        ctx.arc(
          p.x * box.width,
          p.y * LEGACY_HEIGHT * scale,
          ((s.erase ? 26 : s.size) * (0.4 + p.p) * scale) / 2,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }
      for (let i = 1; i < s.points.length; i++) {
        const a = s.points[i - 1],
          b = s.points[i];
        ctx.lineWidth =
          (s.erase ? 26 : s.size) * (0.4 + (a.p + b.p) / 2) * scale;
        ctx.beginPath();
        ctx.moveTo(a.x * box.width, a.y * LEGACY_HEIGHT * scale);
        ctx.lineTo(b.x * box.width, b.y * LEGACY_HEIGHT * scale);
        ctx.stroke();
      }
    }
    }
    let cached=inkCache.current;
    if(!cached || cached.strokes!==latest.current || cached.w!==w || cached.h!==h) {
      const backing=cached?.canvas || document.createElement('canvas');
      backing.width=w; backing.height=h;
      const backingContext=backing.getContext('2d')!;
      backingContext.setTransform(ratio,0,0,ratio,0,0);
      render(backingContext,latest.current);
      cached={canvas:backing,strokes:latest.current,w,h};
      inkCache.current=cached;
    }
    ctx.globalCompositeOperation='source-over';
    ctx.drawImage(cached.canvas,0,0,box.width,box.height);
    if(active.current) render(ctx,[active.current]);
  }
  function schedulePaint() {
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      paint();
    });
  }
  useEffect(() => {
    paint();
    const observer = new ResizeObserver(schedulePaint);
    if (canvas.current) observer.observe(canvas.current);
    return () => {
      observer.disconnect();
      if (frame.current !== null) {
        cancelAnimationFrame(frame.current);
        frame.current = null;
      }
    };
  }, [strokes, expanded]);
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (expanded) {
      wasExpanded.current = true;
      el.showModal();
      const old = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      const position = scrollFraction.current;
      const reposition = requestAnimationFrame(() => {
        if (scroller.current)
          scroller.current.scrollTop = position * scroller.current.scrollHeight;
      });
      return () => {
        cancelAnimationFrame(reposition);
        document.body.style.overflow = old;
      };
    }
    if (el.open) el.close();
    if (wasExpanded.current) {
      wasExpanded.current = false;
      const position = scrollFraction.current;
      requestAnimationFrame(() => {
        if (scroller.current)
          scroller.current.scrollTop = position * scroller.current.scrollHeight;
        launch.current?.focus({ preventScroll: true });
      });
    }
  }, [expanded]);
  function point(
    e: PointerEvent | React.PointerEvent<HTMLCanvasElement>,
  ): Point {
    const r = canvas.current!.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
      y: Math.max(
        0,
        Math.min(
          PAGE_HEIGHT / LEGACY_HEIGHT,
          (e.clientY - r.top) / ((r.width * LEGACY_HEIGHT) / 1200),
        ),
      ),
      p: e.pointerType === "pen" ? e.pressure || 0.35 : 0.5,
    };
  }
  function commit(next: Stroke[]) {
    latest.current = next;
    onChangeRef.current(next);
    schedulePaint();
  }
  function finish() {
    if (!active.current) return;
    const stroke = active.current;
    active.current = null;
    pointer.current = null;
    setDrawing(false);
    if (stroke.points.length) {
      commit([...latest.current, stroke]);
      setRedo([]);
    }
  }
  function close() {
    finish();
    setExpanded(false);
  }
  const editor = (
    <div className={`ink-pad writing-pad ${compact ? "compact-pad" : ""} ${expanded ? "is-expanded" : ""}`}>
      <div className="writing-titlebar">
        <div>
          <strong>{label}</strong>
          <span>{dirty ? "Unsaved changes" : storageLabel}</span>
        </div>
        <div className="writing-title-actions">
          {onSave && (
            <button
              type="button"
              className="primary pad-save"
              onClick={() => void onSave()}
              disabled={!canSave || saving || !dirty}
            >
              {saving ? (
                <LoaderCircle className="spin" size={17} />
              ) : (
                <Cloud size={17} />
              )}{" "}
              {saving ? "Saving…" : saveLabel}
            </button>
          )}
          {expanded ? (
            <button
              type="button"
              className="secondary"
              autoFocus
              onClick={close}
            >
              <X size={19} />
              Done
            </button>
          ) : (
            <button
              type="button"
              className="secondary"
              ref={launch}
              onClick={() => setExpanded(true)}
            >
              <Maximize2 size={18} />
              Write full screen
            </button>
          )}
        </div>
      </div>
      <div className="ink-toolbar" aria-label="Drawing tools">
        <div className="tool-group">
          <button
            type="button"
            className={`writing-tool ${!erase && !move ? "active" : ""}`}
            aria-label="Pen"
            aria-pressed={!erase && !move}
            onClick={() => {
              setErase(false);
              setMove(false);
            }}
          >
            <PenLine size={19} />
            <span>Pen</span>
          </button>
          <button
            type="button"
            className={`writing-tool ${erase && !move ? "active" : ""}`}
            aria-label="Eraser"
            aria-pressed={erase && !move}
            onClick={() => {
              setErase(true);
              setMove(false);
            }}
          >
            <Eraser size={19} />
            <span>Eraser</span>
          </button>
          <button
            type="button"
            className={`writing-tool ${move ? "active" : ""}`}
            aria-label="Move page"
            aria-pressed={move}
            onClick={() => {
              finish();
              setMove(!move);
            }}
          >
            <Hand size={19} />
            <span>Move page</span>
          </button>
        </div>
        <div className="tool-group writing-colors">
          {colors.map((c, i) => (
            <button
              type="button"
              className={`color-target ${color === c ? "selected" : ""}`}
              aria-label={`${colorNames[i]} ink`}
              aria-pressed={color === c}
              key={c}
              onClick={() => {
                setColor(c);
                setErase(false);
                setMove(false);
              }}
            >
              <span style={{ background: c }} />
              <small>{colorNames[i]}</small>
            </button>
          ))}
        </div>
        <label className="pen-width">
          Size
          <select
            aria-label="Stroke width"
            value={size}
            onChange={(e) => setSize(Number(e.target.value))}
          >
            <option value={3}>Fine</option>
            <option value={5}>Medium</option>
            <option value={8}>Bold</option>
          </select>
        </label>
        <div className="tool-group history-tools">
          <button
            className="tool"
            type="button"
            title="Undo"
            aria-label="Undo stroke"
            disabled={!strokes.length}
            onClick={() => {
              setRedo([...redo, strokes[strokes.length - 1]]);
              commit(strokes.slice(0, -1));
            }}
          >
            <Undo2 size={20} />
          </button>
          <button
            className="tool"
            type="button"
            title="Redo"
            aria-label="Redo stroke"
            disabled={!redo.length}
            onClick={() => {
              commit([...strokes, redo[redo.length - 1]]);
              setRedo(redo.slice(0, -1));
            }}
          >
            <Redo2 size={20} />
          </button>
        </div>
        <label className="paper-style-label">
          Paper
          <select
            aria-label="Paper style"
            value={paper}
            onChange={(e) => setPaper(e.target.value)}
          >
            <option value="ruled">Lines</option>
            <option value="dotted">Dots</option>
            <option value="blank">Blank</option>
          </select>
        </label>
        <button
          type="button"
          className={`finger-button ${finger ? "active" : ""}`}
          aria-pressed={finger}
          onClick={() => setFinger(!finger)}
        >
          {finger ? "Finger drawing: on" : "Finger drawing: off"}
        </button>
      </div>
      {feedback && (
        <p
          className={`writing-feedback ${feedbackError ? "error" : ""}`}
          role={feedbackError ? "alert" : "status"}
        >
          {feedback}
        </p>
      )}
      <div
        className={`writing-scroll ${move ? "move-mode" : ""}`}
        ref={scroller}
        onScroll={(event) => {
          const target = event.currentTarget;
          scrollFraction.current = target.scrollTop / target.scrollHeight;
        }}
      >
        <div className={`paper paper-${paper}`}>
          <canvas
            ref={canvas}
            aria-label={`${label}. Write with Pencil or a mouse; swipe with a finger to scroll.`}
            style={{ touchAction: move ? "pan-y" : "none" }}
            onPointerDown={(e) => {
              if(e.pointerType==='pen') fingerScroll.current=null;
              if(e.pointerType==='touch' && !finger && pointer.current===null && !move) {
                fingerScroll.current={id:e.pointerId,y:e.clientY,scroll:scroller.current?.scrollTop || 0};
                e.currentTarget.setPointerCapture(e.pointerId);
                return;
              }
              if (
                move ||
                pointer.current !== null ||
                (!finger && e.pointerType === "touch") ||
                (e.pointerType === "mouse" && e.button !== 0)
              )
                return;
              e.preventDefault();
              pointer.current = e.pointerId;
              e.currentTarget.setPointerCapture(e.pointerId);
              active.current = {
                color,
                size,
                erase: erase || e.button === 5,
                points: [point(e)],
              };
              setDrawing(true);
              schedulePaint();
            }}
            onPointerMove={(e) => {
              if(fingerScroll.current?.id===e.pointerId && scroller.current) {
                e.preventDefault();
                scroller.current.scrollTop=fingerScroll.current.scroll+fingerScroll.current.y-e.clientY;
                return;
              }
              if (pointer.current !== e.pointerId || !active.current) return;
              e.preventDefault();
              const coalesced = e.nativeEvent.getCoalescedEvents?.();
              for (const event of coalesced?.length
                ? coalesced
                : [e.nativeEvent]) {
                if (active.current.points.length < 12000)
                  active.current.points.push(point(event));
              }
              schedulePaint();
            }}
            onPointerUp={(e)=>{if(fingerScroll.current?.id===e.pointerId) fingerScroll.current=null; else if(pointer.current===e.pointerId) finish();}}
            onPointerCancel={(e)=>{if(fingerScroll.current?.id===e.pointerId) fingerScroll.current=null; else if(pointer.current===e.pointerId) finish();}}
            onLostPointerCapture={(e)=>{if(fingerScroll.current?.id===e.pointerId) fingerScroll.current=null; else if(pointer.current===e.pointerId) finish();}}
          />
          {!strokes.length && !drawing && (
            <span className="paper-hint">
              <PenLine size={28} />
              <span>Write here with Apple Pencil</span>
              <small>Tap Write full screen for more space. Swipe with a finger to scroll.</small>
            </span>
          )}
        </div>
      </div>
      <div className="paper-footer">
        <span>
          {move
            ? "Move mode: swipe to scroll the page. Tap Pen to write."
            : finger
              ? "Write with a finger, Pencil, or mouse."
              : "Pencil writes. A finger scrolls without leaving marks."}
        </span>
        <span>{finger ? "Tap Move page to scroll" : "Choose a color, then write"}</span>
      </div>
    </div>
  );
  return (
    <>
      {!expanded && editor}
      <dialog
        ref={dialog}
        className="ink-dialog"
        aria-label="Full-screen handwriting"
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClose={() => setExpanded(false)}
      >
        {expanded && editor}
      </dialog>
    </>
  );
}
