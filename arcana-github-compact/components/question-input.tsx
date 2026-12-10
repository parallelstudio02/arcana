"use client";
import { useLayoutEffect, useRef, type TextareaHTMLAttributes } from "react";

// Notes expand on load, edits, and width changes, including in browsers that
// do not support CSS field-sizing. The page owns scrolling, not the text box.
export function AutoTextarea({ className = "", value, onChange, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const input = useRef<HTMLTextAreaElement>(null);
  function fit() {
    const el = input.current;
    if (!el || !el.getBoundingClientRect().width) return;
    el.style.height = "auto";
    const style = getComputedStyle(el);
    el.style.height = `${el.scrollHeight + parseFloat(style.borderTopWidth || "0") + parseFloat(style.borderBottomWidth || "0")}px`;
  }
  useLayoutEffect(fit, [value]);
  useLayoutEffect(() => {
    const el = input.current;
    if (!el) return;
    let width = -1;
    const observer = new ResizeObserver(entries => {
      const next = entries[0].contentRect.width;
      if (Math.abs(next - width) > .1) { width = next; fit(); }
    });
    observer.observe(el);
    let mounted = true;
    void document.fonts?.ready.then(() => { if (mounted) fit(); });
    return () => { mounted = false; observer.disconnect(); };
  }, []);
  return <textarea {...props} ref={input} className={`auto-textarea ${className}`} value={value} onChange={event => { fit(); onChange?.(event); }} />;
}

export default function QuestionInput({ text, onText, heading = "Question or intention", description = "Optional. Leave this blank for a daily draw.", inputLabel = "Your question", label = "My question", placeholder = "What would help me approach today with more care?", maxLength = 4000 }: {
  text: string; onText: (value: string) => void;
  heading?: string; description?: string; inputLabel?: string; label?: string; placeholder?: string; maxLength?: number;
}) {
  return <section className="question-input" aria-label={label}>
    <div className="question-heading"><div><h3>{heading}</h3><p>{description}</p></div></div>
    <label className="field"><span className="sr-only">{inputLabel}</span><AutoTextarea rows={4} maxLength={maxLength} placeholder={placeholder} value={text} onChange={event => onText(event.target.value)} /></label>
  </section>;
}
