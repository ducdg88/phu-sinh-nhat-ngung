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
  function water(s,soft){
    const t=s.t;
    for(const [kind,count,rx,rz,speed,start,size] of schools){
      if(!soft&&kind===0)continue;
      for(let k=0;k<count;k++){
        const n=k+start*7,phase=t*speed+start+k*.141+.023*sin(.91*t+n);
        const dr=.37*sin(n*3.9+t*.57)+.22*sin(phase*3+n)+k*.03;
        const x=(rx+dr)*sin(phase),z=(rz+dr)*cos(phase);
        const y=kind===4?-.181+.009*sin(t+n):-.216+.067*sin(n+t*.7);
        const dir=atan2(rx*cos(phase)*speed,-rz*sin(phase)*speed)+.124*sin(n+t*.88);
        group([x,y,z],dir,.031*cos(t+n),.113*sin(t*.77+n),()=>{
          scale(size*(1-.135*sin(n*3)),()=>kind===4?turtle(t+n):carp(kind,t+n,k))
        });
        mark('pool');
      }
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
  function bird(i,t,rain){
    const period=21+i*4.4;
    const k=((t+[1.6,2.8,6.3,18][i])%period)/period;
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
  return {water,land(s){limbs();for(let i=0;i<4;i++)bird(i,s.t,s.shelter)}}
};
