import type { Reading, Stroke } from "./journal";

// Large vector pages belong in private file storage, not a D1 text cell.
// Every save gets an immutable key, so concurrent devices cannot overwrite ink.
type InkReference = { inkVersion: 1; inkRef: string };
type ReadingInk = { questionStrokes: Stroke[]; strokes: Stroke[]; cards: Stroke[][] };
export type StoredReading = Reading & Partial<InkReference> & { hasQuestionInk?: boolean; hasSketch?: boolean };
const hasInk = (strokes: Stroke[] = []) => strokes.some(stroke => !stroke.erase);
export const MAX_INK_BODY_BYTES = 16_000_000;

export async function readInkBody(request: Request): Promise<string | null> {
  if (Number(request.headers.get("content-length")) > MAX_INK_BODY_BYTES) return null;
  const reader = request.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  const parts: string[] = [];
  let bytes = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > MAX_INK_BODY_BYTES) { await reader.cancel(); return null; }
    parts.push(decoder.decode(value, { stream: true }));
  }
  parts.push(decoder.decode());
  return parts.join("");
}

export async function storeInk(bucket: R2Bucket, userId: string, data: unknown): Promise<InkReference> {
  const inkRef = `${userId}/ink/${crypto.randomUUID()}`;
  await bucket.put(inkRef, JSON.stringify(data), { httpMetadata: { contentType: "application/json" } });
  return { inkVersion: 1, inkRef };
}

async function loadInk<T>(bucket: R2Bucket, userId: string, reference: InkReference): Promise<T> {
  // Never trust an object key supplied by a different account or request body.
  if (!reference.inkRef.startsWith(`${userId}/ink/`)) throw new Error("Invalid private handwriting reference.");
  const object = await bucket.get(reference.inkRef);
  if (!object) throw new Error("Saved handwriting is temporarily unavailable. Please reopen this note.");
  return object.json<T>();
}

export async function storeReadingInk(bucket: R2Bucket, userId: string, reading: Reading): Promise<StoredReading> {
  const questionStrokes = reading.questionStrokes || [];
  const strokes = reading.strokes || [];
  const cards = reading.cards.map(card => card.strokes || []);
  if (!questionStrokes.length && !strokes.length && cards.every(page => !page.length)) return reading;
  const reference = await storeInk(bucket, userId, { questionStrokes, strokes, cards } satisfies ReadingInk);
  return {
    ...reading, ...reference,
    questionStrokes: [], strokes: [],
    hasQuestionInk: hasInk(questionStrokes), hasSketch: hasInk(strokes),
    cards: reading.cards.map(card => ({ ...card, strokes: [], hasSketch: hasInk(card.strokes) })),
  };
}

export async function restoreReadingInk(bucket: R2Bucket, userId: string, stored: StoredReading): Promise<Reading> {
  const { inkVersion, inkRef, hasQuestionInk: _question, hasSketch: _sketch, ...reading } = stored;
  if (inkVersion !== 1 || !inkRef) return { ...reading, questionStrokes: reading.questionStrokes || [], positions: reading.positions || [] };
  const ink = await loadInk<ReadingInk>(bucket, userId, { inkVersion, inkRef });
  return {
    ...reading, questionStrokes: ink.questionStrokes, strokes: ink.strokes,
    cards: reading.cards.map((card, i) => {
      const { hasSketch: _hasSketch, ...fields } = card as typeof card & {hasSketch?: boolean};
      return { ...fields, strokes: ink.cards[i] || [] };
    }),
  };
}

export async function restoreNoteInk(bucket: R2Bucket, userId: string, raw: string): Promise<Stroke[]> {
  const data = JSON.parse(raw) as Stroke[] | InkReference;
  return Array.isArray(data) ? data : loadInk<Stroke[]>(bucket, userId, data);
}

// A failed or stale save must never replace the last successful version.
export async function discardUncommittedInk(bucket: R2Bucket, reference: Partial<InkReference>) {
  if (reference.inkRef) await bucket.delete(reference.inkRef).catch(() => undefined);
}
