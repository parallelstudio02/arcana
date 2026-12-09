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
import type { Stroke } from "@/lib/journal";
import { drawInk, inputSamples, samplePoint, smoothPoint, type InkFeel } from "@/lib/ink-engine";
const colors: Stroke["color"][] = ["#2563eb", "#161616", "#dc2626", "#15803d"];
const colorNames = ["Blue", "Black", "Red", "Green"];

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
  const rendered = useRef<{element:HTMLCanvasElement; strokes:Stroke[]; w:number; h:number; ratio:number; width:number} | null>(null);
  const paintedPoints = useRef(0);
  const lastPenAt = useRef(-Infinity);
  const latest = useRef(strokes);
  latest.current = strokes;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [color, setColor] = useState<Stroke["color"]>(colors[0]),
    [size, setSize] = useState(5),
    [feel, setFeel] = useState<InkFeel>("balanced"),
    [preferenceReady, setPreferenceReady] = useState(false),
    [erase, setErase] = useState(false),
    [finger, setFinger] = useState(false),
    [move, setMove] = useState(false),
    [expanded, setExpanded] = useState(false),
    [redo, setRedo] = useState<Stroke[]>([]),
    [paper, setPaper] = useState("ruled"),
    [drawing, setDrawing] = useState(false);
  useEffect(() => {
    try {
      const saved=localStorage.getItem("arcana-ink-feel");
      if(saved === "direct" || saved === "balanced" || saved === "steady") setFeel(saved);
    } catch {}
    setPreferenceReady(true);
  },[]);
  useEffect(() => {
    if(preferenceReady) try {localStorage.setItem("arcana-ink-feel",feel);} catch {}
  },[feel,preferenceReady]);
  function paint() {
    const el=canvas.current;
    if(!el) return;
    const box=el.getBoundingClientRect();
    if(!box.width || !box.height) return;
    const ratio=Math.min(window.devicePixelRatio || 1,3,Math.sqrt(12000000/(box.width*box.height)));
    const w=Math.round(box.width*ratio),h=Math.round(box.height*ratio);
    const current=rendered.current;
    if(current?.element===el && current.w===w && current.h===h && current.strokes===latest.current) return;
    const ctx=el.getContext("2d",{desynchronized:true});
    if(!ctx) return;
    if(el.width!==w || el.height!==h) {el.width=w;el.height=h;}
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,box.width,box.height);
    el.parentElement?.style.setProperty("--rule-spacing",`${40*box.width/1200}px`);
    for(const stroke of latest.current) drawInk(ctx,stroke,box.width);
    if(active.current) {
      drawInk(ctx,active.current,box.width);
      paintedPoints.current=active.current.points.length;
    }
    rendered.current={element:el,strokes:latest.current,w,h,ratio,width:box.width};
  }
  function drawPending(width=rendered.current?.width) {
    const el=canvas.current;
    if(!el || !active.current) return;
    if(!rendered.current || rendered.current.element!==el || rendered.current.strokes!==latest.current || (width && Math.abs(rendered.current.width-width)>.1)) paint();
    const current=rendered.current, stroke=active.current;
    if(!current) return;
    const ctx=el.getContext("2d");
    if(!ctx) return;
    ctx.setTransform(current.ratio,0,0,current.ratio,0,0);
    drawInk(ctx,stroke,current.width,paintedPoints.current);
    paintedPoints.current=stroke.points.length;
  }
  function appendSamples(event:PointerEvent, terminal=false) {
    const stroke=active.current, el=canvas.current;
    if(!stroke || !el) return;
    // Read layout once for this entire batch, rather than once per sample.
    const rect=el.getBoundingClientRect();
    if(!rect.width) return;
    for(const sample of terminal ? [event] : inputSamples(event)) {
      const previous=stroke.points[stroke.points.length-1];
      const raw=samplePoint(sample,rect,previous,terminal);
      const next=smoothPoint(raw,previous,rect.width,stroke.erase ? "direct" : feel,terminal);
      if(previous && Math.abs(next.x-previous.x)<1e-7 && Math.abs(next.y-previous.y)<1e-7 && Math.abs(next.p-previous.p)<1e-4) continue;
      if(stroke.points.length<12000) stroke.points.push(next);
    }
    // Paint within the input event. No full-page copy or extra animation frame.
    drawPending(rect.width);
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
  function commit(next: Stroke[], alreadyPainted=false) {
    if(alreadyPainted && rendered.current) rendered.current.strokes=next;
    latest.current=next;
    onChangeRef.current(next);
    if(!alreadyPainted) schedulePaint();
  }
  function finish() {
    if (!active.current) return;
    drawPending();
    const stroke = active.current;
    active.current = null;
    paintedPoints.current = 0;
    pointer.current = null;
    setDrawing(false);
    if (stroke.points.length) {
      commit([...latest.current, stroke], true);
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
        <label className="pen-width ink-feel">
          Smoothing
          <select aria-label="Ink smoothing" value={feel} onChange={e=>{finish();setFeel(e.target.value as InkFeel);}}>
            <option value="direct">Direct</option>
            <option value="balanced">Balanced</option>
            <option value="steady">Steady</option>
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
              if(e.pointerType==='pen') {fingerScroll.current=null;lastPenAt.current=performance.now();}
              if(e.pointerType==='touch' && !finger && pointer.current===null && !move) {
                if(performance.now()-lastPenAt.current<300 || e.width>60 || e.height>60) return;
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
                points: [samplePoint(e.nativeEvent,e.currentTarget.getBoundingClientRect())],
              };
              paintedPoints.current=0;
              setDrawing(true);
              drawPending();
            }}
            onPointerMove={(e) => {
              if(fingerScroll.current?.id===e.pointerId && scroller.current) {
                e.preventDefault();
                scroller.current.scrollTop=fingerScroll.current.scroll+fingerScroll.current.y-e.clientY;
                return;
              }
              if (pointer.current !== e.pointerId || !active.current) return;
              e.preventDefault();
              if(e.pointerType==='pen') lastPenAt.current=performance.now();
              appendSamples(e.nativeEvent);
            }}
            onPointerUp={(e)=>{if(fingerScroll.current?.id===e.pointerId) fingerScroll.current=null; else if(pointer.current===e.pointerId) {appendSamples(e.nativeEvent,true);finish();}}}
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
        <span>{feel === "direct" ? "Direct: follows your tip closely" : feel === "steady" ? "Steady: more smoothing for small shakes" : "Balanced: light smoothing, close to your tip"}</span>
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
