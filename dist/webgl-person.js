// The character participates in the existing depth, multisample, mirror and post-processing passes.
(() => {
  const controls=window.gardenControls,{life}=controls;
  // The base scene enables its synth on the first click. Keep it opt-in.
  br=true;
  const soundSync=cn.sync.bind(cn);
  cn.sync=()=>{soundSync();if(cn.ctx&&cn.enabled&&!document.hidden)cn.out.gain.setTargetAtTime(.105,cn.ctx.currentTime,.1)};
  window.bindGardenSound?.(on=>{
    br=!on;
    if(!!cn.enabled!==on&&window.AudioContext)cn.toggle()
  });
  // Scale the colour, reflection and screen-space passes as a group.
  // Leave the light's shadow map, CSS viewport and camera projection intact.
  const perf=window.lakePerf;
  if(perf&&qi.gl.getDrawingBufferSize){
    const gl=qi.gl,bind=gl.setRenderTarget.bind(gl),targets=new WeakMap();
    let width,height,ratio;
    function resize(){
      const native=Math.min(devicePixelRatio,2,Math.sqrt(32e5/(innerWidth*innerHeight)));
      width=Math.round(innerWidth*native);height=Math.round(innerHeight*native);
      ratio=perf.scale;
      const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio));
      gl.setSize(w,h,false);mn.resolution.value.set(w,h);
      qi.refresh()
    }
    gl.setRenderTarget=(target,...args)=>{
      if(target&&target.setSize){
        let pass=targets.get(target);
        if(!pass){
          pass=[1,.82,.65,.42].find(f=>target.width===Math.ceil(width*f)&&target.height===Math.ceil(height*f));
          if(pass&&target.width!==target.height)targets.set(target,pass)
        }
        if(pass&&targets.has(target)){
          const w=Math.ceil(Math.round(width*ratio)*pass),h=Math.ceil(Math.round(height*ratio)*pass);
          if(w!==target.width||h!==target.height)target.setSize(w,h)
        }
      }
      return bind(target,...args)
    };
    perf.resize=resize;window.addEventListener('resize',resize);resize()
  }
  const data=window.LakeModel(life.s);
  const geo=new un(),xyz=new Lt(data.vertices,3),rgb=new Lt(data.colors,3);
  xyz.setUsage(35048);rgb.setUsage(35048);
  geo.setAttribute('position',xyz);geo.setAttribute('tint',rgb);
  const mat=new wt({side:2,uniforms:mn,vertexShader:`
  attribute vec3 tint;
  varying vec3 c;
  varying vec3 world;
  void main(){
    c=tint;world=position;
    gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
  }`,fragmentShader:Wa+`
  varying vec3 c;
  varying vec3 world;
  void main(){
    if(world.y < 0.) discard;
    float direct=shadowAt(world, .00056);
    vec3 rgb=c*(.86+.21*direct);
    // Fine wood grain on the deck, away from clothing and skin.
    bool plank=(world.x<-.31 && world.x>-1.81 &&
      ((world.z>2.01 && world.z<4.09 && world.y<=.2365)||
       (world.z>-.941 && world.z<.142 && world.y>2.18 && world.y<2.346)));
    if(plank){
      float stripe=dot(world.yz,vec2(171.,119.))+sin(9.*world.x+world.z*21.)*.63;
      rgb*=.933+.047*sin(stripe)+.036*sin(stripe*2.97+.63*cos(7.*world.x));
    }
    rgb*=mix(vec3(1.),vec3(.91,.97,1.08),season.w);
    gl_FragColor=vec4(rgb,1.);
  }`});
  const pool=new un();
  pool.setAttribute('position',xyz);pool.setAttribute('tint',rgb);
  const underwater=new Dt(pool,new wt({side:2,vertexShader:mat.vertexShader,fragmentShader:
    'varying vec3 c; void main(){gl_FragColor=vec4(c*vec3(.96,1.,.94),.95);}'}));
  underwater.frustumCulled=false;

  pool.setDrawRange(0,data.pool);geo.setDrawRange(data.pool,data.count-data.pool);
  const model=new Dt(geo,mat);
  model.frustumCulled=false;model.layers.set(2);
  life.effects(name=>{
    fp(name==='splash'?-.6:.16,name==='splash'?4.25:4.85,.64);
    cn.pluck(name==='strike'?8:6,.034)
  });
  let lights=null;
  const lamp=N();
  let before=-1,blend=0,aim=N(),previous=-1,da=0,azimuth=0,tilt=0;
  // The full-screen post-processing quad must stay visible when the follow
  // camera points away from the world origin. Its vertex shader uses clip space.
  const render=qi.gl.render.bind(qi.gl);
  qi.gl.render=(scene,cam)=>{
    if(!controls.scenic&&scene===qi.fish.scene){
      scene.add(underwater);
      try{return render(scene,cam)}finally{scene.remove(underwater)}
    }
    if(scene.children.length===1 && scene.children[0].material?.uniforms?.foreground){
      scene.children[0].frustumCulled=false;
    }
    return render(scene,cam)
  };
  controls.readAngle=()=>[$t.yaw,$t.tilt,$t.zoom];
  controls.applyAngle=([yaw,tilt,zoom])=>{
    Yi();Object.assign(_t,{yaw,tilt,zoom,focus:0});Object.assign($t,_t);qi.refresh()
  };
  // The original tap handler already rejects drags and multi-touch.
  // Only intercept visible props. A closer tree, rock or roof wins the ray.
  const originalTap=mp,ray=new Bl();
  ray.layers.enable(2);
  mp=(x,y,time)=>{
    if(!controls.scenic&&!life.s.boat?.afloat&&time<.85){
      ray.setFromCamera(new Ye(x/innerWidth*2-1,1-y/innerHeight*2),Mr);
      geo.boundingSphere=null;
      const hit=ray.intersectObjects([model,vo,xo,Mo,So],true)[0];
      if(hit?.object===model){
        const {x:px,y:py,z:pz}=hit.point;
        const near=(a,b,c,r)=>Math.hypot(px-a,py-b,pz-c)<r;
        if(pz>4&&py<1)return document.getElementById('sail').onclick();
        if(near(-1.52,.44,2.91,.34))return controls.choose('cook');
        if(near(-1.09,.5,3.43,.34))return controls.choose('fish');
        if(near(-1.08,2.84,-.4,.51)||near(.45,2.72,-1.06,.38)||near(-.39,2.91,-.56,.16))
          return document.getElementById('work').onclick()
      }
    }
    return originalTap(x,y,time)
  };
  let previousSplash;
  const drawGarden=qi.draw,look=N(),eye=N();
  window.gardenControls.setSeason=i=>Ii(i);
  window.gardenControls.currentSeason=()=>Ir;
  const sync=()=>{window.gardenControls.paint();};
  const focusChange=on=>{
    if(on){Yi();kr=true;_t.yaw=Math.round($t.yaw/ft)*ft;_t.tilt=.304;_t.zoom=1}
  };
  window.gardenControls.onFocus=focusChange;
  window.lakeSky?.ready();
  // Resolve the saved season before the first frame instead of fading in from spring.
  Vs.copy(Ao);mn.season.value.copy(Ao);bo=-10;
  // Keep the native orbit, reset target, fish, lighting and final shader.
  // The extension participates in the scene and reflection only while active.
  controls.onScene=scenic=>{
    if(scenic){
      lp.remove(model);blend=0;lights=null
    }else{
      lp.add(model);previous=-1;
      if(life.s.follow)focusChange(true)
    }
    qi.refresh()
  };
  controls.onScene(controls.scenic);
  qi.draw=(target,changed)=>{
    perf?.frame(performance.now(),'WebGL 2');
    const dt=before<0?.016:Math.min(.11,Ot-before);before=Ot;
    if(controls.scenic){
      if(window.lakeExtras?.spin&&!en.size)_t.yaw+=dt*.21;
      window.lakeExtras?.sound(cn);
      return drawGarden(target,changed)
    }
    const s=life.tick(dt);
    window.lakeSky?.draw(s,Ir,dt);
    if(Ot-previous>.030||s.walk||s.boat?.afloat){
      const r=window.LakeModel(s);lights=r.lights;geo.setDrawRange(r.pool,r.count-r.pool);pool.setDrawRange(0,r.pool);
      for(const attr of [xyz,rgb]){attr.clearUpdateRanges();attr.addUpdateRange(0,r.count*3);attr.needsUpdate=true}
      previous=Ot;sync();
    }
    if(Ur&&s.follow)window.gardenControls.focus(false);
    blend+=(Number(s.follow)-blend)*(1-Math.exp(-dt*3.9));
    if(blend>.0001){
      const wide=Mr.aspect,atTree=s.pose==='tree'||s.pose==='sleep',fishing=s.pose==='fish';
      const p=s.pos,h=!s.pose?.508:s.pose==='sleep'?.18:fishing?.511:.368;
      look.set(p[0]+(fishing?.187:0),p[1]+h,p[2]+(fishing?.225:.04));
      if(blend<.085)aim.copy(look);else aim.lerp(look,1-Math.exp(-dt*5));
      const lifting=fishing&&['reel','catch','release','keep'].includes(s.stage);
      const side=!s.pose?.14:fishing?(lifting?.398:-.20):atTree?-.21:s.pose==='hall'?.955:.237;
      // Lower the eye under the eaves as the resident crosses the open bay.
      const passing=Math.max(0,Math.min(1,(p[1]-2.05)*3.6))*Math.max(0,Math.min(1,(.27-p[2])*2.46));
      const pitch=!s.pose?.21-.393*passing:atTree?.025:s.pose==='hall'?-.107:-.057;
      const followRate=blend<.085?1:1-Math.exp(-dt*3.15);
      azimuth+=(side-azimuth)*followRate;
      tilt+=(pitch-tilt)*followRate;
      const yaw=$t.yaw+azimuth;
      const angle=Math.min(1.15,Math.max(.176,$t.tilt+tilt));
      const dist=(!s.pose?10.6:fishing?(lifting?6.71:8.25):s.pose==='hall'?5.83:6.3)*Math.max(1,(fishing?1.55:1.12)/wide)*Math.max(.68,$t.zoom);
      da+=(dist-da)*(1-Math.exp(-dt*3.8));
      if(blend<.085)da=dist;
      eye.set(da*Math.sin(yaw)*Math.cos(angle),da*Math.sin(angle),da*Math.cos(yaw)*Math.cos(angle)).add(aim);
      target.lerp(aim,blend);Mr.position.lerp(eye,blend);Mr.lookAt(target);mn.bank.value*=1-blend;
    }
    // Always view the skiff from open water. Following the radial bearing keeps
    // the island behind it, even when backing up or rounding the far shore.
    const b=s.boat;
    if(b?.camera){
      const shot=window.lakeView.boat(b,innerWidth,innerHeight);
      const a=b.camera;
      // Follow an arc when boarding from the far shore. Interpolating two
      // opposite eye positions would take the camera through the island.
      eye.copy(Mr.position).sub(target);
      const start=Math.atan2(eye.x,eye.z),delta=Math.atan2(b.cx,b.cz)+(b.orbit||0)*(1-(b.lookMix||0))-start;
      const az=start+a*Math.atan2(Math.sin(delta),Math.cos(delta));
      const pitch=(1-a)*Math.atan2(eye.y,Math.hypot(eye.x,eye.z))+a*shot.pitch;
      const distance=(1-a)*eye.length()+a*shot.distance;
      const arm=distance*Math.cos(pitch);
      target.lerp(look.set(shot.x,shot.y,shot.z),a);
      Mr.position.set(arm*Math.sin(az),distance*Math.sin(pitch),arm*Math.cos(az)).add(target);
      Mr.lookAt(target);
      mn.bank.value=mn.bank.value*(1-a)+a*b.wideMix;
    }
    // Parked and drifting boats do not need to force a full mirror pass.
    const moving=b?.camera&&(b.camera<.999||Math.abs(b.speed)>.005||
      Math.abs(b.wideMix-Number(b.wide))>.002||Math.abs((b.lookMix||0)-Number(!!b.looking))>.001||Math.abs((b.orbit||0)-(b.orbitGoal||0))>.001);
    if(b?.splash&&b.splash!==previousSplash){
      previousSplash=b.splash;fp(b.splash.x,b.splash.z,.21)
    }
    window.lakeExtras?.sound(cn);
    drawGarden(target,changed||blend>.001&&blend<.997||!!moving);
    window.lakeExtras?.afterDraw();
    if(lights)window.lakeSky?.glow(lights,p=>{
      lamp.set(...p);
      const depth=-lamp.applyMatrix4(Mr.matrixWorldInverse).z;
      if(depth<.35||depth>Mr.position.distanceTo(target)+1.2)return;
      lamp.applyMatrix4(Mr.projectionMatrix);
      return [(1+lamp.x)*innerWidth/2,(1-lamp.y)*innerHeight/2,.22*innerHeight*Mr.projectionMatrix.elements[5]/depth]
    })
  };
})();
