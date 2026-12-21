// Public data only. No visitor headers, query strings, credentials or personal tokens are forwarded.
import {draw, names} from './charts.mjs'
import bundled from '../data/activity.json' with {type:'json'}

const origin = 'https://palm-project-graphs.palmzamak2547.workers.dev'
const owner = 'palmzamak2547'
const api = 'https://api.github.com/repos/' + owner + '/'
const source = 'https://raw.githubusercontent.com/' + owner + '/' + owner + '/main/data/activity.json'
const day = t => new Date(t).toISOString().slice(0,10)
const expect = (value, message) => { if (!value) throw Error(message) }
const safeLang = list => Array.isArray(list) && list.length && list.every(([label,n]) =>
  /^[A-Za-z0-9+#._ -]{1,40}$/.test(label) && Number.isSafeInteger(n) && n>0)
const headers = {
  'Cache-Control': 'no-cache, max-age=0, must-revalidate',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; connect-src 'self'; img-src 'self' data:; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
  'Referrer-Policy': 'no-referrer'
}
const client=`// Refresh only an open, visible page. Leave the last confirmed time visible on failure.
let running=false
async function refresh() {
  if(document.hidden||running)return
  running=true
  const message=document.getElementById('notice')
  try {
    const r=await fetch('/',{cache:'no-store',signal:AbortSignal.timeout(16000)})
    if(!r.ok)throw Error('Unavailable')
    const doc=new DOMParser().parseFromString(await r.text(),'text/html')
    const info=doc.querySelector('#stamp')
    if(!info)throw Error('Incomplete')
    if(document.querySelector('#stamp').textContent!==info.textContent || document.querySelector('tbody').textContent!==doc.querySelector('tbody').textContent){
      const next=Array.from(doc.querySelectorAll('#stamp,section,tbody'))
      const old=Array.from(document.querySelectorAll('#stamp,section,tbody'))
      if(next.length!==old.length)throw Error('Version changed')
      const selected='details summary,tbody a'
      const focused=[...document.querySelectorAll(selected)].indexOf(document.activeElement)
      const expanded=[...document.querySelectorAll('details')].map(d=>d.open)
      old.forEach((el,i)=>el.replaceWith(next[i]))
      document.querySelectorAll('details').forEach((d,i)=>{d.open=expanded[i]})
      if(focused>=0)document.querySelectorAll(selected)[focused]?.focus({preventScroll:true})
    }
    message.textContent=r.headers.get('X-Chart-Status')==='current'?'Checks every minute while open.':'GitHub is unavailable. Showing the saved copy.'
  }catch{message.textContent='Could not update. The last figures are still visible.'}
  finally{running=false}
}
setInterval(refresh,60000)
document.addEventListener('visibilitychange',refresh)
`
const paths = new Set(['/','/refresh.js','/data.json','/activity.svg','/activity-mobile.svg','/languages.svg','/languages-mobile.svg'])

async function read(url) {
  const r=await fetch(url,{headers:{'User-Agent':'palm-public-project-charts',Accept:'*/*'},redirect:'manual',signal:AbortSignal.timeout(5500)})
  if(!r.ok) {
    await r.body?.cancel()
    throw Error('Source '+r.status+' '+new URL(url).hostname)
  }
  return r
}

// GitHub's public Atom feed identifies the tip. Only read the header and the first entry.
async function tip(name,branch) {
  const r=await read('https://github.com/'+owner+'/'+name+'/commits/'+branch+'.atom')
  const reader=r.body.getReader(),decode=new TextDecoder()
  try {
    let text=''
    while(text.length<65536) {
      const {done,value}=await reader.read()
      if(done) break
      text+=decode.decode(value,{stream:true})
      const match=text.match(/<id>[^<]*Commit.([a-f0-9]{40})<\/id>/)
      if(match)return match[1]
    }
    throw Error('Missing public branch tip')
  }finally{await reader.cancel()}
}

async function month(name,sha,start,end) {
  const r=await read(api+name+'/commits?sha='+sha+'&since='+start+'&until='+end+'&per_page=1')
  const link=r.headers.get('link')||''
  const last=link.match(/<[^>]+[?&]page=(\d+)>;\s*rel="last"/)
  if(last){await r.body?.cancel();return Number(last[1])}
  const one=await r.json()
  expect(!link.includes('rel="next"')&&Array.isArray(one)&&one.length<=1,'Incomplete history')
  return one.length
}

async function languages(name) {
  const lang=await (await read(api+name+'/languages')).json()
  const list=Object.entries(lang).sort((a,b)=>b[1]-a[1])
  expect(safeLang(list),'Invalid language data')
  return list
}

function validate(data) {
  expect(data?.projects?.length===names.size && data.months?.length===9,'Incomplete snapshot')
  expect(Number.isFinite(Date.parse(data.through)) && day(data.through)===data.through,'Invalid cutoff')
  for(const [i,p] of data.projects.entries()) {
    const key=bundled.projects[i]
    expect(p.name===key.name && p.branch===key.branch && /^[a-f0-9]{40}$/.test(p.sha),'Unexpected project')
    expect(p.counts.length===9 && p.counts.every(n=>Number.isSafeInteger(n)&&n>=0) && safeLang(p.languages),'Invalid project totals')
  }
  return data
}

export async function current(base,time,memo) {
  const date=new Date(time)
  const months=Array.from({length:9},(_,i)=>{
    const first=Date.UTC(date.getUTCFullYear(),date.getUTCMonth()-8+i,1)
    const next=Date.UTC(date.getUTCFullYear(),date.getUTCMonth()-7+i,1)
    return [first,Math.min(next-1000,time)].map(t=>new Date(t).toISOString().slice(0,19)+'Z')
  })
  const projects=await Promise.all(base.projects.map(async p=>{
    let sha
    try{sha=await tip(p.name,p.branch)}
    catch{
      const fresh=await (await read(api+p.name+'/commits?per_page=1')).json()
      sha=fresh[0]?.sha
      expect(/^[a-f0-9]{40}$/.test(sha),'Unexpected head')
    }
    const id=p.name+'/'+sha+'/'+day(time)+'/'+base.through
    return memo(id,86400,async()=>{
      const counts=[]
      for(const [start,end] of months) {
        const i=base.months.findIndex(([a,b])=>a===start&&b===end)
        if(i>=0){counts.push(p.counts[i]);continue}
        expect(counts.length>=7,'Monthly archive is out of date')
        counts.push(await month(p.name,sha,start,end))
      }
      const list=p.sha===sha?p.languages:await languages(p.name)
      return {name:p.name,branch:p.branch,sha,counts,languages:list}
    })
  }))
  return validate({through:day(time),months,projects,checkedAt:date.toISOString(),status:'current'})
}

function view(data,graphs,label) {
  const columns=data.projects.map(p=>'<th scope="col">'+names.get(p.name)+'</th>').join('')
  const body=graphs.labels.map((v,i)=>'<tr><th scope="row">'+data.months[i][0].slice(0,7)+'</th>'+data.projects.map(p=>'<td>'+p.counts[i]+'</td>').join('')+'<td>'+graphs.counts[i]+'</td></tr>').join('')
  const cards=graphs.labels.map((v,i)=>'<details><summary>'+data.months[i][0].slice(0,7)+'<b>'+graphs.counts[i]+' commits</b></summary>'+data.projects.map(p=>'<p>'+names.get(p.name)+'<b>'+p.counts[i]+'</b></p>').join('')+'</details>').join('')
  const refs=data.projects.map((p,i)=>'<tr><th scope="row"><a href="https://github.com/'+owner+'/'+p.name+'/tree/'+p.sha+'">'+names.get(p.name)+'</a></th><td>'+graphs.rows[i].lang+'</td><td>'+graphs.rows[i].percent+'</td><td><code>'+p.sha.slice(0,8)+'</code></td></tr>').join('')
  return `<!doctype html><html lang="en"><meta charset="utf-8"><link rel="icon" href="data:,"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Palm’s public projects</title>
<style>
*{box-sizing:border-box}body{margin:0 auto;padding:24px 5% 72px;max-width:980px;background:#fff;color:#1f2933;font:17px/1.5 system-ui,sans-serif}nav{display:flex;gap:12px;justify-content:space-between;flex-wrap:wrap}a{color:#006859;font-weight:600}h1{font-size:clamp(28px,5vw,40px);line-height:1.05;letter-spacing:-.03em;margin:42px 0 10px}small{display:block;font-weight:630;color:#53616d}div{overflow:auto}svg{display:block;width:100%;height:auto;margin:24px 0}table{width:100%;border-collapse:collapse;white-space:nowrap}td,th{text-align:right;padding:9px 10px;border-bottom:1px solid #d7ccbb;font-variant-numeric:tabular-nums}th:first-child{text-align:left;position:sticky;left:0;background:#fff}h2{margin:30px 0 10px;line-height:1.15}.n{display:none}details{border-top:1px solid #d7ccbb}summary{padding:12px 2px;cursor:pointer;font-weight:600}details b{float:right;color:#116b65}details p{padding:0 2px 0 22px}details[open]{background:#f7f9fb}details[open] p:last-child{padding-bottom:12px}@media(max-width:600px){.n{display:block}.w{display:none}body{font-size:15px}td,th{padding:10px 3px;font-size:clamp(12px,3.45vw,15px);white-space:normal}#languages th:last-child,#languages td:last-child{display:none}}
@media(prefers-color-scheme:dark){body,th:first-child{background:#0d1117;color:#e6edf3}a,details b{color:#75c8b0}small{color:#abbac7}td,th,details{border-color:#36414a}details[open]{background:#161e26}}</style><nav><a href="https://github.com/${owner}">Anuthin Danoi</a><a href="#numbers">See the numbers</a><a href="/">Check again</a></nav><h1>Public project activity</h1><small id="stamp">${label}</small><small id="notice" role="status">${data.status==='current'?'Checks every minute while open.':'GitHub is unavailable. Showing the saved copy.'}</small><script defer src="/refresh.js"></script>
<p>Monthly commits on the default branches include every author and merge. The current month is still open.</p>
<section class="w">${graphs.activity}</section><section class="n">${graphs.narrowActivity}</section>
<h2 id="numbers">Monthly counts</h2><section class="n"><p>Open a month to see each project.</p>${cards}</section><div class="w" tabindex="0" role="region" aria-label="Commits by month"><table><thead><tr><th>UTC</th>${columns}<th>Total</th></tr></thead><tbody>${body}</tbody></table></div>
<h2>Most common languages</h2><p>GitHub measures each language by the bytes of code it detects. Open a project to inspect its branch at the recorded commit.</p>
<div id="languages" tabindex="0" role="region" aria-label="Language and branch"><table><thead><tr><th>Project</th><th>Language</th><th>Share</th><th>Commit</th></tr></thead><tbody>${refs}</tbody></table></div>
<p><a href="/data.json">Download JSON</a> / <a href="https://github.com/${owner}/${owner}/tree/main/scripts">How this works</a></p></html>`
}

export default {
  async fetch(request,env,ctx) {
    const path=new URL(request.url).pathname
    if(!paths.has(path))return new Response('Not found',{status:404})
    if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}})
    if(path==='/refresh.js') return new Response(request.method==='HEAD'?null:client,{headers:{...headers,'Content-Type':'text/javascript; charset=utf-8'}})
    const memo=async (id,seconds,compute)=>{
      const key=origin+'/_public/v1/'+id
      const cache=globalThis.caches?.default
      const hit=await cache?.match(key)
      if(hit)return hit.json()
      const value=await compute()
      if(cache)ctx.waitUntil(cache.put(key,Response.json(value,{headers:{'Cache-Control':'public, max-age='+seconds}})).catch(()=>{}))
      return value
    }
    let base=bundled,data
    try {
      base=await memo('archive',900,async()=>validate(await (await read(source)).json()))
    }catch{ /* An embedded snapshot keeps the endpoint usable during an upstream outage. */ }
    try {
      data=await memo('summary',30,()=>current(base,Date.now(),memo))
    } catch(e) {
      console.warn({event:'snapshot',reason:String(e.message).slice(0,70)})
      const reason=/^(?:Source \d{3} [a-z.]+|Incomplete history|Invalid project totals|Missing public branch tip|Monthly archive is out of date|Invalid language data)$/.test(e.message)?e.message:'No current figures'
      data={...base,status:'snapshot',checkedAt:null,reason}
    }
    const label=data.status==='current'?'Checked '+data.checkedAt.slice(0,16).replace('T',' ')+' UTC':'Saved through '+data.through+' UTC'
    const send=(body,type)=>new Response(request.method==='HEAD'?null:body,{headers:{...headers,'Content-Type':type+'; charset=utf-8','X-Chart-Status':data.status}})
    if(path==='/data.json')return send(JSON.stringify(data),'application/json')
    const graphs=draw(data)
    if(path==='/')return send(view(data,graphs,label),'text/html')
    const small=path.endsWith('-mobile.svg')
    const graph=path.startsWith('/activity')?(small?graphs.narrowActivity:graphs.activity):(small?graphs.narrowLanguages:graphs.chart)
    return send(graph,'image/svg+xml')
  }
}
