"use client";
import { useState } from "react";
import { PenLine, Type } from "lucide-react";
import type { Stroke } from "@/lib/journal";
import WritingPad from "./writing-pad";
export default function QuestionInput({text,strokes,onText,onStrokes,onSave,onExport,saving,dirty,feedback,feedbackError,heading="Question or intention",description="Optional. Leave this blank for a daily draw.",inputLabel="Your question",inkLabel="My question",placeholder="What would help me approach today with more care?",maxLength=4000}: {
  text:string;strokes:Stroke[];onText:(value:string)=>void;onStrokes:(value:Stroke[])=>void;
  onSave:()=>void; saving:boolean;dirty:boolean;feedback:string;feedbackError:boolean;
  onExport?:()=>void | Promise<void>;
  heading?:string;description?:string;inputLabel?:string;inkLabel?:string;placeholder?:string;maxLength?:number;
}) {
  const [mode,setMode]=useState<'type'|'write'>(strokes.length?'write':'type');
  return <section className="question-input" aria-label={inkLabel}>
    <div className="question-heading"><div><h3>{heading}</h3><p>{description}</p></div><div className="input-mode" role="group" aria-label={`${heading} input method`}><button className={mode==='type'?'selected':''} aria-pressed={mode==='type'} onClick={()=>setMode('type')}><Type size={18}/> Type</button><button className={mode==='write'?'selected':''} aria-pressed={mode==='write'} onClick={()=>setMode('write')}><PenLine size={18}/> Write</button></div></div>
    {mode==='type' ? <label className="field"><span className="sr-only">{inputLabel}</span><textarea rows={3} maxLength={maxLength} placeholder={placeholder} value={text} onChange={e=>onText(e.target.value)}/>{strokes.some(s=>!s.erase) && <span className="optional">Your handwriting is also saved. Tap Write to see it.</span>}</label> : <><WritingPad strokes={strokes} onChange={onStrokes} onSave={onSave} onExport={onExport} saving={saving} dirty={dirty} saveLabel="Save reading" label={inkLabel} compact feedback={feedback} feedbackError={feedbackError}/>{text && <p className="typed-question-preview"><strong>{inputLabel}:</strong> {text}</p>}</>}
  </section>;
}
