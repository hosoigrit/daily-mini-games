import {readFileSync,writeFileSync,realpathSync,mkdirSync,renameSync,mkdtempSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {dirname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.chdir(dirname(fileURLToPath(import.meta.url)))
const ci=process.env.WORKERS_CI_BRANCH
if(ci && ci!=='release/production') throw Error('Production release branch required')
const lock=JSON.parse(readFileSync('inventory.json'))
assert.equal(Object.keys(lock).length,291)
const temp=mkdtempSync('.verified-')
for(const [path,hash] of Object.entries(lock)){
 assert(/^(index\.html|games\/00(0[1-9]|1[0-4])_[\w-]+\/[\w./-]+)$/.test(path))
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
assert.deepEqual(links.map(x=>+x[2]).sort((a,b)=>a-b),Array.from({length:14},(_,i)=>i+1))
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
console.log('Production aed713b: verified 14 game entries and 291 assets')
