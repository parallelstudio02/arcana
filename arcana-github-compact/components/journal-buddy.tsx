"use client";
import { useEffect, useState } from "react";
import { MessageCircle, Pause, Play, X } from "lucide-react";
type Kind = "dog" | "penguin" | "sprout";
const names: Record<Kind, string> = {
  dog: "Boba",
  penguin: "Pip",
  sprout: "Fern",
};
export function BuddyDrawing({ kind }: { kind: Kind }) {
  if (kind === "dog")
    return (
      <svg viewBox="0 0 150 150" fill="none" aria-hidden="true">
        <ellipse cx="75" cy="138" rx="42" ry="5" fill="#c4dede" />
        <g className="buddy-body">
          <path d="M105 111c23 2 26-21 16-23" stroke="#547f87" strokeWidth="11" strokeLinecap="round" />
          <ellipse cx="75" cy="109" rx="32" ry="28" fill="#d8ebeb" stroke="#547f87" strokeWidth="2.4" />
          <ellipse cx="75" cy="114" rx="19" ry="20" fill="white" />
          <path d="M47 40C29 30 20 45 26 72c3 15 17 17 22 3M102 40c18-10 27 5 21 32-3 15-17 17-22 3" fill="#547f87" stroke="#2c4f58" strokeWidth="2.4" />
          <path d="M39 60c0-22 14-34 36-34s37 13 37 34v14c0 22-16 35-37 35S39 96 39 74V60Z" fill="#edf7f5" stroke="#547f87" strokeWidth="2.4" />
          <path d="M86 29c17 3 25 16 25 31v9c-10 6-25-1-28-14-2-10-1-18 3-26Z" fill="#98c3c7" />
          <g className="buddy-eyes">
            <ellipse cx="60" cy="65" rx="4.2" ry="6" fill="#2c4f58" />
            <ellipse cx="92" cy="65" rx="4.2" ry="6" fill="#2c4f58" />
            <circle cx="61" cy="63" r="1.4" fill="white" /><circle cx="93" cy="63" r="1.4" fill="white" />
          </g>
          <ellipse cx="76" cy="83" rx="19" ry="14" fill="#deeeeb" />
          <path d="M69 77q7-5 14 0c1 5-4 8-7 8s-8-3-7-8Z" fill="#2c4f58" />
          <path d="M69 90q7 7 14 0v6c0 10-14 10-14 0Z" fill="#d5b578" stroke="#547f87" strokeWidth="1.6" />
          <path d="M76 96v4" stroke="#a28c64" strokeWidth="1.3" strokeLinecap="round" />
          <path d="M49 103q26 10 52 0" stroke="#547f87" strokeWidth="5" />
          <circle cx="76" cy="111" r="5" fill="white" stroke="#547f87" strokeWidth="2" />
          <ellipse cx="53" cy="130" rx="13" ry="8" fill="#edf7f5" stroke="#547f87" strokeWidth="2" />
          <g className="buddy-wave">
            <ellipse cx="107" cy="111" rx="9" ry="15" transform="rotate(22 107 111)" fill="#edf7f5" stroke="#547f87" strokeWidth="2.4" />
            <ellipse cx="108" cy="108" rx="4" ry="5" fill="#a9cfd1" />
          </g>
        </g>
      </svg>
    );
  if (kind === "penguin")
    return (
      <svg viewBox="0 0 150 150" fill="none" aria-hidden="true">
        <ellipse cx="75" cy="138" rx="42" ry="5" fill="#c4dede" />
        <g className="buddy-body">
          <path d="M53 122c-10 1-17 7-13 11 5 5 25 3 29-1m28-10c10 1 17 7 13 11-5 5-25 3-29-1" fill="#d5b578" stroke="#547f87" strokeWidth="2" />
          <path d="M40 77c-12 7-19 26-12 29 7 4 16-8 22-15" fill="#456a71" stroke="#2c4f58" strokeWidth="2.4" />
          <path d="M36 76c0-34 16-54 39-54s39 20 39 54v22c0 23-16 35-39 35s-39-12-39-35V76Z" fill="#456a71" stroke="#2c4f58" strokeWidth="2.4" />
          <path d="M48 68c-2-22 21-30 27-13 6-17 29-9 27 13-1 10-9 15-6 22 5 9 8 29-5 34-9 4-24 4-32 0-13-5-10-25-5-34 3-7-5-12-6-22Z" fill="#edf7f5" />
          <g className="buddy-eyes">
            <ellipse cx="61" cy="67" rx="3.7" ry="5.5" fill="#2c4f58" /><ellipse cx="89" cy="67" rx="3.7" ry="5.5" fill="#2c4f58" />
            <circle cx="62" cy="65" r="1.2" fill="white" /><circle cx="90" cy="65" r="1.2" fill="white" />
          </g>
          <path d="m67 80 8-5 8 5-8 8-8-8Z" fill="#d5b578" stroke="#547f87" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M68 98q7 5 14 0" stroke="#a9cfd1" strokeWidth="2" strokeLinecap="round" />
          <g className="buddy-wave">
            <path d="M106 79c12 0 24-21 29-16 7 7-9 29-23 33" fill="#456a71" stroke="#2c4f58" strokeWidth="2.4" strokeLinejoin="round" />
          </g>
          <path d="m66 24 5-9 4 9 7-6" stroke="#456a71" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </svg>
    );
  return (
    <svg viewBox="0 0 150 150" fill="none" aria-hidden="true">
      <ellipse cx="75" cy="137" rx="43" ry="6" fill="#c4dede" />
      <g className="buddy-body">
        <g className="buddy-leaves">
          <path
            d="M76 82V49"
            stroke="#63918a"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M75 61C46 65 38 43 39 27c21 0 41 11 36 34Z"
            fill="#98bbb0"
            stroke="#638f88"
            strokeWidth="2"
          />
          <path
            d="M77 54c-4-26 13-41 33-43 5 22-8 44-33 43Z"
            fill="#7fa99e"
            stroke="#638f88"
            strokeWidth="2"
          />
          <path
            d="m77 55 23-31M72 56 49 37"
            stroke="#bed7c8"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>
        <path
          d="m40 82 8 47c1 7 53 7 54 0l8-47H40Z"
          fill="#dfb3a4"
          stroke="#a5817a"
          strokeWidth="2.4"
        />
        <rect
          x="34"
          y="72"
          width="82"
          height="19"
          rx="7"
          fill="#eac4b5"
          stroke="#a5817a"
          strokeWidth="2.4"
        />
        <g className="buddy-eyes">
          <ellipse cx="61" cy="106" rx="3.7" ry="5.3" fill="#684f53" />
          <ellipse cx="89" cy="106" rx="3.7" ry="5.3" fill="#684f53" />
        </g>
        <ellipse cx="51" cy="116" rx="7" ry="3.4" fill="#cc8f91" />
        <ellipse cx="100" cy="116" rx="7" ry="3.4" fill="#cc8f91" />
        <path
          d="M69 116c3 5 9 5 12 0"
          stroke="#87636a"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="m44 100-14 10"
          stroke="#c89f95"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <g className="buddy-wave">
          <path
            d="m108 101 12-9"
            stroke="#c89f95"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <circle cx="124" cy="86" r="6" fill="#dfb3a4" />
        </g>
      </g>
    </svg>
  );
}
const prompts: Record<string, string[]> = {
  home: [
    "Ready for a reading? One card is a good place to start.",
    "Pick a spread below. Your physical deck does the rest.",
    "You don’t have to know the meaning before you write.",
  ],
  reflect: [
    "What’s the first detail you noticed on your card?",
    "What colour or character catches your eye?",
    "Does the card remind you of anything from today?",
    "If the card could say one sentence, what would it say?",
  ],
  draw: [
    "Add your card photo, then choose its name and orientation.",
    "Check whether your card landed upright or upside down.",
    "A photo is optional. Your notes are the important part.",
  ],
  explore: [
    "Which part of the meaning fits your first impression?",
    "What surprised you about this card?",
    "What would you like to remember from this reading?",
  ],
  learn: [
    "Your own notes live below each card’s meaning.",
    "Upright and reversed notes each have their own page.",
    "Try connecting this card to a moment from your own life.",
  ],
  journal: [
    "Your saved readings are here whenever you want to revisit them.",
    "Search for a card name to spot recurring cards.",
    "An older reading can look different when you return to it.",
  ],
};
export default function JournalBuddy({
  username,
  context,
}: {
  username: string;
  context: string;
}) {
  const [kind, setKind] = useState<Kind>("dog"),
    [hidden, setHidden] = useState(false),
    [motion, setMotion] = useState(true),
    [ready, setReady] = useState(false),
    [index, setIndex] = useState(0),
    [reacting, setReacting] = useState(false),
    [saved, setSaved] = useState(false);
  const preference = `arcana-buddy-${username}`;
  useEffect(() => {
    try {
      const raw = localStorage.getItem(preference);
      if (raw) {
        const p = JSON.parse(raw);
        const migrated = p.kind === "cat" ? "dog" : p.kind === "card" ? "penguin" : p.kind;
        if (["dog", "penguin", "sprout"].includes(migrated)) setKind(migrated);
        setHidden(!!p.hidden);
        setMotion(p.motion !== false);
      } else if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        setMotion(false);
    } catch {}
    setReady(true);
  }, [preference]);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem(
          preference,
          JSON.stringify({ kind, hidden, motion }),
        );
      } catch {}
  }, [kind, hidden, motion, ready, preference]);
  useEffect(() => {
    setIndex(0);
    setSaved(false);
  }, [context]);
  useEffect(() => {
    const cheer = () => {
      setSaved(true);
      setReacting(true);
    };
    window.addEventListener("arcana:saved", cheer);
    return () => window.removeEventListener("arcana:saved", cheer);
  }, []);
  useEffect(() => {
    if (!reacting) return;
    const timer = setTimeout(() => setReacting(false), 1400);
    return () => clearTimeout(timer);
  }, [reacting]);
  const tips = prompts[context] || prompts.home;
  function react() {
    setSaved(false);
    setIndex((old) => (old + 1) % tips.length);
    setReacting(false);
    requestAnimationFrame(() => setReacting(true));
  }
  if (hidden)
    return (
      <div className="buddy-hidden-row">
        <button className="text-button" onClick={() => setHidden(false)}>
          <MessageCircle size={16} />
          Show journal buddy
        </button>
      </div>
    );
  return (
    <section
      className={`buddy-bar ${motion ? "" : "motion-off"} ${reacting ? "is-reacting" : ""}`}
      aria-label="Your journal buddy"
    >
      <button
        className="buddy-character"
        onClick={react}
        aria-label={`Tap ${names[kind]} for a prompt`}
      >
        <BuddyDrawing kind={kind} />
        {reacting && (
          <span className="buddy-heart" aria-hidden="true">
            ♥
          </span>
        )}
      </button>
      <div className="buddy-message">
        <p>
          <strong>{names[kind]}</strong>
          <span>your journal buddy</span>
        </p>
        <div className="buddy-speech" role="status" aria-live="polite">
          {saved ? "Saved! Your notes are ready for next time." : tips[index]}
        </div>
        <button className="text-button" onClick={react}>
          Another prompt
        </button>
      </div>
      <div className="buddy-options">
        <div className="buddy-choice" aria-label="Choose your journal buddy">
          {(["dog", "penguin", "sprout"] as Kind[]).map((option) => (
            <button
              key={option}
              aria-label={`Choose ${names[option]} the ${option}`}
              aria-pressed={kind === option}
              className={kind === option ? "selected" : ""}
              onClick={() => {
                setKind(option);
                setReacting(true);
              }}
            >
              <BuddyDrawing kind={option} />
              <span>{names[option]}</span>
            </button>
          ))}
        </div>
        <div className="buddy-small-controls">
          <button onClick={() => setMotion(!motion)} aria-pressed={motion}>
            {motion ? <Pause size={14} /> : <Play size={14} />}Motion{" "}
            {motion ? "on" : "off"}
          </button>
          <button onClick={() => setHidden(true)}>
            <X size={14} />
            Hide
          </button>
        </div>
      </div>
    </section>
  );
}
