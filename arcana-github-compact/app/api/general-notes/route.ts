import { authorize, json } from "@/lib/api";
import { generalNotesSchema, initialGeneralNotes } from "@/lib/general-notes";

export async function GET(request: Request) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  const row = await auth.db.prepare("SELECT payload,revision,updated_at FROM general_notes WHERE user_id=?")
    .bind(auth.user.userId).first<{payload:string;revision:number;updated_at:string}>();
  return json(row ? {sections:JSON.parse(row.payload),revision:row.revision,updatedAt:row.updated_at}
    : {sections:initialGeneralNotes,revision:0,updatedAt:null});
}

export async function PUT(request: Request) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  const raw = await request.text();
  if(new TextEncoder().encode(raw).length>250000) return json({error:"These notes are too large. Export a backup before shortening them."},413);
  let parsed;
  try {parsed=generalNotesSchema.safeParse(JSON.parse(raw));} catch {return json({error:"The notes could not be read."},400);}
  if(!parsed.success) return json({error:"Check the section headings and pointers before saving."},400);
  const note=parsed.data, revision=note.revision+1, updatedAt=new Date().toISOString();
  const result=note.revision===0
    ? await auth.db.prepare("INSERT INTO general_notes(user_id,payload,revision,updated_at) VALUES(?,?,?,?) ON CONFLICT(user_id) DO NOTHING")
      .bind(auth.user.userId,JSON.stringify(note.sections),revision,updatedAt).run()
    : await auth.db.prepare("UPDATE general_notes SET payload=?,revision=?,updated_at=? WHERE user_id=? AND revision=?")
      .bind(JSON.stringify(note.sections),revision,updatedAt,auth.user.userId,note.revision).run();
  if(!result.meta.changes) return json({error:"These notes changed on another device. Export your draft, then reload saved notes to see the latest version."},409);
  return json({revision,updatedAt});
}
