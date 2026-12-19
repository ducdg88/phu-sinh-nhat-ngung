// Local controls shared by the two renderers. Never upload saves or images.
(() => {
  const $=id=>document.getElementById(id),sys=window.gardenControls;
  const {life}=sys,s=life.s,b=s.boat,canvas=$('garden');
  const renderer=()=>document.body.dataset.gpu==='yes'?'webgl':'canvas';
  const read=k=>{try{return JSON.parse(localStorage.getItem('lake.'+k))}catch{return null}};
  const write=(k,v)=>{try{localStorage.setItem('lake.'+k,JSON.stringify(v));return true}catch{return false}};
  const note=$('message');
  let timer;
  function say(text){
    note.hidden=false;note.textContent=text;clearTimeout(timer);
    timer=setTimeout(()=>note.hidden=true,3500)
  }
  const save=(k,v,text)=>say(write(k,v)?text:'Trình duyệt đã chặn lưu trên máy.');
  const helm=()=>{sys.focus(false);sys.open($('helm'));sys.paint()};
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  s.reduced=motion.matches;
  motion.addEventListener?.('change',e=>s.reduced=e.matches);
  for(const id of ['pause-work','signal','autosave']){
    const box=$(id);box.checked=read(id)===true;
    box.onchange=()=>{write(id,box.checked);s.notifyDone=$('signal').checked}
  }
  s.notifyDone=$('signal').checked;
  $('more').onclick=()=>{
    const box=$('more-body');box.hidden=!box.hidden;
    $('more').setAttribute('aria-expanded',String(!box.hidden));
    if(!box.hidden)box.scrollIntoView?.({block:'nearest'})
  };
  $('drift').onclick=()=>{
    if(!b.tour||b.phase!=='free')return;
    life.cancelBreak();b.tour.paused=!b.paused;sys.paint()
  };
  $('anchor').onclick=()=>{
    if(b.anchored)life.unanchor();
    else if(!life.anchor())return say('Ra xa bến thêm một chút để thả neo.');
    sys.paint()
  };
  const look=$('look-back');
  let drag;
  function release(){b.looking=false;drag=null}
  look.onpointerdown=e=>{look.setPointerCapture(e.pointerId);b.looking=true};
  look.onpointerup=look.onlostpointercapture=look.onpointercancel=look.onblur=release;
  look.oncontextmenu=e=>e.preventDefault();
  look.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();b.looking=true}};
  look.onkeyup=release;
  window.addEventListener('blur',release);
  document.addEventListener('visibilitychange',release);
  canvas.addEventListener('pointerdown',e=>{
    if(sys.scenic||!b.afloat||e.button!==0)return;
    e.stopImmediatePropagation();
    if(drag)return;
    canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,x:e.clientX,angle:b.orbitGoal}
  },true);
  canvas.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId||!b.afloat)return;
    b.orbitGoal=Math.max(-.85,Math.min(.85,drag.angle+(drag.x-e.clientX)*2.6/Math.max(320,innerWidth)))
  },true);
  for(const name of ['pointercancel','pointerup','lostpointercapture'])
    canvas.addEventListener(name,e=>{if(drag?.id===e.pointerId){drag=null;e.stopImmediatePropagation()}},true);
  $('tea').onclick=()=>sys.choose('tea');
  $('break').onclick=()=>{
    if(b.afloat)return say('Về bến để bắt đầu giờ nghỉ.');
    life.timedBreak();helm()
  };
  function show(){if(window.lakePerf?.testing)return;document.body.classList.remove('clean');$('show-ui').hidden=true}
  $('clean').onclick=()=>{sys.open(null);document.body.classList.add('clean');$('show-ui').hidden=false};
  $('show-ui').onclick=show;
  document.addEventListener('keydown',e=>{if(e.key==='Escape')show()});
  $('measure').onclick=()=>{sys.open(null);window.lakePerf.start()};
  const lotus=size=>s.lotus=Number.isInteger(size)&&size>=1&&size<=3?{place:[-2.7,3.9],size}:null;
  lotus(read('lotus'));
  if(s.lotus&&!window.lakePerf?.testing&&!sys.scenic&&s.lotus.size<3){
    lotus(s.lotus.size+1);write('lotus',s.lotus.size)
  }
  $('plant').onclick=()=>{
    const n=Math.min(3,(s.lotus?.size||0)+1);lotus(n);
    save('lotus',n,['','Đã trồng sen.','Sen bắt đầu nở.','Sen đã lớn.'][n])
  };
  $('hide-lotus').onclick=()=>{lotus(0);write('lotus',0)};
  function snapshot(){
    return {...life.checkpoint(),renderer:renderer(),angle:sys.readAngle?.()}
  }
  function saveOnExit(){
    if(!$('autosave').checked||window.lakePerf?.testing||sys.scenic||!sys.readAngle)return;
    write('auto-place',snapshot())
  }
  window.addEventListener('pagehide',saveOnExit);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)saveOnExit()});
  $('last-stop').hidden=!read('auto-place');
  $('bookmark').onclick=()=>{
    if(b.afloat&&(b.phase!=='free'||b.destination))return say('Chờ qua lối ra bến để lưu.');
    save('place',snapshot(),'Đã lưu chỗ trên máy này.')
  };
  $('restore').onclick=()=>restore('place');
  $('last-stop').onclick=()=>restore('auto-place');
  function restore(key){
    if(b.afloat)return say('Về bến trước khi mở chỗ đã lưu.');
    const v=read(key);
    if(!life.restore(v))return say('Chưa có chỗ lưu hợp lệ.');
    if(Number.isInteger(v.season)&&v.season>=0&&v.season<4){sys.setSeason?.(v.season);window.lakeSky?.sceneChanged()}
    if(b.afloat)helm();else{
      sys.focus(!!v.focus);
      if(!s.follow&&renderer()===v.renderer&&valid(v.angle))sys.applyAngle?.(v.angle);
      sys.open(null);sys.paint()
    }
  };
  const valid=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite)&&a[2]>0;
  $('angle').onclick=()=>{
    if(b.afloat||s.follow||!sys.readAngle)return say('Chọn toàn cảnh trên bờ để lưu góc.');
    save('angle.'+renderer(),sys.readAngle(),'Đã lưu góc nhìn.')
  };
  $('recall').onclick=()=>{
    const a=read('angle.'+renderer());
    if(!valid(a)||!sys.applyAngle)return say('Chưa lưu góc cho chế độ hình ảnh này.');
    if(b.afloat)return say('Về bến để gọi lại góc nhìn.');
    sys.focus(false);sys.applyAngle(a);sys.open(null)
  };
  // Capture inside the render callback so WebGL need not preserve its drawing buffer.
  const photos=new Set();
  let sheet,angle,waiting;
  $('postcard').onclick=()=>{
    if(b.afloat||s.follow||!sys.readAngle)return say('Chọn toàn cảnh trên bờ trước khi chụp.');
    if(!photos.size)angle=sys.readAngle();
    sys.applyAngle(angle);waiting={season:sys.currentSeason(),at:performance.now()};
    sys.open(null);say('Đang chờ cảnh ổn định…')
  };
  function afterDraw(){
    if(!waiting)return;
    const {season,at}=waiting;
    if(b.afloat||sys.scenic||s.follow||season!==sys.currentSeason()||
       sys.readAngle().some((x,i)=>Math.abs(x-angle[i])>.001)){
      waiting=null;return say('Góc đã thay đổi. Hãy chụp lại.')
    }
    if(performance.now()-at<6800)return;
    waiting=null;
    try{
      if(!sheet){
        sheet=document.createElement('canvas');
        const ratio=Math.min(1,1280/Math.max(canvas.width,canvas.height));
        sheet.width=2*Math.round(canvas.width*ratio);sheet.height=2*Math.round(canvas.height*ratio)
      }
      const w=sheet.width/2,h=sheet.height/2;
      sheet.getContext('2d').drawImage(canvas,(season%2)*w,Math.floor(season/2)*h,w,h);
      photos.add(season);
      if(photos.size<4)return say('Đã chụp '+photos.size+'/4 mùa. Đổi mùa rồi bấm Ảnh 4 mùa tiếp.');
      sheet.toBlob(blob=>{
        if(!blob)return say('Không xuất được ảnh trên trình duyệt này.');
        const a=document.createElement('a');a.download='Ho-bon-mua.png';a.href=URL.createObjectURL(blob);
        a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
      });
      photos.clear();sheet=null
    }catch{photos.clear();sheet=null;say('Hãy mở bản trực tuyến để lưu ảnh.')}
  }
  let sailing=false,state='';
  function paint(){
    const away=s.mode==='boat';
    if(away&&!sailing&&$('pause-work').checked&&window.lakeOffice?.active)window.lakeOffice.pause();
    sailing=away;
    const ready=b.phase==='free'&&!b.destination,seconds=Math.ceil((s.breakLeft||0));
    const id=[ready,!!b.tour,b.paused,b.anchored,seconds].join('/');
    if(id===state)return;
    state=id;
    $('drift').hidden=!b.tour;$('drift').disabled=look.disabled=$('anchor').disabled=!ready;
    $('drift').textContent=b.paused?'Đi tiếp':seconds?'Nghỉ '+seconds+'s':'Trôi nghỉ';
    $('anchor').textContent=b.anchored?'Nhổ neo':'Neo câu cá'
  }
  // Route an existing ambient sound context through a small, locally
  // generated noise buffer. The music channel is always independent.
  let sounds,foot=0,muted=false;
  function sound(player){
    const ctx=player?.ctx;
    if(!ctx||!player.enabled||sys.scenic||document.hidden){
      if(sounds&&!muted)sounds.rain.gain.setTargetAtTime(0,sounds.ctx.currentTime,.2);
      muted=true;
      return
    }
    muted=false;
    if(!sounds){
      const noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);
      const arr=noise.getChannelData(0);
      for(let i=0;i<arr.length;i++)arr[i]=2*Math.random()-1;
      const source=ctx.createBufferSource(),rain=ctx.createGain();
      source.buffer=noise;source.loop=true;rain.gain.value=0;
      source.connect(rain);rain.connect(player.out);source.start();
      sounds={ctx,noise,rain,last:0}
    }
    const now=ctx.currentTime;
    if(now-sounds.last>.15){
      const covered=s.pose==='hall'?.07:s.pose==='boat'?.33:.23;
      sounds.rain.gain.setTargetAtTime(s.shelter&&!s.snowing?covered:0,now,.46);
      sounds.last=now
    }
    const next=Math.floor(s.step/Math.PI);
    const step=s.walk&&!s.pose&&next!==foot;foot=next;
    const contact=b.splash&&b.splash!==sounds.splash;
    if(!step&&!contact)return;
    sounds.splash=b.splash;
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    source.buffer=sounds.noise;filter.type='bandpass';
    filter.frequency.value=contact?960:s.stair?480:250;
    const strength=contact?Math.min(.65,.18+b.splash.speed*.23):.37;
    gain.gain.setValueAtTime(strength*(s.follow||b.afloat&&!b.wide?1:.53),now);
    gain.gain.exponentialRampToValueAtTime(.0001,now+(contact?.36:.145));
    source.connect(filter);filter.connect(gain);gain.connect(player.out);
    source.start();source.stop(now+.4)
  }
  const params=new URLSearchParams(location.search);
  if(params.get('office')==='1')$('work').onclick();
  if(params.get('guide')==='1'){
    sys.open($('activities'));say('Chọn Làm việc, sau đó Lên thuyền và Dạo một vòng.')
  }
  window.lakeExtras={show,paint,afterDraw,sound,spin:params.get('spin')==='1'&&!motion.matches};paint()
})();
