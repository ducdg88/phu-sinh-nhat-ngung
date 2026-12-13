import {readFileSync as read} from 'node:fs';
import {Script,runInNewContext} from 'node:vm';
import {strict as assert} from 'node:assert';
const src=name=>read('dist/'+name+'.js','utf8');
for(const file of ['figure','resident','controls','webgl-person','software','music','wildlife','office','climate'])new Script(src(file));
for(const a of ['lake','near'])for(let i=0;i<(a==='lake'?48:3);i++)assert.equal(read('dist/depth/'+a+i+'.png').toString('ascii',1,4),'PNG');
const scene={window:{}};
runInNewContext(src('wildlife')+'\n'+src('resident')+'\n'+src('figure'),scene);
const {LakeLife,LakeModel}=scene.window;
const L=LakeLife.create(),jobs=new Set(),stages=new Set(),kinds=new Set();
assert(!L.choose('cook'));
for(let i=0;i<7000;i++){
  const s=L.tick(.1);
  if(!s.walk)jobs.add(s.job);
  stages.add(s.stage);
  if(s.stage==='catch')kinds.add(s.kind);
  assert(!s.bag.includes(1));
  if(i%80===0){
    const {vertices,count,colors}=LakeModel(s);
    assert(count>3000&&count*3<=vertices.length);
    assert(vertices.slice(0,count*3).every(Number.isFinite));
    assert(colors.slice(0,count*3).every(Number.isFinite));
  }
}
assert.equal(jobs.size,5);assert.equal(kinds.size,4);
for(const key of ['bait','cast','wait','reel','catch','keep','release'])assert(stages.has(key));
assert(L.s.cooked>0&&L.s.released>0);
const fisher=LakeLife.create();
fisher.choose('fish');
fisher.tick(16.3);fisher.decide(false);
assert.equal(fisher.s.released,1);assert(!fisher.s.bag.length);
fisher.tick(17.6);assert.equal(fisher.s.kind,1);fisher.decide(true);assert(!fisher.s.bag.length);assert.equal(fisher.s.released,2);
fisher.tick(17.8);fisher.decide(true);assert.equal(fisher.s.bag.length,1);
assert(fisher.choose('cook'));fisher.tick(16.4);assert.equal(fisher.s.cooked,1);
const worker=LakeLife.create();worker.choose('work');worker.tick(16);assert.equal(worker.s.job,'tree');assert(!worker.s.walk);
worker.tick(89);assert.equal(worker.s.job,'hall');assert(!worker.s.walk);
worker.choose('auto');worker.tick(18);assert.equal(worker.s.job,'fish');assert(!worker.s.walk);
console.log('Resident verified across all fish, locations, occupations and walking paths.');
const els={},events={},apiEvents={},windowEvents={};
const el=id=>els[id]??={inert:true,paused:true,value:'38',setAttribute(k,v){this[k]=v},querySelector(t){return el(id+t)},addEventListener(t,cb){events[id+t]=cb},replaceChildren(){},play(){this.paused=false;return Promise.resolve()},pause(){this.paused=true}};
const assertPlaying=()=>assert.equal(el('play')['aria-label'],'Tạm dừng');
const assertPaused=()=>assert.equal(el('play')['aria-label'],'Phát nhạc');
let index=2,skips=0,plays=0,pauses=0,now=0,volume;
const reset=()=>{};
const widget={bind(k,fn){apiEvents[k]=fn},getCurrentSoundIndex(fn){fn(index)},getSounds(fn){fn([1346878084,1266748558,1264690414,1264175044,1264143799].map(id=>({id})))},play(){plays++},pause(){pauses++},skip(i){index=i;skips++},setVolume(n){volume=n}};
const Widget=Object.assign(()=>widget,{Events:new Proxy({},{get(_,prop){return prop}})});
const timers=new Set();
function advance(t){
  now+=t;
  for(const timer of [...timers])if(timer.at<=now&&timers.delete(timer))timer.cb();
}
const context={
  document:{getElementById:el,createElement:el,addEventListener:reset},window:{SC:{Widget},addEventListener(t,fn){windowEvents[t]=fn}},
  navigator:{onLine:true},URLSearchParams,setInterval:reset,
  setTimeout(cb,dt){const timer={at:now+dt,cb};timers.add(timer);return timer},clearTimeout(id){timers.delete(id)}
};
runInNewContext(src('music'),context);
assertPaused();
advance(60000);
assert.equal(plays,0);assert(el('lotus').paused);
assert(!events.gardenpointerup&&!events.workclick);
assert.equal(el('lotus').volume,.15);
el('play').onclick(); // pause during network startup
el('play').onclick();
apiEvents.READY();
assertPaused();
advance(18000);assert.equal(plays,0);assert(el('lotus').paused);
el('play').onclick();
assert.equal(el('song').textContent,'Tiệc Trà Sao');
assert.equal(volume,15);
const sound=(n=500)=>{apiEvents.PLAY();apiEvents.PLAY_PROGRESS({currentPosition:n});assertPlaying()};
sound();
el('volume').value='69';el('volume').oninput();assert.equal(volume,69);
apiEvents.PAUSE();apiEvents.FINISH();index=3;advance(700);
assert.equal(skips,0);sound(501);assert.equal(el('song').textContent,'Ngôi sao sáng nhất bầu trời đêm');
el('next').onclick();assert.equal(index,4);sound(502);
apiEvents.FINISH();apiEvents.PAUSE();advance(700);assert.equal(index,0);
sound();assert.equal(el('song').textContent,'Thanh Hoa Sứ');
el('prev').onclick();assert.equal(index,4);sound(504);
el('play').onclick();assertPaused();assert(pauses>0);
const p=plays;events.gardenpointerup?.();events.workclick?.();apiEvents.FINISH();advance(20000);assert.equal(plays,p);assertPaused();
el('play').onclick();sound(514);
context.navigator.onLine=false;windowEvents.offline();assert(!el('lotus').paused);
context.navigator.onLine=true;windowEvents.online();apiEvents.READY();sound(31);assert(el('lotus').paused);
assert(read('dist/lotus.mp3').length>1000000);
assert(read('dist/index.html','utf8').includes('src="lotus.mp3" loop'));
console.log('SoundCloud verified with simulated finish, native advance, wrap, pause, volume, network loss and recovery.');
const rain=LakeLife.create();
rain.choose('fish');rain.tick(16.5);rain.shelter(true);rain.tick(20);
assert.equal(rain.s.job,'hall');assert.equal(rain.s.walk,0);assert.equal(rain.s.released,1);
rain.tick(125);assert.equal(rain.s.job,'hall');
rain.shelter(false);rain.tick(19);assert.equal(rain.s.job,'fish');assert.equal(rain.s.walk,0);
for(const mode of ['tree','hall','sleep','work','auto']){
  rain.choose(mode);rain.tick(5);rain.shelter(true);rain.tick(20);
  assert.equal(rain.s.job,'hall');assert.equal(rain.s.walk,0);
  rain.shelter(false);rain.tick(18);
  assert.equal(rain.s.job,mode==='auto'?'fish':mode==='work'?'tree':mode)
}
const sample=LakeLife.create();
function animalPose(t,tag){
  const m=LakeModel({...sample.s,t},true);
  const group=m.parts.filter(x=>x.tag===tag),span=group[0];
  assert.equal(group.length,tag==='bird'?4:23);assert(m.pool>0&&m.pool<m.count);
  return Array.from(m.vertices.slice(span.start,span.end));
}
assert.notDeepEqual(animalPose(0,'pool'),animalPose(1,'pool'));
assert.notDeepEqual(animalPose(0,'bird'),animalPose(1,'bird'));
const perch=animalPose(15,'bird'),rest=animalPose(17,'bird');
assert(Math.abs(perch[0]-rest[0])<.01);
console.log('Rain, return from shelter, bird flight and landing, underwater motion verified.');
for(const t of [0,11,24,72,133]){
  const state=LakeModel({...sample.s,t},true);
  for(let j=1;j<state.pool*3;j+=3)assert(state.vertices[j]<0,'Aquatic wildlife must remain below the pond surface');
}
const walker=LakeLife.create();
for(const mode of ['tree','fish']){
  walker.choose(mode);
  for(let j=0;j<380;j++){
    const s=walker.tick(.05);
    if(s.walk)assert(Math.hypot(s.pos[0]+.864,s.pos[2]+.572)>.241,'Walk around the pillow');
  }
}
console.log('Checked the waterline and both approaches to the daybed.')
