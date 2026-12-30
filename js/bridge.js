// The hero: a cable-stayed bridge, drawn like an engineering drawing.
// Every stay cable is a skill. Sweep across one and it vibrates and sounds,
// at a pitch set by its length, the way a real cable under tension would.

import { pluck, snap, sound } from './pluck.js'
import { crosses, vibrate } from './strings.js'

// main span (left of the pylon) holds the AI work, back span holds the craft
const MAIN = [
  ['LLM apps', 'KNOT · Mirro · Clause Finder · MedRAG'],
  ['RAG', 'Clause Finder · MedRAG'],
  ['Hybrid search', 'BM25 + embeddings, rank fusion'],
  ['Reranking', 'cross-encoders in MedRAG'],
  ['LLM evaluation', 'held-out tests, Hit@5, MRR'],
  ['Guardrails', 'quote checks, human review queues'],
  ['Agentic AI', 'AI workers in KNOT and Mirro'],
  ['Machine learning', 'bank triage · hotel overselling'],
  ['Computer vision', 'hand tracking in Tensile']
]
const BACK = [
  ['Realtime systems', 'WebSockets, CRDTs, Web Audio'],
  ['TypeScript', 'KNOT · Mirro'],
  ['Python', 'Clause Finder · MedRAG · ML work'],
  ['SQL + Postgres', 'KNOT · Mirro · retail analysis'],
  ['Product analytics', 'Team Innovation · Kalpa Health'],
  ['PRDs', 'KNOT · bank triage'],
  ['User research', '15+ interviews for Meesho']
]

const INK = 'rgba(234,241,255,.88)', DIM = 'rgba(180,205,255,.5)', FAINT = 'rgba(180,205,255,.18)'
const HI = [255, 182, 39], HOT = [255, 90, 60], CAB = [190, 212, 255]
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const mix = (a, b, t) => a + (b - a) * t
const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`
const lerpC = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]

export function bridge (canvas, { readout, calm }) {
  const ctx = canvas.getContext('2d')
  let W = 0, H = 0, dpr = 1, G = null, cables = [], t0 = performance.now(), visible = true, raf = 0
  const ptr = { x: -1, y: -1, px: -1, py: -1, pt: 0, in: false }
  const labels = [] // {c, born}
  let truck = null, lastTouch = performance.now(), intro = calm ? 2 : 0

  function layout () {
    const r = canvas.getBoundingClientRect()
    dpr = Math.min(2, window.devicePixelRatio || 1)
    W = r.width; H = r.height
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr)
    const narrow = W < 760
    const deckY = narrow ? H * .74 : H * .72
    const tx = narrow ? W * .58 : W * .73
    const top = narrow ? H * .05 : H * .15
    const xL = narrow ? -W * .05 : W * .015, xR = narrow ? W * 1.05 : W * .985
    const gap = narrow ? W * .07 : W * .045
    // on wide screens the main span starts right of the text, with approach spans to its left
    const far = narrow ? xL + W * .1 : W * .43
    G = { narrow, deckY, tx, top, xL, xR, far, waterY: deckY + (narrow ? H * .13 : H * .09), deckH: narrow ? 6 : 9 }
    const old = cables
    cables = []
    const make = (list, side) => list.forEach(([skill, where], i) => {
      const n = list.length, k = i / (n - 1)
      // the outermost cable leaves the top of the pylon, the inner ones lower down
      const ay = mix(top + H * .025, top + (deckY - top) * .36, k)
      const end = side < 0 ? G.far : xR - W * (narrow ? .08 : .04)
      const bx = mix(end, tx + side * gap, k)
      cables.push({ skill, where, side, ax: tx, ay, bx, by: deckY, amp: 0, born: -9, sign: 1, last: 0, load: 0, shown: 0 })
    })
    make(MAIN, -1); make(BACK, 1)
    const Ls = cables.map(c => Math.hypot(c.bx - c.ax, c.by - c.ay)), Lmax = Math.max(...Ls)
    cables.forEach((c, i) => {
      c.L = Ls[i]
      // same tension in every cable, so pitch goes as one over length
      c.freq = snap(110 * Lmax / c.L, 110)
      if (old[i]) { c.amp = old[i].amp; c.born = old[i].born }
    })
    // callout numbers read left to right, like a drawing
    ;[...cables].sort((a, b) => a.bx - b.bx).forEach((c, i) => { c.no = String(i + 1).padStart(2, '0') })
  }

  // ---- interaction
  function hit (x0, y0, x1, y1, now, speed, auto = false) {
    for (const c of cables) {
      if (now - c.last < 70) continue
      const s = crosses(x0, y0, x1, y1, c.ax, c.ay, c.bx, c.by + sag(c.bx))
      if (s === 0) continue
      ring(c, now, clamp(speed, .2, 1), s, auto)
    }
  }
  function ring (c, now, v, sign = 1, auto = false) {
    c.last = now; c.born = now; c.sign = sign
    c.amp = mix(4, G.narrow ? 12 : 18, v)
    if (!auto || truck) pluck(c.freq, .35 + v * .55, (c.bx / W) * 2 - 1)
    const old = labels.findIndex(l => l.c === c); if (old >= 0) labels.splice(old, 1)
    labels.push({ c, born: now, quiet: auto && !truck })
    if (labels.length > (G.narrow ? 2 : 4)) labels.shift()
    if (!auto) lastTouch = now
  }

  const pos = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
  canvas.addEventListener('pointermove', e => {
    const [x, y] = pos(e), now = performance.now()
    if (ptr.in && ptr.px >= 0) {
      const dt = Math.max(1, now - ptr.pt), sp = Math.hypot(x - ptr.px, y - ptr.py) / dt
      hit(ptr.px, ptr.py, x, y, now, sp * .9)
    }
    ptr.px = x; ptr.py = y; ptr.pt = now; ptr.in = true
  })
  canvas.addEventListener('pointerleave', () => { ptr.in = false; ptr.px = -1 })
  canvas.addEventListener('pointerdown', e => {
    if (!sound.on) sound.set(true) // a tap on the drawing is a clear "I want to hear this"
    const [x, y] = pos(e), now = performance.now()
    // tap near a cable to pluck it
    let best = null, bd = 18
    for (const c of cables) { const d = distSeg(x, y, c.ax, c.ay, c.bx, c.by); if (d < bd) { bd = d; best = c } }
    if (best) ring(best, now, .7)
    ptr.px = x; ptr.py = y; ptr.pt = now; ptr.in = true
  })

  function distSeg (px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, t = clamp(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))
    return Math.hypot(px - ax - t * dx, py - ay - t * dy)
  }

  // ---- the load test: a truck crosses, the deck sags, cables near it take the load
  function loadTest () {
    if (truck) return
    truck = { x: G.xL + W * .02, v: 0, born: performance.now(), passed: new Set(), max: 0 }
    readout.textContent = 'Load test running…'
  }
  const sag = x => truck ? (x < G.far ? .35 : 1) * (G.narrow ? 5 : 9) * Math.exp(-(((x - truck.x) / (W * .09)) ** 2)) : 0

  // ---- drawing helpers
  function line (x0, y0, x1, y1) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke() }
  function hatch (x0, y0, x1, y1, step = 9) {
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, x1 - x0, y1 - y0); ctx.clip()
    ctx.strokeStyle = FAINT; ctx.lineWidth = 1
    for (let x = x0 - (y1 - y0); x < x1; x += step) line(x, y1, x + (y1 - y0), y0)
    ctx.restore()
  }
  function text (s, x, y, font, color, align = 'left') { ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(s, x, y) }
  const mono = px => `${px}px ui-monospace,"SF Mono",Menlo,Consolas,monospace`

  function draw (now) {
    const t = (now - t0) / 1000
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)
    const { deckY, tx, top, xL, xR, waterY, deckH, narrow } = G
    if (!calm) intro = clamp(intro + 1 / 80, 0, 2)
    const ease = x => 1 - (1 - clamp(x)) ** 3

    // centre line of the pylon, dash-dot like a drawing
    ctx.strokeStyle = 'rgba(255,182,39,.35)'; ctx.lineWidth = 1; ctx.setLineDash([14, 4, 2, 4])
    line(tx, top - H * .06, tx, waterY + H * .08); ctx.setLineDash([])

    // water
    ctx.strokeStyle = DIM; ctx.lineWidth = 1
    ctx.beginPath()
    for (let x = 0; x <= W; x += 6) {
      const y = waterY + (calm ? 0 : Math.sin(x * .03 + t * 1.2) * 1.6 + Math.sin(x * .011 - t * .7) * 1.2)
      x ? ctx.lineTo(x, y) : ctx.moveTo(x, y)
    }
    ctx.stroke()
    for (let i = 1; i < 4; i++) { ctx.strokeStyle = `rgba(180,205,255,${.14 - i * .03})`; ctx.setLineDash([10 + i * 6, 14 + i * 4]); ctx.lineDashOffset = calm ? 0 : -t * (8 + i * 3); line(0, waterY + i * 7, W, waterY + i * 7) }
    ctx.setLineDash([])

    // abutments
    const ab = (x0, x1, flip) => {
      ctx.strokeStyle = INK; ctx.lineWidth = 1.4
      ctx.beginPath(); ctx.moveTo(x0, deckY + deckH); ctx.lineTo(x1, deckY + deckH); ctx.lineTo(flip ? x1 + 20 : x1 - 20, waterY + 22); ctx.lineTo(flip ? x0 : x0, waterY + 22); ctx.stroke()
      hatch(Math.min(x0, x1) - 20, deckY + deckH, Math.max(x0, x1) + 20, waterY + 22)
    }
    ab(xL - 40, xL + W * .02, false); ab(xR - W * .02, xR + 40, true)

    // approach spans: plain piers carrying the deck to where the cables start
    const piers = Math.max(0, Math.round((G.far - xL) / (W * .11)) - 1)
    for (let i = 1; i <= piers; i++) {
      const x = mix(xL + W * .02, G.far, i / (piers + 1)), w = narrow ? 5 : 7
      ctx.strokeStyle = 'rgba(234,241,255,.6)'; ctx.lineWidth = 1.2
      ctx.beginPath(); ctx.rect(x - w / 2, deckY + deckH + sag(x), w, waterY + 22 - deckY - deckH - sag(x)); ctx.stroke()
      ctx.beginPath(); ctx.rect(x - w * 1.8, waterY + 22, w * 3.6, 7); ctx.stroke()
    }

    // pylon: a tall tower, legs to the river bed
    const pw = narrow ? 7 : 10, ph = ease(intro * 1.6)
    const pTop = mix(deckY, top, ph)
    ctx.fillStyle = 'rgba(10,28,69,.9)'; ctx.strokeStyle = INK; ctx.lineWidth = 1.6
    ctx.beginPath(); ctx.rect(tx - pw / 2, pTop, pw, waterY + 26 - pTop); ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(tx - pw, pTop); ctx.lineTo(tx, pTop - pw * 1.2); ctx.lineTo(tx + pw, pTop); ctx.closePath(); ctx.stroke()
    // pier footing
    ctx.beginPath(); ctx.rect(tx - pw * 2.2, waterY + 26, pw * 4.4, 10); ctx.stroke(); hatch(tx - pw * 2.2, waterY + 26, tx + pw * 2.2, waterY + 36, 5)

    // deck, with a little truss under it
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5
    const deckPath = (y0) => { ctx.beginPath(); for (let x = xL; x <= xR + 1; x += 8) { const y = y0 + sag(x); x === xL ? ctx.moveTo(x, y) : ctx.lineTo(x, y) } ctx.stroke() }
    deckPath(deckY); deckPath(deckY + deckH)
    ctx.strokeStyle = FAINT; ctx.lineWidth = 1
    for (let x = xL + 12, k = 0; x < xR; x += narrow ? 18 : 24, k++) { const s = sag(x); line(x, deckY + s, x + (k % 2 ? -12 : 12), deckY + deckH + s) }

    // cables
    const live = []
    cables.forEach((c, i) => {
      const k = ease(intro * 1.8 - .5 - i * .03)
      if (k <= 0) return
      const age = (now - c.born) / 1000
      const by = c.by + sag(c.bx)
      // load taken by this cable during the load test
      const target = truck ? .35 + .62 * Math.exp(-(((c.bx - truck.x) / (W * .07)) ** 2)) : 0
      c.load = mix(c.load, target, .12)
      const a = c.amp * Math.exp(-age * 2.4)
      const ringing = a > .3
      let col = CAB, alpha = .62, width = narrow ? 1.1 : 1.35
      if (c.load > .02) { col = c.load < .7 ? lerpC(CAB, HI, clamp(c.load / .7)) : lerpC(HI, HOT, clamp((c.load - .7) / .25)); alpha = .75 + c.load * .25; width += c.load * 1.4 }
      if (ringing) { const g = clamp(a / 10); col = lerpC(col, HI, g); alpha = Math.max(alpha, .7 + g * .3); width += g * .8 }
      ctx.strokeStyle = rgb(col, alpha); ctx.lineWidth = width
      const ex = mix(c.ax, c.bx, k), ey = mix(c.ay, by, k)
      vibrate(ctx, c.ax, c.ay, ex, ey, ringing ? a * c.sign : 0, age, 7 + 900 / c.L)
      if (ringing) live.push(c)
      // anchor on the deck, with a tiny callout number
      if (k >= 1) {
        ctx.fillStyle = rgb(col, .9); ctx.beginPath(); ctx.arc(c.bx, by, 2.2, 0, 7); ctx.fill()
        if (!narrow) text(c.no, c.bx, by + deckH + 15, mono(9), 'rgba(180,205,255,.45)', 'center')
      }
    })
    // anchors on the pylon
    ctx.fillStyle = INK
    cables.forEach(c => { if (ph >= 1) { ctx.beginPath(); ctx.arc(c.ax, c.ay, 1.8, 0, 7); ctx.fill() } })

    // the truck
    if (truck) {
      truck.v = Math.min(truck.v + .012, narrow ? 1.7 : 2.6); truck.x += truck.v
      const y = deckY + sag(truck.x)
      ctx.strokeStyle = INK; ctx.fillStyle = 'rgba(255,182,39,.95)'; ctx.lineWidth = 1.2
      const s = narrow ? .8 : 1
      ctx.beginPath(); ctx.rect(truck.x - 34 * s, y - 18 * s, 26 * s, 16 * s); ctx.fill(); ctx.stroke()
      ctx.fillStyle = 'rgba(234,241,255,.95)'
      ctx.beginPath(); ctx.rect(truck.x - 6 * s, y - 13 * s, 12 * s, 11 * s); ctx.fill(); ctx.stroke()
      ctx.fillStyle = '#0A1C45'
      for (const wx of [-28, -14, 2]) { ctx.beginPath(); ctx.arc(truck.x + wx * s, y - 1.5, 3 * s, 0, 7); ctx.fill(); ctx.stroke() }
      text('LOAD', truck.x - 21 * s, y - 7 * s, `600 ${8 * s}px Overpass,sans-serif`, '#1A1200', 'center')
      // as it passes each anchor, that cable sings
      cables.forEach(c => { if (!truck.passed.has(c) && truck.x >= c.bx) { truck.passed.add(c); ring(c, now, .45, 1, true) } })
      const peak = Math.max(...cables.map(c => c.load)); truck.max = Math.max(truck.max, peak)
      readout.textContent = `Load test · ${Math.round(clamp((truck.x - xL) / (xR - xL)) * 100)}% across · busiest cable at ${Math.round(peak * 100)}% of its limit`
      if (truck.x > xR + 60) {
        readout.textContent = `Load test passed. The busiest cable reached ${Math.round(truck.max * 100)}% of its limit. (A toy model, but the habit is real.)`
        truck = null
        document.getElementById('load').textContent = 'Run it again'
      }
    }

    // dimension line under the river: where this bridge goes
    if (!narrow || W > 420) {
      const dy = waterY + (narrow ? 50 : 52), x0 = xL + W * .02, x1 = xR - W * .02
      if (dy < H - (narrow ? 8 : 74)) {
        ctx.strokeStyle = 'rgba(180,205,255,.5)'; ctx.lineWidth = 1
        line(x0, dy, x1, dy); line(x0, dy - 6, x0, dy + 6); line(x1, dy - 6, x1, dy + 6)
        const ar = (x, d) => { ctx.beginPath(); ctx.moveTo(x, dy); ctx.lineTo(x + d * 8, dy - 3); ctx.lineTo(x + d * 8, dy + 3); ctx.closePath(); ctx.fillStyle = 'rgba(180,205,255,.7)'; ctx.fill() }
        ar(x0, 1); ar(x1, -1)
        const label = narrow ? 'CIVIL 2025  →  AI 2027' : 'SPAN · CIVIL ENGINEERING, TCET 2025  →  AI PRODUCTS, IIT GANDHINAGAR 2027'
        ctx.font = mono(narrow ? 9 : 10); const tw = ctx.measureText(label).width + 16
        ctx.fillStyle = '#0B1E48'; ctx.fillRect((x0 + x1) / 2 - tw / 2, dy - 8, tw, 16)
        text(label, (x0 + x1) / 2, dy + 3.5, mono(narrow ? 9 : 10), 'rgba(234,241,255,.8)', 'center')
      }
    }
    if (!narrow) {
      text('A1', xL + W * .012, deckY - 10, mono(10), DIM)
      text('A2', xR - W * .012, deckY - 10, mono(10), DIM, 'right')
      text('P1', tx + 14, top + 4, mono(10), 'rgba(255,182,39,.8)')
    }

    // labels for cables that were just plucked
    const life = 2600
    for (let i = labels.length - 1; i >= 0; i--) {
      const l = labels[i], age = now - l.born
      if (age > (l.quiet ? 900 : life)) { labels.splice(i, 1); continue }
      const fade = clamp(age / 120) * (1 - clamp((age - (l.quiet ? 600 : life - 500)) / 400))
      const c = l.c, s = c.side < 0 ? .55 : .5
      const mx = mix(c.ax, c.bx, s), my = mix(c.ay, c.by, s)
      ctx.globalAlpha = fade
      ctx.font = `600 ${narrow ? 13 : 15}px Overpass,sans-serif`
      const w1 = ctx.measureText(c.skill).width
      ctx.font = mono(narrow ? 9 : 10)
      const w2 = l.quiet ? 0 : ctx.measureText(c.where).width
      const bw = Math.max(w1, w2) + 20, bh = l.quiet ? 26 : 42
      // main span: above the cable, clear of the text. back span: to its right
      let bx = c.side < 0 ? mx - bw / 2 : mx + 14, byy = c.side < 0 ? my - bh - 16 : my - bh / 2
      bx = clamp(bx, 6, W - bw - 6)
      ctx.fillStyle = 'rgba(10,28,69,.92)'; ctx.strokeStyle = 'rgba(255,182,39,.85)'; ctx.lineWidth = 1
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(bx, byy, bw, bh, 6) : ctx.rect(bx, byy, bw, bh); ctx.fill(); ctx.stroke()
      ctx.strokeStyle = 'rgba(255,182,39,.6)'
      if (c.side < 0) line(mx, byy + bh, mx, my); else line(bx, my, mx, my)
      text(c.skill, bx + 10, byy + (l.quiet ? 17 : 18), `600 ${narrow ? 13 : 15}px Overpass,sans-serif`, '#EAF1FF')
      if (!l.quiet) text(c.where, bx + 10, byy + 33, mono(narrow ? 9 : 10), 'rgba(180,205,255,.85)')
      ctx.globalAlpha = 1
    }
  }

  // a gentle sweep after the drawing appears, so people see the cables move
  let swept = calm
  function maybeAuto (now) {
    if (!swept && intro >= 1.7) {
      swept = true
      cables.forEach((c, i) => setTimeout(() => ring(c, performance.now(), .35, 1, true), 260 + i * 70))
    }
    // and now and then, if nobody is playing, one cable hums by itself
    if (!calm && !truck && now - lastTouch > 5200 && Math.random() < .006) {
      ring(cables[(Math.random() * cables.length) | 0], now, .25, 1, true)
    }
  }

  function frame (now) {
    raf = 0
    if (!visible || document.hidden) return
    maybeAuto(now)
    draw(now)
    raf = requestAnimationFrame(frame)
  }
  const start = () => { if (!raf) raf = requestAnimationFrame(frame) }

  layout(); start()
  new ResizeObserver(() => { layout(); if (!raf) draw(performance.now()) }).observe(canvas)
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start() }).observe(canvas)
  document.addEventListener('visibilitychange', start)
  return { loadTest, get busy () { return !!truck } }
}
