// Run from the thu-thuyen branch with Node 20+. The checklist is a reviewed
// ceiling. A failed suite demotes affected rows, a pass cannot certify visuals.
import {readFileSync,writeFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
const data=JSON.parse(readFileSync('audit-v3.json','utf8'))
const names=['check','garden','shore','boat','motion','helm','music','live']
const suites={}
for(const key of names){
  const path=(key==='check'?key:'test-'+key)+'.mjs'
  const run=spawnSync(process.execPath,[path],{encoding:'utf8',timeout:120000})
  suites[key]=run.status===0
  if(!suites[key])console.error(path,(run.error?.message||run.stderr||'').slice(-1000))
}
const labels={pass:'Đạt kiểm thử',partial:'Còn thiếu',verify:'Cần xác minh',fail:'Lỗi kiểm thử'}
const items=data.items.map(([id,name,request,review,keys,note])=>{
  assert(keys.length&&keys.every(k=>Object.hasOwn(suites,k))&&labels[review])
  const failed=keys.filter(k=>!suites[k])
  const status=failed.length?'fail':review
  return {id,name,request,status,keys,note:failed.length?'Chưa đạt bộ kiểm tra '+failed.join(', ')+'. Cần chạy lại.':note}
})
assert.equal(new Set(items.map(i=>i.id)).size,45)
assert.equal(items.filter(i=>i.id.startsWith('T')).length,12)
const count=key=>items.filter(i=>i.status===key).length
const summary=Object.fromEntries(Object.keys(labels).map(key=>[key,count(key)]))
const result={version:data.version,reviewDate:data.date,suites,summary,items}
const n=Object.values(suites).filter(Boolean).length
if(n!==names.length)process.exitCode=1
if(process.argv.includes('--json'))console.log(JSON.stringify(result,null,2))
else{
 console.log(n+'/'+names.length+' bộ kiểm tra',summary)
 for(const i of items)console.log(i.id,labels[i.status],i.note)
}
if(process.argv.includes('--html')){
 const safe=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const ms=(key,i)=>data[key][i].ms[2].p95.toLocaleString('vi-VN',{maximumFractionDigits:1})
 const html=`<!doctype html>
<html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Độ mượt và 45 mục V3 · Phù Sinh Nhất Ngung</title>
<style>
*{box-sizing:border-box}body{margin:0;color:#173831;background:#f6f6ef;font:16px/1.55 system-ui,sans-serif}
main,header>div{max-width:980px;margin:auto;padding:24px}header{background:linear-gradient(100deg,#0c3432 8%,#123934db 50%,#17322e61),url(views/lake-2-0.webp) center 44%/cover;color:#fffef1}
h1,h2{font-family:Georgia,serif;line-height:1.15;font-weight:500}h1{font-size:clamp(2.2rem,6vw,4rem);margin:.4em 0}h2{font-size:1.9rem;margin:.65em 0}
header p{max-width:630px}header small{letter-spacing:.1em}header a,button{border:none;background:#fff6de;color:#153f30;font:inherit;font-weight:650;border-radius:24px;padding:9px 15px;display:inline-block;text-decoration:none;cursor:pointer}
nav{display:flex;gap:7px;flex-wrap:wrap;margin:1em 0}button{background:#e1eae0;font-size:.92rem}button[aria-pressed=true]{color:white;background:#174941}a{color:#15615c}
table{width:100%;border-collapse:collapse;text-align:right;font-variant-numeric:tabular-nums}td,th{border-bottom:1px solid #cddad1;padding:9px 6px}td:first-child,th:first-child{text-align:left}
small,.sub{font-size:.87rem}main small,.sub{color:#47665b}details{border-top:1px solid #ccd8ce;padding:15px 0}summary{cursor:pointer;font-weight:600}summary span{border-radius:8px;padding:4px 8px;margin-right:10px;display:inline-block;font-size:.84rem}details p{margin:.55em 0}
.pass{background:#cce8d6}.partial{background:#f6dfad}.verify{background:#dce6ee}.fail{background:#fac6b8}
input{font:inherit;padding:10px;border:1px solid #b9cac2;border-radius:10px;width:100%;background:#fffcf3}footer{border-top:1px solid #acc1ba;margin:1.5em 0;padding-top:1em}
@media(max-width:550px){main,header>div{padding:18px}table{font-size:14px}summary span{display:table;margin:0 0 7px}button{font-size:.83rem;padding:7px 11px}}
</style>
<header><div><small>PHÙ SINH NHẤT NGUNG · ${data.version} · ${data.date}</small>
<h1>Thử một vòng hồ</h1>
<p>Chọn <b>Đo cả hai</b> để tự dạo liên tiếp rồi xoay đảo. Sau khoảng hai phút trang này sẽ hiện kết quả. Giữ tab ở phía trước. Mỗi lần ẩn tab sẽ bắt đầu lại lượt đang đo. Số đo chỉ lưu trong tab này.</p>
<p>Chọn một bài đo và giữ tab ở phía trước trong 60 giây. Bấm vào số đo để chạy lại. Khi thuyền cập bến, bộ đo tiếp tục tính cả cảnh trên bờ.</p>
<nav><a href="./?tour=1&amp;quality=fast&amp;check=1&amp;run=boat">Đo cả hai · 2 phút</a><a href="./?tour=1&amp;check=1&amp;quality=fast">Thử thuyền ưu tiên tốc độ</a><a href="./?spin=1&amp;check=1">Thử xoay đảo</a><a href="./?tour=1&amp;check=1">Thử thuyền tự điều chỉnh</a></nav>
</div></header>
<main>
<section id="device" hidden><h2>Kết quả trên thiết bị này</h2><div id="readings"></div><small>Khoảng chờ từ 500 ms có thể đến từ việc trình duyệt ngắt lịch vẽ, tải tài nguyên hoặc máy bận. Thời gian vẽ là phần mã dựng cảnh Canvas, chưa tính toàn bộ quá trình hiển thị.</small></section>
<h2>Khung nào còn chậm?</h2>
<p>P95 là mốc mà 95% khung hình hoàn thành trong thời gian đó hoặc nhanh hơn. Mục tiêu trên trình duyệt là tối đa 40 ms với Canvas và 20 ms với WebGL 2.</p>
<table><caption>Thời gian dựng khung P95 trong mô phỏng Canvas, tính bằng ms</caption><thead><tr><th>Thao tác</th><th>Bản cũ</th><th>Bản mới</th><th>Ưu tiên tốc độ</th></tr></thead>
<tbody>${['Xoay đảo','Theo thuyền','Góc rộng'].map((name,i)=>'<tr><td>'+name+'</td><td>'+ms('before',i)+'</td><td>'+ms('after',i)+'</td><td>'+ms('fast',i)+'</td></tr>').join('')}</tbody></table>
<p class="sub">Cùng 1280 × 720, mỗi cảnh chạy 12 khung làm nóng rồi đo 72 khung bằng Node và Canvas. Ảnh đã tải sẵn. Cột ưu tiên tốc độ dùng mức chi tiết 68%. Đây là số đo bộ vẽ lake5 trước khi bổ sung bài đo tự động lake6. Trình duyệt còn phụ thuộc mạng, GPU và lịch vẽ của máy.</p>
<h2>Đối chiếu 45 mục V3</h2>
<p><b>${n}/${names.length} bộ kiểm thử chạy thành công.</b> Chọn một dòng để xem yêu cầu gốc và phần đã thử. 33 việc chính và 12 ý tưởng thử nghiệm được tính riêng từng dòng. Kiểm thử mô phỏng chỉ xác nhận hành vi được nêu. Các mục cần xem hình, nghe âm thanh hoặc dùng máy thật vẫn để mở.</p>
<input id="query" type="search" aria-label="Tìm yêu cầu" placeholder="Tìm thuyền, góc nhìn, mưa, đồng hồ…">
<nav id="filters"><button value="all" aria-pressed="true">Tất cả 45</button>${Object.keys(labels).map(k=>'<button value="'+k+'" aria-pressed="false">'+labels[k]+' '+count(k)+'</button>').join('')}</nav>
<p id="total" aria-live="polite"></p>
${items.map(i=>`<details data-status="${i.status}"><summary><span class="${i.status}">${labels[i.status]}</span>${i.id} · ${safe(i.name)}</summary><p>${safe(i.note)}</p><p class="sub">${safe(i.request)}</p><small>Bộ kiểm thử liên quan · ${i.keys.join(' / ')}</small></details>`).join('\n')}
<footer><a href="ke-hoach-v3.html">Kế hoạch V3</a> · <a href="https://github.com/ducdg88/phu-sinh-nhat-ngung/tree/thu-thuyen">Mã nguồn và cách chạy lại</a> · <a href="./?office=1">Mở văn phòng</a> · <a href="./?guide=1">Hướng dẫn nhanh</a></footer>
</main><script>
try{
 const records=JSON.parse(sessionStorage.getItem('lake.measure.lake6')||'{}');
 for(const [id,label] of [['boat','Dạo hồ'],['spin','Xoay đảo']]){
  const r=records[id];
  if(!r)continue;
  const box=document.createElement('p');
  box.className=r.skipped?'verify':r.tail<=r.goal?'pass':'partial';
  box.style.cssText='padding:15px;border-radius:12px';
  box.textContent=label+' · '+(r.skipped?'Bỏ qua do thiết bị đang bật giảm chuyển động':
    (r.tail<=r.goal?'Đạt nhịp':'Chưa đạt')+' · '+r.renderer+' · '+r.fps+' FPS · P95 '+r.tail+' ms · '+
    r.late+'/'+r.frames+' khung quá 50 ms · '+r.stalls+' lần chờ từ 500 ms · Trung vị '+r.median+' ms'+
    (r.render===null?'':' · Vẽ '+r.render+' ms')+' · Độ phân giải '+r.scale+'% · '+new Date(r.at).toLocaleString('vi-VN'));
  document.getElementById('readings').append(box);
  document.getElementById('device').hidden=false
 }
}catch{}
const rows=Array.from(document.querySelectorAll('details')),q=document.querySelector('input'),buttons=document.querySelectorAll('button');
let filter='all';
function update(){
 let shown=0;
 for(const row of rows){
  row.hidden=!(filter==='all'||row.dataset.status===filter)||!row.textContent.toLowerCase().includes(q.value.toLowerCase().trim());
  if(!row.hidden)shown++
 }
 for(const b of buttons)b.setAttribute('aria-pressed',String(filter===b.value));
 document.querySelector('#total').textContent=shown+' mục phù hợp';
}
q.oninput=update;for(const b of buttons)b.onclick=()=>{filter=b.value;update()};update()
</script></html>`
 writeFileSync('dist/kiem-tra.html',html)
}
