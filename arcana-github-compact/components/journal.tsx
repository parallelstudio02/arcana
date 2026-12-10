"use client";
import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Sun,
  Plus,
  Camera,
  ImagePlus,
  PenLine,
  Sparkles,
  Library,
  Search,
  LockKeyhole,
  Cloud,
  Check,
  Download,
  X,
  ChevronLeft,
  ChevronDown,
  Leaf,
  RotateCcw,
  RotateCw,
  Trash2,
  Menu,
  LoaderCircle,
} from "lucide-react";
import { findCard, tarotCards } from "@/lib/tarot";
import { localDate, spreads, readingPositions, readingLabel, type Reading, type Summary } from "@/lib/journal";
import InkPad from "./writing-pad";
import CardNotebook from "./card-notebook";
import QuestionInput from "./question-input";
import DailyLearning from "./daily-learning";
import CardPhoto from "./card-photo";
import GeneralNotes from "./general-notes";
type View = "home" | "journal" | "learn" | "reading" | "practice" | "general";
type Phase = "draw" | "reflect" | "explore";
async function api<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  let data: unknown;
  try {
    data = await res.json();
  } catch {
    throw new Error(
      "The journal could not connect. Your draft is still here; please try saving again.",
    );
  }
  if (!res.ok)
    throw new Error(
      (data as { error?: string }).error ||
        "Something went wrong. Please try again.",
    );
  return data as T;
}
function download(name: string, data: unknown) {
  const a = document.createElement("a"),
    url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
export default function Journal({
  signedIn,
  username,
  localPreview = false,
}: {
  signedIn: boolean;
  username: string;
  localPreview?: boolean;
}) {
  const [view, setView] = useState<View>("home"),
    [selectedSpread, setSelectedSpread] = useState<Reading["spread"]>("daily"),
    [customCount, setCustomCount] = useState(3),
    [showAccount, setShowAccount] = useState(false),
    [phase, setPhase] = useState<Phase>("draw"),
    [entry, setEntry] = useState<Reading | null>(null),
    [dirty, setDirty] = useState(false),
    [saving, setSaving] = useState(false),
    [loading, setLoading] = useState(false),
    [uploading, setUploading] = useState<number | null>(null),
    [entries, setEntries] = useState<Summary[]>([]),
    [next, setNext] = useState<string | null>(null),
    [message, setMessage] = useState(""),
    [error, setError] = useState(""),
    [query, setQuery] = useState(""),
    [suit, setSuit] = useState("All cards"),
    [studyId, setStudyId] = useState("the-fool"),
    [studyReversed, setStudyReversed] = useState(false),
    [cardNoteDirty, setCardNoteDirty] = useState(false),
    [cardNoteBusy, setCardNoteBusy] = useState(false),
    [generalDirty, setGeneralDirty] = useState(false),
    [generalBusy, setGeneralBusy] = useState(false),
    [menu, setMenu] = useState(false),
    [today, setToday] = useState(""),
    [exporting, setExporting] = useState(false);
  const changes = useRef(0);
  const listRequest = useRef(0);
  const latestEntry = useRef(entry);
  const accountDialog = useRef<HTMLDialogElement>(null);
  latestEntry.current = entry;
  useEffect(() => {
    if (showAccount) accountDialog.current?.showModal();
    else accountDialog.current?.close();
  }, [showAccount]);
  useEffect(() => {
    setToday(localDate());
    if (signedIn) void loadEntries();
  }, [signedIn]);
  useEffect(() => {
    if (!dirty) return;
    const prevent = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", prevent);
    return () => window.removeEventListener("beforeunload", prevent);
  }, [dirty]);
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 4500);
    return () => clearTimeout(t);
  }, [message]);
  useEffect(() => {
    if(view!=="journal" || !signedIn) return;
    const timer=setTimeout(()=>void loadEntries(undefined,query),250);
    return ()=>clearTimeout(timer);
  },[query,view,signedIn]);
  async function loadEntries(cursor?: string, search=query) {
    const request=++listRequest.current;
    setLoading(true);
    try {
      const data = await api<{ readings: Summary[]; next: string | null }>(
        `/api/readings?q=${encodeURIComponent(search)}${cursor ? `&before=${encodeURIComponent(cursor)}` : ""}`,
      );
      if(request!==listRequest.current) return;
      setEntries((old) =>
        cursor ? [...old, ...data.readings] : data.readings,
      );
      setNext(data.next);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      if(request===listRequest.current) setLoading(false);
    }
  }
  function update(patch: Partial<Reading>) {
    changes.current++;
    setEntry((old) => (old ? { ...old, ...patch } : old));
    setDirty(true);
  }
  function changeCard(index: number, patch: Partial<Reading["cards"][number]>) {
    if (!entry) return;
    update({
      cards: entry.cards.map((c, i) => (i === index ? { ...c, ...patch } : c)),
    });
  }
  function rotatePhoto(index:number) {
    if(!entry?.cards[index].photo) return;
    const rotation=((entry.cards[index].rotation || 0)+90)%360 as Reading["cards"][number]["rotation"];
    changeCard(index,{rotation});
  }
  function canReplace() {
    return (
      canLeaveCardNote() && canLeaveGeneralNotes() &&
      !saving &&
      (!dirty ||
        window.confirm(
          "You have an unsaved reading. Discard this draft and continue?",
        ))
    );
  }
  function canLeaveGeneralNotes() {
    return !generalBusy && (!generalDirty || window.confirm("You have unsaved general notes. Discard these edits and continue?"));
  }
  function canLeaveCardNote() {
    return (
      !cardNoteBusy &&
      (!cardNoteDirty ||
        window.confirm(
          "You have unsaved card notes. Discard them and continue?",
        ))
    );
  }
  function start(spread: Reading["spread"], learnedCardId?:string, checked=false) {
    if (!checked && !canReplace()) return;
    setEntry({
      id: crypto.randomUUID(),
      revision: 0,
      title: "",
      date: localDate(),
      spread,
      mood: "",
      question: "",
      questionStrokes: [],
      positions: [],
      impressions: "",
      reflection: "",
      revealed: !!learnedCardId,
      cards: Array.from({ length: spread === "custom" ? customCount : spreads[spread].count }, () => ({
        cardId: learnedCardId || "",
        reversed: false,
        photo: null,
        rotation: 0,
        notes: "",
        strokes: [],
      })),
      strokes: [],
    });
    changes.current++;
    setDirty(true);
    setPhase(learnedCardId ? "explore" : "draw");
    setView("reading");
    setError("");
    setMenu(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function open(id: string, focusCardId?:string, checked=false) {
    if (!checked && !canReplace()) return;
    setLoading(true);
    try {
      const data = await api<Reading>(`/api/readings/${id}`);
      const reveal=!!focusCardId && !data.revealed;
      setEntry(reveal ? {...data,revealed:true} : data);
      setDirty(reveal);
      setPhase(focusCardId || data.revealed ? "explore" : "draw");
      setView("reading");
      setError("");
      if(focusCardId) requestAnimationFrame(()=>document.getElementById(`reading-card-${data.cards.findIndex(c=>c.cardId===focusCardId)}`)?.scrollIntoView({block:"start"}));
      else window.scrollTo(0, 0);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }
  async function save() {
    if (!entry || saving) return;
    if (!signedIn) {
      setError(
        "Sign in with your username and access code to save your journal.",
      );
      return;
    }
    setSaving(true);
    setError("");
    const count = changes.current,
      snapshot = entry;
    try {
      const result = await api<{ revision: number; readingNumber:number }>(
        `/api/readings/${entry.id}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...entry,
            title: entry.title,
          }),
        },
      );
      setEntry((old) =>
        old?.id === snapshot.id ? { ...old, revision: result.revision, readingNumber:result.readingNumber } : old,
      );
      setDirty(changes.current !== count);
      window.dispatchEvent(new Event("arcana:saved"));
      setMessage(
        localPreview
          ? "Reading saved on this preview computer. Use the live app to save across devices."
          : "Reading saved to your private cloud. It’s ready on your other devices.",
      );
      void loadEntries();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }
  async function upload(index: number, file?: File) {
    if (!file || !entry) return;
    const readingId = entry.id;
    setUploading(index);
    setError("");
    try {
      const resized = await resizePhoto(file),
        form = new FormData();
      form.set("photo", resized, "card.jpg");
      const result = await api<{ id: string }>("/api/photos", {
        method: "POST",
        body: form,
      });
      if (latestEntry.current?.id === readingId) {
        changes.current++;
        setEntry((old) =>
          old
            ? {
                ...old,
                cards: old.cards.map((c, i) =>
                  i === index ? { ...c, photo: result.id, rotation:0 } : c,
                ),
              }
            : old,
        );
        setDirty(true);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(null);
    }
  }
  async function exportReading() {
    if (!entry || exporting) return;
    setExporting(true);
    try {
      const photos: Record<string, string> = {};
      for (const c of entry.cards) {
        if (c.photo && !photos[c.photo]) {
          const res = await fetch(`/api/photos/${c.photo}`);
          if (!res.ok)
            throw new Error("A photo could not be exported. Please try again.");
          photos[c.photo] = await dataUrl(await res.blob());
        }
      }
      download(`arcana-have-a-moment-${entry.date}.json`, {
        format: "divine-journal-v1",
        deck: "Tarot of the Divine — Yoshi Yoshitani",
        reading: entry,
        photos,
      });
      setMessage("Reading exported with its photos and handwriting.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setExporting(false);
    }
  }
  async function remove() {
    if (
      !entry ||
      !entry.revision ||
      saving ||
      !window.confirm("Permanently delete this reading from your journal?")
    )
      return;
    setSaving(true);
    try {
      await api(`/api/readings/${entry.id}?revision=${entry.revision}`, {
        method: "DELETE",
      });
      setEntry(null);
      setDirty(false);
      setView("journal");
      setMessage("Reading deleted.");
      void loadEntries();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }
  function navigate(v: View) {
    if(view === "general" && v !== "general" && !canLeaveGeneralNotes()) return;
    if (view === "learn" && v !== "learn" && !canLeaveCardNote()) return;
    setView(v);
    setMenu(false);
    setQuery("");
    setError("");
    if (v === "journal" && signedIn) void loadEntries(undefined, "");
    window.scrollTo(0, 0);
  }
  const complete = !!entry && entry.cards.every((c) => !!c.cardId),
    hasImpression =
      !!entry &&
      (!!entry.impressions.trim() || entry.strokes.some((s) => !s.erase));
  const filtered = entries;
  const groups = Object.entries(filtered.reduce<Record<string,Summary[]>>((all,reading)=>{
    (all[reading.date] ||= []).push(reading); return all;
  },{}));
  async function openLearningReading(cardId:string) {
    if(!canLeaveCardNote()) return;
    if(entry?.cards.some(c=>c.cardId===cardId)) {
      if(!entry.revealed) update({revealed:true});
      setPhase("explore"); setView("reading");setMenu(false);setError("");
      requestAnimationFrame(()=>document.getElementById(`reading-card-${entry.cards.findIndex(c=>c.cardId===cardId)}`)?.scrollIntoView({block:"start"}));
      return;
    }
    setLoading(true);setError("");
    try {
      const match=await api<{readingId:string|null}>(`/api/card-history/${cardId}?latest=1`);
      if(!canReplace()) return;
      if(match.readingId) await open(match.readingId,cardId,true);
      else start("daily",cardId,true);
    } catch(e) {setError((e as Error).message);} finally {setLoading(false);}
  }
  const study = findCard(studyId)!;
  return (
    <div className="app-shell">
      <button
        type="button"
        className="mobile-menu tool"
        aria-label="Toggle navigation"
        onClick={() => setMenu(!menu)}
      >
        <Menu />
      </button>
      {menu && (
        <button
          className="sidebar-scrim"
          aria-label="Close navigation"
          onClick={() => setMenu(false)}
        />
      )}
      <aside className={`sidebar ${menu ? "visible" : ""}`}>
        <button
          className="brand"
          onClick={() => navigate("home")}
          aria-label="Arcana Have a Moment home"
        >
          <span className="brand-icon">
            <BookOpen size={25} />
          </span>
          <span>
            arcana<span className="brand-sub">HAVE A MOMENT?</span>
          </span>
        </button>
        <p className="sidebar-caption">Your tarot journal</p>
        <nav aria-label="Main navigation">
          {(
            [
              { v: "home", name: "Overview", Icon: Sun },
              { v: "journal", name: "Readings", Icon: BookOpen },
              { v: "learn", name: "Card guide", Icon: Library },
              { v: "practice", name: "Daily learning", Icon: Check },
              { v: "general", name: "General notes", Icon: PenLine },
            ] as const
          ).map(({ v, name, Icon }) => (
            <button
              key={v}
              className={`nav-item ${view === v ? "selected" : ""}`}
              onClick={() => navigate(v)}
            >
              <Icon size={20} />
              {name}
              {view === v && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        <button
          className="new-reading"
          onClick={() => start("daily")}
          disabled={saving}
        >
          <Plus size={18} /> New reading
        </button>
        <button className="private-note" onClick={() => setShowAccount(true)}>
          <LockKeyhole size={16} />
          <span>Account & saving</span>
        </button>
        <button
          className="signout"
          onClick={async () => {
            if (
              (dirty || cardNoteDirty || generalDirty) &&
              !window.confirm(
                "You have unsaved changes. Sign out without saving them?",
              )
            )
              return;
            await fetch("/api/auth/logout", { method: "POST" });
            window.location.assign("/");
          }}
        >
          Sign out
        </button>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <span>
            {view === "home"
              ? "Your journal"
              : view === "journal"
                ? "Readings"
                : view === "learn"
                  ? "Card guide"
                  : view === "practice" ? "Daily learning" : view === "general" ? "General notes" : "Reading"}
          </span>
          <button
            className="account-status"
            onClick={() => setShowAccount(true)}
            aria-label="Account and saving information"
          >
            <Cloud size={17} />
            {localPreview
              ? "Local test preview"
              : signedIn
                ? `${username} · Private journal`
                : "Sign in to sync"}
          </button>
        </header>
        <main id="main-content">
          {localPreview && (
            <div className="preview-banner">
              <Cloud size={19} />
              <div>
                <strong>This is your local test preview.</strong>
                <span>
                  Saved readings and card notes stay on this computer. For
                  cross-device saving, use the live app.
                </span>
              </div>
              <a
                href="https://divine-journal-q8m4.recentberet64.chatgpt.site"
                target="_blank"
                rel="noreferrer"
              >
                Open live app
              </a>
            </div>
          )}
          <div className="journal-alerts">
          {error && (
            <div className="notice error" role="alert">
              <span>{error}</span>
              <button
                className="tool"
                aria-label="Dismiss error"
                onClick={() => setError("")}
              >
                <X size={18} />
              </button>
            </div>
          )}
          {message && (
            <div className="notice success" role="status">
              <Check size={18} />
              <span>{message}</span>
            </div>
          )}
          </div>
          {view === "home" && (
            <section className="journal-dashboard">
              <div className="dashboard-heading">
                <div>
                  <p className="dashboard-date">
                    {today ? formatDate(today) : "Today"}
                  </p>
                  <h1>Your tarot journal</h1>
                  <p>Choose a spread, add your cards, and take notes.</p>
                </div>
                <button
                  className="primary"
                  onClick={() => start("daily")}
                  disabled={saving}
                >
                  <Plus size={20} />
                  New daily reading
                </button>
              </div>
              {entry && (
                <button
                  className="resume-banner"
                  onClick={() => {
                    setView("reading");
                    setError("");
                  }}
                >
                  <PenLine size={20} />
                  <span>
                    <strong>
                      {dirty
                        ? "Continue your unsaved reading"
                        : "Reopen your current reading"}
                    </strong>
                    <small>{readingLabel(entry)}</small>
                  </span>
                  <span>Continue</span>
                </button>
              )}
              <section className="spread-picker">
                <div className="dashboard-section-heading">
                  <h2>Start a reading</h2>
                  <span>Choose what you want to explore</span>
                </div>
                <fieldset className="spread-choices">
                  <legend className="sr-only">Choose a spread</legend>
                  {(
                    [
                      {
                        id: "daily",
                        label: "Daily check-in",
                        detail: "1 card",
                      },
                      {
                        id: "three",
                        label: "Mind, body & spirit",
                        detail: "3 cards",
                      },
                      {
                        id: "past", label: "Past, present & future", detail: "3 cards",
                      },
                      { id: "options", label: "Option 1 / option 2", detail: "3 cards" },
                      { id: "connection", label: "My energy / connection / partner", detail: "3 cards" },
                      { id: "custom", label: "My own question", detail: "Choose 1–10 cards" },
                    ] as const
                  ).map((option) => (
                    <label
                      className={selectedSpread === option.id ? "selected" : ""}
                      key={option.id}
                    >
                      <input
                        type="radio"
                        name="spread-choice"
                        value={option.id}
                        checked={selectedSpread === option.id}
                        onChange={() => setSelectedSpread(option.id)}
                      />
                      <strong>{option.label}</strong>
                      <span>{option.detail}</span>
                    </label>
                  ))}
                </fieldset>
                {selectedSpread === "custom" && <label className="custom-count field">How many cards?
                  <select aria-label="Number of cards" value={customCount} onChange={e=>setCustomCount(Number(e.target.value))}>
                    {Array.from({length:10},(_,i)=><option key={i+1} value={i+1}>{i+1} {i===0?'card':'cards'}</option>)}
                  </select>
                </label>}
                <div className="spread-preview">
                  <div className="spread-preview-heading">
                    <h3>{spreads[selectedSpread].name}</h3>
                    <span>{spreads[selectedSpread].time}</span>
                  </div>
                  <p>{spreads[selectedSpread].description}</p>
                  <ol className="spread-position-preview">
                    {(selectedSpread === "custom" ? Array.from({length:customCount},(_,i)=>`Card ${i+1}`) : spreads[selectedSpread].positions).map((position, i) => (
                      <li key={position}>
                        <span>{i + 1}</span>
                        {position}
                      </li>
                    ))}
                  </ol>
                  <div className="spread-preview-bottom">
                    <p>
                      Draw your physical cards. You can add photos in the next
                      step.
                    </p>
                    <button
                      className="primary"
                      onClick={() => start(selectedSpread)}
                      disabled={saving}
                    >
                      Start this reading
                    </button>
                  </div>
                </div>
              </section>
              <section className="learning-invite"><div><h2>Learn one card today</h2><p>Start with Coins, then Cups, Swords, Wands, and the Major Arcana. Check off each card as you learn.</p></div><button className="secondary" onClick={()=>navigate("practice")}>Open daily learning</button></section>
              <details className="beginner-help">
                <summary>New to tarot? Start here</summary>
                <ol>
                  <li>Pick a spread and draw cards from your deck.</li>
                  <li>
                    Select each card and whether it landed upright or reversed.
                    Add a photo if you want.
                  </li>
                  <li>
                    Write or sketch what you notice, then check the card
                    meanings.
                  </li>
                  <li>Save the reading so you can return to it later.</li>
                </ol>
                <button
                  className="text-button"
                  onClick={() => navigate("learn")}
                >
                  Browse the card guide
                </button>
              </details>
            </section>
          )}
          {view === "journal" && (
            <section className="journal-view">
              <div className="page-heading">
                <div>
                  <p className="eyebrow">READING HISTORY</p>
                  <h1>Readings</h1>
                  <p className="intro">
                    Browse and search your saved readings.
                  </p>
                </div>
                <button
                  className="primary"
                  onClick={() => start("daily")}
                  disabled={saving}
                >
                  <Plus size={18} /> New reading
                </button>
              </div>
              <label className="search-box">
                <Search size={20} />
                <input
                  aria-label="Search journal"
                  placeholder="Search a question, card, mood, or date…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </label>
              {loading && !entries.length ? (
                <div className="empty-state">
                  <LoaderCircle className="spin" />
                  <h2>Opening your journal…</h2>
                </div>
              ) : filtered.length ? (
                <div className="reading-date-list">
                  {groups.map(([date,readings])=><section className="reading-date-group" key={date}><h2><time dateTime={date}>{formatDate(date)}</time></h2><ol className="reading-rows">{readings.map(e=><li key={e.id}><button onClick={()=>open(e.id)} disabled={loading || saving}><span className="reading-number">Reading {e.readingNumber}</span><span className="reading-row-main"><strong>{readingLabel(e)}</strong>{e.hasQuestionInk && <img className="question-thumbnail" src={`/api/readings/${e.id}/question`} alt="Your handwritten question" loading="lazy"/>}<small>{e.cards.map(id=>findCard(id)?.name).filter(Boolean).join(" · ") || "Cards not selected yet"}</small></span><span className="reading-row-spread">{spreads[e.spread].name}</span><ChevronLeft className="reading-row-chevron" size={18}/></button></li>)}</ol></section>)}
                </div>
              ) : (
                <div className="empty-state">
                  <BookOpen size={38} />
                  <h2>
                    {query ? "No matching readings" : "No saved readings yet"}
                  </h2>
                  <p>
                    {query
                      ? "Try another question, card name, or date."
                      : "Save your first reading and return to it whenever you like."}
                  </p>
                  {!query && (
                    <button className="primary" onClick={() => start("daily")}>
                      Begin a daily draw
                    </button>
                  )}
                </div>
              )}
              {next && (
                <button
                  className="secondary load-more"
                  onClick={() => loadEntries(next)}
                  disabled={loading}
                >
                  {loading ? "Loading…" : "Load earlier readings"}
                </button>
              )}
            </section>
          )}
          {view === "reading" && entry && (
            <section className="reading-view">
              <div className="reading-top">
                <button
                  className="text-button back"
                  onClick={() => navigate("home")}
                >
                  <ChevronLeft size={17} /> Today
                </button>
                <span className={`save-state ${dirty ? "unsaved" : ""}`}>
                  {dirty
                    ? "Unsaved changes"
                    : entry.revision
                      ? localPreview
                        ? "Saved on this computer"
                        : "Saved to private cloud"
                      : "New reading"}
                </span>
                <button
                  className="secondary export"
                  onClick={exportReading}
                  disabled={exporting || uploading !== null}
                >
                  <Download size={17} />
                  {exporting ? "Exporting…" : "Export"}
                </button>
                <button
                  className="primary"
                  onClick={save}
                  disabled={saving || uploading !== null || !dirty}
                >
                  {saving ? (
                    <LoaderCircle size={17} className="spin" />
                  ) : (
                    <Check size={17} />
                  )}{" "}
                  {saving ? "Saving…" : "Save reading"}
                </button>
              </div>
              <p className="reading-storage-hint">
                <Cloud size={16} />
                {localPreview
                  ? "This preview saves on this computer. Use the live app to sync readings."
                  : "Save reading keeps your photos, notes, and sketches in your private cloud, ready on your other devices."}
              </p>
              <div className="reading-heading">
                <p className="eyebrow">
                  {spreads[entry.spread].name.toUpperCase()}
                </p>
                <h1>{formatDate(entry.date)}</h1>
                <p className="reading-sequence">{entry.readingNumber ? `Reading ${entry.readingNumber}` : "New reading"}</p>
                <div className="reading-details">
                  <label>
                    Date{" "}
                    <input
                      type="date"
                      aria-label="Reading date"
                      value={entry.date}
                      onChange={(e) => update({ date: e.target.value })}
                    />
                  </label>
                </div>
              </div>
              <nav className="phase-tabs" aria-label="Reading steps">
                {(
                  [
                    { id: "draw", label: "Cards", Icon: Camera },
                    {
                      id: "reflect",
                      label: "What I feel or think about this card",
                      Icon: PenLine,
                    },
                    {
                      id: "explore",
                      label: "Meanings",
                      Icon: Sparkles,
                    },
                  ] as const
                ).map(({ id, label, Icon }, i) => (
                  <button
                    key={id}
                    className={phase === id ? "active" : ""}
                    disabled={id === "explore" && !entry.revealed}
                    onClick={() => setPhase(id)}
                  >
                    <span className="phase-icon">
                      <Icon size={18} />
                    </span>
                    <span>{label}</span>
                    {id === "explore" && !entry.revealed && (
                      <LockKeyhole size={14} />
                    )}
                  </button>
                ))}
              </nav>
              {phase === "draw" && (
                <>
                  <div className="reading-instruction">
                    <span className="small-emblem">
                      <Leaf size={22} />
                    </span>
                    <div>
                      <h2>Begin with the cards in your hands.</h2>
                      <p>
                        {spreads[entry.spread].cue} Read reversals as they
                        landed; you can choose the orientation below.
                      </p>
                    </div>
                  </div>
                  <div className="intention-row">
                    <QuestionInput text={entry.question} strokes={entry.questionStrokes || []} onText={question=>update({question})} onStrokes={questionStrokes=>update({questionStrokes})} onSave={save} onExport={exportReading} saving={saving} dirty={dirty} feedback={error || message} feedbackError={!!error}/>
                    <fieldset className="mood-field">
                      <legend>How do you feel today?</legend>
                      <div className="mood-options">
                        {[
                          "Open",
                          "Calm",
                          "Uncertain",
                          "Heavy",
                          "Energized",
                        ].map((m) => (
                          <button
                            type="button"
                            aria-pressed={entry.mood === m}
                            className={entry.mood === m ? "selected" : ""}
                            key={m}
                            onClick={() =>
                              update({ mood: entry.mood === m ? "" : m })
                            }
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  </div>
                  <div className={`draw-grid cards-${entry.cards.length}`}>
                    {entry.cards.map((c, i) => (
                      <article className="draw-card" key={i}>
                        <p className="position-label">
                          <span>{String(i + 1).padStart(2, "0")}</span>
                          {entry.spread === "custom" ? <input aria-label={`Card ${i+1} position`} maxLength={120} value={entry.positions?.[i] || ""} placeholder={`Card ${i+1} — optional position`} onChange={e=>update({positions:entry.cards.map((_,n)=>n===i?e.target.value:(entry.positions?.[n] || ""))})}/> : readingPositions(entry)[i]}
                        </p>
                        <div
                          className={`photo-area ${c.photo ? "has-photo" : ""}`}
                        >
                          {c.photo ? (
                            <>
                              <CardPhoto photo={c.photo} rotation={c.rotation || 0} alt={`Your photo for ${findCard(c.cardId)?.name || "this card"}`}/>
                              <button
                                className="remove-photo tool"
                                aria-label={`Remove photo from card ${i + 1}`}
                                onClick={() => changeCard(i, { photo: null })}
                              >
                                <X size={18} />
                              </button>
                            </>
                          ) : (
                            <>
                              <Camera size={40} strokeWidth={1.5} />
                              <span>Add a photo of your card</span>
                            </>
                          )}
                          {uploading === i && (
                            <div className="upload-overlay">
                              <LoaderCircle className="spin" />
                              <span>Saving your photo…</span>
                            </div>
                          )}
                        </div>
                        <div className="photo-actions">
                          <label
                            className={`secondary file-button ${uploading !== null ? "disabled" : ""}`}
                          >
                            <Camera size={17} />
                            Take photo
                            <input
                              type="file"
                              accept="image/*"
                              capture="environment"
                              aria-label={`Take photo for card ${i + 1}`}
                              disabled={uploading !== null}
                              onChange={(e) => {
                                void upload(i, e.target.files?.[0]);
                                e.target.value = "";
                              }}
                            />
                          </label>
                          <label
                            className={`secondary file-button ${uploading !== null ? "disabled" : ""}`}
                          >
                            <ImagePlus size={17} />
                            Upload
                            <input
                              type="file"
                              accept="image/*"
                              aria-label={`Upload photo for card ${i + 1}`}
                              disabled={uploading !== null}
                              onChange={(e) => {
                                void upload(i, e.target.files?.[0]);
                                e.target.value = "";
                              }}
                            />
                          </label>
                          {c.photo && <button type="button" className="secondary" onClick={()=>rotatePhoto(i)} disabled={uploading!==null} aria-label={`Rotate photo for card ${i+1} clockwise`}><RotateCw size={17}/> Rotate</button>}
                        </div>
                        <label className="field">
                          Which card did you draw?
                          <div className="select-wrap">
                            <select
                              aria-label={`Card ${i + 1} name`}
                              value={c.cardId}
                              onChange={(e) =>
                                changeCard(i, { cardId: e.target.value })
                              }
                            >
                              <option value="">Choose your card…</option>
                              {[
                                "Major Arcana",
                                "Wands",
                                "Cups",
                                "Swords",
                                "Coins",
                              ].map((group) => (
                                <optgroup label={group} key={group}>
                                  {tarotCards
                                    .filter((card) => card.suit === group)
                                    .map((card) => (
                                      <option value={card.id} key={card.id}>
                                        {card.name}
                                      </option>
                                    ))}
                                </optgroup>
                              ))}
                            </select>
                            <ChevronDown size={17} />
                          </div>
                        </label>
                        <div
                          className="orientation"
                          role="group"
                          aria-label={`Card ${i + 1} orientation`}
                        >
                          <button
                            aria-pressed={!c.reversed}
                            className={!c.reversed ? "selected" : ""}
                            onClick={() => changeCard(i, { reversed: false })}
                          >
                            Upright
                          </button>
                          <button
                            aria-pressed={c.reversed}
                            className={c.reversed ? "selected" : ""}
                            onClick={() => changeCard(i, { reversed: true })}
                          >
                            <RotateCcw size={15} /> Reversed
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                  <div className="step-footer">
                    <p>
                      Photos are optional. Choose each card to continue.

                    </p>
                    <button
                      className="primary"
                      disabled={!complete}
                      onClick={() => {
                        setPhase("reflect");
                        window.scrollTo(0, 0);
                      }}
                    >
                      <PenLine size={18} /> Next: write notes
                    </button>
                  </div>
                </>
              )}
              {phase === "reflect" && (
                <>
                  <div className="reading-instruction">
                    <span className="small-emblem">
                      <PenLine size={22} />
                    </span>
                    <div>
                      <h2>What I feel or think about this card</h2>
                      <p>
                        There’s no right answer. Let the image start a
                        conversation, in words or in sketches.
                      </p>
                    </div>
                  </div>
                  <div className="reflect-layout">
                    <aside className="reflection-prompts">
                      <p className="eyebrow">WRITING PROMPTS</p>
                      <h3>What do you notice?</h3>
                      <ul>
                        <li>
                          Which color, character, or detail do you notice first?
                        </li>
                        <li>What feeling does the image bring up?</li>
                        <li>How might the scene connect to your day?</li>
                        {entry.cards.some((c) => c.reversed) && (
                          <li>
                            With a reversed card, what feels internal, blocked,
                            or ready to shift?
                          </li>
                        )}
                      </ul>
                      <div className="drawn-summary">
                        {entry.cards.map((c, i) => (
                          <div key={i}>
                            {c.photo ? (
                              <CardPhoto photo={c.photo} rotation={c.rotation || 0} alt={`Your ${findCard(c.cardId)?.name || "card"} photo`}/>
                            ) : (
                              <span className="summary-glyph">✧</span>
                            )}
                            <div>
                              <strong>
                                {findCard(c.cardId)?.name ||
                                  "Card not selected"}
                              </strong>
                              <small>
                                {c.reversed ? "Reversed" : "Upright"} ·{" "}
                                {readingPositions(entry)[i]}
                              </small>
                            </div>
                          </div>
                        ))}
                      </div>
                    </aside>
                    <div className="reflection-main">
                      <label className="field">
                        What I feel or think about this card
                        <span className="optional">
                          Type here, or use the handwriting page below
                        </span>
                        <textarea
                          maxLength={20000}
                          rows={5}
                          placeholder="I’m drawn to… It reminds me of… I feel…"
                          value={entry.impressions}
                          onChange={(e) =>
                            update({ impressions: e.target.value })
                          }
                        />
                      </label>
                      <div className="handwriting-label">
                        <h3>Write or sketch</h3>
                        <span>Open Full screen for more room</span>
                      </div>
                      <InkPad
                        key={entry.id}
                        strokes={entry.strokes}
                        onChange={(strokes) => update({ strokes })}
                        onSave={save} onExport={exportReading}
                        saving={saving}
                        dirty={dirty}
                        canSave={signedIn && uploading === null}
                        saveLabel="Save reading"
                        storageLabel={
                          localPreview
                            ? "Saved on this computer"
                            : "Saved to cloud"
                        }
                        feedback={error || message}
                        feedbackError={!!error}
                      />
                    </div>
                  </div>
                  <div className="step-footer">
                    <p>
                      {!complete
                        ? "Choose all your cards in the first step."
                        : !hasImpression
                          ? "Add a thought or a sketch to unlock the meanings."
                          : "Your notes are ready. You can check the meanings now."}
                    </p>
                    <button
                      className="primary"
                      disabled={!complete || !hasImpression}
                      onClick={() => {
                        update({ revealed: true });
                        setPhase("explore");
                        window.scrollTo(0, 0);
                      }}
                    >
                      <Sparkles size={18} /> Show card meanings
                    </button>
                  </div>
                </>
              )}
              {phase === "explore" && (
                <>
                  <div className="reading-instruction">
                    <span className="small-emblem">
                      <Sparkles size={22} />
                    </span>
                    <div>
                      <h2>Card meanings</h2>
                      <p>
                        Let these meanings sit alongside what you noticed. Keep
                        what resonates; stay curious about what doesn’t.
                      </p>
                    </div>
                  </div>
                  <div className="meaning-grid">
                    {entry.cards.map((c, i) => {
                      const card = findCard(c.cardId);
                      return card ? (
                        <article className="meaning-card" id={`reading-card-${i}`} key={i}>
                          <p className="eyebrow">
                            {readingPositions(entry)[i]}
                          </p>
                          <div className="meaning-card-heading">
                            {c.photo && (
                              <CardPhoto photo={c.photo} rotation={c.rotation || 0} alt={`Your ${card.name} photo`}/>
                            )}
                            <div>
                              <span className="pill">
                                {c.reversed ? "Reversed" : "Upright"}
                              </span>
                              <h2>{card.name}</h2>
                              <span className="subtle">{card.suit}</span>
                            </div>
                          </div>
                          {c.photo && <button className="text-button" onClick={()=>rotatePhoto(i)} aria-label={`Rotate photo for card ${i+1} clockwise`}><RotateCw size={16}/> Rotate photo</button>}
                          <div className="photo-actions meaning-photo-actions">
                            <label className={`secondary file-button ${uploading!==null ? "disabled" : ""}`}><Camera size={17}/> Take photo<input type="file" accept="image/*" capture="environment" aria-label={`Take meaning photo for card ${i+1}`} disabled={uploading!==null} onChange={e=>{void upload(i,e.target.files?.[0]);e.target.value="";}}/></label>
                            <label className={`secondary file-button ${uploading!==null ? "disabled" : ""}`}><ImagePlus size={17}/>{uploading===i ? "Saving photo…" : c.photo ? "Change photo" : "Add photo"}<input type="file" accept="image/*" aria-label={`Upload meaning photo for card ${i+1}`} disabled={uploading!==null} onChange={e=>{void upload(i,e.target.files?.[0]);e.target.value="";}}/></label>
                          </div>
                          <p className="card-meaning">
                            {c.reversed ? card.reversed : card.upright}
                          </p>
                          <div className="meaning-my-notes"><QuestionInput key={`${entry.id}-${i}`} heading="My notes" description="Your thoughts on this card in this reading. Both typing and handwriting save with the reading." inputLabel={`Typed notes for ${card.name}`} inkLabel={`My notes on ${card.name}`} placeholder="What does this card mean to me in this reading?" maxLength={20000} text={c.notes || ""} strokes={c.strokes || []} onText={notes=>changeCard(i,{notes})} onStrokes={strokes=>changeCard(i,{strokes})} onSave={save} onExport={exportReading} saving={saving} dirty={dirty} feedback={error || message} feedbackError={!!error}/></div>
                        </article>
                      ) : null;
                    })}
                  </div>
                  <div className="step-footer">
                    <button
                      className="text-button"
                      onClick={() => setPhase("reflect")}
                    >
                      <PenLine size={17} /> Revisit what I feel or think
                    </button>
                    <button
                      className="primary"
                      onClick={save}
                      disabled={saving || !dirty}
                    >
                      {saving ? "Saving…" : "Save reading"}
                    </button>
                  </div>
                </>
              )}
              {entry.revision > 0 && (
                <div className="reading-danger">
                  <button
                    className="text-button"
                    disabled={saving}
                    onClick={remove}
                  >
                    <Trash2 size={15} /> Delete this reading
                  </button>
                </div>
              )}
            </section>
          )}
          {view === "general" && <GeneralNotes onDirtyChange={setGeneralDirty} onBusyChange={setGeneralBusy} localPreview={localPreview}/>}
          {view === "practice" && <DailyLearning onOpenCard={openLearningReading} expanded/>}
          {view === "learn" && (
            <section className="learn-view">
              <div className="page-heading">
                <div>
                  <p className="eyebrow">CARD GUIDE</p>
                  <h1>Card guide</h1>
                  <p className="intro">
                    Meanings, your own notes, and previous readings for all 78
                    cards.
                  </p>
                </div>
                <div className="learn-emblem">
                  <Sparkles size={48} strokeWidth={1} />
                </div>
              </div>
              <div className="learn-layout">
                <aside className="card-library">
                  <label className="search-box">
                    <Search size={18} />
                    <input
                      aria-label="Search cards"
                      placeholder="Find a card…"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </label>
                  <div className="select-wrap">
                    <select
                      aria-label="Card suit"
                      value={suit}
                      onChange={(e) => setSuit(e.target.value)}
                    >
                      {[
                        "All cards",
                        "Major Arcana",
                        "Wands",
                        "Cups",
                        "Swords",
                        "Coins",
                      ].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                    <ChevronDown size={17} />
                  </div>
                  <div className="library-list">
                    {tarotCards
                      .filter(
                        (c) =>
                          (suit === "All cards" || c.suit === suit) &&
                          c.name.toLowerCase().includes(query.toLowerCase()),
                      )
                      .map((c) => (
                        <button
                          className={studyId === c.id ? "selected" : ""}
                          onClick={() => {
                            if (c.id !== studyId && !canLeaveCardNote()) return;
                            setStudyId(c.id);
                          }}
                          key={c.id}
                        >
                          <span>✧</span>
                          {c.name}
                        </button>
                      ))}
                    {!tarotCards.some(
                      (c) =>
                        (suit === "All cards" || c.suit === suit) &&
                        c.name.toLowerCase().includes(query.toLowerCase()),
                    ) && (
                      <p className="empty-copy">
                        No cards found. Try another name.
                      </p>
                    )}
                  </div>
                </aside>
                <article className="study-card" id="study-card">
                  <p className="eyebrow">{study.suit}</p>
                  <h2>{study.name}</h2>
                  <div className="study-intuition">
                    <Leaf size={22} />
                    <div>
                      <h3>Look at your card</h3>
                      <p>
                        Look at the image before reading the notes. Which detail
                        or feeling stands out? Try putting it into your own
                        words.
                      </p>
                    </div>
                  </div>
                  <div className="orientation study-orientation">
                    <button
                      aria-pressed={!studyReversed}
                      className={!studyReversed ? "selected" : ""}
                      onClick={() => {
                        if (studyReversed && canLeaveCardNote())
                          setStudyReversed(false);
                      }}
                    >
                      Upright
                    </button>
                    <button
                      aria-pressed={studyReversed}
                      className={studyReversed ? "selected" : ""}
                      onClick={() => {
                        if (!studyReversed && canLeaveCardNote())
                          setStudyReversed(true);
                      }}
                    >
                      Reversed
                    </button>
                  </div>
                  <p className="card-meaning">
                    {studyReversed ? study.reversed : study.upright}
                  </p>
                  <CardNotebook
                    card={study}
                    reversed={studyReversed}
                    signedIn={signedIn}
                    localPreview={localPreview}
                    onDirtyChange={setCardNoteDirty}
                    onBusyChange={setCardNoteBusy}
                    onOpenReading={open}
                  />
                </article>
              </div>
            </section>
          )}
          <footer className="site-footer">
            <span>Arcana Have a Moment?</span>
            <button
              className="text-button"
              onClick={() => setShowAccount(true)}
            >
              Account & saving
            </button>
            <span className="app-version">Turquoise edition · 9</span>
          </footer>
          <dialog
            ref={accountDialog}
            className="account-dialog"
            aria-label="Account and saving"
            onCancel={() => setShowAccount(false)}
            onClose={() => setShowAccount(false)}
          >
            <div className="account-dialog-heading">
              <h2>Your account</h2>
              <button
                className="tool"
                onClick={() => setShowAccount(false)}
                aria-label="Close account information"
              >
                <X size={22} />
              </button>
            </div>
            <p className="account-signed-in">
              <Check size={21} />
              <strong>Signed in as {username}</strong>
            </p>
            <p>
              Your readings, photos, handwriting, and card notes are private to
              this username. The other user cannot see them.
            </p>
            <h3>Sign in on another device</h3>
            <ol>
              <li>Open this same website on your iPad or another device.</li>
              <li>Enter your username and access code.</li>
            </ol>
            <p>
              Tap <strong>Save reading</strong> or{" "}
              <strong>Save card notes</strong> after writing. Unsaved changes
              stay in the open tab.
            </p>
            {localPreview && (
              <p>
                This is the local test preview. Its accounts and data stay on
                this computer.
              </p>
            )}
          </dialog>
        </main>
      </div>
    </div>
  );
}
async function dataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(new Error("The photo could not be read."));
    r.readAsDataURL(blob);
  });
}
async function resizePhoto(file: File): Promise<Blob> {
  if (file.size > 30000000)
    throw new Error("Choose a photo smaller than 30 MB.");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    try {
      await image.decode();
    } catch {
      throw new Error(
        "This photo format could not be opened. Try a JPEG, PNG, or a new camera photo.",
      );
    }
    const scale = Math.min(
        1,
        1800 / Math.max(image.naturalWidth, image.naturalHeight),
      ),
      canvas = document.createElement("canvas");
    canvas.width = Math.round(image.naturalWidth * scale);
    canvas.height = Math.round(image.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("This photo could not be prepared.");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (b) =>
          b
            ? resolve(b)
            : reject(new Error("The photo could not be prepared.")),
        "image/jpeg",
        0.86,
      ),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}
