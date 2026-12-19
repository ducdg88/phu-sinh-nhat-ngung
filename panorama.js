/*
 * A lightweight turntable for devices without WebGL 2.
 * The sound synthesizer and original garden are by 歸藏.
 * All viewing angles were rendered directly from the 3D scene.
 */
(() => {
  "use strict";
  class op {
    enabled = !1;
    season = 0;
    init() {
      const e = (this.ctx = new AudioContext()),
        t = (this.out = e.createGain());
      ((t.gain.value = 0), t.connect(e.destination));
      const n = e.createBuffer(2, e.sampleRate * 3.7, e.sampleRate);
      for (let p = 0; p < 2; p++) {
        const h = n.getChannelData(p);
        for (let m = 0; m < h.length; m++)
          h[m] = (Math.random() * 2 - 1) * (1 - m / h.length) ** 3;
      }
      const r = (this.reverb = e.createConvolver());
      ((r.buffer = n), r.connect(t));
      const s = e.createBufferSource();
      s.buffer = e.createBuffer(1, e.sampleRate * 7, e.sampleRate);
      const a = s.buffer.getChannelData(0);
      for (let p = 0; p < a.length; p++) a[p] = Math.random() * 2 - 1;
      s.loop = !0;
      const o = e.createBiquadFilter();
      ((o.type = "lowpass"), (o.frequency.value = 590), (o.Q.value = 0.52));
      const c = e.createGain();
      ((c.gain.value = 0.098), s.connect(o).connect(c).connect(t), s.start());
      const l = e.createOscillator(),
        f = e.createGain();
      ((l.frequency.value = 0.093),
        (f.gain.value = 225),
        l.connect(f).connect(o.frequency),
        l.start(),
        (this.timer = setInterval(() => {
          !this.enabled ||
            document.hidden ||
            (Math.random() < 0.64
              ? (this.pluck(Math.floor(Math.random() * 5), 0.062),
                Math.random() < 0.67 &&
                  this.pluck(3 + Math.floor(Math.random() * 5), 0.043, 0.86))
              : this.season !== 3 && this.chirp());
        }, 10800)));
    }
    tone(e, t, n, r = 0, s = e) {
      const a = this.ctx,
        o = a.currentTime + r,
        c = a.createOscillator(),
        l = a.createGain();
      (c.frequency.setValueAtTime(e, o),
        c.frequency.exponentialRampToValueAtTime(s, o + n * 0.76),
        l.gain.setValueAtTime(1e-5, o),
        l.gain.linearRampToValueAtTime(t, o + 0.024),
        l.gain.exponentialRampToValueAtTime(1e-5, o + n),
        c.connect(l),
        l.connect(this.out),
        l.connect(this.reverb),
        c.start(o),
        c.stop(o + n + 0.01));
    }
    chirp() {
      const e = t();
      (this.tone(e, 0.021, 0.32, 0, e * 1.42),
        this.tone(e * 1.41, 0.017, 0.38, 0.23, e * 0.79),
        this.tone(e, 0.016, 0.24, 0.5, e * 1.26));
      function t() {
        return 1800 + Math.random() * 900;
      }
    }
    pluck(e = 2, t = 0.11, n = 0) {
      if (!this.enabled) return;
      const r =
        [146.83, 164.81, 185, 220, 246.94][e % 5] * 2 ** Math.floor(e / 5);
      (this.tone(r, t, 5, n),
        this.tone(2 * r, t * 0.41, 3.5, n),
        this.tone(r * 3.005, t * 0.12, 1.3, n),
        this.tone(r * 4.01, t * 0.064, 0.85, n));
    }
    toggle() {
      (this.ctx || this.init(), (this.enabled = !this.enabled), this.sync());
    }
    sync() {
      if (!this.ctx) return;
      const e = this.enabled && !document.hidden,
        t = this.ctx;
      (clearTimeout(this.stop),
        e && t.resume(),
        this.out.gain.setTargetAtTime(e ? 0.105 : 0, t.currentTime, 0.16),
        e || (this.stop = setTimeout(() => t.suspend(), 770)));
    }
  }
  const garden = document.getElementById("garden");
  const paint=garden.getContext('2d',{alpha:false});
  const player=new op(),system=window.gardenControls,{life}=system;
  const {layer,target}=window.softwarePerson;
  const angles=48, mod=n=>(n%angles+angles)%angles;
  const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const touch=new Map(),rings=[];
  let view=null,asked='',zoom=1,tilt=0,heading=0,season=0,dpr=1,tickTime=0,turn=false,mute=true,pinch=0,initial=1,tap=null;
  const fit=()=>{
    dpr=Math.min(window.devicePixelRatio||1,2,Math.sqrt(17e5/(innerWidth*innerHeight)))*(window.lakePerf?.scale||1);
    garden.width=Math.round(innerWidth*dpr);garden.height=Math.round(innerHeight*dpr);
    paint.setTransform(dpr,0,0,dpr,0,0)
  };
  let boatFrame=0,elapsed=0,source=null,transitionStart=0;
  const {width,smooth,orbit}=window.lakeView;
  const nearby=new Map();
  let azimuth=0,distanceScale=1,elevation=0;
  let lastDirection=1, retryAt=0;
  function warm(frame){
    if(!frame||reduce||frame.near||!window.requestIdleCallback)return;
    window.requestIdleCallback(deadline=>{
      if(nearby.get(frame.frame)===frame&&deadline.timeRemaining()>8)window.lakeView.warm?.(frame)
    })
  }
  function followValue(a,b,rate,dt){
    return reduce||Math.abs(a-b)<.0001?b:a+(b-a)*(1-Math.exp(-rate*dt))
  }
  const frameStep=window.depthImages?3:1;
  function bearing(b){
    const direction=(Math.atan2(b.cx,b.cz)+(b.orbit||0)*(1-(b.lookMix||0)))*24/Math.PI;
    return azimuth+b.camera*(mod(direction-azimuth+24)-24)
  }
  function request(){
    const s=life.s;
    const b=system.scenic?null:s.boat;
    const follow=b?.camera>0;
    const close=!system.scenic&&!follow&&s.follow&&!!s.pose;
    if(follow){
      turn=false;
      const desired=bearing(b);
      const delta=mod(desired-boatFrame+24)-24;
      if(Math.abs(delta)>.62*frameStep)boatFrame=mod(Math.round(desired/frameStep)*frameStep)
    }
    const i=close?(s.pose==='hall'?2:s.pose==='tree'||s.pose==='sleep'?1:0):follow?boatFrame:mod(Math.round(azimuth/frameStep)*frameStep);
    const key=(close?'near':'lake')+'-'+season+'-'+i;
    if(asked===key||elapsed<retryAt)return;
    asked=key;
    layer(key).then(result=>{
      if(!result){
        if(asked===key){asked='';retryAt=elapsed+1;if(!view)document.getElementById('notice').hidden=false}
        return
      }
      if(key!==asked){
        // Do not starve the display on slow links during a long drag.
        if(view||close||result.season!==season)return;
        view=result;return
      }
      const notice=document.getElementById('notice');if(notice)notice.hidden=true;
      if(view&&!view.near&&!close&&view.frame!==i)lastDirection=Math.sign(mod(i-view.frame+24)-24);
      const sameAngle=view&&result.frame===view.frame&&result.near===view.near;
      source=(!reduce&&sameAngle&&view.season!==result.season)?view:null;
      transitionStart=elapsed;view=result;
      const last=nearby.get(mod(i-frameStep)),next=nearby.get(mod(i+frameStep));
      nearby.clear();
      if(!navigator.connection?.saveData&&!close){
        for(const [j,saved] of [[-frameStep,last],[frameStep,next]]){
          const index=mod(i+j);
          if(saved&&saved.season===season)nearby.set(index,saved);
          layer('lake-'+season+'-'+index).then(other=>{
            if(other&&view===result&&other.season===season){nearby.set(index,other);if(j*lastDirection>0)warm(other)}
          })
        }
        nearby.set(i,result);warm(result);
        if(follow&&b?.tour&&!reduce)layer('lake-'+season+'-'+mod(i+2*frameStep));
      }
    })
  }
  function change(i){
    season=(i+4)%4;player.season=season;player.pluck(season+1,.052);request()
  }
  function reset(){
    turn=false;heading=Math.round(azimuth/48)*48;zoom=1;tilt=0;request()
  }
  function resize(){
    zoom=Math.max(1/1.46,Math.min(1/.38,zoom));
    tilt=Math.max(-.048,Math.min(tilt,.245));
  }
  function ripple(x,y){
    rings.push({x,y,born:performance.now()});if(rings.length>9)rings.shift();
    player.pluck(6,.044)
  }
  function activate(){
    if(!mute&&!player.enabled&&window.AudioContext)try{player.toggle()}catch{mute=true}
  }
  window.bindGardenSound?.(on=>{
    mute=!on;
    if(on)activate();else if(player.enabled)player.toggle()
  });
  function tapAt(x,y){
    activate();
    if(!system.scenic&&life.s.boat?.camera){ripple(x,y);return}
    if(life.s.follow){system.focus(false);return}
    if(turn){reset();return}
    const w=width(innerWidth,innerHeight)*zoom;
    const u=(x-innerWidth/2)/w,v=(y-innerHeight*(.5+tilt))/(w/1.5);
    if(u>-.048&&u<.115&&v<-.02&&v>-.31){
      turn=true;zoom=1/.78;tilt=.04;return
    }
    if(v<.241&&v>-.36&&Math.abs(u)<.39){change(season+1);return}
    ripple(x,y)
  }
  const distance=()=>{const [a,b]=touch.values();return Math.hypot(a.x-b.x,a.y-b.y)};
  garden.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;garden.setPointerCapture(e.pointerId);
    const p={x:e.clientX,y:e.clientY};touch.set(e.pointerId,p);
    tap=touch.size===1?p:null;
    if(touch.size===2){pinch=distance()||1;initial=zoom}
  });
  garden.addEventListener('pointermove',e=>{
    const a=touch.get(e.pointerId);if(!a)return;
    const x=e.clientX,y=e.clientY;
    if(tap&&Math.hypot(x-tap.x,y-tap.y)<5)return;
    tap=null;touch.set(e.pointerId,{x,y});
    turn=false;if(life.s.follow)system.focus(false);
    if(touch.size===2)zoom=initial*distance()/pinch;
    else if(!system.scenic&&life.s.boat?.camera>.01)return;
    else{
      heading-=(x-a.x)*4.85*24/Math.PI/Math.max(520,innerWidth);tilt+=(y-a.y)/innerHeight;
      garden.classList.add('dragging')
    }
    resize();request()
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])garden.addEventListener(type,e=>{
    if(tap&&type==='pointerup')tapAt(e.clientX,e.clientY);
    tap=null;touch.delete(e.pointerId);if(!touch.size)garden.classList.remove('dragging')
  });
  garden.addEventListener('wheel',e=>{
    e.preventDefault();turn=false;
    if(life.s.follow)system.focus(false);
    zoom*=Math.exp(-e.deltaY*(e.deltaMode===1?.018:e.ctrlKey?.006:.001));resize()
  },{passive:false});
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    const key=e.key.toLowerCase();
    if(/^[1-4]$/.test(key))change(+key-1);
    else if(key==='arrowleft'||key==='arrowright'){
      turn=false;system.focus(false);heading+=key==='arrowleft'?frameStep:-frameStep;request()
    }else if(['+','=','-','arrowup','arrowdown'].includes(key)){
      zoom*=key==='-'||key==='arrowdown'?.86:1.16;resize()
    }else if(key==='r')reset();
    else if(key==='f'){
      if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
      else if(document.fullscreenEnabled)document.documentElement.requestFullscreen().catch(()=>{})
    }else if(key==='m'){
      mute=!mute;if(mute&&player.enabled)player.toggle();else activate()
    }else return;
    e.preventDefault()
  });
  if(window.lakePerf)window.lakePerf.resize=fit;
  window.addEventListener('resize',fit);
  document.addEventListener('visibilitychange',()=>{tickTime=0;player.sync()});
  function tick(now){
    requestAnimationFrame(tick);
    if(document.hidden)return;
    if(tickTime&&now-tickTime<11)return;
    const workStart=performance.now();
    const dt=tickTime?Math.min(.11,(now-tickTime)*.001):.02;tickTime=now;
    elapsed+=dt;
    const s=system.scenic?life.s:life.tick(dt);
    if(!system.scenic)system.paint();
    window.lakeSky?.draw(s,season,dt);
    if(system.scenic&&window.lakeExtras?.spin&&!touch.size)heading+=dt*.21*24/Math.PI;
    if(turn&&!reduce)heading+=dt*.035*24/Math.PI;
    const rate=turn?1.12:11.2;
    azimuth=followValue(azimuth,heading,rate,dt);
    distanceScale=followValue(distanceScale,zoom,rate,dt);
    elevation=followValue(elevation,tilt,rate,dt);
    request();
    if(!view)return;
    // The original season blend lasts 6.7 seconds. Never blend different
    // angles together, or ghosted tree trunks appear during a drag.
    let frame=view;
    if(source){
      const progress=smooth((elapsed-transitionStart)/6.7);
      if(progress>=1)source=null;
      else frame={...view,id:source.id+'>'+view.id+'@'+progress,source,progress}
    }
    if(!view.near&&!source&&!reduce&&view.season===season){
      const follow=!system.scenic&&s.boat?.camera;
      const angle=follow?bearing(s.boat):azimuth;
      const delta=mod(angle-view.frame+24)-24;
      const neighbour=nearby.get(mod(view.frame+Math.sign(delta)*frameStep));
      // Hold the next loaded angle instead of snapping backwards when
      // the requested texture is still arriving.
      frame=neighbour&&Math.abs(delta)>=frameStep?neighbour:orbit(view,neighbour,delta)
    }
    const yaw=frame.frame*Math.PI/24;
    target({paint,s,view:frame,zoom:distanceScale,tilt:elevation,dpr,yaw,reduce,scenic:system.scenic,time:elapsed});
    window.lakeExtras?.sound(player);
    if(frame.season===season&&!source)window.lakeExtras?.afterDraw();
    window.lakePerf?.frame(now,'Canvas',performance.now()-workStart);
    if(!document.body.dataset.ready)document.body.dataset.ready='yes';
    for(let k=rings.length-1;k>=0;k--){
      const {x,y,born}=rings[k],age=(now-born)*.001;
      if(age>2.8){rings.splice(k,1);continue}
      for(let j=0;j<3;j++){
        if(age<j*.14)continue;
        const radius=Math.sqrt(age-j*.14)*Math.min(innerWidth,innerHeight)*.091;
        paint.beginPath();paint.ellipse(x,y,radius,radius*.31,0,0,Math.PI*2);
        paint.strokeStyle='rgba(214,246,248,'+(.46*(1-age/2.8)**2)+')';paint.stroke()
      }
    }
  }
  life.effects(name=>{
    if(view&&(view.near&&view.frame===0||!view.near&&view.frame===0)){
      const release=name==='splash';
      const y=view.near?.733:.824;
      const H=view.near?Math.max(innerWidth,Math.min(innerWidth*2.45,innerHeight*1.5))/1.5:width(innerWidth,innerHeight)*zoom/1.5;
      ripple(innerWidth/2+(view.near?(release?.041:.245):release?-.057:.015)*H,innerHeight*(.5+tilt)+(y-.5)*H)
    }
  });
  system.readAngle=()=>[azimuth,elevation,distanceScale];
  system.applyAngle=([x,y,z])=>{turn=false;heading=azimuth=x;tilt=elevation=y;zoom=distanceScale=z;resize();request()};
  system.setSeason=change;system.currentSeason=()=>season;
  system.onScene=()=>request();
  system.onFocus=on=>{if(on)reset();request()};
  window.lakeSky?.ready();fit();request();requestAnimationFrame(tick)
})();
