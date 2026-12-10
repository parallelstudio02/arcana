import { authorize, json } from "@/lib/api";
import { tarotCards } from "@/lib/tarot";
export async function GET(request: Request) {
  const auth = await authorize(request);
  if (auth.error) return auth.error;
  const params=new URL(request.url).searchParams;
  const cursor=params.get("before") || "";
  const parts=cursor.split("|");
  if(cursor && (parts.length!==2 || !/^\d{4}-\d{2}-\d{2}$/.test(parts[0]) || !/^\d+$/.test(parts[1]))) return json({error:"Invalid reading page."},400);
  const date=parts[0] || "9999-12-31", order=Number(parts[1] || 0);
  const q=(params.get("q") || "").slice(0,200).toLowerCase();
  const cards=tarotCards.filter(c=>c.name.toLowerCase().includes(q)).map(c=>c.id);
  const matchCards=cards.length?` OR EXISTS (SELECT 1 FROM json_each(payload, '$.cards') c WHERE json_extract(c.value,'$.cardId') IN (${cards.map(()=>"?").join(",")}))`:"";
  const sql=`WITH ranked AS (SELECT rowid AS created_order,id,title,date,spread,payload,updated_at,ROW_NUMBER() OVER (PARTITION BY date ORDER BY rowid ASC) AS reading_number FROM readings WHERE user_id=?) SELECT * FROM ranked WHERE (date < ? OR (date = ? AND created_order > ?)) AND (? = '' OR lower(title) LIKE ? OR lower(date) LIKE ? OR lower(COALESCE(json_extract(payload,'$.question'),'')) LIKE ? OR lower(COALESCE(json_extract(payload,'$.mood'),'')) LIKE ? ${matchCards}) ORDER BY date DESC,created_order ASC LIMIT 51`;
  const like=`%${q}%`;
  const result=await auth.db.prepare(sql).bind(auth.user.userId,date,date,order,q,like,like,like,like,...cards).all<{created_order:number;id:string;title:string;date:string;spread:string;payload:string;updated_at:string;reading_number:number}>();
  const rows=result.results.slice(0,50);
  return json({
    readings:rows.map(r=>{const p=JSON.parse(r.payload);return {id:r.id,title:r.title,date:r.date,spread:r.spread,updatedAt:r.updated_at,readingNumber:r.reading_number,question:p.question||"",hasQuestionInk:p.hasQuestionInk ?? (p.questionStrokes||[]).some((s:{erase:boolean})=>!s.erase),cards:p.cards.map((c:{cardId:string})=>c.cardId),mood:p.mood};}),
    next:result.results.length>50?`${rows[49].date}|${rows[49].created_order}`:null,
  });
}
