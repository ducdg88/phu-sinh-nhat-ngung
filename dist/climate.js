(() => {
  const $=id=>document.getElementById(id),sys=window.gardenControls,life=sys.life;
  const canvas=$('climate'),ctx=canvas.getContext('2d'),sky=$('sky');
  let autoLight=false,minute=-1;
  function localLight(hour){return hour>=6&&hour<17?'day':hour>=17&&hour<19?'dusk':'lantern'}
  function matchClock(){
    if(!autoLight)return;
    const now=new Date(),stamp=now.getHours()*60+now.getMinutes();
    if(minute===stamp)return;
    minute=stamp;const next=localLight(now.getHours());
    if(light!==next){light=next;update(true)}
  }
  const names=['Xuân','Hạ','Thu','Đông'];
  let light='day',season=0,mode='sun',weather='',progress=0,years=false,clock=0,rain=0,snow=0,ready=false,previous=-.1;
  const save=()=>{try{localStorage.setItem('island.weather',JSON.stringify({mode,season,years,light,autoLight}))}catch{}};
  try{
    const cached=JSON.parse(localStorage.getItem('island.weather'));
    if(cached&&['auto','sun','rain'].includes(cached.mode)&&names[cached.season]){
      if(['dusk','lantern'].includes(cached.light))light=cached.light;
      autoLight=!!cached.autoLight;mode=cached.mode;season=cached.season;years=!!cached.years
    }
  }catch{}
  const autumn=window.location&&new URLSearchParams(location.search).get('view')==='thu';
  if(sys.scenic)season=0;
  if(autumn){
    light='day';season=2;mode='sun';years=false;
  }
  const vista=$('vista');
  if(document.body&&vista){
    vista.src='views/lake-'+season+'-0.webp';
    document.body.style.setProperty('--lake','url("views/water-'+season+'.webp")')
  }
  const fit=()=>{
    const r=Math.min(1.5,window.devicePixelRatio||1);
    if(vista&&document.body){
      vista.style.width=window.lakeView.width(innerWidth,innerHeight)+'px'
    }
    canvas.width=Math.round(innerWidth*r);canvas.height=Math.round(innerHeight*r);
    ctx.setTransform(r,0,0,r,0,0);
  };
  fit();window.addEventListener('resize',fit);
  function update(force=false){
    const value=mode==='auto'?(progress>120&&progress<168?'rain':'sun'):mode;
    const type=season===3&&value==='rain'?'snow':value;
    if(!force&&weather===type)return;
    weather=type;
    const label=type==='rain'?'Mưa':type==='snow'?'Tuyết rơi':season===3?'Nắng tuyết':'Nắng';
    life.s.light=light;
    if(document.body)document.body.dataset.light=light;
    $('sky-label').textContent=names[season]+' · '+(light==='day'?label:light==='dusk'?'Hoàng hôn':'Hoa đăng');
    for(const b of sky.querySelectorAll('[data-light]'))b.setAttribute('aria-pressed',String(b.dataset.light===light));
    $('sky-icon').setAttribute('href','#i-'+type);
    $('sky-rotate').checked=years;
    $('precip').textContent=season===3?'Tuyết':'Mưa';
    for(const b of sky.querySelectorAll('[data-season]'))b.setAttribute('aria-pressed',''+(+b.dataset.season===season));
    for(const b of sky.querySelectorAll('[data-weather]'))b.setAttribute('aria-pressed',''+(b.dataset.weather===mode));
    $('weather-tip').textContent=life.s.mode==='boat'?'Chọn Về bến để lên bờ. Bạn vẫn có thể chèo khi trời mưa hoặc có tuyết.':type==='rain'?'Đang mưa. Bếp đã tắt, nhân vật vào đình trú mưa.':type==='snow'?'Tuyết đang rơi. Nhân vật làm việc trong đình.':mode==='auto'?'Trời sẽ đổi từ nắng sang mưa hoặc tuyết theo mùa.':'Trời quang, có thể sinh hoạt ngoài trời.';
    life.s.season=season;life.s.snowing=type==='snow';
    life.shelter(type!=='sun');sys.paint();
    if(!sys.scenic&&!window.lakePerf?.testing)save()
  }
  sky.querySelectorAll('[data-light]').forEach(b=>b.onclick=()=>{
    autoLight=false;if($('real-time'))$('real-time').checked=false;
    light=b.dataset.light;update(true)
  });
  sky.querySelectorAll('[data-season]').forEach(b=>b.onclick=()=>{
    years=false;season=+b.dataset.season;clock=0;
    sys.setSeason?.(season);update(true)
  });
  sky.querySelectorAll('[data-weather]').forEach(b=>b.onclick=()=>{
    mode=b.dataset.weather;progress=0;update(true)
  });
  $('sky-rotate').onchange=e=>{years=e.target.checked;clock=0;save()};
  if($('real-time')){
    $('real-time').checked=autoLight;
    $('real-time').onchange=e=>{autoLight=e.target.checked;minute=-1;matchClock();update(true)}
  }
  const particles=Array.from({length:855},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
  const lowMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Screen-space bloom follows each flame through the active 3D camera.
  let fresh=false;
  function glow(lights,project){
    if(!fresh||light!=='lantern'||!lights)return;
    ctx.save();
    ctx.globalCompositeOperation='lighter';
    for(const source of lights){
      const p=project(source);
      if(!p)continue;
      const [x,y,r]=p;
      if(x<0||x>innerWidth||y<0||y>innerHeight)continue;
      const gradient=ctx.createRadialGradient(x,y,0,x,y,r);
      gradient.addColorStop(0,'#fff8aaee');
      gradient.addColorStop(.17,'#ffac4699');
      gradient.addColorStop(.44,'#ff6a172e');
      gradient.addColorStop(1,'#ff6a1700');
      ctx.fillStyle=gradient;ctx.fillRect(x-r,y-r,2*r,2*r)
    }
    ctx.restore()
  }
  function draw(s,actual,dt){
    fresh=false;
    if(!ready||sys.scenic)return;
    matchClock();clock+=dt;progress=(progress+dt)%216;
    if(years&&clock>=216){clock=0;season=(season+1)%4;sys.setSeason(season);update(true)}
    else if(actual!==season){season=actual;clock=0;update(true)}
    update();
    const f=1-Math.exp(-dt*.91);
    rain+=((weather==='rain'?1:0)-rain)*f;
    snow+=((weather==='snow'?1:season===3?.29:0)-snow)*f;
    const t=s.t,w=innerWidth,h=innerHeight;
    // In sunlight the native garden already simulates the sky, vegetation,
    // pollen and seasonal particles at the proper depth.
    if(document.body?.dataset.gpu&&light==='day'&&rain<.002&&weather==='sun'){
      if(previous>=0)ctx.clearRect(0,0,w,h);
      previous=-1;return
    }
    if(t-previous<(lowMotion?.071:.032))return;previous=t;fresh=true;
    ctx.clearRect(0,0,w,h);
    ctx.save();
    if(light!=='day'){
      const night=light==='lantern';
      const grade=ctx.createLinearGradient(0,0,0,h);
      grade.addColorStop(0,night?'#07163888':'#f5884a66');
      grade.addColorStop(.57,night?'#15215138':'#c94a311c');
      grade.addColorStop(1,night?'#06183680':'#4320476b');
      ctx.fillStyle=grade;ctx.fillRect(0,0,w,h);
      if(!night){
        const glow=ctx.createRadialGradient(w*.68,0,0,w*.68,0,h*.74);
        glow.addColorStop(0,'#ffe0a6b8');glow.addColorStop(1,'#f7833c00');
        ctx.fillStyle=glow;ctx.fillRect(0,0,w,h)
      }else if(!lowMotion&&rain<.1){
        ctx.shadowColor='#ffd34e';ctx.shadowBlur=8;ctx.fillStyle='#ffed96';
        for(let i=0;i<45;i++){
          const [x,y,f,k]=particles[i];
          ctx.globalAlpha=(.5+.48*Math.sin(t*(1.2+f)+k*38))**3;
          ctx.beginPath();ctx.arc(w*x+19*Math.sin(t*.52+i),h*(.22+y*.58)+13*Math.sin(t*.72+i),1.06+f,0,Math.PI*2);ctx.fill()
        }
        ctx.globalAlpha=1;ctx.shadowBlur=0
      }
    }
    const indoors=s.follow&&s.pose==='hall';
    const underRoof=(x,y)=>indoors&&Math.abs(x-w*.5)<Math.min(w*.36,h*.223)&&y>h*.184&&y<h*.73;
    if(rain>.002){
      ctx.fillStyle='rgba(11,36,62,'+(.32*rain)+')';ctx.fillRect(0,0,w,h);
      const mist=ctx.createLinearGradient(0,0,0,h*.746);
      mist.addColorStop(0,'rgba(183,204,216,'+.31*rain+')');mist.addColorStop(1,'rgba(191,212,223,0)');
      ctx.fillStyle=mist;ctx.fillRect(0,0,w,h);
      for(let j=0;j<3;j++){
        ctx.strokeStyle='rgba(211,233,249,'+((.21+j*.061)*rain)+')';
        ctx.lineWidth=.65+.33*j;ctx.beginPath();
        const len=(10+j*6)*h/940;
        for(let k=j;k<(lowMotion?260:855);k+=3){
          const [a,b,c]=particles[k],v=((t*(.944+c*.52)+b)%1)*1.08-.06;
          const x=(a*1.25-.16*v+.039*Math.sin(t*.52))*w,y=v*h;
          if(underRoof(x,y))continue;
          ctx.moveTo(x,y);ctx.lineTo(x-.16*len,y+len)
        }
        ctx.stroke()
      }
      if(!s.follow||s.pose==='fish')for(let i=0;i<90;i++){
        const [a,b,c]=particles[i],v=(t*(1.24+c)+b)%1,x=w*a,y=h*(.83+c*.17),r=1+v*12;
        ctx.strokeStyle='rgba(182,214,239,'+(.42*rain*(1-v))+')';ctx.lineWidth=.9;
        ctx.beginPath();ctx.ellipse(x,y,r,.261*r,0,0,Math.PI*2);ctx.stroke()
      }
    }else if(!lowMotion&&light!=='lantern'){
      const ray=ctx.createRadialGradient(.671*w,0,0,.671*w,0,.63*h);
      ray.addColorStop(0,'rgba(255,237,189,'+(.082+.029*Math.sin(t*.24))+')');ray.addColorStop(1,'rgba(255,232,177,0)');
      ctx.fillStyle=ray;ctx.fillRect(0,0,w,h)
    }
    if(snow>.01){
      ctx.fillStyle='#ffffff';
      for(let i=0;i<Math.floor((lowMotion?110:484)*snow);i++){
        const [a,b,c,d]=particles[i],y=(b+t*(.04+.085*d))%1;
        if(underRoof(w*a+Math.sin(t*.83+b*18)*25,h*y))continue;
        ctx.globalAlpha=.35+.59*c;ctx.beginPath();
        ctx.arc(w*a+Math.sin(t*.83+b*18)*25,h*y,.66+d*d*2.21,0,Math.PI*2);ctx.fill()
      }
      ctx.globalAlpha=1
    }else if(!lowMotion&&rain<.1){
      const tone=['#ffd9d1','#fff39c','#ffaa47'][season];
      for(let i=0;i<31;i++){
        const [a,b,c,d]=particles[i],age=(b+t*(.039+.053*d))%1;
        const x=w*(.217+.51*a+.147*age)+Math.sin(t*d+b*28)*31,y=h*(.176+.627*age);
        ctx.globalAlpha=(.37+.35*c)*Math.sin(Math.PI*age);
        ctx.fillStyle=tone;ctx.beginPath();
        ctx.ellipse(x,y,(season===2?3.5:1.84)*(.43+c),.7+d,Math.sin(t*2+b*31),0,Math.PI*2);ctx.fill()
      }
      ctx.globalAlpha=1
    }
    ctx.restore()
  }
  function sceneChanged(){
    if(!ready||sys.scenic)return;
    season=sys.currentSeason();
    update(true)
  }
  window.lakeSky={draw,glow,sceneChanged,localLight,refresh:()=>update(true),ready(){
    ready=true;sys.setSeason(season);
    if(!sys.scenic)update(true)
  }}
})();
