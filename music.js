(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const transport = $('play'), local = $('lotus'), range = $('volume');
  const titles=['Thanh Hoa Sứ','Why Not · Pure Music','Tiệc Trà Sao','Ngôi sao sáng nhất bầu trời đêm','Mộc Hạ Sơ Dương'];
  const known = new Map([1346878084,1266748558,1264690414,1264175044,1264143799].map((v,i)=>[v,titles[i]]));
  let track=2, songs=titles.slice(), widget, ready=false, userPaused=true, active=false, clicked=false, failed=false;
  let pauseUntil=0,generation=0, ended=0, pauseTimer, lateTimer, repairTimer, lastProgress=0, lastPosition=-1;
  range.value='15';
  const levelKey='lake-music-volume-v4';
  try{const stored=localStorage.getItem(levelKey);if(stored!==null&&+stored>=0&&+stored<=100)range.value=stored}catch{}
  function volume(){
    local.volume=Number(range.value)/100;
    $('level').textContent=range.value+'%';
    if(ready)widget.setVolume(Number(range.value));
  }
  function paint(){
    const playing=!userPaused;
    const text=playing?(active||!local.paused?'Tạm dừng':'Đang tải…'):'Phát nhạc';
    transport.setAttribute('aria-label',playing?'Tạm dừng':'Phát nhạc');
    transport.title=playing?'Tạm dừng nhạc (P)':'Phát nhạc (P)';
    transport.querySelector('span').textContent=text;
    transport.querySelector('use').setAttribute('href',playing?'#i-pause':'#i-play');
    $('song').textContent=!local.paused?'Khúc bên hồ · Nhạc dự phòng':(failed?'Khúc bên hồ · Nhạc dự phòng':songs[track]||'Đức Webpz');
    $('retry').hidden=!failed&&local.paused;
    $('prev').disabled=$('next').disabled=!ready||userPaused;
  }
  function fallback(){
    if(userPaused||active)return;
    volume();failed=true;
    if(!ready)$('scloud').hidden=true;
    paint();
    local.play().then(()=>{if(userPaused||active)local.pause();paint()}).catch(()=>{if(!active){userPaused=true;paint()}});
  }
  function arm(delay=12000){
    clearTimeout(lateTimer);
    lateTimer=setTimeout(()=>{if(!active&&!userPaused)fallback()},delay);
  }
  function syncIndex(){
    widget.getCurrentSoundIndex(i=>{if(Number.isInteger(i)&&songs[i]){track=i;paint()}});
  }
  function move(delta,from=track){
    if(!ready||userPaused)return;
    ended++;clearTimeout(pauseTimer);
    userPaused=false;active=false;
    track=(from+delta+songs.length)%songs.length;
    lastPosition=-1;
    if(songs.length===1)widget.seekTo(0);
    else widget.skip(track);
    widget.play();arm();paint();
  }
  function finish(){
    clearTimeout(pauseTimer);
    if(userPaused)return;
    const before=track, id=++ended, connection=generation;
    active=false;
    // Native playlists normally advance. Only intervene if the old track remains selected.
    setTimeout(()=>{
      if(id!==ended||connection!==generation||userPaused||!ready)return;
      widget.getCurrentSoundIndex(i=>{
        if(id!==ended||connection!==generation||userPaused||!ready)return;
        if(i===before)move(1,before);
        else {track=i;widget.play();arm();paint()}
      });
    },440);
  }
  function resume(byUser){
    if(byUser)clicked=true;
    userPaused=false;
    paint();volume();
    if(ready){widget.play();arm()}
    else if(!navigator.onLine||window.location?.protocol==='file:')fallback();
    else if(failed)connect();
    else if(!generation)connect();else arm(byUser?5000:16000);
  }
  function toggle(){
    if(!userPaused){
      userPaused=true;pauseUntil=Date.now()+1000;ended++;clearTimeout(pauseTimer);clearTimeout(lateTimer);clearTimeout(repairTimer);
      if(ready)widget.pause();
      local.pause();active=false;paint();
    }else resume(true);
  }
  function connect(){
    if(!navigator.onLine){failed=true;fallback();return}
    const id=++generation;
    ready=false;failed=false;active=false;lastPosition=-1;
    clearTimeout(pauseTimer);clearTimeout(repairTimer);
    $('scloud').replaceChildren();paint();arm(16000);
    function mount(){
      if(id!==generation)return;
      const frame=document.createElement('iframe');
      frame.title='Nhạc của Đức Webpz trên SoundCloud';
      frame.allow='autoplay';
      frame.src='https://w.soundcloud.com/player/?'+new URLSearchParams({url:'https://api.soundcloud.com/users/1116417634',start_track:track,auto_play:false,color:'#236567',show_comments:false,show_artwork:true,show_playcount:false,visual:false,sharing:false});
      $('scloud').replaceChildren(frame);
      const api=window.SC.Widget;
      widget=api(frame);
      const on=(event,callback)=>widget.bind(api.Events[event],data=>{if(id===generation)callback(data)});
      on('READY',()=>{
        ready=true;failed=false;$('scloud').hidden=false;volume();paint();
        widget.getSounds(list=>{
          if(!list?.length||generation!==id)return;
          songs=list.map(s=>known.get(s.id)||s.title);
          syncIndex();
        });
        if(!userPaused)resume(false);
      });
      on('PLAY',()=>{
        clearTimeout(pauseTimer);
        // A play request can be blocked. Only an advancing media clock confirms sound.
        if(userPaused){
          if($('music-panel').inert||Date.now()<pauseUntil){widget.pause();return}
          userPaused=false;
        }
        userPaused=false;volume();syncIndex();
      });
      on('PLAY_PROGRESS',e=>{
        if(userPaused||!e||!(e.currentPosition>0)||lastPosition===e.currentPosition)return;
        lastPosition=e.currentPosition;lastProgress=Date.now();
        clearTimeout(pauseTimer);
        if(!active){
          clearTimeout(lateTimer);
          active=true;failed=false;local.pause();syncIndex();paint();
        }
      });
      on('FINISH',finish);
      on('PAUSE',()=>{
        if(userPaused||!active)return;
        clearTimeout(pauseTimer);
        pauseTimer=setTimeout(()=>{active=false;userPaused=true;clearTimeout(lateTimer);paint()},650);
      });
      on('ERROR',()=>{
        active=false;clearTimeout(pauseTimer);fallback();
        if(!userPaused)repairTimer=setTimeout(()=>{if(!userPaused&&ready&&!active&&local.paused)move(1)},12000);
      });
    }
    if(window.SC?.Widget)mount();
    else{
      const script=document.createElement('script');
      script.async=true;script.src='https://w.soundcloud.com/player/api.js';
      script.onload=()=>window.SC?.Widget?mount():fallback();
      script.onerror=()=>{if(id===generation)fallback()};
      document.head.append(script);
    }
  }
  transport.onclick=toggle;
  $('next').onclick=()=>move(1);$('prev').onclick=()=>move(-1);
  $('retry').onclick=()=>{userPaused=false;clicked=true;connect()};
  range.oninput=()=>{volume();try{localStorage.setItem(levelKey,range.value)}catch{}};
  // The music and ambient sound are independent and opt in on each visit.
  const ambient=$('ambience');
  ambient.onchange=()=>{window.gardenControls.ambient?.(ambient.checked)};
  window.bindGardenSound=fn=>{
    window.gardenControls.ambient=fn;
    if(ambient.checked)fn(true);
  };
  document.addEventListener('keydown',e=>{
    if(e.key?.toLowerCase()!=='m'||e.repeat||e.altKey||e.metaKey||e.ctrlKey)return;
    e.stopPropagation();ambient.checked=!ambient.checked;ambient.onchange();
  });
  document.addEventListener('keydown',e=>{if(e.key?.toLowerCase()==='p'&&!e.repeat&&!e.altKey&&!e.metaKey&&!e.ctrlKey)toggle()});
  window.addEventListener('online',()=>{if(!userPaused&&(failed||!ready))connect()});
  window.addEventListener('offline',()=>{active=false;ready=false;failed=true;generation++;widget?.pause();fallback()});
  setInterval(()=>{
    if(!document.hidden&&active&&Date.now()-lastProgress>18000&&!userPaused&&clicked){active=false;fallback();if(ready)widget.play()}
  },5000);
  volume();paint();
})();
