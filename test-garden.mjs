// Run the actual scene, geometry generators, camera loop and seasonal uniforms.
// Replace only the final GPU interface. This test does not compare GPU pixels.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const src=name=>readFileSync('dist/'+name+'.js','utf8')
let frame,post,visible
const events={}
const canvas={getContext(){return {}},style:{},classList:{add(){},remove(){}},addEventListener(){}}
const window={addEventListener(key,fn){events[key]=fn}}
const document={querySelector:()=>canvas,addEventListener(){},body:{dataset:{}}}
const windowSizes=[]
const renderer={getDrawingBufferSize(){},setClearColor(){},setRenderTarget(){},setSize(w,h){windowSizes.push([w,h])},render(scene,camera){
  const material=scene.children[0]?.material
  if(material?.uniforms?.foreground)post=material.fragmentShader
  if(scene.children.length>=8)visible=scene.children.length
}}
for(const name of ['camera','resident','boat','wildlife','figure'])runInNewContext(src(name),{window})
const life=window.LakeLife.create('tree')
life.s.boat=window.createLakeBoat()
const controls=window.gardenControls={life,scenic:true,paint(){}}
const original=src('garden')
const fixture=original.replace('new Sd({canvas:i,context:i.getContext("webgl2"),alpha:!1})','testRenderer')
assert.notEqual(original,fixture)
const init=new Function('window','document','matchMedia','requestAnimationFrame','testRenderer',
  'devicePixelRatio','innerWidth','innerHeight',fixture+'\n'+
  'return {load(){'+src('webgl-person')+'\n},read(){return {eye:Mr.position.toArray(),aim:Sr.toArray(),'+
  'orbit:{...ks},season:mn.season.value.toArray(),fish:qi.fish.scene.children.map(f=>f.scale.toArray()),'+
  'bank:mn.bank.value,angle:Mr.fov}},size(w,h){innerWidth=w;innerHeight=h;qi.resize()}}')
const garden=init(window,document,()=>({matches:false}),fn=>frame=fn,renderer,1,1363,936)
let clock=10
function advance(n=1){for(let i=0;i<n;i++)frame(clock+=50)}
const snapshot=()=>({...garden.read(),post,visible})
const sizes=[[1363,936],[1920,1080],[390,844],[820,1180],[320,920]]
const expected=sizes.map(([w,h])=>{
  garden.size(w,h);advance()
  const ref=snapshot()
  assert.deepEqual(ref.orbit,{yaw:0,tilt:.304,zoom:1,focus:0})
  assert.deepEqual(ref.season,[1,0,0,0])
  assert.equal(ref.angle,18)
  assert.equal(ref.bank,1)
  assert(post?.includes('grain'))
  const distance=Math.hypot(...ref.eye.map((v,i)=>v-ref.aim[i]))
  assert(Math.abs(window.lakeView.width(w,h)-1.5*h*39/distance)<.0001)
  return ref
})
window.lakePerf={scale:1,frame(){}}
garden.load()
for(const [index,[w,h]] of sizes.entries()){
  garden.size(w,h);window.lakePerf.resize();advance()
  assert.deepEqual(snapshot(),expected[index])
  window.lakePerf.scale=.68;window.lakePerf.resize();advance()
  assert.deepEqual(windowSizes.at(-1),[Math.round(w*.68),Math.round(h*.68)])
  assert.deepEqual(snapshot(),expected[index])
  window.lakePerf.scale=1;window.lakePerf.resize()
}
assert.equal(life.s.t,0)
controls.scenic=false;controls.onScene(false);advance()
assert.equal(visible,expected[0].visible+1)
assert.deepEqual({...snapshot(),visible:expected.at(-1).visible},expected.at(-1))
assert(life.s.t>0)
controls.scenic=true;controls.onScene(true);advance()
assert.deepEqual(snapshot(),expected.at(-1))
controls.setSeason(2);advance(67)
assert(Math.abs(snapshot().season[2]-.5)<.001)
advance(70)
assert.deepEqual(snapshot().season,[0,0,1,0])
events.keydown({key:'ArrowLeft',preventDefault(){}})
advance(20);assert(Math.abs(snapshot().eye[0])>1)
events.keydown({key:'r',preventDefault(){}})
advance(210);assert.deepEqual(snapshot().eye,expected.at(-1).eye)
console.log('Original camera, reset, post-processing, fish, season and activity visibility verified at five sizes.')

// Two test surfaces straddle frame 47/0. The nearer point moves left as
// the eye rotates right, including when both views cross the orbit seam.
const W=192,H=128
const fakeDocument={createElement(){
  const context={drawImage(){},getImageData(){return {data:new Uint8ClampedArray(W*H*4).fill(210)}},
    createImageData(){return {data:new Uint8ClampedArray(W*H*4)}},putImageData(){}}
  return {getContext:()=>context}
}}
const scope={window:{},document:fakeDocument}
runInNewContext(src('camera'),scope)
function capture(frame,offset){
  const data=new Uint8ClampedArray(W*H*4)
  for(let y=56;y<78;y++)for(let x=72;x<110;x++)data[4*(y*W+x+offset)]=144
  return {frame,id:String(frame),season:0,image:{},map:{data,width:W,height:H}}
}
const a=capture(47,0),b=capture(0,-3)
const {orbit}=scope.window.lakeView
assert.equal(orbit(a,b,0),a)
assert.equal(orbit(a,null,.1),a)
assert.equal(orbit(a,{...b,season:1},.5),a)
const result=orbit(a,b,.5)
assert.equal(result.frame,47.5)
assert(result.map.data[4*(64*W+71)]>0)
assert.equal(result.map.data[4*(64*W+110)],0)
assert.equal(orbit(b,a,-.5).frame,-.5)
console.log('Depth interpolation across the last and first capture passed.')
