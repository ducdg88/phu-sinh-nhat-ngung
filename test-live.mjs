// Use the actual HTML and handlers with deterministic clocks. No network or GPU.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {runInNewContext} from 'node:vm'
const html=read('dist/index.html','utf8')
function browser(search='',storage=new Map(),office=false){
 const ui={},events={},keyEvents={},requests=[],timers=[]
 let time=0
 const classes=new Set()
 const mock=()=>({dataset:{},listeners:{},classList:{toggle(){}},setPointerCapture(){},
   setAttribute(k,v){this[k]=v},querySelector(){return this},querySelectorAll(){return []},
   addEventListener(k,f){this.listeners[k]=f}})
 for(const [,id,attr] of html.matchAll(/ id="([\w-]+)"([^>]*)>/g)){
  assert(!ui[id],'duplicate '+id)
  ui[id]=Object.assign(mock(),{inert:attr.includes('inert'),hidden:attr.includes('hidden')})
 }
 const document={body:{dataset:{},classList:{add:v=>classes.add(v),remove:v=>classes.delete(v)}},
  getElementById:id=>ui[id],querySelectorAll:()=>[],addEventListener(k,f){(events[k]??=[]).push(f)}}
 const window={matchMedia:()=>({matches:false}),addEventListener(k,f){(keyEvents[k]??=[]).push(f)}}
 const ctx={window,document,location:{search},URLSearchParams,URL,AbortController,
  setTimeout(){},clearTimeout(){},setInterval(fn){timers.push(fn)},performance:{now:()=>time},
  innerWidth:1000,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},
  fetch:async(url,opt)=>{requests.push({url,opt});if(requests.length===2)throw Error('offline')
    return {ok:true,headers:{get(){}},json:async()=>({status:'progress',progress:requests.length===1?42:100})}}}
 for(const name of ['perf','resident','controls',...office?['office']:[],'boat','extras']){
   runInNewContext(read('dist/'+name+'.js','utf8'),ctx,{filename:name})
 }
 const {life,paint}=window.gardenControls
 const tick=t=>{life.tick(t);time+=t*1000;paint()}
 const press=k=>keyEvents.keydown.forEach(f=>f({code:k,target:{},preventDefault(){},stopImmediatePropagation(){}}))
 return {window,ui,tick,life,s:life.s,b:life.s.boat,classes,press,requests,timers,document,events}
}
{
 const {b,ui,tick,press}=browser('?tour=1')
 tick(10);assert(b.tour.swept>0)
 const progress=b.tour.swept
 ui['focus-person'].onclick();const wide=b.wide
 ui.drift.onclick();tick(6)
 assert(b.paused&&b.tour.swept===progress&&b.speed===0&&b.wide===wide)
 ui.drift.onclick();tick(1)
 assert(!b.paused&&b.tour.swept>progress&&b.wide===wide)
 ui['look-back'].onpointerdown({pointerId:3});tick(1);assert(b.lookMix>.98)
 ui['look-back'].onpointerup();tick(1);assert(b.lookMix<.01)
 const input=ui.garden.listeners
 input.pointerdown({button:0,pointerId:4,clientX:30,stopImmediatePropagation(){}})
 input.pointermove({pointerId:4,clientX:400});tick(.2)
 assert(b.orbit>-.85&&b.orbit<-.6)
 input.pointerup({pointerId:4,stopImmediatePropagation(){}})
 press('KeyW');assert(!b.tour&&b.thrust===1)
}
{
 const storage=new Map()
 const {ui,life,s,b,tick,press}=browser('?tour=1',storage)
 assert.equal(life.anchor(),false)
 tick(11);ui.anchor.onclick();tick(4)
 assert(b.anchored&&!b.tour&&b.speed===0)
 const x=b.x,z=b.z
 tick(15);assert.equal(s.stage,'catch');ui.keep.onclick();assert.equal(s.bag.length,1)
 tick(26);assert(s.released===1&&!s.bag.includes(1)&&b.x===x&&b.z===z)
 ui.bookmark.onclick()
 const next=browser('?activities=1',storage)
 next.ui.restore.onclick();next.tick(.1)
 assert(next.b.afloat&&next.b.x===x&&!next.b.tour&&next.s.bag.length===1)
 assert(!life.restore(life.checkpoint()))
 press('ArrowUp');assert(!b.anchored&&b.thrust===1)
 const snap=life.checkpoint()
 assert(!browser().life.restore({...snap,boat:{...snap.boat,x:Infinity}}))
 assert(!browser().life.restore({...snap,bag:[1]}))
}
{
 const {life,s,tick}=browser('?boat=1')
 assert(!life.choose('cook'))
 s.bag.push(0,2);life.choose('cook')
 for(let i=0;i<400&&(s.pose!=='cook'||s.age<5);i++)tick(.05)
 const elapsed=s.age;assert(elapsed>=5&&elapsed<6)
 life.shelter(true);tick(25);assert(s.pose==='hall'&&s.cooked===0&&s.wet===1)
 life.shelter(false)
 for(let i=0;i<600&&s.age<elapsed;i++)tick(.05)
 assert(s.pose==='cook'&&s.age>=elapsed&&s.age<elapsed+.1)
 tick(8.2);assert(s.cooked===1&&s.bag.length===1)
 tick(10);assert.equal(s.cooked,1)
 life.choose('cook');tick(16);assert(s.age>0&&s.pose==='cook');life.shelter(true);life.choose('tea');life.shelter(false);tick(40)
 assert(s.tea&&s.pose==='hall'&&s.cookingLeft===0&&s.cooked===1)
}
for(const pause of [true,false]){
 const {window,ui,tick,s,classes,b,events}=browser('?activities=1')
 let pauses=0;window.lakeOffice={active:true,pause(){pauses++}}
 ui['pause-work'].checked=pause;ui['pause-work'].onchange()
 ui.break.onclick();tick(58);assert(b.paused)
 ui.clean.onclick();assert(classes.has('clean')&&!ui['show-ui'].hidden)
 const t=s.t;tick(2);assert(s.t>t)
 events.keydown.forEach(f=>f({key:'Escape'}));assert(!classes.has('clean'))
 tick(122);assert(!b.afloat&&s.mode==='work'&&s.pose==='tree'&&pauses===Number(pause))
 ui.plant.onclick();ui.plant.onclick();assert.equal(s.lotus.size,2)
 ui['hide-lotus'].onclick();assert(!s.lotus)
 ui.tea.onclick();tick(15);assert(s.pose==='hall'&&s.tea)
}
{
 const storage=new Map(),{window,ui}=browser('?check=1&activities=1',storage)
 const perf=window.lakePerf
 for(let i=0;i<=1000;i++)perf.frame(60*i,'Canvas')
 assert(perf.scale<1&&ui.performance.dataset.result.includes('P95 60 ms'))
 ui.performance.onclick()
 for(let i=0;i<=100;i++)perf.frame(70000+i*16,'Canvas')
 assert.match(ui.performance.textContent,/P95 16 ms/)
 const {gardenControls:g}=window
 let a=[.75,.26,1.18];g.readAngle=()=>a;g.applyAngle=v=>{a=v}
 ui.angle.onclick();a=[0,0,0];ui.recall.onclick();assert.deepEqual([...a],[.75,.26,1.18])
}
{
 const project={id:'sample',name:'Demo',ms:0,links:[],tasks:[{id:'a',name:'A',done:false}],feed:'https://example.org/feed'}
 const storage=new Map([['island.office.v1',JSON.stringify({items:[project],active:'sample',since:Date.now()})],['island.lastProject','sample']])
 const {ui,s,requests,window}=browser('?office=1',storage,true)
 const flush=()=>new Promise(r=>setImmediate(r))
 const refresh=()=>ui.office.listeners.click({target:{closest:()=>({dataset:{action:'refresh'}})}})
 await flush()
 assert.equal(s.officeProgress,.42);assert(!ui.office.inert)
 assert.equal(requests[0].opt.credentials,'omit')
 ui.signal.checked=true;ui.signal.onchange()
 refresh();await flush();window.renderOffice()
 assert(ui.office.innerHTML.includes('Lần cuối 42%')&&s.officeProgress===.42&&!s.taskLight)
 refresh();await flush()
 assert.equal(s.officeProgress,1);assert.equal(s.taskLight,9);s.taskLight=0
 window.renderOffice();assert.equal(s.taskLight,0)
 assert.equal(JSON.parse(storage.get('island.office.v1')).items[0].tasks[0].done,false)
}
console.log('Lap pause, orbit, pier look, fishing, save validation, rain, break, timers, tea, lotus, visibility, P95 and simulated HTTPS 42% → offline → 100% passed.')
