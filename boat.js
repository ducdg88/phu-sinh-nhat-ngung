(() => {
  const {sin,cos,atan2,hypot,PI,exp,min,max,abs}=Math;
  const angle=a=>atan2(sin(a),cos(a));
  const approach=(a,b,rate,dt)=>a+(b-a)*(1-exp(-rate*dt));
  const [pierX,,pierZ]=window.LakeLife.seats.boat;
  const berth=PI/2,gateX=.89,gateZ=6.12;
  const gate=atan2(gateX,gateZ),radius=hypot(gateX,gateZ);

  function create(){
    // The narrow channel beside the pier is shared by departure and arrival.
    // Elsewhere keep the entire hull clear of the rocks, even while turning.
    const boat={
      x:pierX,z:pierZ,yaw:berth,speed:0,turn:0,thrust:0,stroke:0,effort:0,
      phase:'pier',channel:0,destination:null,tour:null,clock:0,visit:null,nextVisit:5,
      orbit:0,orbitGoal:0,looking:false,lookMix:0,load:0,anchored:false,
      camera:0,cx:pierX,cz:pierZ,wide:false,wideMix:0,
      get afloat(){return this.phase!=='pier'},
      get canAnchor(){return this.phase==='free'&&!this.destination&&hypot(this.x,this.z)>6.45},
      get paused(){return !!this.tour?.paused},
      setTour(on){
        // A tour may be queued while walking to the boat. Only count the
        // bearing swept in open water, including across the ±π seam.
        this.tour=on?{swept:0,autoFrame:!this.wide}:null;
      },
      step(dt,s){
        if(dt<=0)return;
        if(this.phase!=='free'||this.destination)this.looking=false;
        this.lookMix=approach(this.lookMix,+this.looking,5,dt);
        this.orbit=approach(this.orbit,this.orbitGoal,9,dt);
        if(abs(this.orbit-this.orbitGoal)<.0001)this.orbit=this.orbitGoal;
        if(abs(this.lookMix-Number(this.looking))<.0001)this.lookMix=Number(this.looking);
        this.load=approach(this.load,s.pose==='boat'?s.rest:0,8,dt);
        if(this.phase==='pier'){this.orbitGoal=0;this.anchored=false}
        const boarding=this.afloat||(s.job==='boat'&&s.pos[2]>2.5&&s.pos[1]<.5);
        // Open the view after the dolphin passes and come back in for
        // docking. A manual camera choice always wins for the rest of the lap.
        if(this.tour?.autoFrame)this.wide=this.tour.swept>2.1&&this.tour.swept<5.32;
        this.wideMix=approach(this.wideMix,Number(this.wide),this.tour?.autoFrame?1.35:4,dt);
        this.camera=approach(this.camera,boarding?1:0,2.4,dt);
        if(abs(this.wideMix-Number(this.wide))<.001)this.wideMix=Number(this.wide);
        if(this.camera<.001)this.camera=0;
        if(this.camera>.999)this.camera=1;
        if(!this.afloat&&s.job==='boat'&&s.pose==='boat'&&s.rest===1){
          this.phase='launch';
          this.clock=0;this.nextVisit=5;this.visit=null;
        }
        let docked=null;
        if(this.afloat){
          const x0=this.x,z0=this.z;
          if(this.destination){
            if(this.phase==='free')this.phase='home';
            if(this.phase==='launch')this.phase='land';
          }else if(this.phase==='home')this.phase='free';
          else if(this.phase==='land')this.phase='launch';

          if(this.phase==='free'){
            let turn=this.turn,thrust=this.thrust;
            const bearing=atan2(x0,z0);
            if(this.anchored||this.paused){thrust=0;turn=0}
            else if(this.tour){
              // Chase a tangent with a radial correction. Slow down to turn
              // if the rower starts a lap facing the opposite direction.
              // Ease back onto the entry radius over the last quarter lap.
              const remaining=2*PI-this.tour.swept;
              const blend=min(1,remaining/1.55);
              const orbit=radius+(7.8-radius)*blend*blend*(3-2*blend);
              const course=bearing+PI/2+Math.atan((hypot(x0,z0)-orbit)*.85);
              const error=angle(course-this.yaw);
              turn=max(-1,min(1,2.4*error));
              thrust=.83*max(0,cos(error))*(.32+.68*min(1,remaining/.35));
            }
            this.yaw+=turn*1.67*dt;
            this.speed=approach(this.speed,thrust*(thrust<0?1.32:2.24),thrust?2.95:2.25,dt);
            if(abs(this.speed)<.008)this.speed=0;
            const x=x0+sin(this.yaw)*this.speed*dt,z=z0+cos(this.yaw)*this.speed*dt;
            const r=hypot(x,z),factor=max(5.96,min(13,r))/r;
            this.x=x*factor;this.z=z*factor;
            if(this.tour&&!this.paused)this.tour.swept+=angle(atan2(this.x,this.z)-bearing);
          }else if(this.phase==='home'){
            // Follow the shorter arc round the island, then back into the landing.
            const a=atan2(x0,z0),r=hypot(x0,z0),da=angle(gate-a),dr=radius-r;
            const length=hypot(da*r,dr),u=min(1,dt*3.13/max(.001,length));
            this.x=(r+dr*u)*sin(a+da*u);this.z=(r+dr*u)*cos(a+da*u);
            const heading=length<.85?berth:atan2(this.x-x0,this.z-z0);
            this.yaw+=angle(heading-this.yaw)*(1-exp(-dt*5));
            if(u===1&&abs(angle(berth-this.yaw))<.005)this.phase='land';
          }else{
            const sign=this.phase==='launch'?1:-1;
            this.channel=max(0,min(1,this.channel+sign*dt/1.95));
            const v=this.channel,u=v*v*(3-2*v);
            this.x=pierX+(gateX-pierX)*u;
            this.z=pierZ+(gateZ-pierZ)*u;
            this.yaw+=angle(berth-.62*sin(PI*u)-this.yaw);
            if(v===1)this.phase='free';
            if(v===0){
              this.phase='pier';docked=this.destination;this.destination=null;
              this.visit=null;this.effort=0;
            }
          }
          const velocity=hypot(this.x-x0,this.z-z0)/dt;
          if(this.phase!=='free')this.speed=this.phase==='land'?-velocity:velocity;
          if(!this.afloat)this.speed=0;
          const work=min(1,velocity*.72+abs(this.turn)*.58);
          this.effort=approach(this.effort,work,6,dt);
          this.stroke+=dt*(3.4+1.56*this.effort)*this.effort*(this.speed<0?-1:1);
          this.clock+=dt;
          if(this.clock>=this.nextVisit&&!this.destination&&!this.anchored&&!this.paused){
            this.visit={start:this.clock,dir:sin(this.clock)>0?1:-1};
            this.nextVisit=this.clock+30+10*(1+sin(this.clock*3.7));
          }
          if(this.visit&&this.clock-this.visit.start>6)this.visit=null;
        }
        this.cx=approach(this.cx,this.x,7,dt);
        this.cz=approach(this.cz,this.z,7,dt);
        if(abs(this.cx-this.x)<.0005)this.cx=this.x;
        if(abs(this.cz-this.z)<.0005)this.cz=this.z;
        return docked;
      }
    };
    return boat;
  }
  window.createLakeBoat=create;
  if(!window.gardenControls)return;
  const {life,open,focus,paint}=window.gardenControls;
  const panel=document.getElementById('helm'),resume=document.getElementById('resume-helm');
  const keys={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',
    KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right'};
  const buttons=[...panel.querySelectorAll('[data-dir]')];
  const inputs=new Map(),held=new Set();
  function steer(id,direction){
    // Take over on the first press, even before leaving the pier.
    life.cancelBreak?.();life.unanchor?.();
    if(boat.tour){boat.setTour(false);paint()}
    inputs.set(id,direction);update();
  }
  function update(){
    held.clear();
    for(const direction of inputs.values())held.add(direction);
    boat.thrust=Number(held.has('up'))-Number(held.has('down'));
    boat.turn=Number(held.has('left'))-Number(held.has('right'));
    for(const b of buttons)b.classList.toggle('held',held.has(b.dataset.dir));
  }
  const boat=life.s.boat=window.lakeBoat=create();
  boat.stop=stop;
  function stop(){
    inputs.clear();update();
  }
  function board(){
    if(life.s.follow)focus(false);
    if(life.s.mode!=='boat')life.choose('boat');
    open(panel);paint();
  }
  document.getElementById('sail').onclick=()=>panel.inert?board():open(null);
  document.getElementById('berth').onclick=()=>{
    stop();life.choose('auto');open(null);
  };
  document.getElementById('tour').onclick=()=>{
    stop();life.unanchor?.();life.cancelBreak?.();
    if(boat.paused)boat.tour.paused=false;
    else boat.setTour(!boat.tour);
    paint();
  };
  resume.onclick=board;
  const params=new URLSearchParams(location.search);
  if(params.get('tour')==='1')boat.setTour(true);
  if(boat.tour||params.get('boat')==='1')board();
  for(const button of buttons){
    button.onpointerdown=e=>{
      if(e.button!==0)return;
      button.setPointerCapture(e.pointerId);
      steer(e.pointerId,button.dataset.dir);
    };
    button.onlostpointercapture=button.onpointerup=button.onpointercancel=e=>{
      if(inputs.delete(e.pointerId))update();
    };
    button.oncontextmenu=e=>e.preventDefault();
  }
  window.addEventListener('keydown',e=>{
    if(window.gardenControls.scenic||(panel.inert&&resume.hidden)||!keys[e.code]||e.altKey||e.metaKey||e.ctrlKey||
       e.target.closest?.('input,textarea,select,[contenteditable]'))return;
    e.preventDefault();e.stopImmediatePropagation();
    if(!e.repeat){
      if(panel.inert)board();
      steer(e.code,keys[e.code]);
    }
  },true);
  window.addEventListener('keyup',e=>{if(inputs.delete(e.code))update()});
  window.addEventListener('blur',stop);
  document.addEventListener('visibilitychange',stop);
})();
