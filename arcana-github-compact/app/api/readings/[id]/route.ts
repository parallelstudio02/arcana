import { authorize, json, validId } from "@/lib/api";
import { readingSchema, spreads } from "@/lib/journal";
import { findCard } from "@/lib/tarot";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: Request, context: Context) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  const { id } = await context.params;
  if (!validId(id)) return json({ error: "Invalid reading." }, 400);
  const row = await auth.db
    .prepare("SELECT payload,revision FROM readings WHERE id=? AND user_id=?")
    .bind(id, auth.user.userId)
    .first<{ payload: string; revision: number }>();
  return row
    ? json({ ...JSON.parse(row.payload), revision: row.revision })
    : json({ error: "Reading not found." }, 404);
}
export async function PUT(request: Request, context: Context) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  const { id } = await context.params;
  if (!validId(id)) return json({ error: "Invalid reading." }, 400);
  const text = await request.text();
  if (new TextEncoder().encode(text).length > 1800000)
    return json(
      {
        error:
          "This sketch is too large. Export a backup, then simplify it before saving.",
      },
      413,
    );
  let parsed;
  try {
    parsed = readingSchema.safeParse(JSON.parse(text));
  } catch {
    return json({ error: "Invalid journal data." }, 400);
  }
  if (!parsed.success)
    return json(
      {
        error: "Some journal data could not be saved. Please check the fields.",
      },
      400,
    );
  const r = parsed.data;
  if (
    r.id !== id ||
    r.cards.length !== spreads[r.spread].count ||
    r.cards.some((c) => c.cardId && !findCard(c.cardId))
  )
    return json({ error: "Check your card selections and spread." }, 400);
  const updatedAt = new Date().toISOString();
  const revision = r.revision + 1;
  const payload = JSON.stringify({ ...r, revision });
  if (r.revision === 0) {
    const result = await auth.db
      .prepare(
        "INSERT INTO readings(id,user_id,title,date,spread,payload,revision,updated_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING",
      )
      .bind(
        id,
        auth.user.userId,
        r.title,
        r.date,
        r.spread,
        payload,
        revision,
        updatedAt,
      )
      .run();
    if (!result.meta.changes)
      return json(
        {
          error:
            "This reading already exists. Reopen it from your journal before editing.",
        },
        409,
      );
  } else {
    const result = await auth.db
      .prepare(
        "UPDATE readings SET title=?,date=?,spread=?,payload=?,revision=?,updated_at=? WHERE id=? AND user_id=? AND revision=?",
      )
      .bind(
        r.title,
        r.date,
        r.spread,
        payload,
        revision,
        updatedAt,
        id,
        auth.user.userId,
        r.revision,
      )
      .run();
    if (!result.meta.changes)
      return json(
        {
          error:
            "A newer version was saved on another device. Export this draft, then reopen the latest reading from your journal.",
        },
        409,
      );
  }
  return json({ revision, updatedAt });
}
export async function DELETE(request: Request, context: Context) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  const { id } = await context.params;
  if (!validId(id)) return json({ error: "Invalid reading." }, 400);
  const revision = Number(new URL(request.url).searchParams.get("revision"));
  if (!Number.isInteger(revision) || revision < 1)
    return json({ error: "Reopen this reading before deleting." }, 400);
  const result = await auth.db
    .prepare("DELETE FROM readings WHERE id=? AND user_id=? AND revision=?")
    .bind(id, auth.user.userId, revision)
    .run();
  return result.meta.changes
    ? json({ deleted: true })
    : json(
        {
          error:
            "This reading changed on another device. Reopen it before deleting.",
        },
        409,
      );
}
