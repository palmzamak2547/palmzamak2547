// Redraw from the checked-in public snapshot. No network access or package installation.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const local = file => new URL('../' + file, import.meta.url)
const data = JSON.parse(readFileSync(local('data/activity.json'), 'utf8'))
import { draw, names } from './charts.mjs'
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
const { activity, chart, narrowActivity, narrowLanguages, labels, period } = draw(data)
const live = 'https://palm-project-graphs.palmzamak2547.workers.dev'
const picture = (name,alt) => `<picture>
  <source media="(max-width: 600px)" srcset="${live}/${name}-mobile.svg">
  <img src="${live}/${name}.svg" width="100%" alt="${alt}">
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
  '## Public activity',
  picture('activity','Commits by month on five public default branches. The current month is shown in amber.'),
  'All authors and merges are included. [Live figures and project totals]('+live+'/) update every minute while open.',
  '<details>\n<summary>Languages by project</summary>',
  'The largest language in each repository, measured by the number of bytes GitHub detects.',
  picture('languages','Top language by bytes in each of the five projects.'),
  '[Latest data]('+live+'/data.json) and [method](https://github.com/palmzamak2547/palmzamak2547/tree/main/scripts).',
  '</details>',
  '<!-- /snapshot -->'
].join('\n\n')
const original = readFileSync(local('README.md'), 'utf8').replaceAll('\r\n','\n')
const marker = /<!-- snapshot -->[\s\S]*?<!-- \/snapshot -->/
assert(marker.test(original))
for (const [filename, value] of Object.entries({
  'data/README.md':['# Saved public activity', period+' UTC', table, links, '[Latest counts]('+live+'/data.json)'].join('\n\n')+'\n',
  'activity-mobile.svg':narrowActivity, 'languages-mobile.svg':narrowLanguages,
  'activity.svg':activity, 'languages.svg':chart, 'README.md':original.replace(marker, () => section)
})) {
  if (process.argv.includes('--check')) assert.equal(readFileSync(local(filename),'utf8').replaceAll('\r\n','\n'),value,filename+' needs a refresh')
  else writeFileSync(local(filename), value)
}
