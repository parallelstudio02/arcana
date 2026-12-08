import { authorize, json } from "@/lib/api";
export async function GET(request: Request) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  const before = new URL(request.url).searchParams.get("before") || "9999";
  const result = await auth.db
    .prepare(
      "SELECT id,title,date,spread,payload,updated_at FROM readings WHERE user_id=? AND (date || '|' || id) < ? ORDER BY date DESC,id DESC LIMIT 51",
    )
    .bind(auth.user.userId, before)
    .all<{
      id: string;
      title: string;
      date: string;
      spread: string;
      payload: string;
      updated_at: string;
    }>();
  const rows = result.results.slice(0, 50);
  return json({
    readings: rows.map((r) => {
      const p = JSON.parse(r.payload);
      return {
        id: r.id,
        title: r.title,
        date: r.date,
        spread: r.spread,
        updatedAt: r.updated_at,
        cards: p.cards.map((c: { cardId: string }) => c.cardId),
        mood: p.mood,
      };
    }),
    next: result.results.length > 50 ? `${rows[49].date}|${rows[49].id}` : null,
  });
}
