/* Camera-matched CPU renderer. Water, wildlife, props and actors share the 3D
   projection of the garden. Each view has an independent occlusion texture. */
(() => {
  const {abs,min,max,round,cos,sin,PI,ceil,floor}=Math;
  const projected=new Float32Array(160000*3);
  const canvas=()=>document.createElement('canvas');
  const surface=canvas(),bg=surface.getContext('2d');
  // Only the view and its depth vary by angle. Decode season textures once.
  const layers=new Map(),shared=new Map(),masks=new Map();
  function remember(cache,id,limit,make){
    if(cache.has(id)){
      const hit=cache.get(id);cache.delete(id);cache.set(id,hit);return hit
    }
    if(cache.size>=limit)cache.delete(cache.keys().next().value);
    const result=make().catch(error=>{
      if(cache.get(id)===result)cache.delete(id);
      throw error
    });
    cache.set(id,result);return result
  }
  async function picture(url){
    const img=new Image();img.decoding='async';img.src=url;await img.decode();return img
  }
  function layer(id){
    return remember(layers,id,7,async()=>{
      const [name,season,frame]=id.split('-'),key=name+frame;
      const [image,map,[water,bank]]=await Promise.all([
        picture('views/'+id+'.webp'),
        remember(masks,key,8,async()=>{
          const mask=await picture(window.depthImages?.[key]||'depth/'+key+'.png');
          const c=canvas();c.width=mask.width;c.height=mask.height;
          const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(mask,0,0);
          return g.getImageData(0,0,c.width,c.height)
        }),
        remember(shared,season,2,()=>Promise.all(['water','bank'].map(k=>picture('views/'+k+'-'+season+'.webp'))))
      ]);
      return {id,image,map,water,bank,season:+season,near:name==='near',frame:+frame};
    }).catch(()=>null)
  }
  const banks=new Map(),lakes=new Map();
  function waterTexture(layer,w,h){
    const key=[layer.season,w,h].join('/');
    if(lakes.has(key))return lakes.get(key);
    const c=canvas();c.width=w;c.height=h;
    const scale=max(w/layer.water.width,h/layer.water.height),wb=layer.water.width*scale,hb=layer.water.height*scale;
    c.getContext('2d').drawImage(layer.water,(w-wb)/2,(h-hb)/2,wb,hb);
    if(lakes.size>=2)lakes.delete(lakes.keys().next().value);
    lakes.set(key,c);return c
  }
  function prepareBank(view,w,h){
    const key=[view.season,w,h].join('/');
    if(banks.has(key))return banks.get(key);
    const shore=canvas(),shoreCtx=shore.getContext('2d');
    shore.width=w;shore.height=h;
    shoreCtx.drawImage(view.bank,0,0,w,h);
    // Remove the baked foliage in both lower corners. Blend into the clean
    // water between the trees, leaving the old sky and reflection untouched.
    shoreCtx.globalCompositeOperation='destination-in';
    for(const side of [0,1]){
      const dx=1/(.44*w),dy=1/(.40*h),d=dx*dx+dy*dy;
      const mask=shoreCtx.createLinearGradient(side*w,h,side*w+(side?-dx:dx)/d,h-dy/d);
      mask.addColorStop(0,'transparent');
      mask.addColorStop(.88,'transparent');
      mask.addColorStop(1,'black');
      shoreCtx.fillStyle=mask;shoreCtx.fillRect(0,0,w,h)
    }
    shoreCtx.globalCompositeOperation='destination-over';
    const img=view.bank;
    shoreCtx.drawImage(img,.28*img.width,0,.42*img.width,img.height,0,0,w,h);
    shoreCtx.globalCompositeOperation='source-over';
    if(banks.size>=2)banks.delete(banks.keys().next().value);
    banks.set(key,shore);return shore
  }
  let last='',camera;
  function prepare(view,w,h,zoom,tilt,dpr,b){
    const tracking=!view.near&&b?.camera||0;
    const key=[view.id,w,h,zoom,tilt,dpr,tracking,tracking&&b.cx,tracking&&b.cz,tracking&&b.wideMix,tracking&&b.lookMix].join('/');
    if(last===key)return camera;
    last=key;
    const {map,near,frame,source,progress}=view;
    const [az,angle,distance,ox,oy,oz]=near?closeups[frame]:[frame*PI/24,.304,39,0,2.12,0];
    const normal=near?max(w,h*1.5):window.lakeView.width(w,h)*zoom;
    const shot=tracking?window.lakeView.boat(b,w,h):null;
    // Project the same aim point, boat and depth map into the captured lens.
    const range=tracking?shot.x*sin(az)+shot.z*cos(az):0;
    const depthAtAim=tracking?distance-range*cos(angle)-(shot.y-oy)*sin(angle):distance;
    const followWidth=tracking?1.5*h*depthAtAim/shot.distance:normal;
    const width=normal+(followWidth-normal)*tracking;
    const height=width/1.5,focal=height/(2*Math.tan(PI*.05));
    let centerX=w*.5+(near&&w<h?(frame===2?-.057:frame===0?.041:0)*width:0);
    let centerY=h*.5+(near?0:tilt*h*(1-tracking));
    if(tracking){
      const px=focal/depthAtAim;
      centerX-=(shot.x*cos(az)-shot.z*sin(az))*px*tracking;
      centerY+=((shot.y-oy)*cos(angle)-range*sin(angle))*px*tracking;
    }
    const top=centerY-height/2,left=centerX-width/2;
    const size=min(dpr,Math.sqrt((tracking||view.id.includes('~')?62e4:17e5)/(w*h)));
    const direct=!!view.upload&&!source;
    let edges=0;
    if(direct){
      edges=left>0||left+width<w?2:top>0||top+height<h?1:0;
      view.upload(edges)
    }else{
    if(surface.width!==round(w*size)||surface.height!==round(h*size)){
      surface.width=round(w*size);surface.height=round(h*size)
    }else bg.clearRect(0,0,w,h);
    bg.setTransform(size,0,0,size,0,0);
    bg.imageSmoothingQuality='low';
    if(source){
      bg.drawImage(source.image,left,top,width,height);
      bg.globalAlpha=progress
    }
    bg.drawImage(view.image,left,top,width,height);
    bg.globalAlpha=1;
    if(top>0||top+height<h||left>0||left+width<w){
      // Feather the lake edge into the season's own portrait water pass.
      const blend=bg.createLinearGradient(0,top,0,top+height);
      blend.addColorStop(0,'transparent');blend.addColorStop(.155,'black');
      blend.addColorStop(.881,'black');blend.addColorStop(1,'transparent');
      bg.globalCompositeOperation='destination-in';
      bg.fillStyle=blend;bg.fillRect(0,0,w,h);
      if(left>0||left+width<w){
        const edge=bg.createLinearGradient(left,0,left+width,0);
        edge.addColorStop(0,'transparent');edge.addColorStop(.134,'black');
        edge.addColorStop(.866,'black');edge.addColorStop(1,'transparent');
        bg.fillStyle=edge;bg.fillRect(0,0,w,h);
      }
      bg.globalCompositeOperation='destination-over';
      // In destination-over mode, add the incoming lake first. Its
      // remaining transparency determines the old season's contribution.
      // The portrait water already includes a reflection at its centre.
      // Adding a bottom-aligned bank on a phone would show a second island.
      function fillWater(layer,alpha){
        if(layer.bank&&w>h&&tracking<1){
          bg.globalAlpha=(1-tracking)*alpha;
          bg.drawImage(prepareBank(layer,w,h),0,0,w,h);
        }
        bg.globalAlpha=alpha===1?1:alpha*tracking;
        if(!layer.bank||w<=h)bg.globalAlpha=alpha;
        bg.drawImage(waterTexture(layer,w,h),0,0,w,h);
        bg.globalAlpha=1
      }
      fillWater(view,source?progress:1);
      if(source)fillWater(source,1);
      bg.globalCompositeOperation='source-over';
    }
    }
    const dx=map.width/width,dy=map.height/height;
    const lookup=(x,y)=>{
      const j=floor((x-left)*dx),k=floor((y-top)*dy);
      if(k<0||k>=map.height||j<0||j>=map.width)return 0;
      return map.data[(k*map.width+j)*4]
    };
    camera={direct,edges,tracking,view,left,top,dx,dy,near,centerX,centerY,focal,width,height,distance,ox,oy,oz,ca:cos(angle),sa:sin(angle),q:sin(az),c:cos(az),map,lookup,size};
    return camera
  }
  function flow(paint,w,h,cam,t){
    if(cam.direct){
      const {view,tracking,edges,left,top,width,height}=cam;
      if(edges){
        const bank=view.bank&&w>h&&tracking<1;
        if(!bank||tracking>0)paint.drawImage(waterTexture(view,w,h),0,0,w,h);
        if(bank){
          paint.globalAlpha=1-tracking;
          paint.drawImage(prepareBank(view,w,h),0,0,w,h);
          paint.globalAlpha=1
        }
      }
      paint.drawImage(view.image,left,top,width,height)
    }else paint.drawImage(surface,0,0,w,h);
    // One background blit. Draw small specular ripples in water only,
    // avoiding hundreds of full-surface drawImage reads every frame.
    paint.fillStyle='rgb(240,249,224)';
    for(let i=0;i<96;i++){
      const y=h*((.618*Math.floor(i/3))%1)+i%3*3+sin(t+i);
      const x=w*((.37283*Math.floor(i/3))%1)+8*sin(i+t*.73);
      const len=6+11*(1+sin(t*1.35+i*3.63));
      if(cam.lookup(x,y)||cam.lookup(x+len*.5,y)||cam.lookup(x+len,y))continue;
      paint.globalAlpha=(.022+.022*sin(i+t*1.72))*(.35+y/h);
      paint.fillRect(x,y,len,.82)
    }
    paint.globalAlpha=1;
    for(let i=0;i<345;i++){
      const x=(i*199.61+12*sin(t*.26+i)+t*3.1)%w,y=h*((i*.61833)%1)+.98*cos(t*2.42+i);
      if(cam.lookup(x,y))continue;
      const alpha=max(0,sin(i*3.6+t*(1.6+.83*sin(i))))**8;
      if(alpha<.052)continue;
      paint.fillStyle='rgba(247,245,209,'+(.39*alpha)+')';
      paint.fillRect(x,y,alpha*(1.3+5*y/h),1.15)
    }
  }
  // Avoid re-uploading a full-screen temporary canvas for every small bird
  // and fish. Independent buffers grow in blocks as the camera changes.
  const buffers=new Map();
  function rasterBuffer(w,h){
    const key=w<=192&&h<=192?0:w<=640&&h<=540?1:2;
    let buf=buffers.get(key);
    if(!buf||buf.tmp.width<w||buf.tmp.height<h){
      const tmp=canvas();
      tmp.width=max(buf?.tmp.width||0,ceil(w/64)*64);
      tmp.height=max(buf?.tmp.height||0,ceil(h/64)*64);
      const ctx=tmp.getContext('2d',{willReadFrequently:true});
      const imgData=ctx.createImageData(tmp.width,tmp.height);
      const depth=new Float32Array(tmp.width*tmp.height);
      buf={tmp,ctx,imgData,depth,lut:new Int32Array(tmp.width)};buffers.set(key,buf)
    }
    return buf
  }
  const target=({paint,s,view,zoom,tilt,dpr,yaw=view.frame*PI/24,reduce=false,scenic=false,time=s.t})=>{
    const h=innerHeight,w=innerWidth;
    const boat=scenic?null:s.boat;
    const cam=prepare(view,w,h,zoom,tilt,dpr,boat);
    const {c,q,ca,sa,ox,oy,oz,distance,focal,centerX,centerY,map,dx,dy}=cam;
    flow(paint,w,h,cam,reduce?0:time);
    const foreground=()=>window.lakeShore?.draw(paint,{w,h,dpr,season:view.season??s.season,time,
      from:view.source?.season,progress:view.progress,
      yaw:Math.atan2(sin(yaw),cos(yaw)),pitch:.304+1.62*tilt*(1-(boat?.camera||0)),
      zoom:zoom+(1-zoom)*(boat?.camera||0),
      travel:true,tracking:boat?.camera?boat.camera*(1-boat.wideMix):0,near:view.near,reduce});
    if(scenic){foreground();return}
    // Cull whole swimmers before tessellating them, particularly at the
    // close boat lens. Include their tails, wake and dive in the margin.
    const visible=(x,y,z,r)=>{
      const u=(x-ox)*q+(z-oz)*c,dist=distance-ca*u-sa*(y-oy);
      if(dist<r)return true;
      const k=focal/dist,px=centerX+((x-ox)*c-(z-oz)*q)*k,py=centerY-((y-oy)*ca-u*sa)*k;
      const pad=k*r*1.35+4;
      return px>=-pad&&px<=w+pad&&py>=-pad&&py<=h+pad
    };
    const {vertices:v,colors,parts,lights}=window.LakeModel(s,true,visible);
    if(lights)window.lakeSky?.glow(lights,([x,y,z])=>{
      const u=(x-ox)*q+(z-oz)*c,z0=ca*u+sa*(y-oy);
      if(distance-z0<.35)return;
      const k=focal/(distance-z0),px=centerX+((x-ox)*c-(z-oz)*q)*k,py=centerY-((y-oy)*ca-u*sa)*k;
      if(cam.lookup(px,py)>(z0+10)*12)return;
      return [px,py,.44*k]
    });
    for(const {tag,start,end} of parts){
      const pool=tag==='pool';
      if(view.near&&((view.frame===0&&tag==='deck')||(view.frame!==0&&tag==='pier')))continue;
      if(tag==='boat'||tag==='dolphin'||tag==='lantern')raster(tag,start,end,pool,true);
      raster(tag,start,end,pool,false);
    }
    foreground();
    function raster(tag,start,end,pool,mirror){
      let west=w,north=h,east=0,south=0,behind=false;
      for(let i=start;i<end;i+=3){
        const x=v[i]-ox,y=(mirror?-v[i+1]:v[i+1])-oy,z=v[i+2]-oz,u=x*q+z*c,z0=ca*u+sa*y;
        if(distance-z0<.35){behind=true;break}
        const k=focal/(distance-z0),px=centerX+(x*c-z*q)*k,py=centerY-(y*ca-u*sa)*k;
        projected[i]=px;projected[i+1]=py;projected[i+2]=!pool&&v[i+1]<0?-500:(z0+10)*12;
        if(pool||mirror){
          projected[i]+=sin(py*.51+s.t*2.6)*.68;
          projected[i+1]+=sin(py*.84+px*.09-s.t*2.28)*.52
        }
        west=min(west,px);north=min(north,py);east=max(east,px);south=max(south,py)
      }
      if(behind)return;
      west=max(0,floor(west)-1);north=max(0,floor(north)-1);
      const bw=min(w,ceil(east)+1)-west,bh=min(h,ceil(south)+1)-north;
      if(bw<=0||bh<=0)return;
      // Match offscreen depth/colour buffers to the actual render scale.
      const detail=window.lakePerf?.scale||1;
      const ss=detail*min(mirror?.64:tag==='land'?1:pool?1.04:tag==='boat'?1.21:boat?.afloat?1.08:1.65,Math.sqrt((tag==='person'?1.18e6:4e5)/(bw*bh)));
      const W=ceil(bw*ss),H=ceil(bh*ss);
      const {tmp,ctx,imgData,depth,lut}=rasterBuffer(W,H);
      const dest=imgData.data;
      const pitch=tmp.width;
      for(let row=0;row<H;row++)dest.fill(0,4*pitch*row,4*(pitch*row+W));
      const mw=map.width,mh=map.height;
      for(let x=0;x<W;x++)lut[x]=floor(mw/2+(west-centerX+x/ss)*dx);
      for(let y=0;y<H;y++){
        const off=mw*floor(mh/2+(north-centerY+y/ss)*dy);
        if(off<0||off>=mw*mh){depth.fill(0,y*pitch,y*pitch+W);continue}
        const row=y*pitch,bias=pool?.12:.54;
        for(let x=0;x<W;x++){
          const column=lut[x];
          depth[row+x]=column<0||column>=mw?0:map.data[(off+column)*4]-bias;
        }
      }
      for(let i=start;i<end;i+=9){
        const x=(projected[i]-west)*ss,y=(projected[i+1]-north)*ss,z=projected[i+2];
        const a=(projected[i+3]-projected[i])*ss,b=(projected[i+4]-projected[i+1])*ss,d=(projected[i+6]-projected[i])*ss,e=(projected[i+7]-projected[i+1])*ss;
        const det=a*e-b*d;
        if(abs(det)<.03)continue;
        const u0=max(0,ceil(x+min(0,a,d))),u1=min(W-1,x+max(0,a,d));
        const v0=max(0,ceil(y+min(0,b,e))),v1=min(H-1,y+max(0,b,e));
        if(u0>u1||v0>v1)continue;
        const dzA=projected[i+5]-z,dzB=projected[i+8]-z;
        const r=colors[i]*255,g=colors[i+1]*255,bl=colors[i+2]*255;
        for(let yy=v0;yy<=v1;yy++)for(let xx=u0;xx<=u1;xx++){
          const A=((xx-x)*e-(yy-y)*d)/det,B=((yy-y)*a-(xx-x)*b)/det;
          if(A<0||B<0||A+B>1)continue;
          const zz=z+dzA*A+dzB*B,j=yy*pitch+xx;
          if(zz<depth[j])continue;
          depth[j]=zz;
          const p=j*4;
          dest[p]=r;dest[p+1]=g;dest[p+2]=bl;dest[p+3]=255;
        }
      }
      if(mirror){
        // Displace rows in our own pixel buffer before uploading once.
        for(let row=0;row<H;row++){
          const shift=round(ss*(2.3*sin(row*.44+s.t*3.1)+1.8*cos(row*.28+s.t*1.8)));
          if(!shift||abs(shift)>=W)continue;
          const left=4*row*pitch,right=left+4*W;
          if(shift>0){dest.copyWithin(left+4*shift,left,right-4*shift);dest.fill(0,left,left+4*shift)}
          else{dest.copyWithin(left,left-4*shift,right);dest.fill(0,right+4*shift,right)}
        }
      }
      ctx.putImageData(imgData,0,0,0,0,W,H);
      if(pool)paint.globalAlpha=.566+.103*sin(s.t*1.11+start);
      if(mirror)paint.globalAlpha=.31;
      paint.drawImage(tmp,0,0,W,H,west,north,W/ss,H/ss);
      paint.globalAlpha=1
    }
  };
  window.softwarePerson={target,layer,prepare}
})();
