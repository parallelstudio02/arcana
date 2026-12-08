"use client";
import { useState } from "react";
import { PenLine, Type } from "lucide-react";
import type { Stroke } from "@/lib/journal";
import WritingPad from "./writing-pad";
export default function QuestionInput({text,strokes,onText,onStrokes,onSave,saving,dirty,feedback,feedbackError}: {
  text:string;strokes:Stroke[];onText:(value:string)=>void;onStrokes:(value:Stroke[])=>void;
  onSave:()=>void; saving:boolean;dirty:boolean;feedback:string;feedbackError:boolean;
}) {
  const [mode,setMode]=useState<'type'|'write'>(strokes.length?'write':'type');
  return <section className="question-input" aria-label="Question or intention">
    <div className="question-heading"><div><h3>Question or intention</h3><p>Optional. Leave this blank for a daily draw.</p></div><div className="input-mode" role="group" aria-label="Question input method"><button className={mode==='type'?'selected':''} aria-pressed={mode==='type'} onClick={()=>setMode('type')}><Type size={18}/> Type</button><button className={mode==='write'?'selected':''} aria-pressed={mode==='write'} onClick={()=>setMode('write')}><PenLine size={18}/> Write</button></div></div>
    {mode==='type' ? <label className="field"><span className="sr-only">Your question</span><textarea rows={3} maxLength={4000} placeholder="What would help me approach today with more care?" value={text} onChange={e=>onText(e.target.value)}/>{strokes.some(s=>!s.erase) && <span className="optional">Your handwriting is also saved. Tap Write to see it.</span>}</label> : <><WritingPad strokes={strokes} onChange={onStrokes} onSave={onSave} saving={saving} dirty={dirty} saveLabel="Save reading" label="My question" compact feedback={feedback} feedbackError={feedbackError}/>{text && <p className="typed-question-preview"><strong>Typed question:</strong> {text}</p>}</>}
  </section>;
}
