import assert from 'node:assert/strict';
const origin=process.env.JOURNAL_TEST_ORIGIN || 'http://127.0.0.1:5173';
if(!['127.0.0.1','localhost'].includes(new URL(origin).hostname)) throw new Error('Local test preview only.');
async function login(username,code) {
  const response=await fetch(origin+'/api/auth/login',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({username,code})});
  assert.equal(response.status,200);
  return response.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ');
}
const cookie=await login('qa-reader-one','local-test-code-one-2026');
const cookieTwo=await login('qa-reader-two','local-test-code-two-2026');
const headers={cookie,origin,'Content-Type':'application/json'};
const created=[];
async function request(path, options={}) {return fetch(origin+path,{...options,headers:{...headers,...options.headers}});}
const base={revision:0,title:'',date:'2099-03-15',spread:'custom',mood:'Calm',question:'',questionStrokes:[],positions:[],impressions:'I feel hopeful.',reflection:'',revealed:true,cards:[],strokes:[]};
let originalOne,originalTwo;
try {
  for(let i=1;i<=55;i++) {
    const count=i===1?10:i===2?1:3;
    const reading={...base,id:crypto.randomUUID(),question:i===55?'pagination needle question':i===1?'What can I explore?':'',cards:Array.from({length:count},()=>({cardId:'the-star',reversed:false,photo:null})),positions:Array.from({length:count},(_,n)=>`My position ${n+1}`)};
    if(i===1) reading.questionStrokes=['#2563eb','#161616','#dc2626','#15803d'].map((color,n)=>({color,size:5,erase:false,points:[{x:.1+n*.15,y:1.8,p:.5}]}));
    const response=await request('/api/readings/'+reading.id,{method:'PUT',body:JSON.stringify(reading)});
    assert.equal(response.status,200,await response.clone().text());
    const saved=await response.json(); created.push({id:reading.id,revision:saved.revision});
    assert.equal(saved.readingNumber,i);
    if(i===1) {
      const restored=await (await request('/api/readings/'+reading.id)).json();
      assert.deepEqual(restored.questionStrokes,reading.questionStrokes);
      assert.deepEqual(restored.positions,reading.positions);
      assert.equal(restored.cards.length,10);
      const preview=await request('/api/readings/'+reading.id+'/question');
      assert.equal(preview.status,200);assert.match(preview.headers.get('content-type'),/image\/svg\+xml/);
      assert.match(await preview.text(),/#2563eb/);
      assert.equal((await request('/api/readings/'+reading.id+'/question',{headers:{cookie:cookieTwo}})).status,404);
      assert.equal((await fetch(origin+'/api/readings/'+reading.id+'/question')).status,401);
    }
  }
  const first=await (await request('/api/readings')).json();
  assert.equal(first.readings.length,50);
  assert.deepEqual(first.readings.map(r=>r.readingNumber),Array.from({length:50},(_,i)=>i+1));
  const second=await (await request('/api/readings?before='+encodeURIComponent(first.next))).json();
  assert.deepEqual(second.readings.filter(r=>r.date===base.date).map(r=>r.readingNumber),[51,52,53,54,55]);
  assert.equal(first.readings[0].question,'What can I explore?');
  assert.equal(first.readings[0].hasQuestionInk,true);
  const searched=await (await request('/api/readings?q=pagination%20needle')).json();
  assert.equal(searched.readings.length,1); assert.equal(searched.readings[0].readingNumber,55);
  assert.equal((await request('/api/readings?before=bad')).status,400);
  const card={cardId:'the-fool',reversed:false,photo:null};
  for(const payload of [{...base,cards:Array(11).fill(card)},{...base,spread:'daily',cards:[card,card]},{...base,cards:[card],positions:['one','two']}]) {
    const id=crypto.randomUUID(); assert.equal((await request('/api/readings/'+id,{method:'PUT',body:JSON.stringify({...payload,id})})).status,400);
  }
  originalOne=(await (await request('/api/learning')).json()).learned.find(r=>r.cardId==='ace-of-coins');
  originalTwo=(await (await request('/api/learning',{headers:{cookie:cookieTwo}})).json()).learned.find(r=>r.cardId==='ace-of-coins');
  assert.equal((await fetch(origin+'/api/learning')).status,401);
  const body=JSON.stringify({learned:true,learnedOn:'2099-03-15'});
  assert.equal((await request('/api/learning/ace-of-coins',{method:'PUT',body})).status,200);
  assert((await (await request('/api/learning')).json()).learned.some(r=>r.cardId==='ace-of-coins'));
  const other=(await (await request('/api/learning',{headers:{cookie:cookieTwo}})).json()).learned.find(r=>r.cardId==='ace-of-coins');
  assert.deepEqual(other,originalTwo);
  assert.equal((await request('/api/learning/ace-of-coins',{method:'PUT',headers:{origin:'https://other.test'},body})).status,403);
  assert.equal((await request('/api/learning/not-a-card',{method:'PUT',body})).status,400);
  assert.equal((await request('/api/learning/ace-of-coins',{method:'PUT',body:JSON.stringify({learned:false,learnedOn:'2099-03-15'})})).status,200);
  assert(!(await (await request('/api/learning')).json()).learned.some(r=>r.cardId==='ace-of-coins'));
  console.log('Passed: 1–10 card custom spreads, saved question ink and positions, numeric per-date reading order across pages, server-side question search, validation, and private per-user learning checklists.');
} finally {
  for(const reading of created) assert.equal((await request(`/api/readings/${reading.id}?revision=${reading.revision}`,{method:'DELETE'})).status,200);
  if(originalOne) await request('/api/learning/ace-of-coins',{method:'PUT',body:JSON.stringify({learned:true,learnedOn:originalOne.learnedOn})});
  console.log('Temporary reading fixtures removed.');
}
