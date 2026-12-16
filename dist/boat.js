(() => {
  const {life,open,focus}=window.gardenControls;
  const panel=document.getElementById('helm');
  const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',
    KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right'};
  const buttons=[...panel.querySelectorAll('[data-dir]')];
  const inputs=new Map(),held=new Set();
  function update(){
    held.clear();
    for(const direction of inputs.values())held.add(direction);
    for(const b of buttons)b.classList.toggle('held',held.has(b.dataset.dir));
  }
  function stop(){
    inputs.clear();update();
    boat.speed=0;
  }
  function reset(){
    stop();
    Object.assign(boat,{x:1.65,z:5.35,yaw:-Math.PI/2});
  }
  const boat=life.s.boat=window.lakeBoat={stop,step(dt){
    if(panel.inert||(!held.size&&!this.speed))return;
    this.yaw+=(held.has('left')-held.has('right'))*2.1*dt;
    const throttle=held.has('up')-held.has('down');
    this.speed+=(throttle*2.6-this.speed)*(1-Math.exp(-5*dt));
    if(Math.abs(this.speed)<.01&&!throttle)this.speed=0;
    const x=this.x+Math.sin(this.yaw)*this.speed*dt;
    const z=this.z+Math.cos(this.yaw)*this.speed*dt;
    // Keep the hull clear of the pier and inside the lake.
    const radius=Math.hypot(x,z);
    const scale=Math.max(5.3,Math.min(8.5,radius))/radius;
    this.x=x*scale;this.z=z*scale;
  }};
  reset();
  if(new URLSearchParams(location.search).get('boat')==='1')open(panel);
  document.getElementById('sail').onclick=()=>{
    if(!panel.inert)return open(null);
    focus(false);open(panel);
  };
  document.getElementById('berth').onclick=reset;
  for(const button of buttons){
    button.onpointerdown=e=>{
      if(e.button!==0)return;
      button.setPointerCapture(e.pointerId);
      inputs.set(e.pointerId,button.dataset.dir);update();
    };
    button.onlostpointercapture=button.onpointerup=button.onpointercancel=e=>{
      if(inputs.delete(e.pointerId))update();
    };
    button.oncontextmenu=e=>e.preventDefault();
  }
  window.addEventListener('keydown',e=>{
    if(panel.inert||!keys[e.code]||e.altKey||e.metaKey||e.ctrlKey||
       e.target.closest?.('input,textarea,select,[contenteditable]'))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(!e.repeat){inputs.set(e.code,keys[e.code]);update()}
  },true);
  window.addEventListener('keyup',e=>{if(inputs.delete(e.code))update()});
  window.addEventListener('blur',stop);
  document.addEventListener('visibilitychange',stop);
})();
