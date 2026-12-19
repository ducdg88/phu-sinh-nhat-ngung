// Map the 3:2 captures to the distance used by the garden's 18° lens.
// The orbit has a 39-unit radius at native scale, with extra room on phones.
(() => {
  function smooth(x){return x<=0?0:x>=1?1:x*x*(3-2*x)}
  function width(w,h){
    const aspect=w/h;
    const factor=(1.18+.32*smooth((aspect-.5)/.8))/aspect;
    return 1.5*h/Math.max(1,Math.min(2.82,factor))
  }
  // Move through a pair of real camera poses using their depth maps. Rebuild
  // world positions once per capture, then project both surfaces at the
  // requested angle. A depth test keeps the temple behind the tree.
  const step=Math.PI/24,ca=Math.cos(.304),sa=Math.sin(.304);
  const clouds=new Map();
  let buffer,disabled=false,level=0;
  function quality(){
    const next=window.lakePerf?.level||0;
    if(next!==level){level=next;clouds.clear();buffer=null}
  }
  function sample(view){
    if(clouds.has(view))return clouds.get(view);
    const {map,image}=view;
    // Bound the CPU cost of moving between views. Retain full source
    // textures for every settled capture and for the three closeups.
    const w=Math.min(map.width,[720,660,582,510][level]),h=Math.round(w*map.height/map.width),f=h/(2*Math.tan(.05*Math.PI));
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0,w,h);
    let rgba;
    try{rgba=ctx.getImageData(0,0,w,h).data}
    catch(error){
      // Some browsers isolate each file:// image. Keep the original
      // capture and its matching mask if reading the pixels is disallowed.
      if(error.name!=='SecurityError')throw error;
      disabled=true;return
    }
    const pixels=new Uint32Array(rgba.buffer);
    const mask=new Uint8Array(w*h);
    const dx=map.width/w,dy=map.height/h;
    for(let y=0;y<h;y++){
      const row=Math.floor((y+.5)*dy)*map.width;
      for(let x=0;x<w;x++)mask[y*w+x]=map.data[(row+Math.floor((x+.5)*dx))*4]
    }
    let count=0;
    for(let i=0;i<w*h;i++)if(mask[i])count++;
    const points=new Float32Array(count*3),colors=new Uint32Array(count);
    for(let j=0,i=0;i<w*h;i++){
      const depth=mask[i];
      if(!depth)continue;
      const z=depth/12-10,k=(39-z)/f;
      const x=(i%w+.5-w/2)*k,y=(h/2-.5-Math.floor(i/w))*k;
      points[3*j]=x;points[3*j+1]=y*ca+z*sa;points[3*j+2]=z*ca-y*sa;
      colors[j++]=pixels[i]
    }
    // Depth masks describe opaque geometry. Omit the few mixed pixels at
    // an antialiased edge from the water source as well.
    const coast=new Uint8Array(w*h);
    for(let y=0;y<h;y++){
      let run=0;
      for(let x=0;x<w;x++){
        const i=y*w+x;
        run=mask[i]?7:Math.max(0,run-1);
        if(run&&x>=3)coast[i-3]=1
      }
    }
    for(let x=0;x<w;x++){
      let run=0;
      for(let y=0;y<h;y++){
        const i=y*w+x;
        run=coast[i]?7:Math.max(0,run-1);
        if(run&&y>=3)coast[i-3*w]=1
      }
    }
    // Continue lake colors behind the silhouette from the two open
    // ends of each scan line. Thus both views can fade at a constant rate
    // even when one used to have a rock instead of water at this pixel.
    for(let y=0;y<h;y++){
      const end=(y+1)*w;
      for(let i=y*w;i<end;i++){
        if(!coast[i])continue;
        const start=i;
        while(i<end&&coast[i])i++;
        const left=start===y*w?pixels[i]:pixels[start-1];
        const right=i===end?left:pixels[i];
        for(let j=start;j<i;j++){
          const t=(j-start+1)/(i-start+1);
          pixels[j]=mix(left,right,Math.round(t*256))
        }
      }
    }
    const data={w,h,pixels,points,colors};
    if(clouds.size>=3)clouds.delete(clouds.keys().next().value);
    clouds.set(view,data);return data
  }
  function makeBuffer(w,h){
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');
    const out=ctx.createImageData(w,h),map=ctx.createImageData(w,h);
    const sheet=()=>({pixels:new Uint32Array(w*h),depth:new Uint8ClampedArray(w*h)});
    return {w,h,ctx,out,map,image:canvas,rgb:new Uint32Array(out.data.buffer),
      first:sheet(),second:sheet(),f:h/(2*Math.tan(.05*Math.PI))}
  }
  function project(cloud,angle,sheet){
    const {w,h,f}=buffer,{depth,pixels}=sheet,{points,colors}=cloud;
    const c=Math.cos(angle),s=Math.sin(angle);
    depth.fill(0);
    for(let i=0;i<colors.length;i++){
      const x=points[3*i],y=points[3*i+1],z=points[3*i+2];
      const v=s*x+c*z,d=sa*y+ca*v,k=f/(39-d);
      const col=Math.floor(w*.5+(c*x-s*z)*k),row=Math.floor(h*.5-(ca*y-sa*v)*k);
      if(col<0||col>=w||row<0||row>=h)continue;
      const j=row*w+col,code=Math.round((d+10)*12);
      if(code>=depth[j]){depth[j]=code;pixels[j]=colors[i]}
    }
  }
  function mix(a,b,t){
    const rb=0xff00ff,g=0x00ff00;
    return 0xff000000|((((a&rb)*(256-t)+(b&rb)*t)>>>8)&rb)|((((a&g)*(256-t)+(b&g)*t)>>>8)&g)
  }
  function orbit(view,adjacent,delta){
    if(disabled||!adjacent||view.near||view.season!==adjacent.season||Math.abs(delta)<.001)return view;
    const gap=(adjacent.frame-view.frame+72)%48-24;
    const u=delta/gap;
    if(!(u>0&&u<1))return view;
    quality();
    const id=view.id+'~'+adjacent.id+'@'+delta;
    if(buffer?.last?.id===id)return buffer.last;
    const a=sample(view);if(!a)return view;
    const b=sample(adjacent);if(!b)return view;
    const {w,h}=a;
    if(!buffer||buffer.w!==w||buffer.h!==h)buffer=makeBuffer(w,h);
    const {first,second,rgb,map,out,ctx,image}=buffer;
    project(a,delta*step,first);
    project(b,(delta-gap)*step,second);
    const blend=Math.round(256*smooth(u)),depth=map.data;
    for(let i=0;i<w*h;i++){
      const za=first.depth[i],zb=second.depth[i];
      depth[4*i]=Math.max(za,zb);
      if(za||zb){
        rgb[i]=Math.abs(za-zb)<=2?mix(first.pixels[i],second.pixels[i],blend):
          za>zb?first.pixels[i]:second.pixels[i]
      }else{
        // Fill one-pixel sampling holes inside a surface from the farther
        // edge to avoid widening thin branches over the open water.
        const prev=depth[4*(i-1)],next=Math.max(first.depth[i+1],second.depth[i+1]);
        if(prev&&next&&i%w&&i%w!==w-1){
          depth[4*i]=Math.min(prev,next);
          rgb[i]=prev<next?rgb[i-1]:first.depth[i+1]>=next?first.pixels[i+1]:second.pixels[i+1]
        }else rgb[i]=mix(a.pixels[i],b.pixels[i],blend)
      }
    }
    // For moving views, bake the feather into the RGBA upload at capture size.
    // The compositor can then draw straight to the screen, without a pair of
    // full-viewport destination-in passes and an extra full-screen copy.
    function upload(edges){
      if(edges){
        const ramp=(lo,hi,t)=>Math.min(1,t/lo,(1-t)/(1-hi));
        if(buffer.edges!==edges){
          const mask=buffer.mask=new Uint8Array(w*h);
          for(let y=0;y<h;y++){
            const v=255*ramp(.155,.881,(y+.5)/h);
            for(let x=0;x<w;x++)mask[y*w+x]=edges===2?v*ramp(.134,.866,(x+.5)/w):v
          }
          buffer.edges=edges
        }
        const mask=buffer.mask;
        for(let i=0;i<mask.length;i++)out.data[4*i+3]=mask[i]
      }
      ctx.putImageData(out,0,0)
    }
    buffer.last={...view,id,image,map,frame:view.frame+delta,upload};
    if(!window.softwarePerson)upload(0);
    return buffer.last
  }
  // In wide mode orbit the island, not the moving skiff. Fit the waterline
  // above the helm, using the native lens, aim point and aspect correction.
  function boat(b,w,h){
    const look=b.lookMix||0,m=b.wideMix+(1-b.wideMix)*look*.52,aspect=w/h,r=Math.hypot(b.cx,b.cz);
    const bottom=w<=590&&h>440?.165:.337;
    const clearance=r*ca-2.12*sa+(r*sa+2.12*ca)/(2*Math.tan(.05*Math.PI)*bottom);
    const far=Math.max(39*1.5*h/width(w,h),clearance);
    const near=12.6*Math.max(1,1.04/aspect);
    const mix=look*.78;
    return {x:b.cx*(1-m)*(1-mix)-1.09*mix,y:(aspect<1?.16:.47)*(1-m)+2.12*m,z:b.cz*(1-m)*(1-mix)+3.42*mix,
      pitch:.34-.036*m,distance:near+(far-near)*m}
  }
  function warm(view){
    if(!disabled&&view?.map&&!view.near&&!clouds.has(view))sample(view)
  }
  window.lakeView={width,smooth,orbit,boat,warm}
})();
