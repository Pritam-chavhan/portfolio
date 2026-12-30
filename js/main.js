import { bridge } from './bridge.js'
import { sound } from './pluck.js'
import { knot, tensile, mirro, clause, medrag, skills } from './demos.js'

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)]
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches
const touch = matchMedia('(hover:none)').matches

// ---- the bridge
const readout = $('#readout')
const hero = bridge($('#bridge'), { readout, calm })
$('#load').onclick = () => { if (!sound.on) sound.set(true); hero.loadTest() }
const sbtn = $('#sound')
sbtn.onclick = () => sound.toggle()
sound.listen(on => { sbtn.textContent = on ? 'Sound on' : 'Sound off'; sbtn.setAttribute('aria-pressed', on) })
if (touch) $('#hint').textContent = 'Swipe across the cables. Each one is a skill. Tap one to hear it.'

// ---- the working drawings in each project
for (const f of [knot, tensile, mirro, clause, medrag, skills]) {
  try { f() } catch (e) { console.error(e) } // one broken demo shouldn't take the page with it
}

// ---- header: solid once you scroll, and it knows which sheet you're on
const bar = $('#top-bar')
const onScroll = () => bar.classList.toggle('solid', scrollY > 40)
addEventListener('scroll', onScroll, { passive: true }); onScroll()
const links = new Map($$('.top nav a').map(a => [a.getAttribute('href').slice(1), a]))
const spy = new IntersectionObserver(es => es.forEach(e => {
  const a = links.get(e.target.id); if (!a || !e.isIntersecting) return
  links.forEach(x => x.removeAttribute('aria-current')); a.setAttribute('aria-current', 'true')
}), { rootMargin: '-45% 0px -50% 0px' })
links.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s) })

// ---- things rise into place as you reach them
const rise = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rise.unobserve(e.target) } }), { rootMargin: '0px 0px -8% 0px' })
$$('.rise').forEach(el => rise.observe(el))

// ---- the 30-second version
const sheet = $('#sheet')
$('#quick').onclick = () => sheet.showModal()
$('#close').onclick = () => sheet.close()
sheet.addEventListener('click', e => { if (e.target === sheet) sheet.close() })
