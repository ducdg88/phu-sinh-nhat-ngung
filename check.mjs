import {originalArchive} from './restore-offline.mjs'
import {existsSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {readFileSync as read} from 'node:fs'
import {Script} from 'node:vm'
import {strict as assert} from 'node:assert'
const dir='./dist/'
const src=read(dir+'garden.js')
assert.equal(createHash('sha256').update(src).digest('hex'),'56b3ef5b8e1cacd7dc08005dbb60ea8ae8198ddc15320af4cdf60426a233aabb')
const html=read(dir+'index.html','utf8')
assert(html.includes('https://x.com/op7418')&&html.includes('aria-label="一座可以游赏的湖心庭园"'))
for(const code of [src.toString(),read(dir+'panorama.js','utf8'),html.split('<script>')[1].split('</script>')[0]]){
  new Script(code)
  assert(!/\/cdn-cgi\/|__CF\$|fetch\(|XMLHttpRequest|sendBeacon\(|WebSocket\(/.test(code))
}
for(const aspect of ['lake','near']){
 const frames=aspect==='lake'?48:3
 const seen=new Set()
 for(let s=0;s<4;s++)for(let angle=0;angle<frames;angle++){
   const data=read(dir+'views/'+aspect+'-'+s+'-'+angle+'.webp')
   assert.equal(data.toString('ascii',8,12),'WEBP')
   assert.equal(data.readUInt32LE(4)+8,data.length)
   seen.add(createHash('sha256').update(data).digest('hex'))
 }
 assert.equal(seen.size,4*frames)
}
assert((existsSync(dir+'Guizang-Isle.zip') ? read(dir+'Guizang-Isle.zip') : originalArchive()).length>100000)
console.log('Verified garden.js SHA-256, markup, JS, and all 204 WebP views')
for(const layer of ['water','bank'])for(let i=0;i<4;i++){
  assert.equal(read(dir+'views/'+layer+'-'+i+'.webp').toString('ascii',8,12),'WEBP')
}
assert(read(dir+'Dao-mot-vong.html','utf8').includes('index.html?view=thu&amp;tour=1'))
for(const [,name] of html.matchAll(/<script src="([^"]+)"/g))new Script(read(dir+name.split('?')[0],'utf8'))
console.log('Water and bank backgrounds, tour link and script entry points verified')
