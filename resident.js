// The path is a tree of walkable surfaces. A change of plan reverses the
// current edge or finishes it before taking a branch. Never cut a corner.
(() => {
  const interp=(a,b,w)=>a.map((n,i)=>n+(b[i]-n)*w);
  const dist=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]));
  const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
  const nodes=[],paths={};
  function extend(parent,points,kind='ground'){
    const path=parent.slice();
    for(const p of points){
      const prev=path.at(-1);
      path.push({p,prev,kind,length:prev?dist(prev.p,p):0,id:nodes.length});
      nodes.push(path.at(-1))
    }
    return path
  }
  const dock=extend([],[[-.84,.237,2.64]]);
  paths.fish=extend(dock,[[-.787,.237,2.969],[-.845,.237,3.225]]);
  // Walk past the fishing stool, step over the gunwale and down to the floorboards.
  paths.boat=extend(paths.fish,[[-.704,.237,3.79],[-.704,.266,4.068],[-.704,.205,4.32],[-.704,.088,4.59]]);
  paths.cook=extend(dock,[[-1.083,.237,2.69]]);
  const stones=extend(dock,[
    [-.806,.237,2.025],[-.79,.255,1.88],[-.389,.412,1.65],[-.044,.546,1.658],
    [.182,.748,1.71],[.413,.744,1.81],[.633,.83,1.918],[1.101,.81,2.06],
    [1.55,.742,2.01],[1.785,.666,1.913],[1.942,.702,1.813],[2.174,.54,1.61],[2.317,.52,1.414]
  ]);
  // Contacts are at the usable centre of the thirteen stone treads.
  const stairs=extend(stones,[
    [2.521,.648,1.136],[2.563,.79,.936],[2.536,.933,.747],[2.48,1.064,.551],
    [2.398,1.203,.371],[2.292,1.336,.201],[2.163,1.491,.045],[2.013,1.642,-.098],
    [1.846,1.783,-.228],[1.665,1.925,-.345],[1.472,2.054,-.451],[1.272,2.193,-.55],[1.067,2.336,-.644]
  ],'stair');
  const porch=extend(stairs,[[.98,2.346,-.456],[.977,2.346,-.16],[.837,2.346,-.065],[.15,2.346,-.066]],'porch');
  paths.hall=extend(porch,[[.16,2.351,-.275],[.166,2.427,-.503],[.054,2.427,-.811],[.087,2.427,-1.025],[.192,2.45,-1.156],[.279,2.47,-1.182]],'door');
  paths.tree=paths.sleep=extend(porch,[[-.475,2.346,-.057],[-1.127,2.346,-.047]],'porch');
  const seats={boat:[-.81,.088,4.59],fish:[-1.09,.237,3.42],cook:[-1.38,.237,2.565],hall:[.279,2.427,-1.182],tree:[-1.126,2.566,-.531],sleep:[-1.126,2.566,-.531]};
  const orientations={boat:Math.PI/2,fish:.68,cook:-.405,tree:.196,hall:1.1,sleep:0};

  // Same masonry dimensions as the hexagonal pavilion. Only bays 0 and 5
  // are open. The other four have solid low railings between their columns.
  const pillars=Array.from({length:6},(_,i)=>{
    const a=i*Math.PI/3+Math.PI/6-.14;
    return [.28+.826*Math.sin(a),-1.22+.826*Math.cos(a)]
  });
  const clearance=([x,y,z])=>{
    if(y<2.29)return Infinity;
    let nearest=Infinity;
    pillars.forEach(([u,v],i)=>{
      nearest=Math.min(nearest,Math.hypot(x-u,z-v)-.083);
      if(i===0||i===5)return;
      const [a,b]=pillars[i+1],dx=a-u,dz=b-v;
      const k=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)));
      nearest=Math.min(nearest,Math.hypot(x-u-k*dx,z-v-k*dz)-.058)
    });
    const dx=x-seats.hall[0],dz=z-seats.hall[2],c=Math.cos(orientations.hall),q=Math.sin(orientations.hall);
    const desk=Math.hypot(Math.max(0,Math.abs(dx*c-dz*q)-.313),Math.max(0,Math.abs(dx*q+dz*c-.342)-.14));
    const bed=Math.hypot(Math.max(0,Math.abs(x+1.215)-.568),Math.max(0,Math.abs(z+.523)-.274));
    return Math.min(nearest,desk,bed)
  };
  const labels={boat:'Chèo thuyền',tree:'Làm việc dưới cây',hall:'Làm việc trong đình',sleep:'Ngủ dưới cây',cook:'Nấu ăn'};
  const walking={boat:'Ra thuyền',fish:'Ra bến câu',cook:'Đi nấu ăn',sleep:'Về gốc cây',tree:'Đến gốc cây',hall:'Đi lên đình'};
  const names=['Cá diếc','Cá koi','Cá chép','Cá trắm'];
  const stages={bait:'Móc mồi',cast:'Thả câu',wait:'Đang câu cá',reel:'Kéo cần',catch:'Vừa câu được',release:'Thả cá',keep:'Cất cá vào giỏ'};
  const periods={bait:3.3,cast:1.65,wait:9.4,reel:1.55,catch:6.3,release:1.42,keep:1.3};
  const cycle=['fish','fish','cook','sleep','tree','hall'];
  const catches=[0,1,2,3,1,0,2,1,3];
  function create(initial='fish'){
    const s={mode:'auto',job:'fish',stage:'bait',age:0,t:0,step:0,walk:0,pos:seats.fish,yaw:orientations.fish,kind:0,bag:[],released:0,cooked:0,follow:false,
      season:0,rest:1,recline:0,quilt:0,cover:0,gear:false,arrival:1,grade:0,pose:'fish',blocked:false};
    let node=paths.fish.at(-1),edge=null,progress=0,phase=0,caught=0,invitation='',effect=null;
    if(initial==='tree'){
      node=paths.tree.at(-1);
      Object.assign(s,{mode:'tree',job:'tree',stage:'tree',pose:'tree',pos:seats.tree,yaw:orientations.tree})
    }
    let strideIndex=0,placement=1;
    function stage(k){s.stage=k;s.age=0}
    function go(job){
      // Finish the crossing before walking to a new activity.
      if(s.boat?.afloat){
        s.boat.destination=job==='boat'?null:job;
        return;
      }
      if(s.shelter&&job!=='boat')job='hall';
      if(s.job===job&&s.walk)return;
      if(s.job===job&&job==='hall')return;
      s.leaving=!!s.pose&&s.pose!==job;s.job=job;stage(job==='fish'?'bait':job);
      s.walk=+(!!edge||paths[job].at(-1)!==node||s.pose!==job||placement<1);
      s.blocked=false;
    }
    function cancelBreak(){
      if(s.breakLeft>0&&s.boat?.tour)s.boat.tour.paused=false;
      s.breakLeft=0;
    }
    function unanchor(){
      if(!s.boat?.anchored)return;
      if(s.stage==='catch')decide(false);
      s.boat.anchored=false;stage('boat');
    }
    function anchor(){
      if(!s.boat?.canAnchor)return false;
      cancelBreak();s.boat.stop?.();s.boat.setTour(false);
      s.boat.thrust=s.boat.turn=0;s.boat.anchored=true;stage('settling');
      return true;
    }
    function timedBreak(){
      if(!s.boat)return;
      choose('boat');s.boat.stop?.();s.boat.setTour(true);s.breakLeft=180;
    }
    function choose(mode){
      invitation='';
      if(mode==='cook'&&!s.bag.length){
        invitation='Cần một con cá để nấu. Hãy câu cá trước.';
        return false;
      }
      cancelBreak();unanchor();
      s.tea=mode==='tea';if(s.tea)mode='hall';
      if(mode!=='cook')s.cookingLeft=0;
      if(mode!=='boat')s.boat?.setTour(false);
      s.mode=mode;phase=0;
      if(mode==='work')go('tree');
      else if(mode==='auto')go('fish');
      else go(mode);
      return true
    }
    function decide(keep){
      if(s.stage!=='catch'||s.walk)return;
      if(keep&&s.kind!==1){invitation='';s.bag.push(s.kind);stage('keep')}
      else {s.released++;stage('release')}
    }
    function advance(){
      phase=(phase+1)%cycle.length;
      if(cycle[phase]==='cook'&&!s.bag.length)phase++;
      go(cycle[phase])
    }
    function tick(dt){
      while(dt>.06){advanceTime(.05);dt-=.05}
      return advanceTime(dt)
    }
    function turnTo(angle,dt){
      const diff=Math.atan2(Math.sin(angle-s.yaw),Math.cos(angle-s.yaw));
      s.yaw+=diff*(1-Math.exp(-dt*11));
      return Math.abs(diff)
    }
    // Reversible transitions keep the root on the same side of the furniture.
    // Sit on the edge, draw both feet in, lie down, then pull up the quilt.
    function settle(pose,amt){
      const start=paths[pose].at(-1).p;
      const bed=pose==='sleep'||pose==='tree';
      const seat=seats[pose],u=bed?smooth(amt/.93):smooth(amt);
      s.pos=interp(start,seat,u);
      if(bed){
        s.pos[1]=start[1]+(seat[1]-start[1])*smooth(amt/.57);
        s.pos[2]=start[2]-.19*smooth(amt/.5)-.294*smooth((amt-.5)/.5)
      }
      s.rest=u;s.walk=0;s.stair=null;s.grade=0;s.gear=false;
      s.recline=pose==='sleep'?smooth((amt-1)/.87):0;
      s.quilt=pose==='sleep'?smooth((amt-1.53)/.91):0;
      s.arrival=u;
    }
    function move(dt){
      let goal=paths[s.job];
      s.stair=null;s.grade=0;
      if(s.pose&&(node!==goal.at(-1)||s.pose!==s.job)){
        // Changing between working and sleeping on the bed needs no walk.
        const staying=node===goal.at(-1);
        placement=staying?Math.min(placement,Math.max(1,placement-dt*1.54)):Math.max(0,placement-dt*1.54);
        settle(s.pose,placement);
        s.leaving=true;
        if(placement<=(staying?1:0)){
          s.pose=staying?s.job:null;s.leaving=false;s.walk=+!staying;
          if(staying&&placement===1)s.pos=seats[s.job]
        }
        return true
      }
      s.leaving=false;
      if(!edge&&node===goal.at(-1)){
        const turn=turnTo(orientations[s.job],dt);
        if(!s.pose&&turn>.21){s.walk=1;s.strength=0;return true}
        s.pose=s.job;
        const duration=s.pose==='sleep'?2.44:1;
        placement=Math.min(duration,placement+dt*(s.pose==='sleep'?.99:1.69));
        settle(s.pose,placement);
        return placement<duration
      }
      s.rest=s.quilt=s.recline=0;s.pose=null;s.arrival=0;s.walk=1;
      if(!edge){
        const i=goal.indexOf(node);
        edge=i===-1?node:goal[i+1];
        progress=edge===node?1:0;strideIndex++
      }
      const forward=goal.includes(edge);
      const from=forward?edge.prev:edge,to=forward?edge:edge.prev;
      const a=from.p,b=to.p;
      const dir=Math.atan2(b[0]-a[0],b[2]-a[2]);
      const diff=turnTo(dir,dt);
      const stairs=edge.kind==='stair',inside=edge.kind==='door';
      const velocity=stairs?.757:inside?.715:edge.kind==='porch'?.885:1.02;
      s.strength=Math.max(0,Math.min(1,1.65-diff));
      const stride=dt*velocity*s.strength;
      const next=Math.min(1,Math.max(0,progress+(forward?1:-1)*stride/edge.length));
      const p=interp(edge.prev.p,edge.p,next);
      if(clearance(p)<.18){s.blocked=true;return true}
      s.blocked=false;s.pos=p;s.step+=stride*Math.PI/(stairs?.24:.303);
      progress=next;
      s.grade=(b[1]-a[1])/Math.max(.1,Math.hypot(b[0]-a[0],b[2]-a[2]));
      if(stairs)s.stair={phase:forward?next:1-next,foot:strideIndex%2?1:-1,dy:b[1]-a[1],span:Math.hypot(b[0]-a[0],b[2]-a[2])};
      s.gear=s.job==='fish'&&p[1]<.33&&p[2]>1.91;
      if(next===(forward?1:0)){node=to;edge=null}
      return true
    }
    function fishing(onboard){
      if(s.age<(s.stage==='catch'&&s.kind===1?2.3:periods[s.stage]))return;
      if(s.stage==='bait')stage('cast');
      else if(s.stage==='cast'){stage('wait');if(!onboard)effect?.('cast')}
      else if(s.stage==='wait'){s.kind=catches[caught++%catches.length];stage('reel');if(!onboard)effect?.('strike')}
      else if(s.stage==='reel')stage('catch');
      else if(s.stage==='catch')decide(true);
      else{
        if(s.stage==='release'&&!onboard)effect?.('splash');
        if(!onboard&&s.mode==='auto')advance();else stage('bait')
      }
    }
    function advanceTime(dt){
      s.t+=dt;
      if(s.taskLight>0)s.taskLight=Math.max(0,s.taskLight-dt);
      if(s.shelter&&!s.snowing)s.wet=Math.min(1,(s.wet||0)+dt*.46);
      else s.wet=s.snowing?0:Math.max(0,(s.wet||0)-dt*.064);
      if(s.breakLeft>0&&s.boat?.tour){
        s.breakLeft=Math.max(0,s.breakLeft-dt);
        s.boat.tour.paused=s.boat.tour.swept>5.32&&s.breakLeft>23;
      }
      const docked=s.boat?.step(dt,s);
      if(docked)go(docked);
      if(s.boat?.tour?.swept>=2*Math.PI){
        if(window.lakePerf?.testing&&s.mode==='boat')s.boat.setTour(true);
        else choose(s.breakLeft>0?'work':'auto')
      }
      if(s.boat?.afloat){
        s.age+=dt;
        s.pos=[s.boat.x,seats.boat[1],s.boat.z];
        s.yaw=s.boat.yaw;
        if(s.boat.anchored){
          if(s.stage==='settling'){if(Math.abs(s.boat.speed)<.055)stage('bait')}
          else fishing(true)
        }
        return s;
      }
      const cover=s.shelter&&s.job!=='boat'&&(s.pos[0]>-.46||s.pos[2]>1.32)?1:0;
      s.cover=Math.min(1,Math.max(0,s.cover+(cover?1:-1)*dt*2.3));
      if(move(dt))return s;
      s.age+=dt;
        if(s.job==='cook'&&s.cookingLeft>0){s.age+=s.cookingLeft;s.cookingLeft=0}
        if(s.job==='fish')fishing(false);
        else if(s.job==='cook'&&s.age>13){
          if(s.bag.length){s.bag.shift();s.cooked++}
          if(s.mode==='auto')advance();
          else {s.mode='auto';phase=3;go('sleep')}
        }else if(!s.shelter&&s.mode==='auto'&&s.age>(s.job==='sleep'?19:30)&&s.job!=='fish')advance();
        else if(!s.shelter&&s.mode==='work'&&s.age>82)go(s.job==='tree'?'hall':'tree');
      return s
    }
    function info(){
      const count=names.map((n,i)=>[n,s.bag.filter(k=>k===i).length]).filter(pair=>pair[1]).map(([name,n])=>name+' × '+n).join(' · ');
      let message=s.shelter?(s.walk?'Đi vào đình':s.snowing?'Trú tuyết trong đình':'Trú mưa trong đình'):s.walk?walking[s.job]:labels[s.job]||stages[s.stage];
      if(s.job==='boat'){
        const b=s.boat;
        message=b?.destination?'Về bến':s.walk?'Ra thuyền':b?.phase==='launch'?'Rời bến':
          b?.phase==='pier'?'Lên thuyền':b?.tour?'Dạo quanh đảo':labels.boat;
      }
      if(s.boat?.anchored)message=stages[s.stage]||'Đang thả neo';
      if(s.boat?.paused)message='Thả trôi';
      if(s.tea&&s.pose==='hall')message='Uống trà ngắm hồ';
      if(s.blocked)message='Đang dừng ở lối đi';
      else if(s.leaving)message=s.pose==='sleep'&&s.quilt>.1?'Gấp chăn':'Đứng dậy';
      else if(s.pose&&s.rest<.86)message='Ngồi xuống';
      else if(s.pose==='sleep'&&s.recline<1)message='Nằm nghỉ';
      else if(s.pose==='sleep'&&s.quilt<1)message='Đắp chăn';
      else if(s.pose==='sleep'&&s.season===3)message='Ngủ ấm dưới cây';
      if(!s.walk&&['catch','release','keep'].includes(s.stage))message=s.stage==='catch'?names[s.kind]:(s.stage==='release'?'Thả ':'Giữ ')+names[s.kind].toLowerCase();
      return {message,count:count||'Giỏ cá trống',name:names[s.kind],tip:invitation||(s.cooked||s.released?'Đã thả '+s.released+' cá · Đã nấu '+s.cooked+' bữa':'Cá koi luôn được thả về hồ.')}
    }
    function shelter(value){
      if(!!s.shelter===value)return;
      s.shelter=value;
      if(s.mode==='boat')return;
      if(value&&s.job==='cook'&&s.age>0)s.cookingLeft=s.age;
      if(value){if(s.stage==='catch')decide(false);go('hall')}
      else go(s.mode==='work'?'tree':s.mode==='auto'?cycle[phase]:s.mode)
    }
    function checkpoint(){
      const b=s.boat;
      return {v:1,job:s.shelter&&s.cookingLeft>0?'cook':b?.phase==='free'&&!b.destination?'boat':s.job==='boat'?'fish':s.job,
        tea:!!s.tea,bag:[...s.bag],cooked:s.cooked,released:s.released,caught,
        cook:s.job==='cook'?s.age:s.cookingLeft||0,
        boat:b&&{x:b.x,z:b.z,yaw:b.yaw,wide:b.wide,orbit:b.orbit},
        season:s.season,focus:!!s.follow,mode:s.mode}
    }
    function restore(v){
      if(!v||v.v!==1||!Object.hasOwn(seats,v.job)||!Array.isArray(v.bag)||
         v.bag.some(k=>![0,2,3].includes(k))||![v.cooked,v.released,v.caught].every(n=>Number.isSafeInteger(n)&&n>=0))return false;
      if(v.job==='cook'&&(!v.bag.length||!Number.isFinite(v.cook)))return false;
      const b=s.boat,bp=v.boat;
      if(v.job==='boat'){
        if(!b||!bp||![bp.x,bp.z,bp.yaw,bp.orbit].every(Number.isFinite))return false;
        const r=Math.hypot(bp.x,bp.z);if(r<5.959||r>13.001)return false
      }
      if(b?.afloat)return false;
      cancelBreak();
      const job=v.job;
      node=paths[job].at(-1);edge=null;progress=0;placement=job==='sleep'?2.44:1;
      caught=v.caught;invitation='';phase=0;
      Object.assign(s,{job,pose:job,mode:v.mode==='work'&&['tree','hall'].includes(job)?'work':job,
        yaw:orientations[job],walk:0,rest:1,gear:false,blocked:false,leaving:false,
        bag:v.bag.slice(),cooked:v.cooked,released:v.released,tea:job==='hall'&&!!v.tea,
        cookingLeft:0,cover:0});
      stage(job==='fish'?'bait':job);settle(job,placement);
      if(job==='cook')s.age=Math.min(13,Math.max(0,v.cook));
      if(job==='boat'){
        b.stop?.();b.setTour(false);
        Object.assign(b,{phase:'free',channel:1,camera:1,cx:bp.x,cz:bp.z,x:bp.x,z:bp.z,
          wide:!!bp.wide,wideMix:+!!bp.wide,yaw:bp.yaw,orbit:bp.orbit,orbitGoal:bp.orbit,
          destination:null,speed:0,thrust:0,turn:0,visit:null,nextVisit:b.clock+5});
        s.pos=[b.x,seats.boat[1],b.z];s.yaw=b.yaw
      }else if(s.shelter&&job!=='hall'){
        if(job==='cook')s.cookingLeft=s.age;
        go('hall')
      }
      return true
    }
    return {checkpoint,restore,s,choose,tick,info,decide,shelter,anchor,unanchor,timedBreak,cancelBreak,effects:fn=>effect=fn}
  }
  window.LakeLife={create,clearance,seats,orientations,paths,nodes};
})();
