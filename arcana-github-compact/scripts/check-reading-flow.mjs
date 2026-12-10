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
if(process.argv.includes('--general-notes')) {await checkGeneralNotes();process.exit(0);}
if(process.argv.includes('--large-ink')) {await checkLargeInk();process.exit(0);}
const base={revision:0,title:'',date:'2099-03-15',spread:'custom',mood:'Calm',question:'',questionStrokes:[],positions:[],impressions:'I feel hopeful. '.repeat(70),reflection:'',revealed:true,cards:[],strokes:[]};
let originalOne,originalTwo;
try {
  for(let i=1;i<=55;i++) {
    const count=i===1?10:i===2?1:3;
    const reading={...base,id:crypto.randomUUID(),question:i===55?'pagination needle question':i===1?'What can I explore?':'',cards:Array.from({length:count},()=>({cardId:'the-star',reversed:false,photo:null})),positions:Array.from({length:count},(_,n)=>`My position ${n+1}`)};
    if(i===1) {
      reading.questionStrokes=['#2563eb','#161616','#dc2626','#15803d'].map((color,n)=>({color,size:5,erase:false,points:[{x:.1+n*.15,y:1.8,p:.5}]}));
      reading.cards=reading.cards.map((c,n)=>({...c,cardId:n===0?'the-world':c.cardId,notes:`My own note for card ${n+1}. `.repeat(60),strokes:n===0?reading.questionStrokes:[],rotation:(n%4)*90}));
    }
    const response=await request('/api/readings/'+reading.id,{method:'PUT',body:JSON.stringify(reading)});
    assert.equal(response.status,200,await response.clone().text());
    const saved=await response.json(); created.push({id:reading.id,revision:saved.revision});
    assert.equal(saved.readingNumber,i);
    if(i===1) {
      const restored=await (await request('/api/readings/'+reading.id)).json();
      assert.deepEqual(restored.questionStrokes,reading.questionStrokes);
      assert.deepEqual(restored.positions,reading.positions);
      assert.equal(restored.cards.length,10);
      assert.deepEqual(restored.cards,reading.cards,'Card notes, their handwriting, and all four rotations should survive save/reopen independently.');
      const history=await (await request('/api/card-history/the-world')).json();
      const ownHistory=history.readings.find(r=>r.id===reading.id);
      assert.equal(ownHistory.notes,reading.cards[0].notes);
      assert.equal(ownHistory.impressions,reading.impressions,'Typed history must show all text beyond 600 characters.');
      assert.equal(ownHistory.hasCardSketch,true);
      const latest=await (await request('/api/card-history/the-world?latest=1')).json();
      assert.equal(latest.readingId,reading.id,'Daily learning should locate the same saved reading.');
      const privateLatest=await (await request('/api/card-history/the-world?latest=1',{headers:{cookie:cookieTwo}})).json();
      assert.notEqual(privateLatest.readingId,reading.id,'Daily learning must not link to another user’s reading.');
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
  for(const payload of [{...base,cards:Array(11).fill(card)},{...base,spread:'daily',cards:[card,card]},{...base,cards:[card],positions:['one','two']},{...base,cards:[{...card,rotation:45}]},{...base,cards:[{...card,notes:'x'.repeat(20001)}]}]) {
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
  console.log('Passed: 1–10 card spreads, question and per-card handwriting/notes, 0/90/180/270-degree photo rotation persistence, card-note history, numeric per-date paging/search, validation, and private per-user learning checklists.');
} finally {
  for(const reading of created) assert.equal((await request(`/api/readings/${reading.id}?revision=${reading.revision}`,{method:'DELETE'})).status,200);
  if(originalOne) await request('/api/learning/ace-of-coins',{method:'PUT',body:JSON.stringify({learned:true,learnedOn:originalOne.learnedOn})});
  console.log('Temporary reading fixtures removed.');
}

async function checkLargeInk() {
  const strokes=Array.from({length:5},(_,s)=>({color:'#2563eb',size:3,erase:s===4,points:Array.from({length:10000},(_,i)=>({x:(i%1200)/1200,y:(i%1500)/700,p:(i%101)/100}))}));
  const id=crypto.randomUUID(), path='/api/readings/'+id;
  const reading={id,revision:0,title:'Large private ink fixture',date:'2099-04-01',spread:'daily',mood:'',question:'Large ink test',questionStrokes:strokes,positions:[],impressions:'',reflection:'',revealed:true,cards:[{cardId:'the-star',reversed:false,photo:null,rotation:90,notes:'Linked to the card.',strokes}],strokes};
  const body=JSON.stringify(reading);
  assert(Buffer.byteLength(body)>1800000,'This must exceed the previous limit.');
  let revision=0;
  const notePath='/api/card-notes/the-star?orientation=reversed';
  const original=await (await request(notePath)).json();let noteRevision=original.revision;
  try {
    let response=await request(path,{method:'PUT',body});
    assert.equal(response.status,200,await response.clone().text());revision=(await response.json()).revision;
    let restored=await (await request(path)).json();
    assert.deepEqual(restored.questionStrokes,strokes);assert.deepEqual(restored.strokes,strokes);assert.deepEqual(restored.cards,reading.cards);
    assert.equal(restored.inkRef,undefined,'Storage references must stay server-side.');
    assert.equal((await request(path,{headers:{cookie:cookieTwo}})).status,404);
    assert.equal((await fetch(origin+path)).status,401);
    const list=await (await request('/api/readings?q=Large%20ink%20test')).json();assert.equal(list.readings.find(r=>r.id===id).hasQuestionInk,true);
    const history=await (await request('/api/card-history/the-star')).json();const item=history.readings.find(r=>r.id===id);
    assert.equal(item.hasQuestionInk,true);assert.equal(item.hasSketch,true);assert.equal(item.hasCardSketch,true);
    assert.equal(item.notes,'Linked to the card.');
    assert.equal((await request(path+'/question')).status,200);
    response=await request(path,{method:'PUT',body:JSON.stringify({...reading,revision,question:'Updated large ink',inkRef:'another-user/ink/fake',inkVersion:1})});
    assert.equal(response.status,200,await response.clone().text());revision=(await response.json()).revision;
    assert.equal((await request(path,{method:'PUT',body})).status,409,'Stale saves cannot overwrite new ink.');
    restored=await (await request(path)).json();assert.equal(restored.question,'Updated large ink');assert.deepEqual(restored.cards[0].strokes,strokes);
    const noteBody=JSON.stringify({text:'Large private card notebook.',strokes,revision:noteRevision});
    assert(Buffer.byteLength(noteBody)>1800000);
    response=await request(notePath,{method:'PUT',body:noteBody});assert.equal(response.status,200,await response.clone().text());noteRevision=(await response.json()).revision;
    const note=await (await request(notePath)).json();assert.deepEqual(note.strokes,strokes);
    assert.notEqual((await (await request(notePath,{headers:{cookie:cookieTwo}})).json()).text,note.text);
    assert.equal((await request(notePath,{method:'PUT',body:noteBody})).status,409);
    assert.deepEqual((await (await request(notePath)).json()).strokes,strokes);
    // Emptying a page must clear stored ink and summary flags too.
    response=await request(path,{method:'PUT',body:JSON.stringify({...reading,revision,questionStrokes:[],strokes:[],cards:reading.cards.map(c=>({...c,strokes:[]}))})});
    assert.equal(response.status,200);revision=(await response.json()).revision;
    restored=await (await request(path)).json();assert.deepEqual(restored.questionStrokes,[]);assert.deepEqual(restored.strokes,[]);assert.deepEqual(restored.cards[0].strokes,[]);
    const cleared=await (await request('/api/readings?q=Large%20ink%20test')).json();assert.equal(cleared.readings.find(r=>r.id===id).hasQuestionInk,false);
    assert.equal((await request(path,{method:'PUT',body:JSON.stringify({...reading,padding:'x'.repeat(16000001)})})).status,413);
    console.log(`Passed: ${Buffer.byteLength(body)}-byte reading with 150,000 exact vector points, large card notebook, private save/reopen, history/preview, stale-save safety, ignored supplied references, clearing ink, and bounded request sizes.`);
  } finally {
    if(revision) assert.equal((await request(path+'?revision='+revision,{method:'DELETE'})).status,200);
    if(noteRevision!==original.revision) assert.equal((await request(notePath,{method:'PUT',body:JSON.stringify({...original,revision:noteRevision})})).status,200);
    console.log('Local large-ink fixtures removed and card note restored.');
  }
}

async function checkGeneralNotes() {
  const before=await (await request('/api/general-notes')).json();
  const secondBefore=await (await request('/api/general-notes',{headers:{cookie:cookieTwo}})).json();
  assert.equal(before.sections.length,5);
  assert.equal((await fetch(origin+'/api/general-notes')).status,401);
  let revision=0;
  try {
    const edited=structuredClone(before);
    const pointers=edited.sections[0].groups[0].pointers;
    pointers[0]='My edited water pointer.';pointers.splice(1,1);pointers.push('My added pointer.');
    let response=await request('/api/general-notes',{method:'PUT',body:JSON.stringify(edited)});
    assert.equal(response.status,200,await response.clone().text());
    revision=(await response.json()).revision;
    const reopened=await (await request('/api/general-notes')).json();
    assert.deepEqual(reopened.sections,edited.sections,'Edits, additions, and removals must survive reopening.');
    assert.equal(reopened.revision,revision);
    const other=await (await request('/api/general-notes',{headers:{cookie:cookieTwo}})).json();
    assert.deepEqual(other.sections,secondBefore.sections,'Other user’s reference must stay private and unchanged.');
    assert.equal((await request('/api/general-notes',{method:'PUT',body:JSON.stringify(edited)})).status,409,'A stale device must not overwrite new edits.');
    assert.equal((await request('/api/general-notes',{method:'PUT',headers:{origin:'https://elsewhere.test'},body:JSON.stringify({...edited,revision})})).status,403);
    const invalid=structuredClone(reopened);invalid.sections[0].groups[0].pointers[0]='x'.repeat(2501);
    assert.equal((await request('/api/general-notes',{method:'PUT',body:JSON.stringify(invalid)})).status,400);
    const duplicate=structuredClone(reopened);duplicate.sections[1].id=duplicate.sections[0].id;
    assert.equal((await request('/api/general-notes',{method:'PUT',body:JSON.stringify(duplicate)})).status,400);
    assert.equal((await request('/api/general-notes',{method:'PUT',body:JSON.stringify({...reopened,padding:'x'.repeat(250000)})})).status,413);
    console.log('Passed: General notes seed, editable/add/remove pointers, save/reopen, private accounts, stale-device conflict protection, origin checks, and input limits.');
  } finally {
    if(revision) assert.equal((await request('/api/general-notes',{method:'PUT',body:JSON.stringify({sections:before.sections,revision})})).status,200);
    console.log('Local General notes restored.');
  }
}
