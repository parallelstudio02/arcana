import { authorize, json } from "@/lib/api";
import { findCard } from "@/lib/tarot";
import type { Reading } from "@/lib/journal";
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  const { id } = await params;
  if (!findCard(id)) return json({ error: "Choose a valid card." }, 400);
  if(new URL(request.url).searchParams.get("latest")==="1") {
    const row=await auth.db.prepare("SELECT id FROM readings WHERE user_id=? AND EXISTS (SELECT 1 FROM json_each(readings.payload, '$.cards') AS c WHERE json_extract(c.value, '$.cardId')=?) ORDER BY updated_at DESC,rowid DESC LIMIT 1").bind(auth.user.userId,id).first<{id:string}>();
    return json({readingId:row?.id || null});
  }
  const before = new URL(request.url).searchParams.get("before") || "9999";
  const result = await auth.db
    .prepare(
      "SELECT id,title,date,payload FROM readings WHERE user_id=? AND (date || '|' || id) < ? AND EXISTS (SELECT 1 FROM json_each(readings.payload, '$.cards') AS c WHERE json_extract(c.value, '$.cardId')=?) ORDER BY date DESC,id DESC LIMIT 7",
    )
    .bind(auth.user.userId, before, id)
    .all<{ id: string; title: string; date: string; payload: string }>();
  const rows = result.results.slice(0, 6);
  return json({
    readings: rows.map((row) => {
      const r = JSON.parse(row.payload) as Reading;
      return {
        id: row.id,
        title: row.title,
        question: r.question || "",
        hasQuestionInk: (r as Reading & {hasQuestionInk?:boolean}).hasQuestionInk ?? (r.questionStrokes || []).some(s=>!s.erase),
        date: row.date,
        reversed: !!r.cards.find((c) => c.cardId === id)?.reversed,
        notes: (r.cards.find(c=>c.cardId===id)?.notes || "").slice(0,600),
        hasCardSketch: (r.cards.find(c=>c.cardId===id) as (Reading['cards'][number] & {hasSketch?:boolean}) | undefined)?.hasSketch ?? (r.cards.find(c=>c.cardId===id)?.strokes || []).some(s=>!s.erase),
        impressions: r.impressions.slice(0, 600),
        reflection: r.reflection.slice(0, 600),
        hasSketch: (r as Reading & {hasSketch?:boolean}).hasSketch ?? r.strokes.some((s) => !s.erase),
      };
    }),
    next: result.results.length > 6 ? `${rows[5].date}|${rows[5].id}` : null,
  });
}
