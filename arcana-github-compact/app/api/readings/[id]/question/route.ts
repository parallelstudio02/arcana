import { authorize, validId, json } from "@/lib/api";
import { strokeSchema } from "@/lib/journal";
import { restoreReadingInk } from "@/lib/ink-storage";
export async function GET(request:Request,{params}:{params:Promise<{id:string}>}) {
  const auth=await authorize(request);
  if(auth.error) return auth.error;
  const {id}=await params;
  if(!validId(id)) return json({error:"Invalid reading."},400);
  const row=await auth.db.prepare("SELECT payload FROM readings WHERE id=? AND user_id=?").bind(id,auth.user.userId).first<{payload:string}>();
  if(!row) return json({error:"Reading not found."},404);
  const reading=await restoreReadingInk(auth.bucket,auth.user.userId,JSON.parse(row.payload));
  const parsed=strokeSchema.array().max(10000).safeParse(reading.questionStrokes || []);
  if(!parsed.success) return json({error:"Question preview unavailable."},400);
  const points=parsed.data.filter(s=>!s.erase).flatMap(s=>s.points);
  let left=1200,top=1600,right=0,bottom=0;
  for(const p of points) {left=Math.min(left,p.x*1200);top=Math.min(top,p.y*700);right=Math.max(right,p.x*1200);bottom=Math.max(bottom,p.y*700);}
  const box=points.length?`${left-20} ${top-20} ${Math.max(60,right-left+40)} ${Math.max(50,bottom-top+40)}`:'0 0 1200 150';
  const paths=parsed.data.map(s=>{
    const width=s.erase?26:s.size;
    if(!s.points.length) return '';
    if(s.points.length===1) {const p=s.points[0];return `<circle cx="${p.x*1200}" cy="${p.y*700}" r="${width/2}" fill="${s.erase?'white':s.color}"/>`;}
    const d=s.points.map((p,i)=>`${i?'L':'M'}${p.x*1200},${p.y*700}`).join(' ');
    return `<path d="${d}" fill="none" stroke="${s.erase?'white':s.color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }).join('');
  return new Response(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}"><title>Your handwritten question</title>${paths}</svg>`,{headers:{'Content-Type':'image/svg+xml','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; style-src 'none'",'X-Content-Type-Options':'nosniff'}});
}
