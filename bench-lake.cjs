// npm install --no-save --no-package-lock @napi-rs/canvas@0.1.100
// Frame work only: use ?check=1 for actual requestAnimationFrame intervals.
const {createCanvas,loadImage}=require('@napi-rs/canvas'),path=require('node:path')
const root=path.resolve(process.argv[2]||'dist'), N=Number(process.env.FRAMES||72)
global.window={};if(process.env.FAST)window.lakePerf={level:2,scale:.68};global.document={createElement:()=>createCanvas(2,2)}
for(const name of ['camera','resident','boat','wildlife','figure','shore','software'])require(root+'/'+name+'.js')
const W=global.innerWidth=1280,H=global.innerHeight=720
const ctx=createCanvas(W,H).getContext('2d')
let water,bank;
async function read(frame){
 const id='lake-0-'+frame
 const [image,depth]=await Promise.all([root+'/views/'+id+'.webp',root+'/depth/lake'+frame+'.png'].map(p=>loadImage(p)))
 const g=createCanvas(depth.width,depth.height).getContext('2d');g.drawImage(depth,0,0)
 return {id,image,water,bank,map:g.getImageData(0,0,depth.width,depth.height),season:0,frame,near:false}
}
const percentile=(a,p)=>+a.slice().sort((a,b)=>a-b)[Math.ceil(p*a.length)-1].toFixed(2)
;(async()=>{
 water=await loadImage(root+'/views/water-0.webp');bank=await loadImage(root+'/views/bank-0.webp');
 const frames=await Promise.all([0,1,2,3].map(read))
 for(const kind of ['rotate','boat','wide']){
 const life=window.LakeLife.create(),s=life.s,b=s.boat=window.createLakeBoat()
 life.choose('boat');b.setTour(true);life.tick(5.3)
 const rows=[]
 for(let i=-12;i<N;i++){
  ctx.canvas.width=W;
  life.tick(1/30)
  const t=(i+12)*2.99/(N+12)
  b.cx=b.x=7.8*Math.sin(t*Math.PI/24);b.cz=b.z=7.8*Math.cos(t*Math.PI/24);b.camera=1;b.wideMix=+(kind==='wide')
  const t0=performance.now()
  const view=window.lakeView.orbit(frames[Math.floor(t)],frames[Math.floor(t)+1],t%1)
  const t1=performance.now()
  window.softwarePerson.target({paint:ctx,s,view,zoom:1,tilt:0,dpr:1,yaw:t*Math.PI/24,scenic:kind==='rotate',time:s.t})
  ctx.getImageData(0,0,1,1);const t2=performance.now()
  if(i>=0)rows.push([t1-t0,t2-t1,t2-t0])
 }
 console.log(JSON.stringify({kind,N,ms:['orbit','draw','all'].map((phase,j)=>({phase,median:percentile(rows.map(r=>r[j]),.5),p95:percentile(rows.map(r=>r[j]),.95)}))}))
 }
})().catch(e=>{console.error(e);process.exitCode=1})
