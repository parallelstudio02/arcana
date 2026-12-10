import { authorize, json } from "@/lib/api";
import { findCard } from "@/lib/tarot";
import { cardNoteSchema } from "@/lib/card-notes";
import { readInkBody, storeInk, restoreNoteInk, discardUncommittedInk } from "@/lib/ink-storage";
type Context = { params: Promise<{ id: string }> };
function orientation(request: Request) {
  return new URL(request.url).searchParams.get("orientation") || "upright";
}
export async function GET(request: Request, { params }: Context) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  const { id } = await params,
    side = orientation(request);
  if (!findCard(id) || !["upright", "reversed"].includes(side))
    return json({ error: "Choose a valid card and orientation." }, 400);
  const row = await auth.db
    .prepare(
      "SELECT text,strokes,revision,updated_at FROM card_notes WHERE user_id=? AND card_id=? AND orientation=?",
    )
    .bind(auth.user.userId, id, side)
    .first<{
      text: string;
      strokes: string;
      revision: number;
      updated_at: string;
    }>();
  return json(
    row
      ? {
          text: row.text,
          strokes: await restoreNoteInk(auth.bucket, auth.user.userId, row.strokes),
          revision: row.revision,
          updatedAt: row.updated_at,
        }
      : { text: "", strokes: [], revision: 0, updatedAt: null },
  );
}
export async function PUT(request: Request, { params }: Context) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  const { id } = await params,
    side = orientation(request);
  if (!findCard(id) || !["upright", "reversed"].includes(side))
    return json({ error: "Choose a valid card and orientation." }, 400);
  const text = await readInkBody(request);
  if (text === null)
    return json(
      {
        error:
          "This note exceeds the 16 MB handwriting limit. Your draft is still here; export a backup before splitting it into another note.",
      },
      413,
    );
  let parsed;
  try {
    parsed = cardNoteSchema.safeParse(JSON.parse(text));
  } catch {
    return json({ error: "The note could not be read." }, 400);
  }
  if (!parsed.success)
    return json({ error: "Check the note and sketch before saving." }, 400);
  const note = parsed.data,
    revision = note.revision + 1,
    updatedAt = new Date().toISOString();
  let stored;
  try {
    stored = note.strokes.length ? await storeInk(auth.bucket, auth.user.userId, note.strokes) : null;
  } catch {
    return json({ error: "Handwriting could not be saved. Your draft is still here; please try again." }, 503);
  }
  const strokes = JSON.stringify(stored || []);
  try {
  const result =
    note.revision === 0
      ? await auth.db
          .prepare(
            "INSERT INTO card_notes(user_id,card_id,orientation,text,strokes,revision,updated_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(user_id,card_id,orientation) DO NOTHING",
          )
          .bind(
            auth.user.userId,
            id,
            side,
            note.text,
            strokes,
            revision,
            updatedAt,
          )
          .run()
      : await auth.db
          .prepare(
            "UPDATE card_notes SET text=?,strokes=?,revision=?,updated_at=? WHERE user_id=? AND card_id=? AND orientation=? AND revision=?",
          )
          .bind(
            note.text,
            strokes,
            revision,
            updatedAt,
            auth.user.userId,
            id,
            side,
            note.revision,
          )
          .run();
  if (!result.meta.changes) {
    if (stored) await discardUncommittedInk(auth.bucket, stored);
    return json(
      {
        error:
          "These notes changed on another device. Export this draft, then use Reload saved notes to see the latest version.",
      },
      409,
    );
  }
  } catch {
    return json({ error: "The save could not be confirmed. Keep this draft open and try again." }, 503);
  }
  return json({ revision, updatedAt });
}
