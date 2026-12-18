// Compare the CPU foreground directly with the original garden, without
// starting its browser event loop or requiring a GPU.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {createHash} from 'node:crypto'

const source=name=>readFileSync('dist/'+name+'.js','utf8')
const garden=source('garden')
const start=garden.indexOf('const Yt=document.querySelector("canvas")')
assert(start>0)
const bank=runInNewContext(garden.slice(0,start)+'\nWd();kd();Ld()',{})
const window={}
const document={createElement(){
  const canvas={}
  canvas.getContext=()=>({
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData:image=>{canvas.pixels=image.data.slice()}
  })
  return canvas
}}
runInNewContext(source('shore'),{window,document})
const shore=window.lakeShore
const trees=shore.makeTrees()
assert.equal(trees.length,2)
for(const [index,mesh] of bank.scene.children.entries()){
  const {data,indices,side}=trees[index]
  const {array,count}=mesh.geometry.attributes.position.data
  assert.equal(side,mesh.userData.side)
  assert.equal(data.length,8*count)
  const expected=mesh.geometry.index.array
  assert.equal(indices.length,expected.length)
  assert(indices.every((v,i)=>v===expected[i]))
  const fields=[0,1,2,4,6,7,8,10]
  for(let i=0;i<count;i++)for(let j=0;j<fields.length;j++){
    assert(Math.abs(array[12*i+fields[j]]-data[8*i+j])<1e-6,'Vertex mismatch at '+i)
  }
  for(const [aspect,yaw,pitch,t] of [[16/9,-.116,.239,0],[.46,1.2,.41,2.7],[1,-2,.3,11]]){
    bank.move(t,yaw,pitch-.3,aspect,null)
    const pose=shore.transform(side,aspect,yaw,pitch,t)
    assert.equal(pose.scale,mesh.scale.x)
    assert.equal(pose.x,mesh.position.x)
    assert.equal(pose.y,mesh.position.y)
    const xy=new Float32Array(2*count)
    shore.wind(data,xy,t)
    for(let i=0;i<count;i++){
      const j=12*i,flex=array[j+10]
      const x=array[j]+(.013+.008*flex)*Math.sin(t*1.51+array[j]*7+array[j+2]*13)
      const y=array[j+1]+.009*Math.cos(x*24+t*1.7)*flex
      assert(Math.abs(xy[2*i]-x)<1e-6&&Math.abs(xy[2*i+1]-y)<1e-6)
    }
  }
}
function frame(time,options={}){
  const layers=[]
  const paint={save(){},restore(){},drawImage(canvas,x,y,width,height){
    assert(x>=0&&y>=0&&width>0&&height>0)
    assert(canvas.pixels.some((v,i)=>i%4===3&&v>0))
    layers.push(createHash('sha256').update(canvas.pixels).digest('hex'))
  }}
  shore.draw(paint,{w:960,h:540,dpr:1,season:2,time,yaw:-.116,pitch:.239,
    zoom:1,tracking:0,near:false,reduce:false,...options})
  return layers
}
for(const [w,h] of [[960,540],[390,844]]){
  for(let season=0;season<4;season++){
    const options={w,h,season}
    const a=frame(0,options),b=frame(1.1,options)
    assert.equal(a.length,2)
    assert.equal(b.length,2)
    for(let i=0;i<2;i++)assert.notEqual(a[i],b[i])
  }
}
assert.notDeepEqual(frame(0),frame(0,{yaw:.7}))
assert.notDeepEqual(frame(0),frame(0,{season:3}))
assert.deepEqual(frame(0),frame(4,{reduce:true}))
assert.deepEqual(frame(2,{tracking:1}),[])
assert.deepEqual(frame(2,{near:true}),[])
assert.deepEqual(frame(2,{pitch:1.2}),[])
console.log('Both shore meshes, camera placement, wind, seasonal animation and close-up visibility passed.')
