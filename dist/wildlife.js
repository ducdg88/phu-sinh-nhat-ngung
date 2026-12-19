/* Emit posed meshes into the lake's water, ground and reflection passes. */
window.lakeWildlife=({group,scale,ball,tube,chain,tri,point,mark})=>{
  const {sin,cos,PI,max,min,atan2,hypot}=Math,u=2*PI;
  const sat=x=>max(0,min(1,x)),smooth=x=>sat(x)**2*(3-2*sat(x));
  const slate=0x293d49,white=0xe8ebd9,ink=0x152931;
  function fin(a,b,c,tint){tri(point(...a),point(...b),point(...c),tint)}
  function carp(kind,t,variation){
    const phase=t*5.4,side=z=>.18*(.48-z)**2*sin(phase+z*4);
    const [top,belly,edges]=[[0xeef1ce,0xffde9d,0xd96325],[0x46818b,0xd1e6d6,0x89c8c8],[0xd78331,0xffde86,0xba5023],[0x41594c,0xacc399,0x698473]][kind];
    const rings=[[.49,.012,.018],[.394,.066,.061],[.21,.113,.116],[0,.118,.142],[-.19,.082,.108],[-.38,.034,.042],[-.438,.019,.033]];
    let prev;
    rings.forEach(([z,rx,ry],index)=>{
      const row=Array.from({length:12},(_,j)=>point(side(z)+rx*cos(j*u/12),ry*sin(j*u/12),z));
      if(prev)for(let j=0;j<12;j++){
        let col=j>5?belly:top;
        if(!kind&&((index===2&&j<(3+variation%3))||(index===4&&j>1&&j<6)||(index===5&&j<2)))col=0xf66321;
        if(!kind&&variation%2===1&&index===4&&j<5)col=0xedd894;
        if(!kind&&index===3&&(j===5||j===0))col=0x273d42;
        const k=(j+1)%12;
        tri(prev[j],row[j],row[k],col);tri(row[k],prev[k],prev[j],col);
      }
      prev=row
    });
    const tail=[side(-.597),0,-.602],base=[side(-.405),0,-.405];
    for(const sign of [-1,1]){
      fin(base,[side(-.687),sign*.153,-.687],tail,edges);
      fin(base,[side(-.617),sign*.122,-.617],[side(-.687),sign*.153,-.687],belly);
      const k=[side(.15)+sign*.085,.002,.15],m=[side(.02)+sign*(.211+.028*cos(phase)),.032*sin(phase),-.031];
      fin(k,m,[side(.01)+sign*.113,-.016,-.074],edges);
      ball([side(.353)+sign*.079,.021,.353],.016,.016,.018,ink,5,3)
    }
    fin([side(.08),.117,.08],[side(-.12),.198,-.12],[side(-.29),.073,-.29],edges);
  }
  function turtle(t){
    for(const j of [-1,1])for(const k of [-1,1]){
      const sp=sin(2.18*t+j*k*1.82);
      group([j*.135,-.035,k*.128],j*(k*.97+sp*.69),.135*cos(2.18*t),0,()=>{
        ball([j*.065,0,.07],.049,.026,.114,0x839e6e,7,4)
      })
    }
    tube([0,-.013,.119],[0,.04,.308],.042,0x76956d);
    ball([0,.045,.312],.059,.052,.083,0x98b470);
    for(const j of [-1,1]){
      ball([.048*j,.062,.334],.012,.012,.015,ink,6,3);
      ball([.043*j,.05,.296],.012,.012,.022,0xdf8b44,6,3)
    }
    ball([0,-.01,0],.199,.083,.248,0xb7a35d,14,6);
    ball([0,.026,0],.187,.094,.234,0x40594c,14,6);
    for(let j=0;j<8;j++){
      const a=j*PI*.25,x=.119*cos(a),z=.153*sin(a);
      ball([x,.083,z],.052,.029,.061,j%2?0x708344:0x577748,6,3);
    }
    ball([0,.106,0],.078,.024,.119,0x818951,7,4);
    tube([0,-.025,-.172],[.013*sin(t),-.058,-.32],.035,0x81945f,.003);
  }
  const schools=[
    [0,5,7.65,4.91,.079,-.53,.542],[1,5,8.56,5.65,-.117,-.24,.383],
    [2,4,9.45,6.36,.105,.202,.431],[3,3,8.14,5.22,.112,2.77,.472],
    [1,4,9.87,6.27,.114,-2.25,.386],[4,1,8.98,5.82,-.048,.47,.939],[4,1,7.89,4.73,.039,3.13,.795]
  ];
  function water(s,soft,visible){
    const t=s.t;
    for(const [kind,count,rx,rz,speed,start,size] of schools){
      if(!soft&&kind===0)continue;
      for(let k=0;k<count;k++){
        const n=k+start*7,phase=t*speed+start+k*.141+.023*sin(.91*t+n);
        const dr=.37*sin(n*3.9+t*.57)+.22*sin(phase*3+n)+k*.03;
        let x=(rx+dr)*sin(phase),z=(rz+dr)*cos(phase);
        if(s.boat?.afloat&&kind!==4){
          const dx=x-s.boat.x,dz=z-s.boat.z,r=Math.hypot(dx,dz);
          const push=1.14*smooth(1-r/2.55)/Math.max(.3,r);
          x+=dx*push;z+=dz*push
        }
        const y=kind===4?-.181+.009*sin(t+n):-.216+.067*sin(n+t*.7);
        if(visible&&!visible(x,y,z,size*1.4))continue;
        const dir=atan2(rx*cos(phase)*speed,-rz*sin(phase)*speed)+.124*sin(n+t*.88);
        group([x,y,z],dir,.031*cos(t+n),.113*sin(t*.77+n),()=>{
          scale(size*(1-.135*sin(n*3)),()=>kind===4?turtle(t+n):carp(kind,t+n,k))
        });
        mark('pool');
      }
    }
  }
  // A porpoising pass on the open side of the skiff. Body rings narrow into
  // the beak and tail stock, with horizontal flukes driven by a vertical beat.
  function dolphin(b,underwater){
    const {start,dir}=b.visit;
    const t=b.clock-start-3,a=atan2(b.cx,b.cz);
    const along=dir*t*1.87,across=1.93+.12*cos(1.8*t);
    const x=b.cx+along*cos(a)+across*sin(a),z=b.cz-along*sin(a)+across*cos(a);
    const arc=Math.exp(-2.7*t*t);
    const y=-.34+.82*arc+.143*cos(t*3.63)-.28*smooth(Math.abs(t)-2);
    const slope=-4.428*t*arc-.519*sin(3.63*t);
    const tail=z=>max(-z,0)**2*(.18*sin(t*8+z*3)-.135*arc);
    const back=0x4d7389,flank=0x91b3c1,belly=0xe2eee4;
    group([x,y,z],a+dir*PI/2,-atan2(slope,1.87),.09*sin(t*5),()=>{
      let prev;
      for(const [z,w,h,oy] of [[.74,.009,.008,-.043],[.71,.04,.029,-.044],[.577,.058,.043,-.04],
        [.54,.092,.089,.004],[.467,.124,.119,.017],[.342,.143,.141,.009],[.16,.158,.152,0],
        [-.043,.152,.146,0],[-.24,.119,.123,0],[-.436,.072,.092,0],[-.627,.033,.049,0],[-.75,.029,.026,0]]){
        const row=Array.from({length:16},(_,i)=>point(w*cos(i*PI/8),oy+h*sin(i*PI/8)+tail(z),z));
        if(prev)for(let j=0;j<16;j++){
          const k=(j+1)%16;
          const color=j>=9&&j<=14?belly:j===8||j===15||j===0||j===7?flank:back;
          tri(prev[j],row[j],row[k],color);tri(prev[j],row[k],prev[k],color)
        }
        prev=row;
      }
      const tip=[0,.333,-.18];
      fin([0,.128,.08],[0,.21,-.008],tip,back);
      fin([0,.128,.08],tip,[0,.225,-.12],back);
      fin([0,.128,.08],[0,.225,-.12],[0,.103,-.23],back);
      for(const sign of [-1,1]){
        ball([.13*sign,.015,.435],.014,.015,.018,ink,6,4);
        const wing=[sign*.334,-.167,.006];
        fin([sign*.104,-.055,.276],wing,[sign*.204,-.132,.064],back);
        fin([sign*.104,-.055,.276],[sign*.204,-.132,.064],[sign*.121,-.077,.127],back);
        const root=[0,tail(-.633),-.633],mid=[sign*.13,tail(-.723),-.748];
        const fluke=[sign*.272,tail(-.82)+.012,-.837];
        fin(root,mid,fluke,back);fin(mid,fluke,[sign*.136,tail(-.787),-.796],flank);
        fin(root,[0,tail(-.79),-.793],mid,back)
      }
    });
    if(!underwater){
      for(const impact of [-.58,.58]){
        const age=t-impact;
        if(age<0||age>1)continue;
        const cx=x-dir*age*1.87*cos(a),cz=z+dir*age*1.87*sin(a);
        for(let i=0;i<15;i++){
          const theta=i*2.4,r=.12+age*(.47+.17*sin(i));
          const p=[cx+r*sin(theta),.017,cz+r*cos(theta)];
          tube(p,[p[0]+.09*cos(theta),.017,p[2]-.09*sin(theta)],.013*(1-age),0xd5f7ff,.002,4);
          const height=age*(1.62+.95*cos(i)-3.85*age);
          if(height>0)ball([p[0],height,p[2]],.013,.024,.014,0xd7f6fa,4,3)
        }
      }
    }
    mark(underwater?'pool':'dolphin');
  }
  function lanterns(s,lights){
    for(let i=0;i<38;i++){
      const angle=i*2.4+.013*s.t,dist=5.5+8*((i*.61)%1);
      const x=dist*sin(angle),z=dist*cos(angle),b=s.boat;
      if(b&&hypot(x-b.x,z-b.z)<1.45)continue;
      group([x,.016+.009*sin(2*s.t+i),z],angle,.025*sin(s.t+i),0,()=>{
        lights.push(point(0,.137,0));
        ball([0,0,0],.184,.019,.184,0x673c24,8,3);
        for(let j=0;j<8;j++){
          const k=j*PI/4;
          fin([.152*sin(k),0,.152*cos(k)],[.165*sin(k+.39),.098,.165*cos(k+.39)],
            [.152*sin(k+.79),0,.152*cos(k+.79)],0xea7246);
        }
        tube([0,.01,0],[0,.162,0],.089,0xffbd58,.091,6);
        ball([0,.161,0],.077,.054+.015*sin(i+s.t*7),.077,0xffed9a,7,4,1.78)
      });
      mark('lantern')
    }
  }
  const roosts=[[-4.26,3.79,.25],[-3.89,3.84,.159],[3.73,2.071,1.16],[-2.85,4.426,.6]];
  function limbs(){
    // Exposed tips of two boughs reach out from the canopy.
    for(const branch of [
      [[-1.173,3.49,-.635],[-1.7,3.82,-.5],[-2.61,3.985,-.256],[-3.34,3.86,.02],[-3.89,3.83,.159],[-4.26,3.78,.25],[-4.5,3.838,.29]],
      [[3.7,1.01,1.2],[3.898,1.459,1.12],[3.672,1.82,1.18],[3.73,2.055,1.16],[4,2.154,1.22]],
      [[-1.632,3.948,-.557],[-1.68,4.04,-.25],[-2.29,4.323,.18],[-2.85,4.416,.6],[-3.12,4.51,.7]]
    ])for(let j=1;j<branch.length;j++)tube(branch[j-1],branch[j],.008+(branch.length-j)*.008,0x4a3a30,.008+(branch.length-j-1)*.008,8)
    mark('land');
  }
  function path(a,i){
    const r=roosts[i],f=Math.sin(a*PI)**2,side=i===2?1:-1;
    // One continuous loop with horizontal tangents at the branch.
    return [r[0]+side*(3.04*sin(a*u)+3.97*f),r[1]+f*(1.38+sin(a*u*2+i)*.6)+.32*sin(a*PI),r[2]+sin(a*u)*2.4-5.4*f];
  }
  function bird(i,t,rain,offset=0){
    const period=21+i*4.4;
    const k=((t+offset+[1.6,2.8,6.3,18][i])%period)/period;
    const progress=sat(k/.718);
    const a=progress*.235+smooth(progress)*.765;
    const pos=path(a,i),next=path(a+.001,i);
    const spread=smooth(min(a,1-a)*34),sitting=1-spread;
    const yaw=atan2(next[0]-pos[0],next[2]-pos[2]);
    const phase=t*(i<2?9.5:14.2)+i*.64,flap=(.754+.26*sin(t*1.7))*sin(phase);
    const shade=i<2?white:i===2?0x30778d:0x6b5345;
    const feather=i<2?0x859fa9:i===2?0x236081:0x483e38;
    const size=i<2?.54:i===2?.395:.343;
    pos[1]+=size*(.211+.024*flap*spread+.007*sin(t*3));
    group(pos,yaw,.09*sin(a*u)*spread,spread*.25*sin(a*u*2),()=>scale(size,()=>{
      ball([0,0,0],.101,.11,.242,shade,10,6);
      ball([0,-.026,.071],.099,.088,.163,i===2?0xe59941:0xf2edd9,9,5);
      for(const sign of [-1,1]){
        const leg=[sign*.039,-.055,-.047];
        const foot=[sign*.039,-.202+.134*spread,-.034-.335*spread];
        tube(leg,foot,.009,0x705234,.006);
        tube(foot,[foot[0],foot[1],foot[2]+.052],.008,0x7e5028,.003);
        fin([0,0,-.149],[.081*sign,.024,-.371],[0,.029,-.337],feather);
        const bend=.746*flap,fold=sin(phase-.72)*.544;
        const joint=[sign*(.07+spread*.218*cos(bend)),.046+spread*.231*sin(bend),-.12+.178*spread];
        const tip=[joint[0]+sign*(.016+.279*spread*cos(bend+fold)),joint[1]-.068*sitting+.274*spread*sin(bend+fold),joint[2]-.205+.143*spread];
        const base=[sign*.075,.049,.092],rear=[sign*.06,.033,-.174],elbow=[joint[0],joint[1]-.024,joint[2]-.157];
        fin(base,joint,elbow,shade);fin(base,elbow,rear,shade);
        fin(joint,tip,elbow,shade);
        for(let j=0;j<6;j++){
          const p=j/6,q=(j+1)/6;
          const at=l=>joint.map((v,index)=>v+(tip[index]-v)*l);
          const P=at(p),Q=at(q);
          const end=[Q[0]+sign*.054*spread,Q[1]-.015,Q[2]-(.166-.067*p)*spread-.055*sitting];
          fin(P,Q,end,j>2?slate:feather);
          fin(P,end,[P[0],P[1]-.016,P[2]-.118*spread-.055*sitting],j>3?ink:shade)
        }
        if(spread<.6)ball([sign*.077,.027,-.046],.044,.072,.174,feather,8,4)
      }
      const neck=[0,.12+(i<2?.063:0)+.034*sitting,.19+.087*spread];
      tube([0,.006,.14],neck,.062,shade,.045);
      group(neck,sitting*.66*sin(1.85*t+i),sitting*.23*sin(t*2.24),0,()=>{
        ball([0,0,0],.072,.072,.083,shade);
        for(const j of [-1,1])ball([j*.063,.013,.037],.011,.011,.011,ink,6,3);
        tube([0,-.008,.057],[0,-.02,i<2?.212:.142],.027,i===2?ink:0xe3a043,.002,6)
      })
    }));
    mark('bird');
  }
  return {water,dolphin,lanterns,land(s){
    limbs();
    // Only the kingfisher at the water's edge reacts to the approach.
    // Start from its perch, never restart a flight in midair.
    const period=29.8,phase=(s.t+6.3+(s.birdOffset||0))%period;
    const near=s.pos&&Math.hypot(s.pos[0]-3.73,s.pos[2]-1.16)<1.58;
    if(near&&!s.nearRoost&&phase/period>.75&&!s.reduced)
      s.birdOffset=(s.birdOffset||0)+period-phase;
    s.nearRoost=near;
    for(let i=0;i<4;i++)bird(i,s.t,s.shelter,i===2?s.birdOffset||0:0)
  }}
};
