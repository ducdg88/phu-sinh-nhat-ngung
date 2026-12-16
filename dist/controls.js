(() => {
  const $=id=>document.getElementById(id);
  const life=window.LakeLife.create(), s=life.s, menu=$('activities'),panel=$('music-panel');
  const sky=$('sky'),office=$('office');
  const jobs=Array.from(menu.querySelectorAll('[data-job]'));
  let last='';
  function open(what){
    window.lakeBoat?.stop();
    for(const [box,key] of [[menu,'actions'],[panel,'list'],[sky,'sky-btn'],[office,'work'],[$('helm'),'sail']]){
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
    const id=[s.mode,s.job,s.stage,s.shelter,s.snowing,s.walk,s.rest<.86,s.season,s.leaving,s.pose,s.recline===1,s.quilt===1,s.quilt>.1,s.blocked,s.bag.length,s.kind,s.cooked,s.released].join('-');
    if(id===last)return;last=id;
    const {message,count,name,tip}=life.info();
    $('status').textContent=message;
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
  $('sky-btn').onclick=()=>open(sky.inert?sky:null);
  $('work').onclick=()=>{
    if(!office.inert){open(null);return}
    if(s.mode!=='work'){life.choose('work');paint()}
    window.renderOffice?.();open(office)
  };
  $('focus-person').onclick=()=>{open(null);focus(!s.follow)};
  $('keep').onclick=()=>{life.decide(true);paint()};
  $('release').onclick=()=>{life.decide(false);paint()};
  jobs.forEach(b=>b.onclick=()=>choose(b.dataset.job));
  document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>open(null));
  $('garden').addEventListener('pointerdown',()=>open(null));
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){if(menu.inert&&panel.inert&&office.inert&&sky.inert)focus(false);open(null)}
    if(e.key==='r')focus(false);
  });
  $('lake-ui').addEventListener('keydown',e=>{const shortcut=/^[pm]$/i.test(e.key)&&e.target.matches('input[type=range],input[type=checkbox]');
    if(!shortcut&&e.key!=='Escape'&&e.target.matches('input,textarea,select,[contenteditable]'))e.stopPropagation()});
  $('lake-ui').addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
  window.gardenControls={life,focus,paint,choose,open};
  paint();
})();
