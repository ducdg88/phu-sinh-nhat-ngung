// Measure actual presentation intervals, including slow frames and asset stalls.
// No telemetry leaves this browser. Re-evaluate only after a sustained slowdown.
(() => {
  'use strict';
  const options=new URLSearchParams(location.search),mode=options.get('quality');
  let diagnostic=options.get('check')==='1',output=document.getElementById('performance');
  const scales=[1,.83,.68,.54],samples=[],hist=[],work=[];
  let previous=null,start=0,lastReport=0,level=mode==='fast'?2:0,changedAt=0,slowStreak=0;
  // The paired run is opt-in. Only aggregate results live in this tab.
  const trial=location.protocol==='file:'?null:options.get('run');
  const test=trial==='boat'&&options.get('tour')==='1'||trial==='spin'&&options.get('spin')==='1';
  const key='lake.measure.lake6';
  if(test){
    diagnostic=true;
    const cancel=document.getElementById('show-ui');
    cancel.hidden=false;cancel.textContent='Dừng đo';
    cancel.addEventListener('click',e=>{
      e.stopImmediatePropagation();location.replace('./kiem-tra.html?v=lake6')
    },true);
    document.getElementById('lake-ui').hidden=true;
    document.getElementById('lake-ui').style?.setProperty('display','none','important')
  }
  function complete(row){
    if(!test)return;
    try{
      const rows=trial==='boat'?{}:JSON.parse(sessionStorage.getItem(key)||'{}');
      rows[trial]=row;
      sessionStorage.setItem(key,JSON.stringify(rows))
    }catch{
      output.textContent+=' · Không lưu được kết quả trong tab.';
      return
    }
    location.replace(trial==='boat'?'./?spin=1&quality=fast&check=1&run=spin':'./kiem-tra.html?v=lake6#device')
  }
  const percentile=(values,p)=>values.slice().sort((a,b)=>a-b)[Math.ceil(p*values.length)-1];
  function reset(){
    previous=null;hist.length=work.length=samples.length=0;slowStreak=0;
  }
  const api=window.lakePerf={
    start(){
      diagnostic=true;output.hidden=false;delete output.dataset.result;
      reset();output.textContent='Đang đo khung hình…';
    },
    testing:test,
    get scale(){return scales[level]},
    get level(){return level},
    frame(now,renderer,cpu){
      if(document.hidden)return;
      if(test&&trial==='spin'&&!window.lakeExtras?.spin){
        complete({skipped:true});return
      }
      if(previous===null){previous=start=lastReport=now;return}
      const ms=now-previous;previous=now;
      if(!(ms>0))return;
      samples.push(ms);
      if(diagnostic&&!output.dataset.result){
        hist.push(ms);
        if(Number.isFinite(cpu))work.push(cpu)
      }
      if(now-lastReport<1000&&(!diagnostic||now-start<60000))return;
      lastReport=now;
      const median=percentile(samples,.5),goal=renderer==='Canvas'?40:20;
      slowStreak=median>goal?slowStreak+1:0;
      if(mode!=='full'&&level<scales.length-1&&now-changedAt>3000&&slowStreak>=2){
        level++;slowStreak=0;changedAt=now;
        api.resize?.();
      }
      if(diagnostic&&!output.dataset.result){
        const fps=Math.round(1000*hist.length/(now-start));
        const tail=Math.round(percentile(hist,.95));
        const late=hist.filter(v=>v>50).length;
        output.hidden=false;
        output.textContent=(test?(trial==='boat'?'1/2 · Dạo hồ\n':'2/2 · Xoay đảo\n'):'')+renderer+' · '+fps+' FPS · P95 '+tail+' ms · '+Math.round((now-start)/1000)+' s\n'+
          late+' khung >50 ms · '+Math.round(api.scale*100)+'% · '+(tail<=goal?'Đạt nhịp':'Cần theo dõi')+
          (work.length?'\nVẽ '+Math.round(percentile(work,.5))+' ms · Khung '+Math.round(percentile(hist,.5))+' ms (trung vị)':'');
        if(now-start>=60000){
          // Keep the one-minute result until the user explicitly starts another run.
          output.dataset.result=output.textContent;
          complete({renderer,fps,tail,late,frames:hist.length,median:Math.round(percentile(hist,.5)),
            render:work.length?Math.round(percentile(work,.5)):null,
            stalls:hist.filter(x=>x>=500).length,scale:Math.round(api.scale*100),goal,at:Date.now()});
          hist.length=work.length=0;start=now
        }

      }
      samples.length=0;
    }
  };
  output.onclick=api.start;
  if(diagnostic)api.start();
  document.addEventListener('visibilitychange',reset)
})();
