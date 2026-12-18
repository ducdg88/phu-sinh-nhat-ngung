// Exercise both entry links and the actual event handlers without a browser.
import assert from 'node:assert/strict'
import {readFileSync as read} from 'node:fs'
import {runInNewContext} from 'node:vm'

function start(search){
  const html=read('dist/index.html','utf8')
  const keyboard={},events={}
  const button=dataset=>({dataset,classList:{toggle(){}},setPointerCapture(){}})
  const arrows=Object.fromEntries([...html.matchAll(/data-dir="(\w+)"/g)].map(([,dir])=>[dir,button({dir})]))
  const elements={}
  for(const [,id,attr] of html.matchAll(/ id="([\w-]+)"([^>]*)>/g)){
    elements[id]={
      inert:attr.includes('inert'),hidden:attr.includes('hidden'),
      setAttribute(key,value){this[key]=value},
      querySelector(){return this},
      querySelectorAll:q=>q==='[data-dir]'?Object.values(arrows):[],
      addEventListener(){}
    }
  }
  const document={getElementById:id=>elements[id],querySelectorAll:()=>[],addEventListener(k,f){events[k]=f}}
  const window={addEventListener(k,f){keyboard[k]=f}}
  const ctx={window,document,location:{search},URLSearchParams}
  for(const name of ['resident','controls','boat']){
    runInNewContext(read('dist/'+name+'.js','utf8'),ctx)
  }
  const {life,paint}=window.gardenControls
  const tick=t=>{life.tick(t);paint()}
  const key=code=>keyboard.keydown({code,target:{},preventDefault(){},stopImmediatePropagation(){}})
  return {b:window.lakeBoat,life,tick,key,keyboard,events,arrows,ui:elements}
}
{
  const {b,ui,tick,key,keyboard,events,arrows}=start('?view=thu&tour=1')
  assert(!ui.helm.inert&&b.tour)
  assert.equal(ui['helm-tip'].textContent,'Chờ thuyền rời bến')
  tick(9)
  assert.match(ui['tour-progress'].textContent,/^[1-9]\d?%$/)
  tick(7)
  assert(b.wide&&b.wideMix>.8)
  ui['focus-person'].onclick()
  tick(3)
  assert(!b.wide&&b.wideMix<.01)
  ui['sky-btn'].onclick()
  key('ArrowLeft')
  assert(b.tour&&ui.helm.inert&&!ui.sky.inert)
  events.keydown({key:'Escape'})
  assert(!ui.helm.inert&&b.tour)
  events.keydown({key:'Escape'})
  assert(ui.helm.inert&&!ui['resume-helm'].hidden)
  key('KeyW')
  assert(!ui.helm.inert&&!b.tour&&b.thrust===1)
  key('ArrowRight')
  assert.equal(b.turn,-1)
  keyboard.blur()
  assert(!b.thrust&&!b.turn)
  ui.tour.onclick()
  assert(b.tour)
  arrows.up.onpointerdown({button:0,pointerId:1})
  arrows.left.onpointerdown({button:0,pointerId:2})
  assert(!b.tour&&b.thrust===1&&b.turn===1)
  arrows.left.onpointercancel({pointerId:2})
  assert(b.thrust===1&&b.turn===0)
  events.visibilitychange()
  assert(!b.thrust&&!b.turn)
  ui.tour.onclick()
  ui.berth.onclick()
  tick(18)
  assert(!b.tour&&!b.afloat&&ui['resume-helm'].hidden)
  key('KeyW')
  assert.equal(b.thrust,0)
}
for(const search of ['?boat=1','']){
  const {b,ui,tick,life}=start(search)
  if(!search){
    assert.equal(life.s.job,'tree')
    ui['enter-island'].onclick()
    assert(!ui.activities.inert)
    ui['return-garden'].onclick()
    assert(ui.activities.inert)
    ui['enter-island'].onclick()
    ui.sail.onclick()
  }
  assert(!ui.helm.inert&&!b.tour)
  ui.tour.onclick()
  if(!search){
    ui.actions.onclick()
    ui['return-garden'].onclick()
    assert(ui.helm.inert&&ui['resume-helm'].hidden)
    ui['enter-island'].onclick()
    assert(!ui.helm.inert&&b.tour)
  }
  tick(25)
  assert(b.afloat&&b.tour)
  if(search)ui.list.onclick()
  tick(40)
  assert(!b.afloat&&!b.tour&&ui.helm.inert&&ui['resume-helm'].hidden)
  if(search)assert(!ui['music-panel'].inert)
}
console.log('Tour and manual links, minimized helm, keyboard, multi-touch and panel handoff passed.')
