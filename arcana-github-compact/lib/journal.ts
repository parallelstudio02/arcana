import { z } from "zod";
export const pointSchema = z.object({
  x: z.number().min(0).max(1),
  // Legacy strokes used a 700px-high page. The taller writing page extends it
  // without rescaling or distorting saved handwriting.
  y: z
    .number()
    .min(0)
    .max(1600 / 700),
  p: z.number().min(0).max(1),
});
export const strokeSchema = z.object({
  color: z.enum(["#263e3a", "#315f68", "#8b6099", "#b16b4e", "#4c738d", "#2563eb", "#161616", "#dc2626", "#15803d"]),
  size: z.number().min(1).max(12),
  erase: z.boolean(),
  points: z.array(pointSchema).max(12000),
});
export const readingSchema = z.object({
  id: z.string().uuid(),
  revision: z.number().int().min(0),
  title: z.string().max(160),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  spread: z.enum(["daily", "three", "situation", "past", "options", "connection", "custom"]),
  mood: z.string().max(32),
  question: z.string().max(4000),
  questionStrokes: z.array(strokeSchema).max(10000).default([]),
  positions: z.array(z.string().max(120)).max(10).default([]),
  readingNumber: z.number().int().positive().optional(),
  impressions: z.string().max(20000),
  reflection: z.string().max(20000),
  revealed: z.boolean(),
  cards: z
    .array(
      z.object({
        cardId: z.string().max(64),
        reversed: z.boolean(),
        photo: z.string().uuid().nullable(),
        rotation: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]).default(0),
        notes: z.string().max(20000).default(""),
        strokes: z.array(strokeSchema).max(10000).default([]),
      }),
    )
    .min(1)
    .max(10),
  strokes: z.array(strokeSchema).max(10000),
});
export type Reading = z.infer<typeof readingSchema>;
export type Stroke = z.infer<typeof strokeSchema>;
export type Point = z.infer<typeof pointSchema>;
export type Summary = {
  id: string;
  title: string;
  date: string;
  spread: Reading["spread"];
  updatedAt: string;
  cards: string[];
  mood: string;
  question: string;
  hasQuestionInk: boolean;
  readingNumber: number;
};
export const spreads = {
  daily: {
    name: "Daily draw",
    count: 1,
    time: "5–10 minutes",
    description: "One card. A gentle place to begin.",
    positions: ["What needs my attention today?"],
    cue: "Shuffle with your day in mind. Draw one card and notice your first reaction.",
  },
  three: {
    name: "Mind, body & spirit",
    count: 3,
    time: "10–15 minutes",
    description: "A little check-in with all of you.",
    positions: [
      "Mind · What am I thinking?",
      "Body · What do I need?",
      "Spirit · What nourishes me?",
    ],
    cue: "Draw three cards, laying them left to right. Let each position give the card a different lens.",
  },
  situation: {
    name: "A way forward",
    count: 3,
    time: "10–15 minutes",
    description: "Explore a situation with fresh eyes.",
    positions: ["The situation", "What supports me", "A next step to consider"],
    cue: "Hold one open-ended question. Draw three cards for the situation, your support, and a possible next step.",
  },
  past: {
    name: "Past, present & future", count: 3, time: "10–15 minutes",
    description: "Explore what led here, where you are, and a possible direction.",
    positions: ["Past", "Present", "Future"],
    cue: "Lay three cards from left to right for past, present, and a possible future.",
  },
  options: {
    name: "Two options", count: 3, time: "10–15 minutes",
    description: "Explore two paths and what to take into account.",
    positions: ["Option 1", "Option 2", "Things to consider"],
    cue: "Think of two options. Draw a card for each, then one for things to consider.",
  },
  connection: {
    name: "A connection", count: 3, time: "10–15 minutes",
    description: "Reflect on the energies in a relationship.",
    positions: ["My energy", "The connection", "Partner energy"],
    cue: "Draw three cards to reflect on your energy, the connection, and your partner's energy.",
  },
  custom: {
    name: "My own question", count: 3, time: "At your own pace",
    description: "Ask an open-ended question and choose 1–10 cards.",
    positions: ["Card 1", "Card 2", "Card 3"],
    cue: "Keep your question in mind as you draw. You can name each card position yourself.",
  },
} as const;
export function readingPositions(reading: Pick<Reading, "spread" | "cards" | "positions">): string[] {
  return reading.cards.map((_, i) => reading.positions?.[i]?.trim() ||
    (spreads[reading.spread].positions as readonly string[])[i] || `Card ${i + 1}`);
}
export function readingLabel(reading: {question?: string; hasQuestionInk?: boolean; questionStrokes?: Stroke[]}): string {
  return reading.question?.trim() || (reading.hasQuestionInk || reading.questionStrokes?.some(s => !s.erase) ? "Handwritten question" : "Daily draw");
}
export function localDate() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
