// Redraw from the checked-in public snapshot. No network access or package installation.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const local = file => new URL('../' + file, import.meta.url)
const data = JSON.parse(readFileSync(local('data/activity.json'), 'utf8'))
const names = new Map([
  ['vet-mock', 'VetMock'], ['arnfa', 'Arnfa'], ['athene-cli', 'Athene CLI'],
  ['athene-design', 'Athene Design'], ['philosophew-v1', 'Philosophew']
])
const { projects, months, through } = data
assert.deepEqual(projects.map(p => p.name), [...names.keys()])
assert.equal(months.length, 9)
assert.equal(months.at(-1)[1].slice(0, 10), through)
for (const { counts, languages, sha } of projects) {
  assert.match(sha, /^[a-f\d]{40}$/)
  assert.equal(counts.length, months.length)
  assert(counts.every(n => Number.isSafeInteger(n) && n >= 0))
  assert(languages.length && languages.every(([lang, n]) =>
    /^[a-zA-Z0-9+#._ -]+$/.test(lang) && Number.isSafeInteger(n) && n > 0))
}
const sum = xs => xs.reduce((a, b) => a + b, 0)
const pretty = n => n.toLocaleString('en-US')
const date = d => new Date(d).toLocaleDateString('en-GB', {month:'short', year:'numeric', day:'numeric', timeZone:'UTC'})
const labels = months.map(([a]) => new Date(a).toLocaleDateString('en-GB', {month:'short', timeZone:'UTC'}).slice(0,3))
const counts = labels.map((_, i) => sum(projects.map(p => p.counts[i])))
const total = pretty(sum(counts))
const high = Math.max(...counts)
const period = date(months[0][0]) + ' to ' + date(through)
const wrap = (h, title, desc, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="${h}" viewBox="0 0 900 ${h}" role="img" aria-labelledby="title desc">
<title id="title">${title}</title><desc id="desc">${desc}</desc>
<defs><clipPath id="paper"><rect width="900" height="${h}" rx="28"/></clipPath></defs>
<g clip-path="url(#paper)" font-family="Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Arial, sans-serif">
${body}
</g></svg>\n`

// Running Golden, facing left. Local coordinates span roughly 260 by 145.
const retriever = `
<g stroke="#182f37" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">
  <path fill="#ffb343" d="M173 61C198 52 210 30 225 10 222 21 222 21 223 22 237 8 248 6 253 7 251 13 249 15 245 20 258 15 263 17 267 20 244 27 245 57 218 67L226 70C210 79 189 78 176 74Z"/>
  <path fill="#ffe7a2" stroke="none" d="M205 56C233 42 234 17 260 20 241 28 241 59 214 64L221 69 200 66Z"/>
  <path fill="#c76c26" d="M105 91C90 104 74 114 66 136 37 143 49 119 61 119L77 92ZM168 92L175 115Q178 123 167 124L146 131C135 132 136 114 149 113L154 112 143 92Z"/>
  <path fill="#ffc34f" d="M62 68C78 51 95 49 126 53 160 57 172 43 191 58 210 75 201 89 203 94L234 106C257 102 256 121 238 122L197 119 185 116 166 98C154 103 145 99 133 101 111 105 103 120 82 114L49 103 24 103C17 117 2 111 6 97 13 78 39 88 59 85Z"/>
  <path fill="#ffecaf" stroke="none" d="M13 96C18 93 31 91 44 95 60 98 68 99 75 93L86 70 150 94C113 94 111 119 80 111L48 101 21 101C17 113 4 110 9 98L12 103Z"/>
  <path d="M155 85Q154 97 169 100M237 116Q244 114 244 119M16 105Q15 99 19 98" fill="none" stroke-width="3"/>
  <path fill="#ff715d" d="M87 51C95 34 118 45 136 27L131 40 148 39C136 54 109 60 94 59L130 66 119 70 125 79 87 64Z"/>
  <path fill="#ffcf66" d="M62 14C78 11 92 18 97 36L102 55 94 52C93 73 80 82 62 81L47 90 49 82C26 87 11 74 11 51L28 48C29 31 39 22 50 19L44 13 57 14 57 8Z"/>
  <path fill="#fff1be" stroke="none" d="M18 63C24 65 28 49 44 53 68 57 73 68 88 57 87 73 70 78 60 78L51 84 53 78C35 82 20 76 18 63Z"/>
  <path fill="#e99031" d="M76 27C85 17 96 21 107 28 121 36 137 26 141 36 144 47 135 59 116 61 105 63 90 55 83 48"/>
  <path fill="#ed6351" d="M33 68C32 84 41 93 51 83L58 68Z"/>
  <path d="M29 59Q32 76 56 65M46 43Q51 33 59 42M13 52Q21 46 31 50L23 59Q17 62 13 52" fill="#182f37"/>
  <path fill="none" d="M16 53L22 52" stroke="#ffedbe" stroke-width="2.4"/>
  <ellipse cx="64" cy="52" rx="7" ry="4" stroke="none" fill="#ff9661"/>
</g>`

const star = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" fill="#ffe6a3" d="M0 -11Q1 -1 9 0Q1 1 0 11Q-1 1 -9 0Q-1 -1 0 -11Z"/>`
const ridge = (color, base, trees) => {
  const line = Array.from({length: 96}, (_, i) => {
    const x = i * 10
    const y = Math.round(base + Math.cos(i/8)*23 + Math.sin(i/16)*40 + 3*Math.sin(i*1.13))
    const h = Math.round(trees*(1.2 + Math.cos(i*2.56)))
    return trees ? `L${x} ${y}l-3 1 8 -${h} 8 ${h}` : `L${x} ${y}`
  })
  return `<path fill="${color}" d="M-10 510${line.join('')}V510Z"/>`
}
const bars = counts.map((n, i) => {
  const height = 184 * n / Math.max(high,1)
  return `<g transform="translate(${74+i*94} 407)" text-anchor="middle">
    <rect x="-28" y="-${height.toFixed(2)}" width="56" height="${height.toFixed(2)}" rx="7" fill="${n===high ? '#ffb749' : '#91e1c5'}"/>
    <text y="-${(height+14).toFixed(2)}" font-size="30" fill="#fff9ea" font-weight="700">${pretty(n)}</text>
    <text y="42" font-size="28" fill="#fff6d7" font-weight="550">${labels[i]}</text>
  </g>`
})
const summary = counts.map((n, i) => labels[i]+' '+n).join(', ')
const activity = wrap(480, 'Public commits by month', period + '. ' + summary + '.', `
<defs>
  <linearGradient id="dusk" x2="0%" y2="100%">
    <stop stop-color="#0e3038"/><stop offset=".58" stop-color="#1f5858"/><stop offset="1" stop-color="#ffaa69"/>
  </linearGradient>
</defs>
<rect width="900" height="480" fill="url(#dusk)"/>
<circle cx="756" cy="111" r="71" fill="#ffe5a5"/>
<path fill="#ffd896" d="M678 127h151l-4 9H676zM693 144h130l-8 12H698Z"/>
<path d="M0 220L71 196 97 202 214 163 248 182 352 149 421 181 510 143 565 165 616 139 691 158 757 135 782 148 850 114 900 131V480H0Z" fill="#347173"/>
${ridge('#215356',211,0)}
${ridge('#153e43',252,14)}
${ridge('#0b2d36',304,22)}
${[[351,48,.65],[425,95,1],[495,50,.55],[584,22,.64],[635,94,.75],[850,52,.85],[804,25,.38],[288,28,.4],[862,129,.38],[360,127,.44],[468,132,.4]].map(p => star(...p)).join('')}
<g transform="translate(547 35) scale(.92)">${retriever}</g>
<text x="42" y="86" fill="#fff6d7" font-size="72" font-weight="780" letter-spacing="-2">${total}</text>
<text x="45" y="126" fill="#e3fff5" font-size="28" font-weight="500">commits across five projects</text>
<path d="M32 408H867" stroke="#7fb4a9" stroke-width="2"/>
${bars.join('\n')}`)

const palette = new Map([['TypeScript', '#116b65'], ['Jupyter Notebook', '#ad472e'], ['JavaScript', '#915700']])
const rows = projects.map(({name,languages}) => {
  const [lang,size] = languages[0]
  const bytes = sum(languages.map(([,n]) => n))
  const ratio = size / bytes
  return {name:names.get(name), lang, ratio, percent:(100*ratio).toFixed(1)+'%', color:palette.get(lang)||'#234c56'}
})
const chart = wrap(368, 'Largest language in each project', 'Share of detected bytes. ' +
  rows.map(r => [r.name,r.lang,r.percent].join(' ')).join(', ')+'.', `
<rect width="900" height="368" fill="#fff7e8"/>
<path d="M30 66H870" stroke="#d8cbb6" stroke-width="2"/>
<g font-size="23" font-weight="600" fill="#586058">
  <text x="30" y="45">Project</text>
  <text x="258" y="45">Top language</text>
  <text x="866" y="45" text-anchor="end">Share of bytes</text>
</g>
${rows.map(({name,lang,ratio,percent,color},i) => `<g transform="translate(0 ${105+i*55})" font-size="27" fill="#17373a">
  <text x="30" font-weight="600">${name}</text>
  <text x="258" fill="${color}">${lang}</text>
  <rect x="500" y="-20" width="250" height="20" rx="7" fill="#e6dfcf"/>
  <rect x="500" y="-20" width="${(ratio*250).toFixed(3)}" height="20" rx="7" fill="${color}"/>
  <text x="866" text-anchor="end" font-weight="600">${percent}</text>
</g>`).join('\n')}`)
// A phone needs larger labels than the wide reader. Keep the same scales and series.
const narrowActivity = activity
  .replace('height="480" viewBox="0 0 900 480"', 'height="580" viewBox="0 0 900 580"')
  .replace('width="900" height="480" rx', 'width="900" height="580" rx')
  .replace('<path d="M32 408H867"', '<rect y="407" width="900" height="173" fill="#0b2d36"/><path d="M32 408H867"')
  .replace('y="126"', 'y="144"')
  .replace('font-size="28" font-weight="500">commits across five projects','font-size="44" font-weight="500">public commits')
  .replace('font-size="72"', 'font-size="84"')
  .replaceAll('font-size="30"', 'font-size="41"')
  .replaceAll('y="42" font-size="28"', 'y="63" font-size="40"')
  .replace('</g></svg>', '<text x="450" y="538" text-anchor="middle" fill="#e3fff5" font-size="39">'+period+'</text>\n</g></svg>')
const narrowLanguages = wrap(764,'Top languages by share of detected bytes',
  rows.map(r => [r.name,r.lang,r.percent].join(' ')).join(', ') + '.', `
<rect width="900" height="764" fill="#fff7e8"/>
<text x="40" y="65" font-size="44" font-weight="600" fill="#17373a">Top language by share of bytes</text>
${rows.map(({name,lang,ratio,percent,color},i) => `<g transform="translate(40 ${158+i*130})" font-size="39" fill="#17373a">
  <text font-weight="650">${name}</text>
  <text x="820" text-anchor="end" fill="${color}">${lang}</text>
  <rect y="32" width="640" height="24" rx="8" fill="#e6dfcf"/>
  <rect y="32" width="${(ratio*640).toFixed(2)}" height="24" rx="8" fill="${color}"/>
  <text x="820" y="58" text-anchor="end" font-weight="600">${percent}</text>
</g>`).join('\n')}`)
const picture = (name,alt) => `<picture>
  <source media="(max-width: 600px)" srcset="${name}-mobile.svg">
  <img src="${name}.svg" width="100%" alt="${alt}">
</picture>`
const table = [
  '| Month | VetMock | Arnfa | CLI | Design | Philosophew |',
  '| --- | ---: | ---: | ---: | ---: | ---: |',
  ...labels.map((label,i) => '| ' + label + ' | ' + projects.map(p => p.counts[i]).join(' | ') + ' |')
].join('\n')
const links = projects.map(({sha, name}) =>
  '['+names.get(name)+'](https://github.com/palmzamak2547/'+name+'/tree/'+sha+')').join(' / ')
const section = [
  '<!-- snapshot -->',
  '## A walk through the code',
  '**' + period + ' UTC**',
  picture('activity', total+' commits on five public branches. '+summary+'.'),
  'The bars count commits by everyone on the five default branches below, including merges. The last bar runs through '+date(through)+'.',
  picture('languages',rows.map(r=>r.name+' uses '+r.percent+' '+r.lang).join('. ')+'.'),
  '<details>\n<summary>Monthly counts, sources and how to redraw the charts</summary>',
  table,
  'GitHub counts each language by the number of bytes it detects. The second chart shows the largest share in each project when the snapshot was collected. CLI and Design are the two Athene projects.',
  links,
  '[Download the data](https://github.com/palmzamak2547/palmzamak2547/blob/main/data/activity.json) or [redraw both charts](https://github.com/palmzamak2547/palmzamak2547/tree/main/scripts).',
  '</details>',
  '<!-- /snapshot -->'
].join('\n\n')
const original = readFileSync(local('README.md'), 'utf8').replaceAll('\r\n','\n')
const marker = /<!-- snapshot -->[\s\S]*?<!-- \/snapshot -->/
assert(marker.test(original))
for (const [filename, value] of Object.entries({
  'activity-mobile.svg':narrowActivity, 'languages-mobile.svg':narrowLanguages,
  'activity.svg':activity, 'languages.svg':chart, 'README.md':original.replace(marker, () => section)
})) {
  if (process.argv.includes('--check')) assert.equal(readFileSync(local(filename),'utf8').replaceAll('\r\n','\n'),value,filename+' needs a refresh')
  else writeFileSync(local(filename), value)
}
