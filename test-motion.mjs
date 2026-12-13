import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';

const ctx={window:{}};
for(const file of ['resident','wildlife','figure']){
  runInNewContext(readFileSync('dist/'+file+'.js','utf8'),ctx)
}
const {LakeLife:life,LakeModel:model}=ctx.window;
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const go=(l,job)=>{
  if(job==='cook'&&!l.s.bag.length)l.s.bag=[0];
  assert(l.choose(job));
};
let min=Infinity;
for(const node of life.nodes){
  if(!node.prev)continue;
  const a=node.prev.p,b=node.p;
  for(let k=0;k<=100;k++){
    const p=a.map((x,i)=>x+(b[i]-x)*k/100);
    const margin=life.clearance(p);
    assert(margin>=.18,'Route too close to furniture or pavilion '+JSON.stringify(p));
    min=Math.min(min,margin);
    if(node.kind==='stair')assert(Math.abs(a[1]-b[1])<.17);
  }
}
assert.equal(life.paths.tree.filter(node=>node.kind==='stair').length,13);
assert(!life.paths.tree.some(node=>node.kind==='door'));
assert(life.paths.hall.some(node=>node.kind==='door'));
const goals=['fish','cook','hall','tree','sleep'];
const tick=(l,dt)=>{
  const old=l.s.pos;
  const s=l.tick(dt);
  assert(!s.blocked);
  assert(s.pos.every(Number.isFinite));
  assert(distance(s.pos,old)<=dt*2.05+.001,'Root jump '+old+' to '+s.pos);
  if(s.walk&&!s.pose)assert(life.clearance(s.pos)>=.18);
  if(s.quilt>0){
    assert.equal(s.pose,'sleep');
    assert(s.recline>.61);
    assert.equal(s.cover,0)
  }
  assert(!(s.gear&&s.pos[1]>.34));
  assert(s.cover>=0&&s.cover<=1);
};
function arrive(l,job){
  for(let k=0;k<500;k++){
    tick(l,.05);
    const s=l.s;
    if(s.age>.05&&s.job===job&&s.pose===job&&s.rest===1){
      assert(distance(s.pos,life.seats[job])<.001);
      if(job==='sleep')assert.equal(s.quilt,1);
      return
    }
  }
  throw Error('Unreachable destination '+job+' '+l.s.pos)
}
for(const a of goals)for(const b of goals){
  const l=life.create();
  go(l,a);arrive(l,a);go(l,b);arrive(l,b)
}
for(const fps of [12,24,60,120]){
  const l=life.create();
  l.s.season=3;go(l,'sleep');
  for(let k=0;k<fps*140;k++){
    if([.3,4.4,10.75,17.3,19.7,27.9,42.1,63.4].some(t=>Math.round(t*fps)===k))l.shelter(!l.s.shelter);
    if(k%Math.ceil(fps*2.34)===0&&k/fps>21)go(l,goals[Math.floor(k/fps*13)%5]);
    tick(l,1/fps);
  }
  l.shelter(false);go(l,'sleep');arrive(l,'sleep');
  l.shelter(true);arrive(l,'hall');assert.equal(l.s.cover,1);
  l.shelter(false);arrive(l,'sleep');
  for(let season=0;season<4;season++){
    l.s.season=season;
    const m=model(l.s,true);
    assert(m.count*3<=m.vertices.length);
    assert(m.vertices.slice(0,m.count*3).every(Number.isFinite));
    assert(m.actorStart>0)
  }
}
// Changing plans partway through sitting down must not complete the move instantly.
for(let n=0;n<=94;n++){
  const l=life.create();go(l,'sleep');l.tick(13+n*.05);
  go(l,n%2?'tree':'fish');
  for(let j=0;j<50;j++)tick(l,1/60);
  l.shelter(true);arrive(l,'hall')
}
console.log('25 trips, 95 interruptions and 4 frame rates passed. Minimum walking clearance',min.toFixed(3));
