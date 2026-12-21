// GitHub and the public data page use the same scales, numbers and accessible names.
export const names = new Map([
  ['vet-mock', 'VetMock'], ['arnfa', 'Arnfa'], ['athene-cli', 'Athene CLI'],
  ['athene-design', 'Athene Design'], ['philosophew-v1', 'Philosophew']
])

const sum = xs => xs.reduce((a, b) => a + b, 0)
const format = n => n.toLocaleString('en-US')
const month = iso => new Date(iso).toLocaleDateString('en-US', {month:'short',timeZone:'UTC'})
const day = iso => new Date(iso).toLocaleDateString('en-GB', {day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
const label = (x,y,size,value,anchor='start',kind='ink',weight=500) =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" text-anchor="${anchor}" class="${kind}">${value}</text>`

function figure(w,h,title,desc,content) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${title}">
<title>${title}</title>
<desc>${desc}</desc>
<style>
.paper{fill:#fff}.ink{fill:#1f2933}.muted{fill:#53616d}.bar{fill:#217368}.partial{fill:#a95821}.rule{fill:#cdd6dc}.track{fill:#e6ebef}
@media(prefers-color-scheme:dark){
.paper{fill:#0d1117}.ink{fill:#e6edf3}.muted{fill:#abbac7}.bar{fill:#75c8b0}.partial{fill:#f4b274}.rule{fill:#465563}.track{fill:#303b44}
}
</style>
<rect width="100%" height="100%" class="paper"/>
<g font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Arial,sans-serif" style="font-variant-numeric:tabular-nums">
${content.join('\n')}
</g></svg>\n`
}

export function draw(data) {
  const {projects,months,through,checkedAt} = data
  const labels = months.map(([start]) => month(start))
  const counts = labels.map((_,i) => sum(projects.map(p=>p.counts[i])))
  const total = format(sum(counts))
  const max = Math.max(1,...counts)
  const period = day(months[0][0])+' to '+day(through)
  const current = checkedAt && data.status==='current'
  const time = current ? 'Checked '+checkedAt.slice(0,16).replace('T',' ')+' UTC' : 'Saved through '+through+' UTC'
  const lastDay = new Date(Date.parse(through)+86400000).getUTCDate()===1
  const partial = current || !lastDay
  const summary = labels.map((v,i)=>v+' '+counts[i]).join(', ')
  const rows = projects.map(({name,languages})=>{
    const [lang,size]=languages[0]
    const ratio=size/sum(languages.map(([,n])=>n))
    return {name:names.get(name), lang, ratio, percent:(100*ratio).toFixed(1)+'%'}
  })
  function commits(small){
    const w=900, h=small?442:302, floor=h-(small?70:44)
    const range=small?185:142
    const title=total+' commits'
    const out=[
      label(1,small?48:35,small?52:36,title,'start','ink',660),
      label(898,small?46:32,small?33:23,small?'5 projects':'5 public projects','end','muted'),
      label(1,small?102:72,small?34:22,time,'start','muted'),
      label(898,small?102:72,small?32:22,partial?labels.at(-1)+' to date':'Full months','end',partial?'partial':'muted',600)
    ]
    counts.forEach((n,i)=>{
      const x=50+i*100, height=+(range*n/max).toFixed(2)
      const tint=partial && i===counts.length-1?'partial':'bar'
      const width=small?66:57
      out.push(label(x,floor-height-13,small?(n>=1000?29:39):24,format(n),'middle','ink',600))
      if(n>0)out.push(`<rect x="${x-width/2}" y="${floor-height}" width="${width}" height="${height}" rx="2" class="${tint}"/>`)
      out.push(label(x,h-7,small?39:24,labels[i],'middle','muted'))
    })
    out.push(`<rect y="${floor}" width="900" height="1.5" class="rule"/>`)
    return figure(w,h,title,period+'. '+summary+'. '+time+'.',out)
  }
  function languages(small) {
    const out=[]
    rows.forEach(({name,lang,ratio,percent},i)=>{
      const y=(small?45:27)+i*(small?127:54)
      const x=small?1:502,w=small?690:260,top=small?y+30:y-16
      out.push(label(1,y,small?42:26,name,'start','ink',600))
      out.push(label(small?898:247,y,small?39:25,lang,small?'end':'start','muted'))
      out.push(`<rect x="${x}" y="${top}" width="${w}" height="${small?20:13}" rx="2" class="track"/>`)
      out.push(`<rect x="${x}" y="${top}" width="${(w*ratio).toFixed(2)}" height="${small?20:13}" rx="2" class="bar"/>`)
      out.push(label(898,small?y+55:y,small?42:26,percent,'end','ink',600))
    })
    const h=small?700:304
    out.push(label(1,h-6,small?36:21,time,'start','muted'))
    return figure(900,h,'Top language in each project by bytes',rows.map(r=>[r.name,r.lang,r.percent].join(' ')).join(', ')+'. '+time+'.',out)
  }
  return {activity:commits(false),narrowActivity:commits(true),chart:languages(false),narrowLanguages:languages(true),rows,counts,labels,total,summary,period}
}
