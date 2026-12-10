import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
const source=readFileSync(new URL('../lib/ink-engine.ts',import.meta.url),'utf8');
const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}});
const {samplePoint,appendDirectPoint,drawInk,inputSamples,listenForInk}=await import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'));

const rect={left:100,top:-200,width:600};
const initial=samplePoint({clientX:400,clientY:150,pressure:.7,pointerType:'pen'},rect);
assert.deepEqual(initial,{x:.5,y:1,p:.7});
const end=samplePoint({clientX:430,clientY:430,pressure:0,pointerType:'pen'},rect,initial,true);
assert.equal(end.p,.7,'Lifting a pen must not create a pressure jump.');
assert.equal(end.y,1.8,'Lower-page coordinates keep the old scale.');
assert.equal(samplePoint({clientX:0,clientY:0,pressure:0,pointerType:'pen'},rect,initial).p,.7);
assert.equal(samplePoint({clientX:400,clientY:150,pressure:1,pointerType:'mouse'},rect).p,.5);
const clamped=samplePoint({clientX:9000,clientY:9000,pressure:1,pointerType:'pen'},rect);
assert.equal(clamped.x,1);assert.equal(clamped.y,1600/700);

const toPoint=(x,y,p=.5)=>({x:x/600,y:y/350,p});
// Small shakes and light pressure must be preserved exactly, without averaging.
const direct={color:'#2563eb',size:5,erase:false,points:[]};
const actual=[];
for(let i=0;i<400;i++) {
  const input={clientX:130+i*.05,clientY:50+(i%2?.01:-.01),pressure:.01+(i%7)*.1,pointerType:'pen'};
  const point=samplePoint(input,rect);
  appendDirectPoint(direct,point);actual.push(point);
  assert.equal(point.x,(input.clientX-rect.left)/rect.width);
  assert.equal(point.y,(input.clientY-rect.top)/(rect.width*700/1200));
  assert.equal(point.p,input.pressure);
}
assert.deepEqual(direct.points,actual,'Do not filter small real movements or light pressure.');
const physical=Array.from({length:25005},(_,i)=>toPoint(i/60,120+Math.sin(i/30)*20,.45));
const chunks=[];
let chunk={color:'#161616',size:5,erase:false,points:[]};
for(const point of physical) {
  const result=appendDirectPoint(chunk,point);
  if(result.completed) chunks.push(result.completed);
  chunk=result.stroke;
}
chunks.push(chunk);
assert.equal(chunks.length,3);
assert(chunks.every(s=>s.points.length<=12000));
assert.deepEqual(chunks.flatMap((s,i)=>i?s.points.slice(1):s.points),physical,'Keep every point after the old 12,000-point cutoff.');
for(let i=1;i<chunks.length;i++) assert.deepEqual(chunks[i-1].points.at(-1),chunks[i].points[0],'Chunk boundaries must meet exactly.');
const event={getCoalescedEvents:()=>[]};assert.deepEqual(inputSamples(event),[event]);
const a={},b={};assert.deepEqual(inputSamples({getCoalescedEvents:()=>[a,b]}),[a,b]);
const fallback={};assert.deepEqual(inputSamples(fallback),[fallback]);
const unsupported={getCoalescedEvents(){throw new Error('Not supported');}};assert.deepEqual(inputSamples(unsupported),[unsupported]);

function recorder() {
  const commands=[];
  let path;
  const ctx={beginPath(){path=[];},arc(...args){path.push(['arc',...args]);},moveTo(...args){path.push(['move',...args]);},lineTo(...args){path.push(['line',...args]);},fill(){commands.push(['fill',...path,this.fillStyle,this.globalCompositeOperation]);},stroke(){commands.push(['stroke',...path,this.strokeStyle,this.lineWidth,this.globalCompositeOperation]);}};
  return {ctx,commands};
}
const points=Array.from({length:12000},(_,i)=>toPoint(i/25,150+Math.sin(i/10)*30,.3+(i%5)/10));
for(const erase of [false,true]) {
  const stroke={color:'#2563eb',size:5,erase,points};
  const full=recorder();drawInk(full.ctx,stroke,600);
  const live=recorder(), partial={...stroke,points:[]};
  let count=0,work=0;
  for(const point of points) {
    partial.points.push(point);
    work+=drawInk(live.ctx,partial,600,count);
    count=partial.points.length;
  }
  assert.equal(work,11999,'A long live stroke should draw each segment once.');
  assert.deepEqual(live.commands,full.commands,'Save/reopen must replay the same ink and eraser geometry.');
  assert.equal(drawInk(live.ctx,partial,600,count),0,'No work when there are no new samples.');
}
// A real release/cancel ends ink. Capture loss alone must not cut it off.
const target=new EventTarget();
let active=17,interrupted=0;
const moves=[],ends=[];
const stop=listenForInk(target,{isActive:id=>id===active,isWriting:()=>active!==null,move:e=>moves.push(e.clientX),end:(e,terminal)=>{ends.push(terminal);active=null;},interrupt:()=>{interrupted++;active=null;}});
function fire(type,properties={}) {
  const event=new Event(type,{cancelable:true});
  Object.assign(event,{pointerId:17,pointerType:'pen',buttons:1,pressure:.4,clientX:20,clientY:30,...properties});
  target.dispatchEvent(event);return event;
}
fire('pointermove',{pointerId:99,clientX:999});
assert.deepEqual(moves,[]);
assert.equal(fire('pointermove',{clientX:25}).defaultPrevented,true);
fire('lostpointercapture');
fire('pointermove',{clientX:95});
assert.deepEqual(moves,[25,95]);assert.deepEqual(ends,[]);
fire('pointerup');assert.deepEqual(ends,[true]);
fire('pointermove',{clientX:100});assert.deepEqual(moves,[25,95]);
active=17;fire('pointercancel');assert.equal(ends.at(-1),false);
active=17;assert.equal(fire('touchmove').defaultPrevented,true);
assert.equal(fire('selectstart').defaultPrevented,true,'Writing must not select toolbar labels.');
active=null;assert.equal(fire('touchmove').defaultPrevented,false);
assert.equal(fire('selectstart').defaultPrevented,false,'Other text remains selectable outside active writing.');
active=17;fire('blur');assert.equal(interrupted,1);assert.equal(active,null);
active=17;fire('pointermove',{buttons:0,pressure:0});assert.equal(active,null);
stop();active=17;fire('pointermove',{clientX:123});assert.deepEqual(moves,[25,95],'Unmounted pads must release their listeners.');
assert.equal(fire('selectstart').defaultPrevented,false);
console.log('Passed: unfiltered coordinates and pressure, exact endpoints, continuous 25,005-point strokes, capture-loss/outside-paper tracking, real pen-up/cancel cleanup, palm gesture prevention, coalesced-event fallback, and identical live/save-reopen rendering.');
