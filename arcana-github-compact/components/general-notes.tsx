"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Cloud, Download, LoaderCircle, PenLine, Plus, RotateCcw, Search, X } from "lucide-react";
import { AutoTextarea } from "./question-input";
import type { GeneralNotes as Note, GeneralSection } from "@/lib/general-notes";

export default function GeneralNotes({onDirtyChange,onBusyChange,localPreview=false}: {onDirtyChange:(value:boolean)=>void;onBusyChange:(value:boolean)=>void;localPreview?:boolean}) {
  const [note,setNote]=useState<Note|null>(null);
  const [active,setActive]=useState("");
  const [editing,setEditing]=useState(false);
  const [dirty,setDirty]=useState(false);
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  const [status,setStatus]=useState("");
  const [query,setQuery]=useState("");
  const [conflict,setConflict]=useState(false);
  const saved=useRef<Note|null>(null);
  const changes=useRef(0);
  const requestId=useRef(0);
  async function load() {
    const id=++requestId.current;
    setLoading(true);setError("");
    try {
      const response=await fetch('/api/general-notes');
      const data=await response.json() as Note & {error?:string};
      if(!response.ok) throw new Error(data.error || 'Could not open your general notes.');
      if(id!==requestId.current) return;
      saved.current=data;setNote(data);setDirty(false);setConflict(false);
      setActive(old=>data.sections.some(s=>s.id===old)?old:data.sections[0].id);
    } catch(e) {if(id===requestId.current) setError((e as Error).message);}
    finally {if(id===requestId.current) setLoading(false);}
  }
  useEffect(()=>{void load();return ()=>{requestId.current++;};},[]);
  useEffect(()=>{onDirtyChange(dirty);},[dirty,onDirtyChange]);
  useEffect(()=>{onBusyChange(saving || loading);},[saving,loading,onBusyChange]);
  useEffect(()=>()=>{onDirtyChange(false);onBusyChange(false);},[onDirtyChange,onBusyChange]);
  useEffect(()=>{
    if(!dirty) return;
    const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue='';};
    window.addEventListener('beforeunload',warn);return ()=>window.removeEventListener('beforeunload',warn);
  },[dirty]);
  function changeGroup(sectionId:string,groupId:string,fn:(pointers:string[])=>string[]) {
    changes.current++;setDirty(true);setStatus('');
    setNote(old=>old?{...old,sections:old.sections.map(s=>s.id!==sectionId?s:{...s,groups:s.groups.map(g=>g.id!==groupId?g:{...g,pointers:fn(g.pointers)})})}:old);
  }
  async function save() {
    if(!note || saving || conflict) return;
    const snapshot=note,count=changes.current;
    setSaving(true);setError('');setStatus('');
    try {
      const response=await fetch('/api/general-notes',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(snapshot)});
      const data=await response.json() as {revision:number;updatedAt:string;error?:string};
      if(response.status===409) setConflict(true);
      if(!response.ok) throw new Error(data.error || 'Could not save your pointers. Your draft is still here.');
      saved.current={...snapshot,revision:data.revision,updatedAt:data.updatedAt};
      setNote(old=>old?{...old,revision:data.revision,updatedAt:data.updatedAt}:old);
      const stillDirty=changes.current!==count;setDirty(stillDirty);
      if(!stillDirty) setEditing(false);
      setStatus(localPreview?'General notes saved on this preview computer.':'General notes saved. Your pointers are ready on your other devices.');
    } catch(e) {setError((e as Error).message);} finally {setSaving(false);}
  }
  function exportNotes() {
    if(!note) return;
    const url=URL.createObjectURL(new Blob([JSON.stringify({format:'arcana-general-notes-v1',...note},null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='arcana-general-notes.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  const selected=note?.sections.find(s=>s.id===active);
  const matches=(section:GeneralSection)=>section.title.toLowerCase().includes(query.toLowerCase()) || section.groups.some(g=>`${g.title} ${g.pointers.join(' ')}`.toLowerCase().includes(query.toLowerCase()));
  const sections=query.trim() && !editing ? note?.sections.filter(matches) || [] : selected?[selected]:[];
  return <section className="general-notes-view">
    <div className="page-heading"><div><p className="eyebrow">MY TAROT REFERENCE</p><h1>General notes</h1><p className="intro">Your reference pointers, ready to make your own.</p></div></div>
    <div className="general-note-actions">
      <span className={dirty?'unsaved':''}>{loading?'Opening notes…':dirty?'Unsaved changes':note?.revision?'Saved notes':'Your starting reference'}</span>
      <button className="secondary" onClick={()=>{setEditing(!editing);setQuery('');}} disabled={!note || saving || loading}><PenLine size={17}/>{editing?'Preview':'Edit pointers'}</button>
      <button className="primary" onClick={()=>void save()} disabled={!note || !dirty || saving || loading || conflict}>{saving?<LoaderCircle className="spin" size={17}/>:<Cloud size={17}/>} {saving?'Saving…':'Save notes'}</button>
    </div>
    {error && <div className="notice error" role="alert"><span>{error}</span>{!note && <button className="text-button" onClick={()=>void load()}>Retry</button>}</div>}
    {status && <p className="note-save-status" role="status"><Check size={17}/>{status}</p>}
    {loading && !note ? <p className="loading-note"><LoaderCircle className="spin" size={18}/> Opening your reference…</p> : note && <>
      <nav className="general-section-nav" aria-label="General note sections">{note.sections.map(section=><button key={section.id} aria-pressed={!query && active===section.id} className={!query && active===section.id?'selected':''} onClick={()=>{setActive(section.id);setQuery('');}}>{section.title}</button>)}</nav>
      {!editing && <label className="search-box"><Search size={19}/><input value={query} onChange={e=>setQuery(e.target.value)} aria-label="Search general notes" placeholder="Search suits, numbers, court cards, or a pointer…"/></label>}
      <fieldset disabled={saving || loading} className="general-note-paper">
        {sections.length===0 && <p className="general-no-results">No matching pointers. Try another word.</p>}
        {sections.map(section=><section key={section.id} className="general-topic-section"><h2>{section.title}</h2>{section.groups.filter(g=>editing || !query || section.title.toLowerCase().includes(query.toLowerCase()) || `${g.title} ${g.pointers.join(' ')}`.toLowerCase().includes(query.toLowerCase())).map(group=><article key={group.id} className="general-topic"><h3>{group.title}</h3>{editing ? <div className="pointer-editor">{group.pointers.map((pointer,i)=><div className="pointer-row" key={i}><span aria-hidden="true">•</span><AutoTextarea rows={2} maxLength={2500} aria-label={`${group.title} pointer ${i+1}`} value={pointer} onChange={e=>changeGroup(section.id,group.id,items=>items.map((p,n)=>n===i?e.target.value:p))}/><button type="button" className="tool" aria-label={`Remove ${group.title} pointer ${i+1}`} onClick={()=>changeGroup(section.id,group.id,items=>items.filter((_,n)=>n!==i))}><X size={19}/></button></div>)}<button className="text-button" disabled={group.pointers.length>=100} onClick={()=>changeGroup(section.id,group.id,items=>[...items,''])} aria-label={`Add pointer to ${group.title}`}><Plus size={17}/> Add pointer</button></div> : <ul>{group.pointers.map((pointer,i)=><li key={i}>{pointer || <span className="subtle">Empty pointer</span>}</li>)}{group.pointers.length===0 && <li className="subtle">No pointers yet. Tap Edit pointers to add one.</li>}</ul>}</article>)}</section>)}
      </fieldset>
      <div className="general-note-footer"><button className="text-button" onClick={exportNotes}><Download size={17}/> Export notes</button><button className="text-button" disabled={saving || loading} onClick={()=>{if(!dirty || window.confirm('Discard unsaved pointers and reload your saved notes?')) {setStatus('');void load();}}}><RotateCcw size={16}/> Reload saved notes</button>{dirty && !conflict && <button className="text-button" disabled={saving} onClick={()=>{if(saved.current) {setNote(saved.current);setDirty(false);setError('');setStatus('Edits discarded. Your saved notes are unchanged.');setEditing(false);}}}>Discard edits</button>}</div>
    </>}
  </section>;
}
