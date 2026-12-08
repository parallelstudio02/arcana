import { authorize, json } from "@/lib/api";
import { findCard } from "@/lib/tarot";
import { z } from "zod";
const input = z.object({learned: z.boolean(), learnedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/)});
export async function PUT(request: Request, {params}: {params: Promise<{id:string}>}) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  const {id} = await params;
  if (!findCard(id)) return json({error: "Choose a valid card."}, 400);
  const raw = await request.text();
  if (raw.length > 500) return json({error:"Learning update is too large."},413);
  let parsed;
  try {parsed = input.safeParse(JSON.parse(raw));} catch {return json({error:"Invalid learning update."},400);}
  if (!parsed.success) return json({error:"Check the learning update."},400);
  if(parsed.data.learned) {
    await auth.db.prepare("INSERT INTO card_learning(user_id,card_id,learned_on) VALUES(?,?,?) ON CONFLICT(user_id,card_id) DO NOTHING").bind(auth.user.userId,id,parsed.data.learnedOn).run();
  } else {
    await auth.db.prepare("DELETE FROM card_learning WHERE user_id=? AND card_id=?").bind(auth.user.userId,id).run();
  }
  return json({saved:true});
}
