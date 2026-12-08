import { authorize, json } from "@/lib/api";
import { findCard } from "@/lib/tarot";
import { cardNoteSchema } from "@/lib/card-notes";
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
          strokes: JSON.parse(row.strokes),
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
  const text = await request.text();
  if (new TextEncoder().encode(text).length > 1800000)
    return json(
      {
        error:
          "This note is too large. Export it before simplifying the sketch.",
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
            JSON.stringify(note.strokes),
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
            JSON.stringify(note.strokes),
            revision,
            updatedAt,
            auth.user.userId,
            id,
            side,
            note.revision,
          )
          .run();
  if (!result.meta.changes)
    return json(
      {
        error:
          "These notes changed on another device. Export this draft, then use Reload saved notes to see the latest version.",
      },
      409,
    );
  return json({ revision, updatedAt });
}
