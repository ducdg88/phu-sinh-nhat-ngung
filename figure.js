/* Articulated lake resident. All coordinates are modelled in the garden's world units.
   WebGL and the reduced-compute renderer receive the same posed triangles. */
(() => {
  const {sin,cos,PI,hypot,abs,max,min,sqrt}=Math, turn=PI*2;
  const mix=(a,b,t)=>a+(b-a)*t;
  const lerp=(a,b,t)=>a.map((v,k)=>mix(v,b[k],t));
  const add=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z];
  const clamp=t=>min(1,max(0,t)),ease=t=>clamp(t)**2*(3-2*clamp(t));
  const ink=0x152433, hair=0x221e21,blue=0x243f50,jade=0x276760,light=0xe8e1c7,gold=0xd9ad62,red=0x893625,skin=0xe8ae88,wood=0x794c33;
  const vertices=new Float32Array(160000*3),colors=new Float32Array(vertices.length);
  let length=0,detail=1;
  const identity=(x,y,z)=>[x,y,z];let point=identity;
  function scale(r,body){
    const outer=point;
    point=(x,y,z)=>outer(x*r,y*r,z*r);
    body();point=outer;
  }
  let parts=[],start=0;
  function mark(tag){
    if(length>start)parts.push({tag,start,end:length});start=length
  }
  const fauna=window.lakeWildlife({group,scale,ball,tube,chain,tri,point:(...v)=>point(...v),mark});
  function group(p,yaw,pitch,roll,body){
    const outer=point,c=cos(yaw),s=sin(yaw),u=cos(pitch),v=sin(pitch),a=cos(roll),b=sin(roll);
    point=(x,y,z)=>{
      const X=x*a-y*b,Y=x*b+y*a,Z=z*u+Y*v;
      return outer(p[0]+c*X+s*Z,p[1]+Y*u-z*v,p[2]+c*Z-s*X)
    };
    body();point=outer;
  }
  // Split triangles at the lake plane so neither the oar nor a diving animal
  // pops out of the depth buffer when just one vertex crosses the surface.
  let waterSide=0;
  function tri(a,b,c,col,glow=1){
    if(waterSide&&(waterSide*a[1]<0||waterSide*b[1]<0||waterSide*c[1]<0)){
      const clipped=[];
      let prev=c;
      for(const p of [a,b,c]){
        const inside=p[1]*waterSide>=0;
        if(inside!==(prev[1]*waterSide>=0)){
          const cut=lerp(prev,p,prev[1]/(prev[1]-p[1]));
          cut[1]=0;clipped.push(cut)
        }
        if(inside)clipped.push(p);
        prev=p;
      }
      for(let i=2;i<clipped.length;i++)face(clipped[0],clipped[i-1],clipped[i],col,glow);
      return
    }
    face(a,b,c,col,glow)
  }
  function face(a,b,c,col,glow){
    const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],x=c[0]-a[0],y=c[1]-a[1],z=c[2]-a[2];
    const nx=v*z-w*y,ny=w*x-u*z,nz=u*y-v*x;
    const norm=1/sqrt(nx*nx+ny*ny+nz*nz+1e-18);
    const sun=max(0,(nx*.56+ny*.79-nz*.24)*norm);
    const f=(.77+.13*ny*norm+sun*.38)*glow/255;
    const r=(col>>16)*f,g=((col>>8)&255)*f,h=(col&255)*f;
    vertices[length]=a[0];vertices[length+1]=a[1];vertices[length+2]=a[2];
    vertices[length+3]=b[0];vertices[length+4]=b[1];vertices[length+5]=b[2];
    vertices[length+6]=c[0];vertices[length+7]=c[1];vertices[length+8]=c[2];
    for(let j=0;j<3;j++){colors[length++]=r;colors[length++]=g;colors[length++]=h}
  }
  function join(A,B,col,n,pleat=0,glow=1){
    for(let j=0;j<n;j++){
      const k=(j+1)%n;
      const f=glow*(1-pleat*(.5+.5*cos(j*2.7)));
      tri(A[j],B[j],A[k],col,f);tri(B[j],B[k],A[k],col,f);
    }
  }
  function lathe(rows,col,n=14,pleat=0,glow=1){
    if(detail<1)n=max(5,Math.round(n*detail));
    let A;
    for(const [y,rx,rz,z=0,x=0,tint=col] of rows){
      const B=[];
      for(let j=0;j<n;j++){
        const a=j*turn/n,f=1+pleat*cos(a*7)*.27;
        B.push(point(x+rx*cos(a)*f,y,z+rz*sin(a)*f))
      }
      if(A)join(A,B,tint,n,pleat,glow);
      A=B;
    }
  }
  function ball([x,y,z],rx,ry,rz,col,n=9,l=5,glow=1){
    let A;
    if(detail<1){n=max(4,Math.round(n*detail));l=max(2,Math.round(l*detail))}
    for(let k=0;k<=l;k++){
      const phi=PI*(k/l-.5),d=cos(phi),B=[];
      for(let j=0;j<n;j++){const a=j*turn/n;B.push(point(x+rx*cos(a)*d,y+ry*sin(phi),z+rz*sin(a)*d))}
      if(k)join(A,B,col,n,0,glow);A=B;
    }
  }
  function tube(p,q,r,col,end=r,n=7){
    if(detail<1)n=max(4,Math.round(n*detail));
    const x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2],d=hypot(x,y,z);if(d<.00001)return;
    let U=hypot(x,z)>.00001?[z,0,-x]:[1,0,0];
    const f=hypot(...U);U=U.map(v=>v/f);
    const V=[(U[1]*z-U[2]*y)/d,(U[2]*x-U[0]*z)/d,(U[0]*y-U[1]*x)/d],A=[],B=[];
    for(let j=0;j<n;j++){
      const a=j*turn/n,co=cos(a),s=sin(a),X=co*U[0]+s*V[0],Y=co*U[1]+s*V[1],Z=co*U[2]+s*V[2];
      A.push(point(p[0]+X*r,p[1]+Y*r,p[2]+Z*r));B.push(point(q[0]+X*end,q[1]+Y*end,q[2]+Z*end));
    }
    join(A,B,col,n);
    for(let j=1;j<n-1;j++){tri(A[0],A[j],A[j+1],col);tri(B[0],B[j+1],B[j],col)}
  }
  function chain(points,r,col,n=5){for(let j=1;j<points.length;j++)tube(points[j-1],points[j],r,col,r,n)}
  function box([x,y,z],w,h,d,c){
    const P=[];for(let i=0;i<8;i++)P.push(point(x+(i&1?w:-w)/2,y+(i&2?h:-h)/2,z+(i&4?d:-d)/2));
    for(const [a,b,k,j] of [[4,5,7,6],[1,0,2,3],[2,6,7,3],[0,1,5,4],[5,1,3,7],[0,4,6,2]]){
      tri(P[a],P[b],P[k],c);tri(P[a],P[k],P[j],c)
    }
  }
  function disc(p,r,d,col){ball(p,r,.009,d,col,14,3)}
  function dock(s){
    for(const x of [-1.72,-.42]){
      for(const z of [2.57,3.84]){
        tube([x,-.067,z],[x,.33,z],.059,0x643a26);
        for(let j=0;j<3;j++)tube([x,.25+j*.019,z],[x,.265+j*.019,z],.063,0xb68951,.063,8)
      }
      box([x,.116,3.03],.09,.133,1.96,0x5e3926)
    }
    for(let j=0;j<14;j++){
      const tone=[0x8c6848,0x846046,0x997858,0x885f42][j%4],k=1-.24*(s.wet||0);
      const stain=(Math.round((tone>>16)*k)<<16)|(Math.round(((tone>>8)&255)*k)<<8)|Math.round((tone&255)*k);
      box([-1.07,.203,2.087+.147*j],1.451+.027*sin(j*24),.066,.142,stain);
      for(let s of [-1,1])ball([-1.07+.612*s,.237,2.087+.147*j],.014,.005,.014,ink,5,2)
    }
    // Separate seats at the pier and the stone hearth.
    for(const [x,z,az] of [[-1.09,3.42,.68],[-1.38,2.565,-.405]]){
      group([x,.237,z],az,0,0,()=>scale(human,()=>{
        for(const x of [-.126,.126])box([x,.11,-.023],.054,.23,.196,wood);
        box([0,.219,0],.381,.044,.298,0x926043);
        if(z<3)cooking(s.t,s.pose==='cook'&&s.rest>.83&&!s.shelter)
      }))
    }
    if(s.pose!=='fish'&&!s.gear){
      group([-1.408,.245,3.699],0,0,0,()=>scale(human,()=>basket([0,0,0],0)));
      tube([-1.591,.253,2.48],[-1.591,.274,3.874],.012,wood,.008)
    }
  }
  function upper(s){
    // Front veranda. Its outermost planks are clear of the six stone bases.
    for(let i=0;i<5;i++){
      box([.435,2.306,-.267+.097*i],1.474,.079,.094,i%2?0x79523b:0x896343);
      for(const x of [-.237,.537,1.099])ball([x,2.346,-.267+.097*i],.011,.004,.011,ink,6,2)
    }
    for(let j=0;j<3;j++)box([.979,2.306,-.366-j*.096],.385,.079,.093,j%2?0x946b46:0x886246);
    for(let j=0;j<11;j++)ball([-.241+j*.134,2.214,.167],.012,.012,.009,0xbe995e,6,3);
    box([.428,2.226,.136],1.476,.126,.058,0x663727);
    box([.428,2.243,.167],1.49,.015,.018,0xb18b50);
    for(const x of [-.228,.54,1.09]){
      box([x,2.044,.086],.092,.55,.107,wood);
      tube([x,1.94,.087],[x+.23,2.235,.087],.027,wood,.04);
      box([x,2.167,.087],.115,.028,.132,0xac8143)
    }

    for(let j=0;j<8;j++)box([-1.155,2.307,-.891+j*.097],1.31,.077,.094,j%2?0x78513a:0x926a48)
    // Walkway to the open side of the bed, clear of the headrest.
    for(let j=0;j<3;j++)box([-1.055,2.307,-.115+j*.097],1.51,.077,.094,j%2?0x78513a:0x926a48)
    for(const x of [-1.73,-.62])box([x,2.259,-.092],.1,.097,.41,wood);
    box([-1.055,2.22,.093],1.51,.15,.048,0x653a24)
    for(const x of [-1.73,-.62])tube([x,1.82,-.18],[x,2.18,-.5],.054,wood);
    tube([-1.71,1.53,-.18],[-.69,2.221,-.19],.054,0x543423);
    tube([-.666,1.53,-.18],[-1.715,2.221,-.19],.054,0x5e3e2d);
    box([-1.14,2.095,-.225],1.223,.082,.117,wood);
    for(const x of [-1.73,-.62]){
      box([x,1.343,-.18],.121,1.875,.12,wood);
      tube([x,1.898,-.188],[x,2.232,.072],.049,0x653a24);
      for(const y of [2.071,2.134])box([x,y,-.18],.132,.028,.135,0xb7884b);
    }
    // Slim carved apron, capped end post and a hanging silk lantern.
    box([-1.055,2.27,.139],1.524,.025,.042,0x643b2a);
    box([-1.055,2.164,.123],1.516,.024,.031,0x532c21);
    for(let j=0;j<11;j++)ball([-1.729+j*.134,2.215,.118],.012,.012,.009,0xbe995e,6,3);
    const X=-1.746;
    box([X,2.517,.053],.069,.42,.067,0x642d23);
    box([X,2.722,.053],.084,.028,.084,0xbe9559);
    box([X-.089,2.676,.053],.251,.032,.038,0x633926);
    group([X-.178,2.663,.053],0,.031*sin(1.3*s.t),.06*sin(1.42*s.t),()=>{
      tube([0,0,0],[0,-.105,0],.008,0x512c26);
      ball([0,-.195,0],.085,.106,.085,0xc53720,12,6,1.23);
      for(const k of [-1,1]){
        const y=-.195+.094*k;
        tube([0,y-.011,0],[0,y+.011,0],.049,gold,.049,10)
      }
      tube([0,-.283,0],[0,-.363,0],.004,gold);
      tube([0,-.338,0],[0,-.405,0],.009,0xb6321d,.02)
    });
  }
  const human=.66;
  // A continuous fabric surface, folded at the foot of the bed at rest.
  // In winter the filled quilt rises over the shoulders and has a fleece hem.
  function blanket(s){
    const w=s.season===3,autumn=s.season===2,air=sin(2.4*s.t),q=s.quilt||0;
    const cloth=w?0x922f29:autumn?0x945132:0x22676c;
    const piping=w?0xe0a652:0xccad75,lining=w?0xffebcc:0xd9d6b6;
    const length=.118+.689*q;
    const P=(u,v)=>{
      const edge=abs(v),end=ease((u-.79)*5);
      const x=-.501+u*length+.009*q*sin(v*3+u*6);
      const z=.026+.248*v+.014*q*sin(10*u+v)+.016*q*v*abs(v);
      const curve=1-ease((edge-.26)*1.37);
      const loft=(w?.069:.059)+.054*ease(u*3)+.014*cos(u*8)+.007*air*ease(u*2);
      const foot=ease(u*6),height=.238+curve*(loft+.076*foot)+.021*foot-.063*ease((edge-.8)*5);
      const ripple=(.011*sin(26*u+v*4)+.006*cos(16*v-8*u))*(.42+.58*q);
      const y=mix(.287+.031*curve+.008*sin(11*u),height,q)+ripple+
              .028*end+q*(1-q)*.19*u+(w?.018:0);
      return [x,y,z]
    };
    const n=26,m=20;
    let prev;
    for(let i=0;i<=n;i++){
      const row=Array.from({length:m+1},(_,j)=>P(i/n,j*2/m-1));
      if(prev){
        for(let j=0;j<m;j++){
          const hem=i===1||i===n-4||j===1||j===m-2;
          const stitch=(i%6===2||j%5===2);
          const c=i>n-4?lining:hem?piping:stitch?(w?0xac4531:autumn?0xb77042:0x38787b):cloth;
          const A=point(...prev[j]),B=point(...prev[j+1]),C=point(...row[j]),D=point(...row[j+1]);
          tri(A,B,C,c);tri(C,B,D,c);
        }
        for(const j of [0,m]){
          const a=prev[j],b=row[j],A=point(...a),B=point(...b),C=point(a[0],.219,a[2]),D=point(b[0],.219,b[2]);
          tri(A,B,C,cloth);tri(C,B,D,cloth);
        }
      }
      if(!i||i===n){
        for(let j=0;j<m;j++){
          const a=row[j],b=row[j+1];
          const y=.219+q*(a[1]-.235),z=.219+q*(b[1]-.235);
          const A=point(...a),B=point(...b),C=point(a[0],y,a[2]),D=point(b[0],z,b[2]);
          tri(A,B,C,i?lining:cloth);tri(C,B,D,i?lining:cloth);
        }
      }
      prev=row
    }
    if(q>.12){
      for(const u of [.19,.42,.65]){
        const h=q*.029;
        for(const v of [-.46,0,.46]){
          const a=P(u,v);
          ball(add(a,0,.008,0),h,.006,h*.8,piping,6,3);
          ball(add(a,0,.013,0),h*.51,.004,h*.46,cloth,6,3)
        }
      }
    }
  }
  function furniture(s){
    // Fixed daybed, mattress, backrest, head roll and brass studs.
    group([-1.215,2.346,-.523],0,0,0,()=>{
      for(const x of [-.519,.519])for(const z of [-.229,.229]){
        box([x,.147,z],.057,.294,.057,0x563526);
        box([x,.27,z],.064,.019,.064,gold);
        ball([x,.31,z],.038,.028,.038,wood)
      }
      box([0,.132,0],1.136,.081,.546,wood);
      box([0,.189,0],1.048,.055,.483,0xc69d66);
      for(let i=0;i<18;i++)box([-.483+i*.057,.219,0],.008,.004,.455,0x9f7849);
      for(const x of [-.527,.527])box([x,.282,0],.05,.037,.479,0x6e4230);
      box([0,.282,-.228],1.1,.036,.056,0x6e4230);
      for(let j=-5;j<=5;j++)box([.083*j,.216,-.222],.026,.113,.027,wood);
      blanket(s);
      if(s.cover>0){
        const wrap=ease(s.cover),x=.57*(wrap-1);
        group([x,0,0],0,0,0,()=>{
        box([0,.383,0],1.14*wrap,.037,.578,0x455c60);
        box([0,.291,.277],1.14*wrap,.169,.036,0x405659);
        for(const j of [-1,1])box([.425*j*wrap,.312,.006],.025*wrap,.183,.592,0xd3aa79);
        });
      }
      ball([.351,.273,-.049],.111,.066,.137,0x893528,14,7);
      for(let j of [-1,1])tube([.347,.266,.103*j-.052],[.347,.266,.11*j-.052],.058,gold,.057,10);
    });
    // The tea table faces the open bay between the pillars.
    group(window.LakeLife.seats.hall,window.LakeLife.orientations.hall,0,0,()=>scale(human,()=>{
      box([0,.028,.065],.834,.052,.65,0x9f7441);
      box([0,.06,.065],.768,.025,.61,0xceb982);
      for(const x of [-.36,.36])for(const z of [.374,.656])box([x,.154,z],.047,.31,.046,wood);
      box([0,.306,.52],.907,.064,.405,0x563526);
      box([0,.347,.52],.946,.022,.422,0xa37950);
      for(const x of [-.338,.338]){
        tube([x,.356,.553],[x,.427,.553],.034,0x8eb8b5,.05,12);
        tube([x,.422,.553],[x,.429,.553],.045,0x713d25,.045,12);
        if(s.season===3)for(let k=0;k<3;k++){
          const f=(s.t*.6+k*.33)%1;
          ball([x+.037*sin(6*f),.439+f*.206,.553],.013*sin(PI*f),.028*sin(PI*f),.009,0xd5d2c2,6,3)
        }
      }
    }));

  }
  function basket(p,t){
    group(p,0,0,0,()=>{
      lathe([[0,0,0],[0,.122,.105],[.08,.161,.139],[.201,.147,.122],[.25,.105,.088],[.259,.096,.08],[.245,0,0,0,0,0x593520]],0xbe8242,16);
      for(let j=1;j<=6;j++){const r=.123+.034*sin(j*.48);lathe([[j*.033,r,r*.87],[j*.033+.011,r+.003,r*.87]],0x87572d,16)}
      for(let j=0;j<13;j++){const a=turn*j/13;tube([.124*cos(a),.02,.109*sin(a)],[.158*cos(a),.167,.134*sin(a)],.006,0xf3c474,.006,4)}
      chain(Array.from({length:13},(_,k)=>[.106*cos(PI*k/12),.24+.14*sin(PI*k/12),0]),.009,0x513524);
      ball([0,.163,.148],.027,.032,.015,red);
      tube([0,.155,.151],[.012*sin(t*3),.061,.166],.01,0xad341f,.022)
    })
  }
  function head(p,tilt,turning,t,asleep){
    group(p,turning,tilt,asleep?.15:0,()=>scale(.806,()=>{
      // Broad temples, tapered cheeks, short hair, low brows and a smiling mouth.
      lathe([[-.145,.013,.038,.028],[-.128,.069,.078,.025],[-.084,.109,.108,.01],[-.022,.133,.125],[.056,.127,.122],[.112,.119,.111],[.154,.081,.074],[.171,0,0]],skin,32);
      for(const s of [-1,1]){
        ball([.128*s,-.015,.002],.024,.043,.024,0xe39c79);
        ball([.133*s,-.014,.017],.011,.021,.009,0xc77959,6,4);

        chain([[.017*s,.042,.123],[.048*s,.048,.117],[.081*s,.045,.095],[.099*s,.036,.079]],.006,hair);
        const open=asleep?0:ease((abs(sin(t*.705))-.012)/.075);
        if(open>.05){
          ball([s*.051,.011,.115],.027,.009*open,.009,0xfff5e3);
          ball([s*.048,.012,.124],.0102,.0105*open,.006,0x251a16);
          ball([s*.047+.003,.015,.13],.0028,.0029,.0026,0xffffff,5,3)
        }
        chain([[.022*s,.008,.124],[.046*s,.009+.01*open,.127],[.07*s,.009+.006*open,.112],[.088*s,.012,.098]],.0038,0x472f2c)
      }
      ball([0,-.012,.121],.019,.035,.018,0xe5ac89);
      ball([0,-.031,.136],.021,.012,.016,0xe9a47f);
      for(const s of [-1,1])ball([s*.014,-.039,.137],.006,.003,.003,0x93553f,5,3);
      chain([[-.048,-.068,.108],[-.028,-.077,.118],[0,-.08,.122],[.028,-.077,.118],[.048,-.068,.108]],.005,0x973c31);
      if(!asleep)ball([0,-.072,.121],.036,.006,.004,0xf2d9c9,12,4);
      lathe([[.083,.126,.118,-.008],[.105,.133,.129,-.009],[.154,.116,.118,-.013],[.186,.068,.073,-.01],[.193,0,0]],hair,20,.06);
      ball([0,.046,-.064],.128,.142,.091,hair,14,7);
      for(const s of [-1,1])tube([s*.122,.104,.004],[s*.12,.009,.044],.018,hair,.007);
      for(let j=0;j<11;j++){
        const x=.019*(j-5),z=.11*sqrt(1-(x/.14)**2);
        tube([x,.084+.01*cos(j),z],[x*.81,.16,z*.68],.011,j%3?hair:0x413034,.018,5)
      }
      lathe([[.101,.136,.131,-.009],[.124,.135,.132,-.009],[.128,.135,.132,-.009,0,gold]],blue,24);
      ball([0,.113,.124],.024,.019,.007,gold);ball([0,.113,.131],.013,.012,.006,0x50bbac);
      for(const s of [-1,1])chain([[0,.117,-.132],[-.077*s,-.009,-.166],[-.125*s,-.16,-.188],[-.152*s+.05*sin(3*t),-.245,-.22]],.014,s===1?blue:red);
      ball([0,.205,-.067],.069,.065,.063,hair,14,7);
      tube([0,.176,-.067],[0,.191,-.067],.069,blue,.067,12);
      tube([-.125,.208,-.079],[.112,.203,-.05],.008,gold,.006,7);
      ball([-.128,.208,-.079],.014,.015,.016,jade);
      for(const k of [-1,1]){
        chain([[k*.11,.11,.045],[k*.124,.01,.057],[k*.114,-.078,.029],[k*.134,-.149,-.041]],.008,hair);
        chain([[k*.083,.068,-.11],[k*.107,-.082,-.093],[k*.077,-.162,-.094]],.024,hair);
      }
    }));
  }
  function laptop(t,s){
    box([0,.373,.387],.482,.02,.315,0xc0cacf);
    box([0,.384,.409],.43,.005,.176,0x17212b);
    for(let j=0;j<3;j++)for(let k=0;k<10;k++)box([-.186+.041*k,.389,.348+.05*j],.034,.005,.035,0x465761);
    group([0,.38,.53],0,.205,0,()=>{
      box([0,.151,0],.485,.306,.016,0xd7dfe1);box([0,.151,-.009],.469,.288,.008,ink);
      box([0,.151,-.014],.45,.27,.005,0x337582);
      for(let i=0;i<6;i++)box([.133-.05*sin(i),.244-.029*i,-.018],.09+.05*sin(i),.007,.002,i%3?0xf1dfaa:0xa4dcf2);
      if(s.officeProgress!=null){
        box([0,.05,-.018],.384,.017,.003,0x13515c);
        if(s.officeProgress>0)box([.192-.192*s.officeProgress,.05,-.02],.384*s.officeProgress,.017,.003,0xf9d579)
      }
      ball([-.013,.145,.01],.025,.03,.004,0x525e65);
      ball([.011,.145,.01],.023,.03,.004,0x525e65);
      ball([.011,.183,.01],.01,.012,.003,0x525e65);
      ball([.034,.155,.013],.013,.013,.005,0xd7dfe1)
    })
  }
  function fish(p,angle,kind,t,length=.31){
    const color=[0x789da2,0xfff4d8,0xd38138,0x518877][kind%4];
    group(p,angle[0],angle[1],angle[2],()=>{
      const d=length;
      ball([0,0,0],d*.195,d*.41,d*.119,color,11,6);
      ball([-.08*d,0,0],d*.129,d*.34,d*.094,kind===1?0xfce8c9:0xe9d4a4);
      if(kind===1)ball([0,d*.019,0],d*.15,d*.146,d*.127,0xe7521d);
      for(let n=0;n<4;n++)for(let sign of [-1,1])
        tube([.032*d,(n*.093-.191)*d,.112*d*sign],[.117*d,(n*.093-.152)*d,.088*d*sign],.0038,kind===1?0xf98a37:0x516f72,.0026,5);
      ball([0,d*.292,d*.065],d*.117,d*.097,d*.052,kind===1?0xf94b14:color);
      for(const s of [-1,1]){
        ball([0,d*.264,d*.109*s],d*.033,d*.032,d*.019,ink);
        ball([0,d*.271,d*.127*s],d*.012,d*.012,d*.009,light,6,3);
        tube([0,-d*.317,0],[d*(.15*s+.074*sin(t*13)),-d*.56,.015*sin(t*11)],.009,kind===1?0xfa6e24:0x798977,d*.082);
        tube([.032*s,.021,0],[.074*s,-.02,0],.006,0xa37943,.012)
      }
    })
  }
  function cooking(t,burning){
    tube([0,-.002,.55],[0,.026,.55],.294,0x57545a,.301,18);
    for(let j=0;j<8;j++){
      const a=j*turn/8;
      ball([.218*sin(a),.056,.55+.184*cos(a)],.084,.063,.079,0x666265,7,4);
      if(!burning)continue;
      const X=.115*cos(a),Z=.55+.095*sin(a),h=.19+.055*sin(8*t+j*2);
      tube([X,.052,Z],[X+.041*sin(t*7+j),h,Z],.06,0xff7218,.003,6);
      ball([X,.113,Z],.046,.063,.052,0xffac34,7,4,1.8);
    }
    group([0,0,.55],0,0,0,()=>{
      lathe([[.135,.08,.08],[.183,.187,.187],[.278,.2,.2],[.286,.201,.201,0,0,0xb6966f],[.277,0,0,0,0,burning?0xcd682a:0x322e29]],0x2a3032,16);
      tube([-.264,.217,0],[.264,.217,0],.021,0x353437);
      if(!burning){ball([0,.29,0],.197,.049,.197,0x454546,16,5);ball([0,.348,0],.039,.027,.039,wood);return}
      for(let j=0;j<6;j++)ball([.112*cos(6*j+t),.278+.006*sin(t*6+j),.115*sin(j*4+t)],.034,.02,.02,j%2?0x78a039:0xfbe59a);
      for(let j=0;j<4;j++){
        const h=(t*.47+j/4)%1,r=.028*sin(h*PI);
        ball([.065*sin(j*4+h*6),.31+.3*h,.037*cos(h*5+j)],r,r*1.46,r,0xf0e5ce,7,4)
      }
    })
  }
  // Bent strakes share the same stem and sheer line, including the inside rim.
  function skiff(t,lights){
    const hull=(u,side,height,flare)=>{
      const width=.414*(1-abs(u)**2.38)+.014;
      return point(side*width*flare,height+(.09+.12*height)*u**4+.056*max(u,0)**6,1.41*u)
    };
    const section=[[-.11,.58],[.012,.78,0x3d2d25],[.083,.89,0x563625],[.138,.94,0x936041],
      [.153,.96,0x482d26],[.183,.98,0x28534f],[.196,1,0xd3a15c],[.224,1,0x633d2c],
      [.224,.91,0xc48c53],[.193,.9,0x744632],[.079,.81,0x916543]];
    for(const side of [-1,1]){
      let prev;
      for(let i=-12;i<=12;i++){
        const u=i/12,ring=section.map(([height,flare])=>hull(u,side,height,flare));
        if(prev)for(let j=1;j<ring.length;j++){
          const col=section[j][2],grain=.98+.038*sin(47*u+4*j);
          tri(prev[j-1],prev[j],ring[j],col,grain);
          tri(prev[j-1],ring[j],ring[j-1],col,grain);
        }
        if(prev){
          const a=hull(u-1/12,side,.079,0),c=hull(u,side,.079,0);
          const plank=i%2?0x8c5c3d:0x996a45;
          tri(a,prev.at(-1),ring.at(-1),plank);tri(a,ring.at(-1),c,plank)
        }
        prev=ring;
      }
      // Pegs, brass end caps and a low bench.
      for(let k=-3;k<=3;k++)ball([side*(.403-.012*k*k),.205,k*.282],.012,.011,.013,gold,5,3);
      for(const z of [0,.72])box([side*(z?.214:.311),.147,z],.04,.135,.151,wood);
      tube([0,.13,side*1.31],[0,side>0?.47:.409,side*1.436],.057,0x573427,.036);
      ball([0,side>0?.47:.409,side*1.436],.044,.025,.041,gold,7,3)
    }
    box([0,.216,0],.779,.036,.194,0x955d3b);
    box([0,.218,.709],.612,.03,.169,0xb17e4d);
    box([0,.244,0],.334,.026,.186,0x405754);
    // A short split-bamboo awning over the luggage, clear of the rower's head.
    const arch=(i,z)=>[.321*sin(i*PI/16),.222+.467*cos(i*PI/16),z];
    for(let j=-8;j<8;j++){
      const a=arch(j,-.367),b=arch(j+1,-.367),c=arch(j,-.979),d=arch(j+1,-.979);
      const reed=[0xb68b54,0xa87746,0xc49053,0xb4814b][(j+8)%4];
      tri(point(...a),point(...c),point(...b),reed);
      tri(point(...b),point(...c),point(...d),reed);
      tube(a,c,.006,0x704a2e,.006,4);
    }
    for(const z of [-.367,-.56,-.789,-.979]){
      const rim=z===-.367||z===-.979;
      chain(Array.from({length:17},(_,i)=>arch(i-8,z)),rim?.019:.011,rim?0x412c24:0x614534,5);
    }
    for(const side of [-1,1]){
      tube([side*.321,.223,-.332],[side*.321,.223,-1.007],.018,wood);
      for(let j=0;j<3;j++)tube([side*.321,.223,-.39-j*.023],[side*.321,.223,-.4-j*.023],.021,gold,.021,5)
    }
    group([.035,.105,-.616],.45,0,0,()=>scale(.71,()=>basket([0,0,0],t)));
    // Hanging silk lantern with lacquer caps and a tassel on the bow.
    tube([0,.17,1.02],[0,.717,1.06],.018,0x422825,.012);
    tube([0,.698,1.008],[0,.718,1.312],.015,wood,.01);
    group([0,.714,1.237],0,.081*sin(t*2.31),.075*cos(t*2.55),()=>{
      if(lights)lights.push(point(0,-.175,0));
      tube([0,0,0],[0,-.08,0],.006,gold);
      lathe([[-.29,.052,.052],[-.263,.075,.075],[-.221,.094,.094],[-.146,.092,.092],[-.101,.068,.068],[-.083,.048,.048]],0xd84623,14,.14,1.34);
      for(const y of [-.29,-.083])tube([0,y-.012,0],[0,y+.012,0],.061,gold,.061,10);
      tube([0,-.301,0],[0,-.392,0],.007,red,.02);
      ball([0,-.316,0],.013,.013,.013,gold,5,3)
    });
  }

  // Both hands and the blade share one rigid shaft. The pull travels aft while
  // the submerged blade is loaded, then the wrists lift it clear on recovery.
  function paddlePose(b){
    const f=b.effort,reach=cos(b.stroke)*f,dip=sin(b.stroke)*f;
    const top=[-.063,.805-.075*dip,.31+.123*reach];
    const dx=-.768+.066*dip,dz=-.13+.4*reach;
    const dy=-sqrt(1-dx*dx-dz*dz);
    const shaft=l=>add(top,l*dx,l*dy,l*dz);
    return {top,grip:shaft(.412),shaft,reach};
  }
  function paddle({shaft}){
    tube(shaft(-.064),shaft(1.256),.022,0x613d28,.027);
    tube(shaft(.474),shaft(.512),.025,gold);
    tube(shaft(1.07),shaft(1.113),.029,gold);
    const rows=[[1.12,.025],[1.245,.079],[1.497,.09],[1.535,.056]];
    let prev;
    for(const [l,r] of rows){
      const p=shaft(l),q=shaft(l+.05),a=Math.atan2(q[2]-p[2],p[1]-q[1]);
      const row=[point(p[0],p[1]+r*sin(a),p[2]+r*cos(a)),point(p[0]-.024,p[1],p[2]),
        point(p[0],p[1]-r*sin(a),p[2]-r*cos(a)),point(p[0]+.024,p[1],p[2])];
      if(prev)join(prev,row,0xb47941,4,.12);
      prev=row;
    }
  }
  function wake(b,t){
    const f=b.effort;
    for(const side of [-1,1]){
      const direction=b.speed<0?-1:1;
      for(let j=0;j<4;j++){
        const d=(j+.5*(t%2))%4;
        const foam=k=>{
          const z=.942-(d+k)*.585;
          return [side*(.455-.159*max(0,z)**2+.013*sin(t*4+j)+.17*f*max(0,-z)),.012,z*direction];
        };
        tube(foam(0),foam(.57),.003+f*.009,0xb7d5c7,.001,4)
      }
    }
    if(f<=.08||b.anchored)b.inWater=false;
    if(f>.08&&!b.anchored){
      // Use the same rigid blade as the actor, in the boat's own coordinates.
      const {shaft}=paddlePose(b),root=shaft(1.12),tip=shaft(1.535);
      const y0=.088+human*root[1],y1=.088+human*tip[1];
      const prev=b.lastBlade;
      const sx=human*tip[0],sz=human*tip[2];
      const px=b.x+sx*cos(b.yaw)+sz*sin(b.yaw),pz=b.z-sx*sin(b.yaw)+sz*cos(b.yaw);
      b.lastBlade={x:px,y:y1,z:pz,t};
      if(y1>=0){b.inWater=false;return}
      const hit=lerp(root,tip,clamp(y0/(y0-y1)));
      const dip=clamp(-y1*14);
      const cx=human*hit[0],cz=human*hit[2];
      if(!b.inWater){
        const speed=prev&&t>prev.t&&t-prev.t<.22?
          hypot(px-prev.x,y1-prev.y,pz-prev.z)/(t-prev.t):abs(b.speed);
        b.splash={x:b.x+cx*cos(b.yaw)+cz*sin(b.yaw),z:b.z-cx*sin(b.yaw)+cz*cos(b.yaw),speed};
        b.inWater=true
      }
      for(const a of [-1,1]){
        const at=k=>[cx+a*(.041+.102*dip)*sin(k),.014,cz+.136*dip*cos(k)];
        chain([at(.2),at(.9),at(1.9),at(2.7)],.012*dip*f,0xdcf2ea,4)
      }
    }
  }
  // Reuse only rigid geometry. Fire, blankets, winter steam and the
  // actor must keep advancing even when the camera is stationary.
  const fixed=new Map();
  function rigid(key,build){
    if(key===null){build();return}
    key+=detail;
    let mesh=fixed.get(key);
    if(mesh){
      vertices.set(mesh.v,length);colors.set(mesh.c,length);length+=mesh.v.length;return
    }
    const offset=length;
    build();
    fixed.set(key,{v:vertices.slice(offset,length),c:colors.slice(offset,length)})
  }
  function gardenDetails(s){
    const t=s.t;
    if(s.wet>0){
      for(let j=0;j<4;j++){
        const drop=(t*1.35+j*.291)%1;
        const x=-.33+j*.41,y=3.65-drop*drop*1.47;
        tube([x,y,.18],[x,y+.065*s.wet,.18],.008*s.wet,0xc9ecee,.005,4)
      }
    }
    if(s.taskLight>0){
      const lift=.025*sin(t*2);
      tube([-.39,2.34,-.56],[-.39,2.93,-.56],.013,wood);
      ball([-.39,2.91+lift,-.56],.104,.136,.104,0xffaa38,10,6,1.6);
      tube([-.39,3.02+lift,-.56],[-.39,3.052+lift,-.56],.062,gold)
    }
    if(s.lotus){
      const [x,z]=s.lotus.place;
      for(let i=0;i<s.lotus.size+2;i++){
        const a=i*2.4;
        ball([x+.27*cos(a),.023+.006*sin(t+a),z+.23*sin(a)],.189,.016,.161,i%2?0x568854:0x437451,9,2);
      }
      const open=s.season!==3&&s.lotus.size>1;
      tube([x,0,z],[x,.215,z],.014,0x476635);
      for(let i=0;i<7;i++){
        const a=i*turn/7,r=open?.084:.034;
        ball([x+cos(a)*r,.22,z+sin(a)*r],.051,open?.051:.093,.051,0xffb6bd,7,4)
      }
      if(open)ball([x,.254,z],.047,.029,.047,0xffda75)
    }
    if(!s.shelter&&!s.reduced&&s.season!==3){
      for(let i=0;i<5;i++){
        const age=(t*.115+.197*i)%1,fly=min(1,age/.56);
        let x=-1.3-2.74*fly+.18*sin(1.51*t+2*i)+max(0,age-.56)*1.2;
        let z=1.25+2.32*fly+.25*sin(t*.81+i);
        const y=4.32*(1-fly**1.45)+.023;
        if(fly===1&&s.boat?.afloat){
          const dx=x-s.boat.x,dz=z-s.boat.z,r=hypot(dx,dz)||1;
          const push=max(0,1.35-r);x+=push*dx/r;z+=push*dz/r
        }
        const size=.049*min(1,age*13,(1-age)*9);
        group([x,y,z],t*.67,i+fly*1.4,0,()=>ball([0,0,0],size,size*.24,size*.62,s.season===2?0xf88d44:0xffd4dc,5,2))
      }
    }
  }
  function model(s,soft=false,visible){
    detail=soft?max(.62,window.lakePerf?.scale||1):1;
    length=0;start=0;point=identity;parts=[];
    fauna.water(s,soft,visible);
    if(s.boat?.visit){
      waterSide=-1;fauna.dolphin(s.boat,true);waterSide=0;
    }
    const pool=length/3;
    const lights=s.light==='lantern'?[]:null;
    if(lights)fauna.lanterns(s,lights);

    fauna.land(s);gardenDetails(s);mark("land");
    const pier=()=>rigid(s.wet>0||s.pose==='cook'?null:('pier'+(s.pose==='fish'||!!s.gear)),()=>dock(s));
    const deck=()=>{
      rigid('upper',()=>upper(s));
      rigid(s.cover||s.quilt||s.season===3?null:'bed'+s.season,()=>furniture(s))
    };
    if(s.pos[2]<1.45){pier();mark('pier');deck()}
    else{deck();mark('deck');pier()}
    const b=s.boat;
    const riding=b?.afloat;
    let actorStart=length;
    if(b){
      mark(s.pos[2]<1.45?'deck':'pier');
      const t=s.t,rock=b.channel,weight=b.load||0;
      if(!b.afloat&&weight<.94){
        const end=[b.x+.41,.18,b.z-.35];
        chain([[-.42,.326,3.84],[-.413,.151-.09*weight,4.035],end],.012,0xb6834c,5)
      }
      waterSide=1;
      group([b.x,0,b.z],b.yaw,0,0,()=>wake(b,t));
      const bob=s.reduced?0:.009*sin(t*2.43)-.016*weight*(1-rock);
      const loadTilt=s.reduced?0:.086*weight*(1-weight)*4;
      group([b.x,bob,b.z],b.yaw,.013*rock*sin(t*2.1),loadTilt+rock*(.019*cos(t*2.7)+.028*b.effort*sin(b.stroke)),()=>{
        skiff(t,lights);
        if(riding){
          actorStart=length;
          actor(s,true)
        }
      });
      mark('boat');
      if(b.visit)fauna.dolphin(b,false);
      waterSide=0;
    }
    if(!riding){
      if(b)actorStart=length;
      actor(s,false);
      mark('person');
    }
    return {vertices,colors,count:length/3,pool,parts,actorStart,lights}
  }
  function actor(s,riding){
    const angling=riding&&s.boat.anchored&&stageReady(s);
    const oar=riding&&!angling?paddlePose(s.boat):null;
    function stageReady(s){return s.stage!=='settling'}
    const {t,pos,yaw,age,stage,kind}=s;
    const job=s.pose||s.job,moving=!s.pose,tea=!moving&&s.tea&&job==='hall',typing=!moving&&!tea&&(job==='hall'||job==='tree'),sleep=!moving&&job==='sleep',cook=!moving&&job==='cook',fishing=angling||(!moving&&job==='fish');
    const step=s.step,breath=sin(t*2.4),lie=s.recline||0,bed=sleep||typing&&job==='tree';
    const strength=moving?s.strength??1:0;
    group(riding?[0,pos[1],0]:pos,riding?0:yaw,0,0,()=>scale(human,()=>{
      const standing=moving?1:1-s.rest;
      const low=sleep?mix(.15,.091,lie):typing?(job==='hall'?.213:.145):.319;
      const hip=mix(low,.665+.017*abs(sin(step))*strength,standing);
      const swing=sin(step)*strength;
      if(!riding&&(moving||s.rest>.9))disc([0,.008,.035],moving?.183:.281,moving?.115:.21,0x51372d);
      if(moving&&s.gear)basket([.349,.381-.041*cos(step),-.139*swing],t);
      if(fishing&&s.rest>.84)basket([-.421,.012,.101],t);
      for(const a of [-1,1]){
        let foot,knee,thigh=[.077*a,hip,0];
        if(moving){
          const phase=step+(a===1?0:PI);
          const f=sin(phase),lift=max(0,cos(phase));
          const stride=.206*strength,grade=s.grade||0;
          let dz=stride*f,dy=grade*dz+(.134+.107*abs(grade))*lift*strength;
          if(s.stair){
            const {phase:p,span,dy:rise,foot:side}=s.stair;
            const arc=sin(PI*p);
            const active=a===side;
            // One foot bears weight on a tread while the other clears its lip.
            const relative=active?ease(p)*2-1-p:-p;
            dz=relative*span/human;
            dy=(active?(ease(p+(rise>0?.13:-.1))*2-1-p):-p)*rise/human;
            if(active)dy+=(.191+.06*abs(grade))*arc;
            if(rise<0&&active)dy+=.056*arc;
          }
          foot=[.081*a,.069+dy,dz];
          knee=[.093*a,.376+dy*.43,.169+.34*dz+.104*lift*strength]
        }else if(sleep){
          knee=lerp([.216*a,.211,.17],[-.286,.176,.072+a*.079],lie);
          foot=lerp([-.089*a,.134,.245+.022*a],[-.577,.099,.082+.091*a],lie)
        }else if(typing){knee=[.209*a,hip+.055,.185];foot=[-.094*a,hip-.004,.247+.022*a]}
        else{knee=[.132*a,.331,.22];foot=[.157*a,.069,.245+.033*a]}
        if(!moving&&standing>0){
          foot=lerp(foot,[.098*a,.067,.049],standing);knee=lerp(knee,[.098*a,.362,.101],standing);
          if(bed){
            const slide=ease((s.rest-.52)/.45);
            foot=lerp([.106*a,(2.392-pos[1])/human,(-.064-pos[2])/human],foot,slide);
            foot[1]+=.21*sin(slide*PI);
            knee[2]+=.221*sin(s.rest*PI)
          }
        }
        tube(thigh,knee,.093,blue,.101,9);tube(knee,foot,.082,ink,.049,9);
        ball(knee,.107,.094,.094,blue);
        tube(foot,lerp(foot,knee,.39),.059,0x27303c,.065);
        ball(add(foot,sleep?-.039:0,0,sleep?.01:.049),sleep?.105:.062,.058,sleep?.065:.105,0x302935)
      }
      const bait=fishing&&stage==='bait',casting=fishing&&stage==='cast',reel=fishing&&stage==='reel',caught=fishing&&stage==='catch',release=fishing&&stage==='release',keep=fishing&&stage==='keep';
      const raised=reel?ease(age/1.3):caught||release||keep?1:0;
      const lean=oar?.085+.175*oar.reach:typing?.125:cook?.174:bait?.19:fishing?.068-.135*raised:.036;
      const lift=hip+.005*breath;
      const rodBase=[.172,.599+.192*raised+.017*breath,.339];
      const hand=[-.157,.568+.16*raised,.304];
      let left=hand, right=rodBase;
      if(oar){left=oar.grip;right=oar.top}
      if(typing){left=[-.093,.407+.012*sin(t*16),.354];right=[.084,.416+.015*sin(t*13),.351]}
      if(tea){
        const sip=ease((sin(t*1.14)-.08)*1.35);
        right=lerp([.164,.442,.445],[.054,.773,.161],sip);
        left=[-.185,.397,.31];
        tube(right,add(right,0,.076,0),.053,0xa1cdb2,.071,10);
        ball(add(right,0,.078,0),.059,.005,.059,0xad712c,8,2)
      }
      if(cook){right=[.114*cos(t*3),.606,.447+.05*sin(t*3)];left=[-.192,.44,.278]}
      if(bait){left=[-.022,.633,.375];right=[.046,.64+.023*sin(10*t),.38]}
      if(raised)left=lerp(hand,[-.482,.935+.026*cos(t*4),.394],raised);
      if(!moving&&standing>0){
        left=lerp(left,[-.22,.482,.111],standing);right=lerp(right,[.22,.482,.111],standing)
      }
      const grip=left.slice();
      if(keep)left=lerp(grip,[-.398,.365,.14],ease(age/.98));
      if(release)left=lerp(grip,[-.224,.694,.594],ease(age/.6));
      if(moving){left=[-.233,.457-.017*cos(step),.212*swing];right=s.gear?[.316,.744-.041*cos(step),-.139*swing]:[.237,.457+.017*cos(step),-.212*swing]}
      if(sleep){
        left=lerp(lerp([-.233,.46,.049],[-.146,.216,.175],s.rest),[.177,.264,.147],lie);
        right=lerp(lerp([.233,.46,.049],[.166,.215,.173],s.rest),[.339,.21,-.018],lie)
      }
      group([0,lift,0],oar?-.17*oar.reach:-.12*swing,lean,sleep?-1.36*lie:.035*swing,()=>{
        const hem=mix(-.063,-.411,standing);
        lathe([[hem,.213,.18,.037],[hem+.024,.216,.18,.037,0,gold],[hem+.054,.213,.18,.036,0,0x3b6a65],[.048,.154,.139],[.103,.134,.114],[.317,.188,.117],[.391,.178,.101],[.432,.101,.082],[.443,0,0]],blue,22,.155);
        lathe([[.055,.15,.133],[.067,.151,.134,0,0,gold],[.117,.146,.13],[.125,.148,.128,0,0,gold]],red,18);
        tube([0,.398,.003],[0,.487,.016],.062,skin,.056,11);
        for(const a of [-1,1]){
          const endX=.065*-a;
          chain([[a*.083,.431,.059],[a*.064,.38,.104],[endX,.225,.122]],.027,light,8)
        }
        chain([[.087,.426,.071],[.038,.332,.135],[-.12,.134,.111]],.024,jade,8);
        chain([[.105,.43,.076],[.056,.336,.156],[-.105,.141,.129]],.006,gold,5);
        ball([0,.09,.137],.046,.041,.012,gold);ball([0,.09,.15],.03,.025,.008,jade);
        chain([[-.083,.085,.112],[-.13,.003,.16],[-.164+.026*sin(t*3),-.125,.19]],.018,red);
        // Fine gold edging and the loose outer robe.
        if(standing>.87)for(let j=0;j<11;j++){
          const a=j*turn/11;
          chain([[.14*cos(a),.045,.12*sin(a)],[.174*cos(a),-.141,.156*sin(a)+.02],[.212*cos(a),hem+.049,.185*sin(a)+.033]],.005,j===2||j===3?gold:0x375364,4)
        }
        if(s.season===3){
          lathe([[.312,.206,.137],[.349,.218,.149],[.401,.191,.144],[.445,.103,.099]],0x812c27,18,.07);
          lathe([[.304,.211,.144],[.337,.216,.157]],0xf5dfb4,22,.105);
          lathe([[.415,.155,.114],[.445,.121,.108],[.459,.099,.091]],0xf8eac9,21,.05);
          ball([0,.383,.149],.029,.022,.012,gold);
          chain([[0,.375,.149],[-.028,.324,.153],[-.062,.29,.149]],.008,gold,5)
        }
        head([0,.557,.009],(bait?.32:typing?.189:cook?.17:fishing?.103:0)+.023*sin(t*2.3),sleep?-.2*lie:typing?sin(t*.8)*.045:fishing?-.22+.22*sin(t*.64):.074*sin(t*1.73),t,lie>.86)
      });
      for(const a of [-1,1]){
        const wrist=a>0?right:left;
        const normal=[a*.174,lift+.33,.033];
        const shoulder=sleep?lerp(normal,[.29,.207,.031+a*.107],lie):normal;
        const elbow=oar?[a*.251,lift+(a>0?.301:.146),.113+.111*oar.reach]:sleep?lerp([a*.219,lift+.109,.085],[.195,.186,.021+.168*a],lie):moving?[a*.235,.783,-.09*swing*a+.014]:
          [a*(typing?.245:.253+(a<0?.07*raised:0)),lift+.109+raised*(a<0?.215:.115),typing?.123:.122+(bait?.07:0)];
        tube(shoulder,elbow,.083,jade,.087,10);ball(shoulder,.085,.082,.083,jade);
        tube(elbow,wrist,.086,light,.069,12);ball(elbow,.088,.084,.088,light);
        tube(lerp(elbow,wrist,.69),lerp(elbow,wrist,.97),.079,blue,.074,11);
        tube(lerp(elbow,wrist,.72),lerp(elbow,wrist,.76),.081,gold,.081,11);
        ball(wrist,.053,.043,.058,skin);
        if(typing)for(let k=0;k<4;k++)tube(add(wrist,k*.016-.026,0,.012),add(wrist,k*.016-.026,-.012+.01*sin(t*19+k),.077),.009,skin);
      }
      if(oar)paddle(oar);
      if(typing&&job==='hall'&&s.season===3&&s.rest>.88){
        // The wool wrap stays beneath the table and keyboard.
        ball([0,.229,.131],.321,.119,.161,0x7a2822,22,8);
        for(const a of [-1,1]){
          ball([a*.207,.222,.164],.092,.103,.119,0x98382a,16,7);
          chain([[a*.266,.25,.09],[a*.259,.309,.166],[a*.208,.312,.207]],.009,gold)
        }
      }
      if(typing&&s.rest>.855){
        if(job==='tree')box([0,.35,.354],.549,.029,.345,0x78492f);
        group([0,0,job==='hall'?.085:0],0,0,0,()=>laptop(t,s))
      }
      if(cook){tube(right,[.077*cos(t*3),.261,.56+.06*sin(t*3)],.012,wood)}
      if(moving){if(s.gear)tube(add(left,0,-.25,.04),add(left,-.18,1.67-.68*ease((pos[1]-1.27)/.6),-.415),.018,wood,.006);return}
      if(!fishing||s.rest<.82)return;
      const angle=bait?1.08:casting?mix(1.11,.32,ease(age/1.24)):.29+.021*sin(t*1.4)+raised*.77;
      const rodT=2.19,base=right;
      const rodAt=u=>add(base,-u*.045,u*rodT*sin(angle)-u*u*(reel?.36:.14),u*rodT*cos(angle));
      tube(rodAt(-.107),rodAt(.067),.024,0x4e3325,.021);
      for(let j=0;j<8;j++){
        tube(rodAt(j/8),rodAt((j+1)/8),.019-.00141*j,j%2?0xc19145:0xe4bb68,.017-.00141*j);
        tube(rodAt(j/8),rodAt(j/8+.012),.02-.00141*j,0x43342c)
      }
      let tip=rodAt(1),float=[.097,-pos[1]/human+.029+.014*sin(t*4),2.89+.095*sin(t*1.5)];
      const cast=ease(age/1.4);
      let lineEnd=bait?left:casting?add(lerp(hand,float,cast),0,sin(cast*PI)*.59,0):lerp(float,grip,raised);
      if(!release&&!keep){
        tube(tip,lineEnd,.0064,0xf0edde,.0041,4);
        ball(lineEnd,.023,.049,.023,red);
        tube(lineEnd,add(lineEnd,0,.088,0),.009,gold);
      }
      if(bait){ball(add(left,0,0,.021),.021,.021,.021,0xde7940)}
      if(reel||caught||release||keep){
        let p=add(lineEnd,-.034,-.179,.041);
        if(release||keep){
          const f=ease(age/1.21);
          p=add(lerp(p,release?[-.17,-.49,1.46]:[-.421,.146,.1],f),0,.37*sin(f*PI),0);
          if(f>=.96)return;
        }
        fish(p,[-.28+.395*sin(t*10),0,.14*sin(t*8)+(release?age*3:0)],kind,t,kind===1?.438:.376);
      }
    }));
  }
  window.LakeModel=model;
})();
