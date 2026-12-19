// Canvas equivalent of 歸藏's orthographic foreground pass (Ld in garden.js).
// Coordinates, seeded geometry and wind use the same units as the WebGL scene.
(() => {
  'use strict';
  const {sin,cos,min,max,abs,PI,hypot,floor,ceil,round}=Math;
  const add=(a,b,k=1)=>[a[0]+k*b[0],a[1]+k*b[1],a[2]+k*b[2]];
  const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
  const unit=a=>mul(a,1/(hypot(...a)||1));
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  const polar=(a,r,y)=>[sin(a)*r,y,cos(a)*r];
  const rgb=(n,k=1)=>[(n>>16)/255*k,((n>>8)&255)/255*k,(n&255)/255*k];
  const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);

  function makeTrees(){
    // State immediately after the 256 x 256 detail texture. Use an
    // independent generator so the weather and wildlife cannot reseed us.
    let seed=231046947;
    function random(a,b){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      return a+(b-a)*(seed/4294967296)
    }
    const palette=[3695141,6258735,5272636,2970909];
    return [-1,1].map(side=>{
      // Each crown has one four-sided stem and eleven three-sided twigs.
      // A twig carries twelve leaves with four vertices and two triangles each.
      const crowns=65,twigs=11,leaves=12;
      const vertices=new Float32Array(crowns*(8+twigs*(6+leaves*4))*8);
      const triangles=new Uint16Array(crowns*(12+twigs*(8+leaves*2))*3);
      let count=0,cursor=0;
      function vertex(p,ny,pigment,flex){
        const i=8*count++;
        vertices[i]=p[0];vertices[i+1]=p[1];vertices[i+2]=p[2];vertices[i+3]=ny;
        vertices[i+4]=pigment[0];vertices[i+5]=pigment[1];vertices[i+6]=pigment[2];vertices[i+7]=flex
      }
      function tri(a,b,c){triangles[cursor++]=a;triangles[cursor++]=b;triangles[cursor++]=c}
      function quad(a,b,c,d){tri(a,b,d);tri(b,c,d)}
      function branch(a,b,radius,tip,sides,color){
        const axis=unit(add(b,a,-1));
        const v=unit(cross(axis,abs(axis[0])>.98?[0,0,1]:[1,0,0]));
        const u=unit(cross(v,axis)),base=count;
        for(const end of [0,1])for(let j=0;j<sides;j++){
          const angle=j*2*PI/sides;
          const n=add(mul(u,cos(angle)),v,sin(angle));
          vertex(add(end?b:a,n,end?tip:radius),n[1],color,end);
          if(end){
            const next=(j+1)%sides;
            quad(base+j,base+next,base+sides+next,base+sides+j)
          }
        }
        for(let j=1;j<sides-1;j++){
          const end=base+sides;
          tri(base,base+j+1,base+j);tri(end,end+j,end+j+1)
        }
      }
      function leaf(root,direction,width,tint){
        const ny=abs(unit(cross(direction,width))[1]);
        const mid=add(root,direction,.48);mid[1]+=.018;
        const base=count;
        vertex(root,ny,mul(tint,.45),0);
        vertex(add(mid,width),ny,tint,.52);
        vertex(add(root,direction),ny,tint,1);
        vertex(add(mid,width,-1),ny,tint,.52);
        quad(base,base+1,base+2,base+3)
      }
      for(let i=0;i<crowns;i++){
        const d=random(0,.93);
        const crown=[-d*side,-1.085+Math.exp(-4*d)*random(.18,.47)+.058*sin(d*20),random(-1,1)];
        branch(add(crown,[.14*side,-.37,0]),crown,.016,.005,4,rgb(3419677));
        const color=rgb(palette[floor(random(0,4))],random(.5,1.28));
        for(let j=0;j<twigs;j++){
          const a=random(0,2*PI),twig=polar(a,random(.031,.174),random(.04,.159));
          branch(crown,add(crown,twig),.003,.003,3,rgb(4801317));
          for(let k=0;k<leaves;k++){
            const yaw=a+random(-2,2),size=random(.034,.12),tint=mul(color,random(.63,1.79));
            leaf(add(crown,twig,random(.26,1)),polar(yaw,size,random(-.43,.81)*size),
              polar(yaw+1.57,.31*size,-.34*size),tint)
          }
        }
      }
      return {side,data:vertices,indices:triangles}
    })
  }

  function transform(side,aspect,yaw,pitch,t){
    const scale=min(1,aspect*.64);
    // Ease the horizontal offset to zero at the rear seam (−π and +π).
    const rear=max(0,(abs(yaw)-2.6)/(Math.PI-2.6));
    const seam=1-rear*rear*(3-2*rear);
    return {scale,x:aspect*side+.104*sin(yaw*3.6)*seam+.034*sin(t*.38),
      y:-1+scale-max(0,pitch-.3)*2.3+.084*sin(yaw*3+side)}
  }
  function wind(data,xy,t){
    for(let i=0,j=0;i<data.length;i+=8,j+=2){
      const x=data[i],flex=data[i+7];
      const dx=(.013+.008*flex)*sin(t*1.51+x*7+data[i+2]*13);
      xy[j]=x+dx;
      xy[j+1]=data[i+1]+(flex ? .009*cos((x+dx)*24+t*1.7)*flex : 0)
    }
  }
  function shade(tree,season,from,progress){
    const {data}=tree;
    const colors=tree.colors??=new Float32Array(data.length/8*3);
    for(let i=0,j=0;i<data.length;i+=8,j+=3){
      const ny=data[i+3],light=.72+.49*ny;
      const autumn=(from===2?1-progress:0)+(season===2?progress:0);
      const winter=(from===3?1-progress:0)+(season===3?progress:0);
      const base=1-autumn-winter,snow=(.65+ny*.38)*winter;
      const green=data[i+5];
      const r=base*data[i+4]+autumn*1.3*green+.33*snow;
      const g=(base+.59*autumn)*green+.417*snow;
      const b=base*data[i+6]+autumn*.14*green+.53*snow;
      colors[j]=min(1,r*light+.02);
      colors[j+1]=min(1,g*light+.05);
      colors[j+2]=min(1,b*light+.08);
    }
    tree.season=season;tree.progress=progress;tree.from=from
  }

  // Rasterize only the two small corner regions. A depth test keeps the
  // interleaved twigs in order as the tips move across each other.
  function raster(tree,buf,pose,aspect,t){
    const {side,indices,data,colors}=tree;
    const {w,h,scale,depth,pixels}=buf;
    const xy=tree.xy??=new Float32Array(data.length/4);
    wind(data,xy,t);
    const originX=side<0?(aspect+pose.x)*scale:w+(pose.x-aspect)*scale;
    const originY=h-(pose.y+1)*scale,k=pose.scale*scale;
    for(let i=0;i<xy.length;i+=2){
      xy[i]=originX+k*xy[i]-.5;
      xy[i+1]=originY-k*xy[i+1]-.5
    }
    depth.fill(-Infinity);pixels.fill(0);
    for(let i=0;i<indices.length;i+=3){
      const a=indices[i],b=indices[i+1],c=indices[i+2];
      const y=xy[2*a+1],y1=xy[2*b+1],y2=xy[2*c+1];
      const top=max(0,ceil(min(y,y1,y2))),bottom=min(h-1,floor(max(y,y1,y2)));
      if(top>bottom)continue;
      const x=xy[2*a],x1=xy[2*b],x2=xy[2*c];
      const left=max(0,ceil(min(x,x1,x2))),right=min(w-1,floor(max(x,x1,x2)));
      if(left>right)continue;
      const ax=x1-x,ay=y1-y,bx=x2-x,by=y2-y,det=ax*by-ay*bx;
      if(abs(det)<1e-6)continue;
      const z=data[8*a+2],za=data[8*b+2]-z,zb=data[8*c+2]-z;
      const du=by/det,dv=-ay/det;
      for(let row=top;row<=bottom;row++){
        let u=((left-x)*by-(row-y)*bx)/det,v=((row-y)*ax-(left-x)*ay)/det;
        for(let col=left;col<=right;col++,u+=du,v+=dv){
          if(u<0||v<0||u+v>1)continue;
          const p=row*w+col,zz=z+za*u+zb*v;
          if(depth[p]>zz)continue;
          depth[p]=zz;
          for(let j=0;j<3;j++)pixels[4*p+j]=255*((1-u-v)*colors[3*a+j]+u*colors[3*b+j]+v*colors[3*c+j]);
          pixels[4*p+3]=255
        }
      }
    }
  }

  function buffer(aspect,height,travel){
    // Keep the original 42% ratio up to a bounded CPU raster size.
    const detail=travel?window.lakePerf?.scale||1:1;
    const scale=min(travel?89*Math.sqrt(detail):112,height*.21);
    const p=min(1,aspect*.64);
    const pad=travel?12:0,w=ceil(scale*(1.23*p+.17))+pad*2,h=ceil(scale*(.55*p+.12))+pad*2;
    const corners=[-1,1].map(()=>{
      const canvas=document.createElement('canvas');
      canvas.width=w;canvas.height=h;
      return {canvas,ctx:canvas.getContext('2d')}
    });
    const image=corners[0].ctx.createImageData(w,h);
    const count=detail<.75?8:16;
    const samples=Array.from({length:count},(_,i)=>{
      const a=i*2.39996,r=.0092*2*scale*Math.sqrt((i+.45)/count);
      return [round(r*cos(a)),round(-r*sin(a))]
    });
    return {w,h,scale,pad,travel,corners,image,aspect,height,samples,
      pixels:new Uint8ClampedArray(w*h*4),depth:new Float32Array(w*h)}
  }

  // Average premultiplied samples before compositing the soft edges over water.
  function soften(buf,side){
    const {w,h,scale,pixels,image,samples,aspect}=buf,out=image.data;
    for(let y=0;y<h;y++){
      const v=(h-y-.5-buf.pad)/(2*scale),shade=1-.24*(1-smooth((v+.08)/.257));
      for(let x=0;x<w;x++){
        let r=0,g=0,b=0,n=0;
        for(let i=0;i<samples.length;i++){
          const u=min(w-1,max(0,x+samples[i][0])),v=min(h-1,max(0,y+samples[i][1]));
          const at=4*(v*w+u);
          if(!pixels[at+3])continue;
          r+=pixels[at];g+=pixels[at+1];b+=pixels[at+2];n++
        }
        const index=4*(y*w+x);
        out[index+3]=n*255/samples.length;
        if(!n)continue;
        const u=((side<0?x+.5:w-x-.5)-buf.pad)/(2*scale*aspect);
        const light=shade*(1.057-.941*((u-.5)**2+(v-.5)**2));
        const grade=1.094*light/n,bias=-.42*.094*255*light;
        r=r*grade+bias+.024*255;g=g*grade+bias+.026*255;b=b*grade+bias+.038*255;
        const grey=.053*(.284*r+.629*g+.087*b);
        out[index]=.947*r+grey;out[index+1]=.947*g+grey;out[index+2]=.947*b+grey
      }
    }
  }

  let trees,buf;
  function draw(paint,{w,h,dpr,season,time,yaw,pitch,zoom,tracking,near,reduce,travel=false,from=season,progress=1}){
    const alpha=(1-tracking)*smooth((1/zoom-.55)/.45);
    if(near||alpha<=.01||!w||!h)return;
    const aspect=w/h,height=h*dpr,t=reduce?0:time;
    if(!buf||buf.aspect!==aspect||buf.height!==height||buf.travel!==travel)buf=buffer(aspect,height,travel);
    trees??=makeTrees();
    const size=h/(2*buf.scale),width=buf.w*size,span=buf.h*size;
    paint.save();
    paint.globalAlpha=alpha;
    // Move the two tiles at camera rate. Only refresh the local wind mesh
    // on alternating frames. Pad the outside edges so translated leaves
    // cannot expose a seam, even while dragging through frame 47 -> 0.
    const slot=buf.turn||0;
    buf.turn=1-slot;
    for(const tree of trees){
      const pose=transform(tree.side,aspect,yaw,pitch,t);
      if(pose.y+1-.49*pose.scale<-.025)continue;
      const corner=buf.corners[tree.side<0?0:1];
      const colorChanged=tree.season!==season||tree.progress!==progress||tree.from!==from;
      let dx=corner.pose?(pose.x-corner.pose.x)*buf.scale:0;
      let dy=corner.pose?(corner.pose.y-pose.y)*buf.scale:0;
      const refresh=!travel?(corner.time!==t||corner.yaw!==yaw||corner.pitch!==pitch):
        !corner.pose||max(abs(dx),abs(dy))>buf.pad-1||abs(t-corner.time)>.12||
        ((tree.side<0?0:1)===slot&&abs(t-corner.time)>.048);
      if(refresh||colorChanged){
        if(colorChanged)shade(tree,season,from,progress);
        raster(tree,buf,travel?{...pose,x:pose.x-tree.side*buf.pad/buf.scale,y:pose.y+buf.pad/buf.scale}:pose,aspect,t);
        corner.pose=pose;dx=dy=0;
        soften(buf,tree.side);
        corner.ctx.putImageData(buf.image,0,0);
        corner.time=t;corner.yaw=yaw;corner.pitch=pitch
      }
      paint.drawImage(corner.canvas,(tree.side<0?0:w-width)+(tree.side*buf.pad+dx)*size,h-span+(buf.pad+dy)*size,width,span)
    }
    paint.restore()
  }
  window.lakeShore={draw,makeTrees,transform,wind};
})();
