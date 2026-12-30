// No bundler: the site is plain files. This copies what the site needs into dist/
// and stamps the CSS and JS links so browsers pick up a new version after each deploy.
import { cpSync, rmSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const out = 'dist'
rmSync(out, { recursive: true, force: true }); mkdirSync(out)
for (const p of ['index.html', 'styles.css', 'js', 'assets', 'icon.svg', 'og.jpg', 'robots.txt', '404.html']) {
  try { cpSync(p, `${out}/${p}`, { recursive: true }) } catch (e) { if (e.code !== 'ENOENT') throw e }
}
const hash = createHash('sha1')
for (const f of ['styles.css', 'js/main.js', 'js/bridge.js', 'js/demos.js', 'js/pluck.js', 'js/strings.js']) hash.update(readFileSync(f))
const v = hash.digest('hex').slice(0, 8)
const html = readFileSync(`${out}/index.html`, 'utf8').replace('/styles.css"', `/styles.css?v=${v}"`).replace('/js/main.js"', `/js/main.js?v=${v}"`)
writeFileSync(`${out}/index.html`, html)
console.log(`built ${out}/ (v=${v})`)
