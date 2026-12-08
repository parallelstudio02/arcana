import { authorize, json } from "@/lib/api";
export async function GET(request: Request) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  const rows = await auth.db.prepare("SELECT card_id AS cardId, learned_on AS learnedOn FROM card_learning WHERE user_id=?").bind(auth.user.userId).all();
  return json({learned: rows.results});
}
