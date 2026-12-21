import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import worker, { current } from './live.mjs'

const base=JSON.parse(readFileSync(new URL('../data/activity.json',import.meta.url)))
const fresh=new Date(base.through+'T00:00:00Z').getTime()+86400000
const noop=(k,t,fn)=>fn()
const mock=(t,fn)=>t.mock.method(globalThis,'fetch',fn)
const tip='a'.repeat(40)
const entry=sha=>new Response('<feed><entry><id>tag:github.com,2008:Commit/'+sha+'</id></entry></feed>')
const history=n=>n>1?new Response(null,{headers:{link:'<https://api.github.com/x?per_page=1&page='+n+'>; rel="last"'}}):Response.json(n===1?[{}]:[])

test('read the public tips, resolve multi-page counts and include a new commit',async t=>{
  let changed=false
  mock(t,async (url,opts)=>{
    assert.equal(opts.redirect,'manual')
    assert(!opts.headers.Authorization)
    const i=base.projects.findIndex(p=>url.includes('/'+p.name+'/'))
    assert(i>=0)
    if(url.endsWith('.atom'))return entry(i===0&&changed?tip:base.projects[i].sha)
    if(url.endsWith('/languages'))return Response.json({TypeScript:88,CSS:12})
    assert(url.includes('per_page=1'))
    return history([changed?104:103,1,0,7,4][i])
  })
  const old=await current(base,fresh,noop)
  changed=true
  const next=await current(base,fresh+5000,noop)
  assert.deepEqual(old.projects.map(p=>p.counts.at(-1)),[103,1,0,7,4])
  assert.equal(next.projects[0].sha,tip)
  assert.equal(next.projects[0].counts.at(-1),104)
  assert.deepEqual(next.projects[0].languages[0],['TypeScript',88])
  assert.equal(next.months.length,9)
  assert.equal(next.through,new Date(fresh).toISOString().slice(0,10))
})

test('a source failure shows the archive date, never a fake live time',async t=>{
  mock(t,async()=>new Response(null,{status:503}))
  const get=path=>worker.fetch(new Request('https://example.com'+path),{},{})
  for(const path of ['activity.svg','activity-mobile.svg','languages.svg','languages-mobile.svg']){
    const res=await get('/'+path)
    const svg=await res.text()
    assert.equal(res.headers.get('X-Chart-Status'),'snapshot')
    assert.match(res.headers.get('Cache-Control'),/no-cache/)
    assert(svg.includes('Saved through '+base.through))
    assert(!svg.includes('Checked '))
    assert(!/<script|foreignObject|onload=/i.test(svg))
  }
  assert.equal((await (await get('/data.json')).json()).checkedAt,null)
})

test('reject unknown endpoints and never take an upstream URL from a visitor',async t=>{
  const read=mock(t,async()=>{throw Error('unexpected upstream')})
  assert.equal((await worker.fetch(new Request('https://example.com/proxy?host=evil'))).status,404)
  assert.equal((await worker.fetch(new Request('https://example.com/',{method:'POST'}))).status,405)
  assert.equal(read.mock.callCount(),0)
})

test('do not show partial history as the full count',async t=>{
  mock(t,async url=>url.endsWith('.atom')?entry(tip):Response.json([{}],{headers:{link:'<https://example.com?page=2>; rel="next"'}}))
  await assert.rejects(current(base,fresh,noop),/Incomplete history/)
})
