(() => {
  const $=id=>document.getElementById(id);
  const params=new URLSearchParams(location.search);
  const startAtPier=params.get('boat')==='1'||params.get('tour')==='1';
  const life=window.LakeLife.create(startAtPier?'fish':'tree'), s=life.s, menu=$('activities'),panel=$('music-panel');
  const sky=$('sky'),office=$('office');
  const jobs=Array.from(menu.querySelectorAll('[data-job]'));
  let last='';
  function open(what){
    const helm=$('helm');
    // Restore the oars after the weather or music popover is dismissed.
    if(!what&&s.mode==='boat'&&(!sky.inert||!panel.inert))what=helm;
    window.lakeBoat?.stop();
    $('resume-helm').hidden=!!window.gardenControls?.scenic||!!what||s.mode!=='boat';
    for(const [box,key] of [[menu,'actions'],[panel,'list'],[sky,'sky-btn'],[office,'work'],[helm,'sail']]){
      box.inert=what!==box;
      $(key).setAttribute('aria-expanded',String(what===box))
    }
  }
  function focus(value){
    s.follow=value;
    $('focus-person').setAttribute('aria-pressed',String(value));
    $('focus-person').title=value?'Trở lại toàn cảnh':'Theo dõi nhân vật';
    $('focus-person').setAttribute('aria-label',$('focus-person').title);
    window.gardenControls.onFocus?.(value)
  }
  function paint(){
    const b=s.boat,touring=!!b?.tour;
    const percent=touring?Math.max(0,Math.floor(b.tour.swept*50/Math.PI)):0;
    window.lakeExtras?.paint(s);
    const id=[touring,b?.paused,b?.anchored,!!s.tea,percent,s.pos[2]<2.5,s.mode,s.job,s.stage,s.boat?.phase,s.boat?.destination,s.boat?.wide,s.shelter,s.snowing,s.walk,s.rest<.86,s.season,s.leaving,s.pose,s.recline===1,s.quilt===1,s.quilt>.1,s.blocked,s.bag.length,s.kind,s.cooked,s.released].join('-');
    if(id===last)return;last=id;
    const {message,count,name,tip}=life.info();
    $('status').textContent=message;
    if(s.boat){
      // A completed tour returns to shore without closing an open weather
      // or music sheet. Never leave a hidden keyboard shortcut active on land.
      if(s.mode!=='boat'){
        $('resume-helm').hidden=true;
        if(!$('helm').inert)open(null);
      }
      const sailing=s.job==='boat',close=sailing&&!b.wide;
      const title=sailing?(close?'Xem rộng hơn':'Theo sát thuyền'):s.follow?'Trở lại toàn cảnh':'Theo dõi nhân vật';
      $('focus-person').title=title;
      $('focus-person').setAttribute('aria-label',title);
      $('focus-person').setAttribute('aria-pressed',String(sailing?close:s.follow));
      $('sail').querySelector('span').textContent=s.mode==='boat'?'Tiếp tục chèo':'Lên thuyền';
      const ready=b.phase==='free';
      $('helm-title').textContent=!b.afloat?(s.pos[2]<2.5?'Ra bến':'Lên thuyền'):
        !ready?'Rời bến':touring?'Dạo quanh đảo':'Chèo thuyền';
      $('tour').setAttribute('aria-pressed',String(touring));
      $('tour-label').textContent=b.paused?'Tiếp tục vòng':touring?'Cầm lái':'Dạo một vòng';
      $('tour-progress').textContent=touring&&ready?percent+'%':'';
      $('helm-tip').textContent=!ready?'Chờ thuyền rời bến':touring?'Chạm mũi tên để cầm lái':'Giữ mũi tên hoặc dùng WASD';
    }
    $('count').textContent=s.bag.length;
    $('creel').textContent=count;
    $('tip').textContent=tip;
    $('work').setAttribute('aria-pressed',String(s.mode==='work'));

    $('decision').hidden=s.stage!=='catch'||!!s.walk||s.kind===1;
    $('catch').textContent=name;
    jobs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.job===s.mode)));
  }
  function choose(value){
    last='';
    if(life.choose(value)){open(null);focus(value!=='auto')}
    paint()
  }
  $('actions').onclick=()=>open(menu.inert?menu:null);
  $('list').onclick=()=>open(panel.inert?panel:null);
  $('sky-btn').onclick=()=>{window.lakeSky?.refresh();open(sky.inert?sky:null)};
  $('work').onclick=()=>{
    if(!office.inert){open(null);return}
    if(s.mode!=='work'){life.choose('work');paint()}
    window.renderOffice?.();open(office)
  };
  $('focus-person').onclick=()=>{
    if(s.job==='boat'){
      if(s.boat.tour)s.boat.tour.autoFrame=false;
      s.boat.wide=!s.boat.wide;paint();return
    }
    open(null);focus(!s.follow)
  };
  $('keep').onclick=()=>{life.decide(true);paint()};
  $('release').onclick=()=>{life.decide(false);paint()};
  jobs.forEach(b=>b.onclick=()=>choose(b.dataset.job));
  document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>open(null));
  $('garden').addEventListener('pointerdown',()=>{if($('helm').inert)open(null)});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){if(menu.inert&&panel.inert&&office.inert&&sky.inert&&s.job!=='boat')focus(false);open(null)}
    if(e.key==='r'&&s.job!=='boat')focus(false);
  });
  $('lake-ui').addEventListener('keydown',e=>{const shortcut=/^[pm]$/i.test(e.key)&&e.target.matches('input[type=range],input[type=checkbox]');
    if(!shortcut&&e.key!=='Escape'&&e.target.matches('input,textarea,select,[contenteditable]'))e.stopPropagation()});
  $('lake-ui').addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
  // The garden keeps its own camera and season. Activities are optional
  // scene objects. Do not recreate the renderer or reset the orbit to switch.
  const controls=window.gardenControls={life,focus,paint,choose,open,
    scenic:!startAtPier&&params.get('activities')!=='1'&&params.get('office')!=='1'&&params.get('guide')!=='1'};
  function setScene(scenic){
    controls.scenic=scenic;
    if(scenic)window.lakeExtras?.show();
    if(document.body)document.body.dataset.scene=scenic?'garden':'activities';
    if(scenic){
      focus(false);
      open(null);
      $('resume-helm').hidden=true;
    }else{
      const sailing=s.mode==='boat';
      open(sailing?$('helm'):menu);
      (sailing?$('berth'):$('sail')).focus?.({preventScroll:true})
    }
    window.lakeSky?.sceneChanged();
    controls.onScene?.(scenic);
    if(scenic)$('enter-island').focus?.({preventScroll:true});
  }
  if(document.body)document.body.dataset.scene=controls.scenic?'garden':'activities';
  $('enter-island').onclick=()=>setScene(false);
  $('return-garden').onclick=()=>setScene(true);
  paint();
})();
