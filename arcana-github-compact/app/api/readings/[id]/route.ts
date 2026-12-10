import { authorize, json, validId } from "@/lib/api";
import { readingSchema, spreads } from "@/lib/journal";
import { findCard } from "@/lib/tarot";
import { readInkBody, storeReadingInk, restoreReadingInk, discardUncommittedInk, type StoredReading } from "@/lib/ink-storage";
type Context = { params: Promise<{ id: string }> };
export async function GET(request: Request, context: Context) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  const { id } = await context.params;
  if (!validId(id)) return json({ error: "Invalid reading." }, 400);
  const row = await auth.db
    .prepare("SELECT payload,revision,(SELECT COUNT(*) FROM readings b WHERE b.user_id=readings.user_id AND b.date=readings.date AND b.rowid<=readings.rowid) AS reading_number FROM readings WHERE id=? AND user_id=?")
    .bind(id, auth.user.userId)
    .first<{ payload: string; revision: number; reading_number:number }>();
  return row
    ? json({...await restoreReadingInk(auth.bucket, auth.user.userId, JSON.parse(row.payload)), revision: row.revision,readingNumber:row.reading_number })
    : json({ error: "Reading not found." }, 404);
}
export async function PUT(request: Request, context: Context) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  const { id } = await context.params;
  if (!validId(id)) return json({ error: "Invalid reading." }, 400);
  const text = await readInkBody(request);
  if (text === null)
    return json(
      {
        error:
          "This reading exceeds the 16 MB handwriting limit. Your draft is still here; export a backup before splitting it into another reading.",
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
    (r.spread !== "custom" && r.cards.length !== spreads[r.spread].count) ||
    (r.positions.length > 0 && r.positions.length !== r.cards.length) ||
    r.cards.some((c) => c.cardId && !findCard(c.cardId))
  )
    return json({ error: "Check your card selections and spread." }, 400);
  const updatedAt = new Date().toISOString();
  const revision = r.revision + 1;
  let stored: StoredReading;
  try {
    stored = await storeReadingInk(auth.bucket, auth.user.userId, { ...r, revision });
  } catch {
    return json({ error: "Handwriting could not be saved. Your draft is still here; please try again." }, 503);
  }
  const payload = JSON.stringify(stored);
  try {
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
    if (!result.meta.changes) {
      await discardUncommittedInk(auth.bucket, stored);
      return json(
        {
          error:
            "This reading already exists. Reopen it from your journal before editing.",
        },
        409,
      );
    }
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
    if (!result.meta.changes) {
      await discardUncommittedInk(auth.bucket, stored);
      return json(
        {
          error:
            "A newer version was saved on another device. Export this draft, then reopen the latest reading from your journal.",
        },
        409,
      );
    }
  }
  } catch {
    // Keep the immutable object: the database may have committed even when its
    // acknowledgement was interrupted. A retry will use revision protection.
    return json({ error: "The save could not be confirmed. Keep this draft open and try again." }, 503);
  }
  const number = await auth.db.prepare("SELECT COUNT(*) AS count FROM readings WHERE user_id=? AND date=? AND rowid <= (SELECT rowid FROM readings WHERE id=? AND user_id=?)").bind(auth.user.userId,r.date,id,auth.user.userId).first<{count:number}>();
  return json({ revision, updatedAt, readingNumber:number?.count });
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
