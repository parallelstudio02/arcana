"use client";
import { useEffect, useRef, useState } from "react";
import {
  Cloud,
  Check,
  Download,
  RotateCcw,
  BookOpen,
  PenLine,
  LoaderCircle,
} from "lucide-react";
import type { CardNote, CardHistory } from "@/lib/card-notes";
import type { TarotCard } from "@/lib/tarot";
import InkPad from "./writing-pad";
async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options);
  const data = (await response.json()) as T & { error?: string };
  if (!response.ok)
    throw new Error(
      data.error || "Your card notes could not connect. Please try again.",
    );
  return data;
}
export default function CardNotebook({
  card,
  reversed,
  signedIn,
  localPreview,
  onDirtyChange,
  onBusyChange,
  onOpenReading,
}: {
  card: TarotCard;
  reversed: boolean;
  signedIn: boolean;
  localPreview: boolean;
  onDirtyChange: (dirty: boolean) => void;
  onBusyChange: (busy: boolean) => void;
  onOpenReading: (id: string) => void;
}) {
  const [note, setNote] = useState<CardNote>({
      text: "",
      strokes: [],
      revision: 0,
    }),
    [dirty, setDirty] = useState(false),
    [loading, setLoading] = useState(false),
    [loadFailed, setLoadFailed] = useState(false),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [status, setStatus] = useState(""),
    [retry, setRetry] = useState(0),
    [history, setHistory] = useState<CardHistory[]>([]),
    [next, setNext] = useState<string | null>(null),
    [historyLoading, setHistoryLoading] = useState(false),
    [historyError, setHistoryError] = useState("");
  const currentCard = useRef(card.id);
  currentCard.current = card.id;
  const side = reversed ? "reversed" : "upright",
    url = `/api/card-notes/${card.id}?orientation=${side}`;
  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);
  useEffect(() => {
    onBusyChange(saving);
  }, [saving, onBusyChange]);
  useEffect(
    () => () => {
      onDirtyChange(false);
      onBusyChange(false);
    },
    [onDirtyChange, onBusyChange],
  );
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    let active = true;
    setDirty(false);
    setNote({ text: "", strokes: [], revision: 0 });
    setError("");
    setLoadFailed(false);
    setStatus("");
    if (!signedIn) return;
    setLoading(true);
    request<CardNote>(url)
      .then((data) => {
        if (active) setNote(data);
      })
      .catch((e) => {
        if (active) { setLoadFailed(true); setError(e.message); }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [url, signedIn, retry]);
  useEffect(() => {
    let active = true;
    setHistory([]);
    setNext(null);
    setHistoryError("");
    if (!signedIn) return;
    setHistoryLoading(true);
    request<{ readings: CardHistory[]; next: string | null }>(
      `/api/card-history/${card.id}`,
    )
      .then((data) => {
        if (active) {
          setHistory(data.readings);
          setNext(data.next);
        }
      })
      .catch((e) => {
        if (active) setHistoryError(e.message);
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });
    return () => {
      active = false;
    };
  }, [card.id, signedIn]);
  function change(patch: Partial<CardNote>) {
    setNote((old) => ({ ...old, ...patch }));
    setDirty(true);
    setStatus("");
  }
  async function save() {
    if (!signedIn || saving || loading) return;
    setSaving(true);
    setError("");
    try {
      const data = await request<{ revision: number; updatedAt: string }>(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(note),
      });
      setNote((old) => ({ ...old, ...data }));
      setDirty(false);
      window.dispatchEvent(new Event("arcana:saved"));
      setStatus(
        localPreview
          ? "Saved on this preview computer."
          : "Saved to your private cloud. Available on your other devices.",
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }
  async function earlier() {
    if (!next || historyLoading) return;
    const requestedCard = card.id;
    setHistoryLoading(true);
    setHistoryError("");
    try {
      const data = await request<{
        readings: CardHistory[];
        next: string | null;
      }>(`/api/card-history/${card.id}?before=${encodeURIComponent(next)}`);
      if (currentCard.current !== requestedCard) return;
      setHistory((old) => [...old, ...data.readings]);
      setNext(data.next);
    } catch (e) {
      if (currentCard.current === requestedCard)
        setHistoryError((e as Error).message);
    } finally {
      if (currentCard.current === requestedCard) setHistoryLoading(false);
    }
  }
  function exportNote() {
    const a = document.createElement("a"),
      blob = new Blob(
        [
          JSON.stringify(
            {
              format: "arcana-card-note-v1",
              card: card.id,
              orientation: side,
              ...note,
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
      objectUrl = URL.createObjectURL(blob);
    a.href = objectUrl;
    a.download = `arcana-${card.id}-${side}-notes.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
  return (
    <>
      <section
        className="personal-card-notes"
        aria-label={`My notes on ${card.name} ${side}`}
      >
        <div className="notes-heading">
          <div>
            <p className="eyebrow">PERSONAL NOTES</p>
            <h3>My notes on this card</h3>
            <p>
              Keep your discoveries about <strong>{card.name}</strong> · {side}.
              Your upright and reversed notes each have their own page.
            </p>
          </div>
          <span className="pill">
            {dirty
              ? "Unsaved notes"
              : note.revision
                ? "Saved notes"
                : "A fresh page"}
          </span>
        </div>
        {!signedIn && (
          <p className="note-signin">
            <a href="/">Sign in with your username</a> to keep your card notes
            across devices.
          </p>
        )}
        {error && (
          <div className="notice error" role="alert">
            {error}
          </div>
        )}
        {status && (
          <p className="note-save-status" role="status">
            <Check size={17} />
            {status}
          </p>
        )}
        {loading ? (
          <p className="loading-note">
            <LoaderCircle size={18} className="spin" /> Opening your notes…
          </p>
        ) : (
          <fieldset disabled={!signedIn || saving} className="note-editor">
            <label className="field">
              My {side} notes
              <textarea
                rows={6}
                maxLength={20000}
                placeholder="For me, this card often shows up when… I notice… My guidebook adds…"
                value={note.text}
                onChange={(e) => change({ text: e.target.value })}
              />
            </label>
            <details className="card-ink">
              <summary>
                <PenLine size={17} /> Handwriting & sketches{" "}
                {note.strokes.length > 0 && (
                  <span>· {note.strokes.length} marks in this note</span>
                )}
              </summary>
              <InkPad
                key={`${card.id}-${side}`}
                strokes={note.strokes}
                onChange={(strokes) => {
                  if (signedIn && !saving) change({ strokes });
                }}
                onSave={save}
                onExport={exportNote}
                canSave={signedIn && !loading && !loadFailed}
                saving={saving}
                dirty={dirty}
                saveLabel="Save card notes"
                storageLabel={
                  localPreview ? "Saved on this computer" : "Saved to cloud"
                }
                feedback={error || status}
                feedbackError={!!error}
              />
            </details>
          </fieldset>
        )}
        <div className="note-actions">
          <button
            className="primary"
            disabled={!signedIn || !dirty || loading || saving || loadFailed}
            onClick={save}
          >
            {saving ? (
              <LoaderCircle className="spin" size={17} />
            ) : (
              <Cloud size={17} />
            )}{" "}
            {saving ? "Saving…" : "Save card notes"}
          </button>
          <button
            className="text-button"
            disabled={loading || saving || !signedIn}
            onClick={exportNote}
          >
            <Download size={16} />
            Export notes
          </button>
          <button
            className="text-button"
            disabled={saving || !signedIn}
            onClick={() => {
              if (
                !dirty ||
                window.confirm(
                  "Discard unsaved card notes and reload the saved version?",
                )
              )
                setRetry((n) => n + 1);
            }}
          >
            <RotateCcw size={15} />
            Reload saved notes
          </button>
        </div>
        <p className="note-storage-label">
          {localPreview
            ? "Local preview: saved on this computer. Open the live app for cross-device notes."
            : "Private cloud storage · Tap Save card notes before switching cards or closing the page."}
        </p>
      </section>
      <section
        className="card-reading-history"
        aria-label={`Readings with ${card.name}`}
      >
        <p className="eyebrow">READING HISTORY</p>
        <h3>From your own readings</h3>
        <p className="history-intro">
          Your saved thoughts from readings that
          included {card.name}.
        </p>
        {historyError && (
          <div className="notice error" role="alert">
            {historyError}
          </div>
        )}
        {historyLoading && !history.length ? (
          <p className="loading-note">Finding your readings…</p>
        ) : !history.length ? (
          <p className="history-empty">
            {signedIn
              ? "No saved readings with this card yet. Your thoughts will gather here as you read."
              : "Sign in to see your past readings here."}
          </p>
        ) : (
          <div className="history-list">
            {history.map((reading) => (
              <article className="history-reading" key={reading.id}>
                <div className="history-reading-heading">
                  <span>
                    {new Date(`${reading.date}T12:00:00`).toLocaleDateString(
                      undefined,
                      { month: "short", day: "numeric", year: "numeric" },
                    )}
                  </span>
                  <span className="pill">
                    {reading.reversed ? "Reversed" : "Upright"}
                  </span>
                </div>
                <h4>{reading.question?.trim() || (reading.hasQuestionInk ? "Handwritten question" : "Daily draw")}</h4>
                {reading.impressions && (
                  <div className="history-excerpt">
                    <strong>What I feel or think about this card</strong>
                    <p>{reading.impressions}</p>
                  </div>
                )}
                {reading.notes && <div className="history-excerpt"><strong>My notes on this card</strong><p>{reading.notes}</p></div>}
                {reading.hasCardSketch && <p className="history-sketch"><PenLine size={15}/> This reading has handwritten notes for this card. Open it to see them.</p>}
                {reading.hasSketch && (
                  <p className="history-sketch">
                    <PenLine size={15} />
                    This reading includes your handwriting or sketches.
                  </p>
                )}
                <button
                  className="text-button"
                  onClick={() => onOpenReading(reading.id)}
                >
                  <BookOpen size={16} />
                  Open full reading
                </button>
              </article>
            ))}
          </div>
        )}
        {next && (
          <button
            className="secondary"
            onClick={earlier}
            disabled={historyLoading}
          >
            {historyLoading ? "Loading…" : "Earlier appearances"}
          </button>
        )}
      </section>
    </>
  );
}
