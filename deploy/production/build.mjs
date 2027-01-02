import {readFileSync,writeFileSync,realpathSync,mkdirSync,renameSync,mkdtempSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.chdir(dirname(fileURLToPath(import.meta.url)))
const ci=process.env.WORKERS_CI_BRANCH
if(ci && ci!=='release/production') throw Error('Production release branch required')
const lock=JSON.parse(readFileSync('inventory.json'))
assert.equal(Object.keys(lock).length,478)
const temp=mkdtempSync('.verified-')
const additional=new Set(["ads.txt", "about/index.html", "contact/index.html", "faq/index.html", "guide/0001_target-tap/index.html", "guide/0002_light-panels/index.html", "guide/0003_30sec-survival/index.html", "guide/0004_wobbly-tower/index.html", "guide/0005_hitofude-delivery/index.html", "guide/0006_traffic-panic/index.html", "guide/0007_weather-bakery/index.html", "guide/0008_three-minute-detective/index.html", "guide/0009_three-move-hero/index.html", "guide/0010_karakuri-workshop/index.html", "guide/0011_rhythm-factory/index.html", "guide/0012_time-clone/index.html", "guide/0013_gravity-shift/index.html", "guide/0014_mochi-rocket/index.html", "guide/0015_mint-lock/index.html", "guide/0016_ghost-mart/index.html", "guide/0017_dice-core/index.html", "guide/0018_last-wall/index.html", "news/index.html", "privacy/index.html", "sitemap.xml", "terms/index.html"])
for(const path of additional) assert(Object.hasOwn(lock,path))
for(const [path,hash] of Object.entries(lock)){
 assert(additional.has(path)||/^(index\.html|games\/00(0[1-9]|1[0-8])_[\w-]+\/[\w./-]+)$/.test(path))
 assert(!path.split('/').some(k=>k.startsWith('.')||['tests','fixtures','docs','deploy'].includes(k)))
 const src=resolve('../../docs',path)
 assert.equal(realpathSync(src),src)
 const data=readFileSync(src)
 assert.equal(createHash('sha256').update(data).digest('hex'),hash,path)
 const dst=resolve(temp,path)
 mkdirSync(dirname(dst),{recursive:true})
 writeFileSync(dst,data,{flag:'wx'})
}
const home=readFileSync(temp+'/index.html','utf8')
const links=[...home.matchAll(/class="card" href="\.\/(games\/(\d{4})_[\w-]+\/)"/g)]
assert.deepEqual(links.map(x=>+x[2]).sort((a,b)=>a-b),Array.from({length:18},(_,i)=>i+1))
for(const [,dir] of links){
 assert(lock[dir+'index.html'])
 const html=readFileSync(temp+'/'+dir+'index.html','utf8')
 for(const [,ref] of html.matchAll(/(?:src|href)="([^"#?]+)"/g)){
  if(ref.startsWith('data:')) continue
  const dest=new URL(ref,'https://example.org/'+dir)
  assert(dest.origin==='https://example.org' && lock[dest.pathname.slice(1)],dir+ref)
 }
}
assert(!home.includes('開発候補'))
assert(!readFileSync(temp+'/games/0013_gravity-shift/index.html','utf8').includes('開発候補'))
renameSync(temp,'dist')
console.log('Verified 18 game entries and 478 assets')

