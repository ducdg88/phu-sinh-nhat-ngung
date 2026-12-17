import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const ctx={window:{}}
for(const name of ['resident','wildlife','figure','boat']){
  runInNewContext(readFileSync('dist/'+name+'.js','utf8'),ctx)
}
const {LakeLife,LakeModel,createLakeBoat}=ctx.window
function setup(initial){
  const life=LakeLife.create(initial)
  life.s.boat=createLakeBoat()
  life.choose('boat')
  return life
}
function checkMesh(s){
  for(const soft of [true,false]){
    const m=LakeModel(s,soft)
    assert(m.count*3<=m.vertices.length)
    assert(m.vertices.subarray(0,m.count*3).every(Number.isFinite))
    assert(m.colors.subarray(0,m.count*3).every(Number.isFinite))
    const part=m.parts.find(p=>p.tag==='boat')
    assert(part&&part.start<m.actorStart&&m.actorStart<part.end)
    assert(!m.parts.some(p=>p.tag==='person'),'No second resident on the island')
    if(s.light==='lantern')assert(m.parts.some(p=>p.tag==='lantern'))
    if(s.boat.visit&&Math.abs(s.boat.clock-s.boat.visit.start-3)<.3){
      assert(m.parts.some(p=>p.tag==='dolphin'))
    }
  }
}
for(const fps of [12,30,60,120]){
  const life=setup('tree'),s=life.s,b=s.boat,dt=1/fps
  b.thrust=1
  let walking=false,boarding=false
  for(let k=0;k<25*fps&&b.phase!=='free';k++){
    const before=s.pos
    life.tick(dt)
    if(s.walk&&s.pos[2]>3.9)walking=true
    if(s.pose==='boat'&&s.rest<1)boarding=true
    if(b.afloat)assert(s.pose==='boat'&&s.rest===1)
    else assert.equal(b.x,LakeLife.seats.boat[0])
    assert(Math.hypot(...s.pos.map((n,j)=>n-before[j]))<dt*3.5)
  }
  assert(walking&&boarding&&b.phase==='free')
  // Steer tangent to the island at constant throttle through all four quadrants.
  const quadrants=new Set()
  for(let k=0;k<24*fps;k++){
    const target=Math.atan2(b.x,b.z)+Math.PI/2
    b.turn=Math.atan2(Math.sin(target-b.yaw),Math.cos(target-b.yaw))*3
    life.tick(dt)
    quadrants.add([Math.sign(b.x),Math.sign(b.z)].join(':'))
    assert.equal(s.pos[0],b.x);assert.equal(s.pos[2],b.z);assert.equal(s.yaw,b.yaw)
    assert(b.camera>.98&&Math.hypot(b.cx-b.x,b.cz-b.z)<.45)
    assert(Math.hypot(b.x,b.z)>=5.96-1e-6&&Math.hypot(b.x,b.z)<=13+1e-6)
    if(k===6*fps){
      assert(b.visit);s.light='lantern';checkMesh(s)
    }
    if(k===13*fps){assert.equal(b.visit,null);life.shelter(true)}
    if(k===15*fps){assert.equal(s.pose,'boat');life.shelter(false)}
  }
  assert.equal(quadrants.size,4)
  assert(b.stroke>20)
  b.turn=b.thrust=0
  life.choose('hall')
  for(let k=0;k<45*fps&&s.pose!=='hall';k++){
    const before=s.pos
    life.tick(dt)
    assert(Math.hypot(...s.pos.map((n,j)=>n-before[j]))<dt*3.5,'Return must not teleport')
    if(b.afloat)assert.equal(s.pose,'boat')
  }
  assert.equal(b.phase,'pier');assert.equal(s.pose,'hall');assert.equal(b.camera,0)
}
for(const delay of [.4,1.8,2.8,3.1,4.4,5,10,35]){
  const life=setup('fish')
  life.tick(delay);life.choose('fish');life.tick(11)
  assert.equal(life.s.pose,'fish')
  assert.equal(life.s.boat.phase,'pier')
}
console.log('Boarding, paddle, camera through 4 quadrants, dolphin, lanterns, weather, docking and interrupted trips passed.')
