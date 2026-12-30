// The small working drawings inside each project.
import { pluck, snap, sound } from './pluck.js'
import { crosses, vibrate } from './strings.js'

const $ = (s, el = document) => el.querySelector(s)
const $$ = (s, el = document) => [...el.querySelectorAll(s)]
const sleep = ms => new Promise(r => setTimeout(r, ms))
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches

// run f the first time el scrolls into view, and tell it when it leaves
function whenSeen (el, f, leave) {
  let first = true
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { f(first); first = false } else if (leave) leave()
  }, { threshold: .25 }).observe(el)
}

// ---------------- KNOT: the screens, and how mail becomes events
export function knot () {
  const imgs = $$('#phone img'), dots = $('#screens')
  let cur = 0, timer = 0
  const names = ['Home', 'Profile', 'Events', 'More']
  imgs.forEach((_, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `Show the ${names[i]} screen`); b.setAttribute('aria-pressed', i === 0)
    b.onclick = () => { show(i); clearInterval(timer) }
    dots.append(b)
  })
  function show (i) {
    cur = i; imgs.forEach((im, j) => im.classList.toggle('on', j === i))
    $$('button', dots).forEach((b, j) => b.setAttribute('aria-pressed', j === i))
  }

  const MAIL = [
    ['Open mic night, OAT, 8 pm', 'ev', .94], ['Re: Re: Fwd: lab schedule', 'rv', .41], ['Robotics club demo day', 'ev', .9],
    ['Hackathon kickoff, AB 1/101', 'ev', .88], ['Maybe a movie later?', 'rv', .33], ['Placement talk: product roles', 'ev', .91],
    ['Talk shifted?? check', 'rv', .47], ['Night cycle to the river', 'ev', .86]
  ]
  const inL = $('#lane-in'), evL = $('#lane-ev'), rvL = $('#lane-rv'), bar = $('#conf'), lab = $('#conf-l')
  let k = 0, running = false
  const chip = (txt, cls = '') => { const c = document.createElement('span'); c.className = 'chip ' + cls; c.textContent = txt; return c }
  const trim = (lane, n) => { while (lane.children.length > n) lane.firstElementChild.remove() }

  async function loop () {
    if (running) return
    running = true
    while (running) {
      const [subj, kind, conf] = MAIL[k++ % MAIL.length]
      const c = chip('✉ ' + subj); inL.append(c); trim(inL, 2)
      await sleep(700)
      bar.style.width = '0%'; await sleep(60)
      bar.style.width = Math.round(conf * 100) + '%'
      bar.style.background = conf > .8 ? 'var(--ok)' : 'var(--hi)'
      lab.textContent = `${Math.round(conf * 100)}% sure`
      await sleep(900)
      c.remove()
      if (kind === 'ev') { evL.append(chip(subj.split(',')[0], 'ev')); trim(evL, 3) } else { rvL.append(chip(subj, 'rv')); trim(rvL, 2) }
      await sleep(900)
    }
  }
  whenSeen($('#knot'), () => {
    if (calm) { evL.append(chip('Open mic night', 'ev'), chip('Robotics club demo day', 'ev')); rvL.append(chip('Re: Re: Fwd: lab schedule', 'rv')); bar.style.width = '94%'; return }
    loop(); clearInterval(timer); timer = setInterval(() => show((cur + 1) % imgs.length), 3200)
  }, () => { running = false; clearInterval(timer) })
}

// ---------------- Tensile: play the video when it's on screen, and a tiny harp
export function tensile () {
  const v = $('#tensile-video')
  whenSeen(v, () => { if (!calm) { v.preload = 'auto'; v.play().catch(() => {}) } }, () => v.pause())
  v.addEventListener('click', () => v.paused ? v.play() : v.pause())

  const cv = $('#harp'), ctx = cv.getContext('2d')
  // Hirajoshi, the scale Tensile starts in: C D Eb G Ab
  const notes = [261.63, 293.66, 311.13, 392, 415.3]
  let W = 0, H = 0, dpr = 1, S = [], raf = 0, last = null
  function size () {
    const r = cv.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height
    cv.width = W * dpr; cv.height = H * dpr
    S = notes.map((f, i) => {
      const len = W * (.95 - i * .1), x0 = (W - len) / 2 + (i % 2 ? 12 : -12)
      return { x0, y0: 12 + i * (H - 24) / 4, x1: x0 + len, y1: 12 + i * (H - 24) / 4 + (i - 2) * 3, f, amp: 0, born: -9, sign: 1, last: 0 }
    })
    draw(performance.now())
  }
  function draw (now) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H)
    let busy = false
    for (const s of S) {
      const age = (now - s.born) / 1000, a = s.amp * Math.exp(-age * 2.2)
      busy ||= a > .3
      const g = Math.min(1, a / 6)
      ctx.strokeStyle = `rgba(${255},${190 - g * 40},${120 + (1 - g) * 120},${.55 + g * .45})`; ctx.lineWidth = 1.6 + g * 1.4
      ctx.shadowColor = 'rgba(255,170,90,.8)'; ctx.shadowBlur = 6 + g * 14
      vibrate(ctx, s.x0, s.y0, s.x1, s.y1, a * s.sign, age, 9)
      ctx.shadowBlur = 0; ctx.fillStyle = '#FFD7A0'
      for (const [x, y] of [[s.x0, s.y0], [s.x1, s.y1]]) { ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill() }
    }
    if (busy) raf = requestAnimationFrame(draw); else raf = 0
  }
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, performance.now()] }
  function move (e) {
    const p = pos(e)
    if (last) {
      const sp = Math.hypot(p[0] - last[0], p[1] - last[1]) / Math.max(1, p[2] - last[2])
      for (const s of S) {
        if (p[2] - s.last < 60) continue
        const d = crosses(last[0], last[1], p[0], p[1], s.x0, s.y0, s.x1, s.y1)
        if (d) { s.last = p[2]; s.born = p[2]; s.sign = d; s.amp = 4 + Math.min(1, sp) * 7; pluck(s.f, .4 + Math.min(1, sp) * .5, (p[0] / W) * 2 - 1); if (!raf) raf = requestAnimationFrame(draw) }
      }
    }
    last = p
  }
  cv.addEventListener('pointermove', move)
  cv.addEventListener('pointerdown', e => { if (!sound.on) sound.set(true); last = pos(e) })
  cv.addEventListener('pointerleave', () => { last = null })
  new ResizeObserver(size).observe(cv)
}

// ---------------- Mirro: the AI facilitator sorts the board into themes
export function mirro () {
  const board = $('#board'), btn = $('#sort')
  const THEMES = ['Speed', 'Getting started', 'Pricing', 'Feature asks']
  const NOTES = [
    ['Board took ages to load on hostel wifi', 0], ['Didn’t know how to invite my team', 1], ['Is it free for student clubs?', 2], ['Dark mode please', 3],
    ['Lag when six of us typed at once', 0], ['The template picker is hidden', 1], ['Need a plan for 3 people', 2], ['Let us vote on notes', 3],
    ['Export to PDF is slow', 0], ['First board felt empty. Show an example?', 1], ['What happens after the trial?', 2], ['A timer for brainstorms', 3]
  ]
  const COLORS = ['#FFE27A', '#FFB7C9', '#A8DBFF', '#B8F0C2']
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const scatter = NOTES.map(() => [rnd(), rnd(), (rnd() - .5) * 14])
  const els = NOTES.map(([t], i) => { const n = document.createElement('div'); n.className = 'note'; n.textContent = t; n.style.background = COLORS[(i * 3 + Math.floor(i / 4)) % 4]; board.append(n); return n })
  const heads = THEMES.map(t => { const h = document.createElement('div'); h.className = 'theme'; h.textContent = t; board.append(h); return h })
  const cursor = document.createElement('div'); cursor.className = 'cursor'; cursor.textContent = 'Ananya'; board.append(cursor)
  let sorted = false
  function place () {
    const w = board.clientWidth, h = board.clientHeight, sc = Math.min(1, (w - 24) / (4 * 128))
    const nw = 118 * sc
    heads.forEach((hd, c) => { hd.style.left = (12 + c * (w - 24) / 4) + 'px' })
    els.forEach((n, i) => {
      let x, y, r
      if (sorted) { const c = NOTES[i][1], row = NOTES.filter((_, j) => j < i && NOTES[j][1] === c).length; x = 12 + c * (w - 24) / 4; y = 34 + row * (86 * sc); r = 0 }
      else { const [a, b, rr] = scatter[i]; x = 10 + a * (w - nw - 20); y = 10 + b * (h - 96 * sc); r = rr }
      n.style.left = x + 'px'; n.style.top = y + 'px'; n.style.transform = `rotate(${r}deg) scale(${sc})`; n.style.transformOrigin = '0 0'
      n.style.transitionDelay = sorted ? (i % 4) * 60 + Math.floor(i / 4) * 40 + 'ms' : '0ms'
    })
  }
  btn.onclick = () => { sorted = !sorted; board.classList.toggle('sorted', sorted); btn.textContent = sorted ? 'Mess them up again' : 'Ask the AI to sort them'; place() }
  new ResizeObserver(place).observe(board)
  // a teammate wandering around the board
  let cx = 0
  setInterval(() => { if (calm) return; const w = board.clientWidth, h = board.clientHeight; cx = (cx + 1) % 5; cursor.style.left = (30 + ((cx * 0.37) % 1) * (w - 120)) + 'px'; cursor.style.top = (40 + ((cx * 0.61) % 1) * (h - 80)) + 'px' }, 1800)
  cursor.style.left = '60%'; cursor.style.top = '70%'
  whenSeen(board, first => { if (first && !calm) setTimeout(() => { if (!sorted) btn.click() }, 1600) })
}

// ---------------- Clause Finder: check a quote against the clause, word for word
export function clause () {
  const CLAUSE = 'No rainwater from the roof shall be drained in the adjoining property.'
  const DRAFTS = [
    'No rainwater from the roof shall be drained in the adjoining property.',
    'Rainwater from the roof may be drained in the adjoining property with consent.'
  ]
  const q = $('#quote'), v = $('#verdict'), btn = $('#check')
  let d = 0, busy = false
  const words = s => s.split(/\s+/)
  const norm = w => w.toLowerCase().replace(/[^a-z0-9]/g, '')
  function render () {
    q.innerHTML = ''; q.append('“')
    words(DRAFTS[d]).forEach((w, i) => { if (i) q.append(' '); const s = document.createElement('span'); s.textContent = w; q.append(s) })
    q.append('” (clause 6.7.3)')
    v.className = 'verdict'; v.textContent = 'Not checked yet.'
  }
  // longest common subsequence of words: which words of the draft are really in the clause, in order
  function matched (a, b) {
    const A = a.map(norm), B = b.map(norm), L = Array.from({ length: A.length + 1 }, () => new Array(B.length + 1).fill(0))
    for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? 1 + L[i + 1][j + 1] : Math.max(L[i + 1][j], L[i][j + 1])
    const ok = new Array(A.length).fill(false); let i = 0, j = 0
    while (i < A.length && j < B.length) { if (A[i] === B[j]) { ok[i] = true; i++; j++ } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++ }
    return ok
  }
  async function check () {
    if (busy) return; busy = true
    render(); v.textContent = 'Checking every word against the regulation…'
    const ok = matched(words(DRAFTS[d]), words(CLAUSE)), spans = $$('span', q)
    for (let i = 0; i < spans.length; i++) { spans[i].className = ok[i] ? 'ok' : 'bad'; if (!calm) await sleep(55) }
    const exact = DRAFTS[d] === CLAUSE
    v.className = 'verdict ' + (exact ? 'ok' : 'bad')
    v.textContent = exact ? '✓ Word for word in clause 6.7.3. The answer is shown.' : '✕ This isn’t what the clause says. The answer is withheld, and you see why.'
    busy = false
  }
  $$('.drafts button').forEach(b => b.onclick = () => { d = +b.dataset.d; $$('.drafts button').forEach(x => x.setAttribute('aria-pressed', x === b)); render() })
  btn.onclick = check
  render()
  whenSeen($('#bars'), () => $$('#bars i').forEach(i => { i.style.width = getComputedStyle(i).getPropertyValue('--w') }))
}

// ---------------- MedRAG: 616 pages, one square each
export function medrag () {
  const grid = $('#grid616'), WHO = 478, HF = 138
  const frag = document.createDocumentFragment()
  for (let i = 0; i < WHO + HF; i++) { const c = document.createElement('i'); if (i >= WHO) c.className = 'hf'; frag.append(c) }
  grid.append(frag)
  const cells = [...grid.children]
  // questions and expected pages from MedRAG's test set; v2 finds each in its top five
  const ASK = [
    ['What is the recommended malaria vaccine schedule?', 'who', [15, 154, 155, 156]],
    ['What does WHO recommend for diagnosing malaria?', 'who', [164, 166]],
    ['When are ARNI, ACE inhibitors or ARBs recommended in HFrEF?', 'hf', [34]],
    ['When is TEER considered for secondary mitral regurgitation?', 'hf', [53]]
  ]
  const box = $('#asks'), found = $('#found')
  let token = 0
  ASK.forEach(([t], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-pressed', false); b.onclick = () => ask(i); box.append(b) })
  async function ask (i) {
    const my = ++token, [, doc, pages] = ASK[i]
    $$('button', box).forEach((b, j) => b.setAttribute('aria-pressed', i === j))
    cells.forEach(c => c.classList.remove('hit', 'scan'))
    found.textContent = 'Searching 616 pages by meaning and by keyword…'
    if (!calm) {
      for (let k = 0; k < 14 && my === token; k++) {
        cells.forEach(c => c.classList.remove('scan'))
        for (let n = 0; n < 40; n++) cells[(Math.random() * cells.length) | 0].classList.add('scan')
        await sleep(70)
      }
      cells.forEach(c => c.classList.remove('scan'))
    }
    if (my !== token) return
    const idx = pages.map(p => (doc === 'hf' ? WHO : 0) + p - 1)
    idx.forEach(j => cells[j].classList.add('hit'))
    const name = doc === 'hf' ? 'the 2022 heart failure guideline' : 'the WHO malaria guideline'
    const list = pages.length > 1 ? `pages ${pages.slice(0, -1).join(', ')} and ${pages.at(-1)}` : `page ${pages[0]}`
    found.textContent = `Found in ${name}, ${list}.`
  }
}

// ---------------- Skills: a bill of materials
export function skills () {
  const COLS = ['KNOT', 'Tensile', 'Mirro', 'Clause Finder', 'MedRAG', 'Bank triage', 'Hotel', 'Kalpa']
  const ROWS = [
    ['LLM features', 'prompting, structured output, AI workers', ['KNOT', 'Mirro', 'Clause Finder', 'MedRAG']],
    ['Search and RAG', 'BM25, embeddings, fusion, reranking', ['Clause Finder', 'MedRAG']],
    ['Safety checks', 'quote checks, review queues, undo', ['KNOT', 'Mirro', 'Clause Finder', 'MedRAG', 'Bank triage']],
    ['Testing AI', 'held-out sets, Hit@5, MRR, calibration', ['Clause Finder', 'MedRAG', 'Bank triage', 'Hotel']],
    ['Machine learning', 'scikit-learn, PyTorch, forecasting', ['Bank triage', 'Hotel']],
    ['Computer vision and audio', 'MediaPipe, signal processing, Web Audio', ['Tensile']],
    ['Full stack', 'Next.js, React, Node.js, Postgres', ['KNOT', 'Mirro']],
    ['Realtime', 'WebSockets, CRDTs, AudioWorklet', ['Mirro', 'Tensile']],
    ['Data analysis', 'SQL, pandas, root-cause analysis', ['KNOT', 'Mirro', 'Bank triage', 'Hotel', 'Kalpa']],
    ['Product', 'research, PRDs, metrics, ship decisions', ['KNOT', 'Bank triage', 'Kalpa']]
  ]
  const tb = $('#bom tbody'), table = $('#bom')
  ROWS.forEach(([name, sub, used]) => {
    const tr = document.createElement('tr')
    tr.innerHTML = `<th scope="row">${name}<small>${sub}</small></th>` + COLS.map(c => used.includes(c) ? `<td><i title="${name} in ${c}"></i><span class="sr">used in ${c}</span></td>` : '<td></td>').join('')
    tb.append(tr)
  })
  // point at a column to light it
  table.addEventListener('pointerover', e => {
    const cell = e.target.closest('td,th'); if (!cell) return
    const i = cell.cellIndex
    $$('.col-on', table).forEach(x => x.classList.remove('col-on'))
    if (i > 0) $$('tr', table).forEach(r => r.cells[i] && r.cells[i].classList.add('col-on'))
  })
  table.addEventListener('pointerleave', () => $$('.col-on', table).forEach(x => x.classList.remove('col-on')))
}
