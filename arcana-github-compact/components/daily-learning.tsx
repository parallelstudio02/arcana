"use client";
import { useEffect, useState } from "react";
import { Check, BookOpen, LoaderCircle } from "lucide-react";
import { learningCards, learningSuits, suitLessons, type LearningRecord } from "@/lib/learning";
import { localDate } from "@/lib/journal";

export default function DailyLearning({onOpenCard, expanded = false}: {onOpenCard: (id:string)=>void|Promise<void>; expanded?:boolean}) {
  const [records,setRecords] = useState<LearningRecord[]>([]);
  const [focus,setFocus] = useState<string | null>(null);
  const [loading,setLoading] = useState(true);
  const [saving,setSaving] = useState(false);
  const [error,setError] = useState("");
  const [showList,setShowList] = useState(expanded);
  const [side,setSide] = useState(false);
  const [opening,setOpening] = useState(false);
  async function openNotes() {setOpening(true);try {await onOpenCard(card.id);} finally {setOpening(false);}}
  async function refresh() {
    try {
      const res=await fetch('/api/learning');
      const data=await res.json() as {error?:string;learned:LearningRecord[]};
      if(!res.ok) throw new Error(data.error || 'Could not open your learning checklist.');
      setRecords(data.learned);
      setError('');
    } catch(e) {setError((e as Error).message);} finally {setLoading(false);}
  }
  useEffect(()=>{void refresh(); const update=()=>void refresh(); window.addEventListener('focus',update); return ()=>window.removeEventListener('focus',update);},[]);
  const learned=new Map(records.map(r=>[r.cardId,r.learnedOn]));
  const next=learningCards.find(c=>!learned.has(c.id));
  const card=learningCards.find(c=>c.id===focus) || next || learningCards[0];
  const day=learningCards.indexOf(card)+1;
  const todayCount=records.filter(r=>r.learnedOn===localDate()).length;
  async function mark(id:string,value:boolean) {
    if(saving || loading) return;
    setSaving(true); setError('');
    const date=localDate();
    try {
      const res=await fetch(`/api/learning/${id}`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({learned:value,learnedOn:date})});
      const data=await res.json() as {error?:string};
      if(!res.ok) throw new Error(data.error || 'Could not save your learning progress.');
      setRecords(old=>value ? [...old.filter(r=>r.cardId!==id),{cardId:id,learnedOn:learned.get(id)||date}] : old.filter(r=>r.cardId!==id));
      setFocus(id);
    } catch(e) {setError((e as Error).message);} finally {setSaving(false);}
  }
  return <section className="daily-learning" aria-label="Daily card learning">
    <div className="learning-heading"><div><p className="eyebrow">ONE CARD AT A TIME</p><h1>Your daily learning</h1></div><span>{records.length} of 78 learned</span></div>
    <progress max={78} value={records.length} aria-label="Cards learned" />
    <p className="learning-order">Coins · Cups · Swords · Wands · Major Arcana</p>
    {error && <div className="notice error" role="alert">{error}<button className="text-button" onClick={()=>void refresh()}>Retry</button></div>}
    {loading ? <p className="loading-note"><LoaderCircle className="spin" size={18}/> Opening your checklist…</p> : <>
      <p className="learning-accountability" role="status">{todayCount ? `You’ve learned ${todayCount} ${todayCount===1?'card':'cards'} today. Your progress is saved.` : 'A few minutes is enough. Read one card, then check it off when you feel ready.'}</p>
      <article className="daily-lesson">
        <div className="learning-heading"><div><p className="eyebrow">DAY {day} · {card.suit.toUpperCase()}</p><h3>{card.name}</h3></div>{learned.has(card.id) && <span className="pill"><Check size={15}/> Learned</span>}</div>
        <p className="suit-lesson">{suitLessons[card.suit]}</p>
        <div className="orientation" role="group" aria-label="Lesson orientation"><button aria-pressed={!side} className={!side?'selected':''} onClick={()=>setSide(false)}>Upright</button><button aria-pressed={side} className={side?'selected':''} onClick={()=>setSide(true)}>Reversed</button></div>
        <p className="card-meaning">{side?card.reversed:card.upright}</p>
        <p className="lesson-practice"><strong>Try this:</strong> Look at your physical card. Find one detail that connects to today’s meaning, and describe it in your own words.</p>
        <div className="lesson-actions"><label className="learned-checkbox"><input type="checkbox" checked={learned.has(card.id)} disabled={saving} onChange={e=>void mark(card.id,e.target.checked)}/>{saving?'Saving…':'I’ve learned this card'}</label><button className="text-button" disabled={opening} onClick={()=>void openNotes()}><BookOpen size={17}/> {opening?'Opening reading…':'My notes & photo'}</button></div>
        {learned.has(card.id) && next && <button className="secondary" onClick={()=>{setFocus(next.id);setSide(false);}}>Next card: {next.name}</button>}
        {!next && <p className="learning-complete">All 78 cards checked off. You can revisit any card below.</p>}
      </article>
      <button className="text-button" aria-expanded={showList} onClick={()=>setShowList(!showList)}>{showList?'Hide learning checklist':'View my learning checklist'}</button>
      {showList && <div className="learning-checklist">{learningSuits.map(suit=><details key={suit} open={suit===card.suit}><summary>{suit}<span>{learningCards.filter(c=>c.suit===suit && learned.has(c.id)).length} / {learningCards.filter(c=>c.suit===suit).length}</span></summary><ul>{learningCards.filter(c=>c.suit===suit).map(c=><li key={c.id}><input type="checkbox" aria-label={`Learned ${c.name}`} checked={learned.has(c.id)} disabled={saving} onChange={e=>void mark(c.id,e.target.checked)}/><button className={card.id===c.id?'selected':''} onClick={()=>{setFocus(c.id);setSide(false);}}><span>Day {learningCards.indexOf(c)+1}</span>{c.name}</button>{learned.has(c.id) && <small>Learned {learned.get(c.id)}</small>}</li>)}</ul></details>)}</div>}
    </>}
  </section>;
}
