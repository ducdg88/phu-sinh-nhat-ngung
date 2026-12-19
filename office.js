/* Independent work records with a wall-clock timer. Optional read-only status
   feeds are fetched with no cookies, no referrer and no project data attached. */
(() => {
  if(window.lakePerf?.testing)return;
  const $=id=>document.getElementById(id),box=$('office'),sys=window.gardenControls;
  const key='island.office.v1';
  const data=()=>{try{const o=JSON.parse(localStorage.getItem(key));if(Array.isArray(o?.items))return o}catch{}return {items:[],active:'',since:0}};
  let library=data(),route='home',selected='',warning='',lastError=false;
  const saved=new Map(),inflight=new Set();
  const current=()=>library.items.find(p=>p.id===selected);
  const uid=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
  const e=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const validUrl=(value,stricter=false)=>{
    try{const u=new URL(value);return (u.protocol==='https:'||(!stricter&&u.protocol==='http:'))&&!u.password&&!u.username?u.href:''}catch{return ''}
  };
  const external=(url,label)=>validUrl(url)?'<a class="visit" target="_blank" rel="noopener noreferrer" href="'+e(validUrl(url))+'">'+e(label)+'</a>':'';
  function persist(){
    try{localStorage.setItem(key,JSON.stringify(library));lastError=false}catch{lastError=true}
  }
  function duration(p){
    const n=Math.floor((p.ms+(library.active===p.id?Math.max(0,Date.now()-library.since):0))/1000);
    return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(v=>(''+v).padStart(2,'0')).join(':')
  }
  function stop(){
    const p=library.items.find(p=>p.id===library.active);
    if(p)p.ms+=Math.max(0,Date.now()-library.since);
    library.active='';library.since=0
  }
  const tally=p=>p.tasks.filter(t=>t.done).length;
  let lastProject='',lastFraction=null;
  window.lakeOffice={
    pause(){stop();persist();clock()},
    get active(){return !!library.active}
  };
  function clock(){
    const item=library.items.find(p=>p.id===library.active);
    const report=item&&saved.get(item.id);
    sys.life.s.officeProgress=!item?null:report?.progress!==undefined?report.progress/100:item.tasks.length?tally(item)/item.tasks.length:null;
    const fraction=sys.life.s.officeProgress;
    if(item&&lastProject===item.id&&lastFraction!==null&&lastFraction<1&&fraction===1&&
        sys.life.s.notifyDone&&!report?.error)sys.life.s.taskLight=9;
    lastProject=item?.id||'';
    if(!report?.error)lastFraction=fraction;
    if(item){
      $('work').querySelector('span').textContent=duration(item);
      $('work').title='Đang tính giờ cho '+item.name;
      $('work').setAttribute('aria-label','Công việc · '+item.name);
    }else{
      $('work').querySelector('span').textContent='Làm việc';
      $('work').title='Làm việc';$('work').setAttribute('aria-label','Làm việc')
    }
    for(const node of box.querySelectorAll('[data-clock]')){
      const p=library.items.find(p=>p.id===node.dataset.clock);
      if(p)node.textContent=duration(p)
    }
  }
  function live(p){
    const row=saved.get(p.id);
    if(!p.feed)return '';
    let msg='Đang lấy trạng thái…';
    if(row){
      msg=row.error?'Chưa đọc được nguồn. Kiểm tra đường dẫn và quyền CORS.':e(row.status);
      if(row.error&&row.progress!==undefined)msg+=' · Lần cuối '+row.progress+'% lúc '+new Date(row.lastOK).toLocaleTimeString('vi-VN');
      if(!row.error&&row.progress!==undefined)msg+=' · '+row.progress+'%';
      if(!row.error)msg+='<small>Đã đọc lúc '+new Date(row.at).toLocaleTimeString('vi-VN')+'</small>'
    }
    return '<span class="live">'+msg+'</span>'
  }
  async function pull(p,force=false){
    const url=validUrl(p.feed,true);
    if(!url||inflight.has(p.id)||(!force&&Date.now()-(saved.get(p.id)?.at||0)<60000))return;
    inflight.add(p.id);
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),8500);
    let snapshot;
    try{
      const res=await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store'});
      if(!res.ok||Number(res.headers.get('content-length'))>256000)throw Error();
      const {status,progress}=await res.json();
      if(typeof status!=='string'||!status.trim())throw Error();
      snapshot={status:status.substring(0,140),progress:typeof progress==='number'&&progress>=0&&progress<=100?progress:undefined}
    }catch{
      const prior=saved.get(p.id);
      snapshot={error:true,progress:prior?.progress,lastOK:prior?.lastOK||prior?.at}
    }
    finally{clearTimeout(timer);inflight.delete(p.id)}
    if(!library.items.some(q=>q.id===p.id&&q.feed===url))return;
    saved.set(p.id,{...snapshot,at:Date.now()});clock();
    box.querySelectorAll('[data-feed]').forEach(node=>{if(node.dataset.feed===p.id)node.innerHTML=live(p)})
  }
  function refresh(){if(!document.hidden)library.items.forEach(p=>pull(p))}
  function render(){
    const p=current();
    if(p&&route==='detail')try{localStorage.setItem('island.lastProject',p.id)}catch{}
    if(!p&&route!=='edit')route='home';
    const t=route==='home'?'Công việc':route==='edit'?(p?'Sửa dự án':'Thêm dự án'):p.name;
    const title='<div class="line"><strong>'+e(t)+'</strong><button data-action="close" aria-label="Đóng công việc"><svg><use href="#i-x"/></svg></button></div>';
    const back='<button class="textlink" data-action="home">Tất cả dự án</button>';
    const list=library.items.map(q=>'<button class="project" data-action="detail" data-id="'+e(q.id)+'"><span>'+e(q.name)+'<small>'+(q.tasks.length?tally(q)+'/'+q.tasks.length+' việc đã xong':'Chưa có đầu việc')+' · '+q.links.length+' liên kết</small><span data-feed="'+e(q.id)+'">'+live(q)+'</span></span><time data-clock="'+e(q.id)+'" class="'+(library.active===q.id?'on':'')+'">'+duration(q)+'</time></button>').join('');
    let html='';
    if(route==='home'){
      html='<div class="line"><span class="caption">Dự án của tôi</span><button class="accent" data-action="add">Thêm dự án</button></div>';
      html+=list||'<p class="empty">Thêm dự án đầu tiên để gom các công cụ, ghi việc cần làm và theo dõi thời gian.</p>';
      html+='<div class="compact">'+external('https://studio.youtube.com/','YouTube Studio')+'<button data-action="watch">Xem nhân vật</button></div><div class="foot"><span>Dự án lưu trên trình duyệt này.</span><button class="textlink" data-action="rest">Nghỉ tay</button></div>'
    }else if(route==='edit'){
      html='<form id="info-form"><label>Tên dự án<input name="name" maxlength="70" placeholder="Ví dụ, Kênh YouTube" required value="'+e(p?.name)+'"></label><label>Liên kết chính<input name="url" type="url" placeholder="https://" value="'+e(p?.url)+'"></label><details '+(p?.feed?'open':'')+'><summary>Đồng bộ trạng thái (tùy chọn)</summary><label>Địa chỉ dữ liệu HTTPS<input name="feed" type="url" placeholder="https://" value="'+e(p?.feed)+'"></label><small>Trang đọc JSON mỗi phút khi đang mở. Nguồn cần cho phép CORS và có trường status dạng chữ, progress dạng số từ 0 đến 100. Không nhập khóa truy cập.</small></details><div class="compact"><button class="accent" type="submit">Lưu dự án</button><button type="button" data-action="cancel">Hủy</button></div></form>';
      if(p)html+='<button class="textlink" data-action="remove">Xóa dự án</button>'
    }else if(route==='remove'){
      html='<p>Xóa dự án này cùng các liên kết, thời gian và danh sách việc đã lưu trên máy?</p><div class="compact"><button data-action="cancel">Giữ lại</button><button data-action="erase">Xóa dự án</button></div>'
    }else{
      const active=library.active===p.id;
      html='<div class="line">'+back+'<button class="textlink" data-action="edit">Chỉnh sửa</button></div>'+
      '<div class="timer"><span><small>Thời gian đã làm</small><time data-clock="'+e(p.id)+'">'+duration(p)+'</time></span><button class="accent" data-action="time">'+(active?'Tạm dừng':'Bắt đầu')+'</button></div>'+
      (library.active&&!active?'<small>Bắt đầu sẽ tạm dừng dự án đang tính giờ.</small>':'')+
      (p.feed?'<div class="line"><span data-feed="'+e(p.id)+'">'+live(p)+'</span><button class="textlink" data-action="refresh">Cập nhật</button></div>':'')+
      '<div class="compact">'+external(p.url,'Mở dự án')+'<button data-action="watch">Xem nhân vật</button></div>'+
      '<div class="caption">Công cụ</div>'+p.links.map(q=>'<div class="line row">'+external(q.url,q.name)+'<button data-action="unlink" data-id="'+q.id+'" aria-label="Bỏ liên kết '+e(q.name)+'">×</button></div>').join('')+
      '<form id="link-form" class="inline"><input name="name" aria-label="Tên công cụ" maxlength="45" placeholder="Công cụ" required><input name="url" aria-label="Liên kết" type="url" placeholder="https://" required><button type="submit">Thêm</button></form>'+
      '<div class="caption">Việc đã xong · '+tally(p)+'/'+p.tasks.length+'</div>'+
      (p.tasks.length?'<progress max="'+p.tasks.length+'" value="'+tally(p)+'"></progress>':'')+
      p.tasks.map(q=>'<div class="line row"><label><input type="checkbox" '+(q.done?'checked':'')+' data-task="'+q.id+'"><span>'+e(q.name)+'</span></label><button data-action="drop" data-id="'+q.id+'" aria-label="Bỏ việc '+e(q.name)+'">×</button></div>').join('')+
      '<form id="task-form" class="inline"><input name="name" aria-label="Việc cần làm" maxlength="150" placeholder="Việc cần làm" required><button type="submit">Thêm việc</button></form>'
    }
    box.innerHTML=title+html+'<span role="alert" id="work-error">'+(lastError?'Trình duyệt không cho lưu. Dữ liệu chỉ còn trong phiên này.':'')+'</span>';
    clock();refresh()
  }
  box.addEventListener('submit',ev=>{
    ev.preventDefault();
    const form=ev.target,raw=Object.fromEntries(new FormData(form)),name=raw.name.trim(),p=current();
    const url=validUrl(raw.url),feed=validUrl(raw.feed,true);
    if(!name||raw.url&&!url||raw.feed&&!feed){
      $('work-error').textContent='Nhập tên và kiểm tra đường dẫn. Nguồn dữ liệu phải dùng HTTPS.';return
    }
    if(form.id==='info-form'){
      const q=p||{id:uid(),links:[],tasks:[],ms:0};
      Object.assign(q,{name,url,feed});
      saved.delete(q.id);
      if(!p)library.items.push(q);
      selected=q.id;route='detail'
    }else if(form.id==='task-form')p.tasks.push({id:uid(),name,done:false});
    else p.links.push({id:uid(),name,url});
    persist();render()
  });
  box.addEventListener('change',ev=>{
    if(!ev.target.dataset.task)return;
    const t=current().tasks.find(q=>q.id===ev.target.dataset.task);
    if(t){t.done=ev.target.checked;persist();render()}
  });
  box.addEventListener('click',ev=>{
    const b=ev.target.closest('[data-action]');if(!b)return;
    const {action,id}=b.dataset,p=current();
    switch(action){
      case 'close':sys.open(null);return;
      case 'watch':sys.open(null);sys.focus(true);return;
      case 'rest':stop();persist();sys.choose('auto');clock();return;
      case 'add':selected='';route='edit';break;
      case 'edit':route='edit';break;
      case 'detail':selected=id;route='detail';break;
      case 'cancel':route=p?'detail':'home';break;
      case 'home':selected='';route='home';break;
      case 'time':{
        const running=library.active===p.id;stop();
        if(!running){library.active=p.id;library.since=Date.now();sys.life.choose('work');sys.paint()}
        persist();break
      }
      case 'remove':route='remove';break;
      case 'erase':if(library.active===p.id)stop();library.items=library.items.filter(q=>q.id!==p.id);persist();route='home';break;
      case 'unlink':p.links=p.links.filter(q=>q.id!==id);persist();break;
      case 'drop':p.tasks=p.tasks.filter(q=>q.id!==id);persist();break;
      case 'refresh':pull(p,true);return
    }
    render()
  });
  window.addEventListener('storage',ev=>{if(ev.key===key){library=data();if(route!=='edit')render()}});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){clock();refresh()}});
  if(library.active&&library.items.some(p=>p.id===library.active)){sys.life.choose('work');sys.paint()}
  setInterval(clock,1000);setInterval(refresh,60000);
  try{
    const id=localStorage.getItem('island.lastProject');
    if(library.items.some(p=>p.id===id)){selected=id;route='detail'}
  }catch{}
  window.renderOffice=render;clock();refresh()
})();
