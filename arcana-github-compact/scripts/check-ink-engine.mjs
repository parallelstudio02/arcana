import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
const source=readFileSync(new URL('../lib/ink-engine.ts',import.meta.url),'utf8');
const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}});
const {samplePoint,smoothPoint,drawInk,inputSamples}=await import('data:text/javascript;base64,'+Buffer.from(outputText).toString('base64'));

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
for(const feel of ['balanced','steady']) {
  let previous=toPoint(10,100);
  let filteredVariance=0,rawVariance=0;
  for(let i=1;i<200;i++) {
    const raw=toPoint(10+i*.45,100+(i%2?1.2:-1.2),i%2?.7:.3);
    const next=smoothPoint(raw,previous,600,feel);
    const lag=Math.hypot((next.x-raw.x)*600,(next.y-raw.y)*350);
    assert(lag<=(feel==='balanced'?1.25:2.5)+1e-8,'The smoothing distance must be bounded.');
    filteredVariance+=(next.y*350-100)**2;rawVariance+=(raw.y*350-100)**2;
    previous=next;
  }
  assert(filteredVariance<rawVariance*.95,'Smoothing should reduce small alternating shakes.');
  const raw=toPoint(450,230,.55);
  const fast=smoothPoint(raw,previous,600,feel);
  assert.equal(fast.x,raw.x);assert.equal(fast.y,raw.y,'Fast movement must not trail the tip.');
  const terminal=toPoint(452,231,.55);
  assert.deepEqual(smoothPoint(terminal,fast,600,feel,true),terminal,'Finish at the exact pen-up location.');
}
const raw=toPoint(100,100,.8);
assert.equal(smoothPoint(raw,toPoint(99,99),600,'direct'),raw);
const event={getCoalescedEvents:()=>[]};assert.deepEqual(inputSamples(event),[event]);
const a={},b={};assert.deepEqual(inputSamples({getCoalescedEvents:()=>[a,b]}),[a,b]);
const fallback={};assert.deepEqual(inputSamples(fallback),[fallback]);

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
console.log('Passed: bounded jitter reduction, direct fast movement, exact endpoints, stable lift pressure, coalesced-event fallback, old coordinate scale, and identical incremental/save-reopen pen and eraser rendering. A 12,000-point stroke paints 11,999 segments, once each.');
