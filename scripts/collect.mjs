// A dated snapshot of these five public default branches. No contribution permission needed.
// Run from the profile repository with Node 22+ and GitHub CLI.
import {execFileSync} from 'node:child_process'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const repos=['vet-mock','arnfa','athene-cli','athene-design','philosophew-v1']
const account='palmzamak2547'
const through=process.argv[2]||new Date(Date.now()-86400000).toISOString().slice(0,10)
assert(/^\d{4}-\d\d-\d\d$/.test(through))
const end=Date.parse(through+'T23:59:59Z')
assert(end<Date.now() && new Date(end).toISOString().startsWith(through))
const months=Array.from({length:9},(_,i)=>{
 const d=new Date(end)
 const t=Date.UTC(d.getUTCFullYear(),d.getUTCMonth()-8+i,1)
 const last=Math.min(end,Date.UTC(d.getUTCFullYear(),d.getUTCMonth()-7+i,1)-1000)
 return [t,last].map(v=>new Date(v).toISOString().replace('.000Z','Z'))
})
const history=months.map(([a,b],i)=>`m${i}:history(since:"${a}",until:"${b}") { totalCount }`).join(' ')
const items=repos.map((name,i)=>`p${i}:repository(owner:"${account}",name:"${name}"){
 nameWithOwner visibility isFork isArchived defaultBranchRef { name target { ... on Commit { oid ${history} } } }
 languages(first:100,orderBy:{field:SIZE,direction:DESC}){totalSize pageInfo{hasNextPage} edges{size node{name}}}
}`).join('\n')
const raw=JSON.parse(execFileSync('gh',['api','graphql','-f','query=query { '+items+' rateLimit {cost} }'],{encoding:'utf8',windowsHide:true}))
assert(!raw.errors)
const projects=repos.map((name,i)=>{
 const r=raw.data['p'+i]
 assert.equal(r.nameWithOwner,account+'/'+name)
 assert(r.visibility==='PUBLIC'&&!r.isFork&&!r.isArchived&&!r.languages.pageInfo.hasNextPage)
 const ref=r.defaultBranchRef
 const counts=months.map((_,j)=>ref.target['m'+j].totalCount)
 assert(counts.every(n=>Number.isSafeInteger(n)&&n>=0))
 const languages=r.languages.edges.map(v=>[v.node.name,v.size])
 assert.equal(languages.reduce((s,v)=>s+v[1],0),r.languages.totalSize)
 return {name,branch:ref.name,sha:ref.target.oid,counts,languages}
})
writeFileSync(new URL('../data/activity.json',import.meta.url),JSON.stringify({through,months,projects},null,2)+'\n')
console.log('GitHub query cost',raw.data.rateLimit.cost)
for(const v of projects)console.log(v.name,v.counts.join(' '),v.languages.slice(0,3))
