import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { nodes, members, solve, SPAN, NB } from './truss.js'
import { N, bridge, brain, trefoil, board, rules, pages, walls, city, words } from './layouts.js'
import { DAYS } from './days.js'

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)]
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t
const smooth = x => { x = clamp(x); return x * x * (3 - 2 * x) }, bell = x => Math.sin(Math.PI * clamp(x))
const secs = $$('main section')

// ---- the parts of the page that work without WebGL
$('#quick').onclick = () => $('#sheet').showModal()
$('#close').onclick = () => $('#sheet').close()
$('#sheet').onclick = e => { if (e.target.id === 'sheet') $('#sheet').close() }
secs.forEach(s => s.style.setProperty('--bg', s.dataset.bg))
$('#count').textContent = N

let gl
try { gl = new T.WebGLRenderer({ canvas: $('#world'), antialias: true, powerPreference: 'high-performance' }) } catch { document.documentElement.classList.add('nogl') }
if (gl) document.fonts.load('900 150px Overpass').catch(() => {}).then(run)

function run() {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 120), world = new T.Group(); scene.add(world)
  scene.background = new T.Color('#1440C4'); scene.fog = new T.Fog('#1440C4', 30, 62)
  const hemi = new T.HemisphereLight('#ffffff', '#c9d4ff', 2.1), sun = new T.DirectionalLight('#fff3df', 2.3)
  sun.position.set(-7, 14, 11); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03
  Object.assign(sun.shadow.camera, { left: -15, right: 15, top: 13, bottom: -13, near: 1, far: 50 }); scene.add(hemi, sun)
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap

  const L = [bridge(), brain(), trefoil(), board(), rules(), pages(), walls(), city(DAYS), words(["Let’s", 'talk'])]
  const mat = new T.MeshStandardMaterial({ roughness: .62, metalness: .02 })
  const mesh = new T.InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 2, .07), mat, N); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false
  mesh.instanceColor = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3); world.add(mesh)
  const M = mesh.instanceMatrix.array, C = mesh.instanceColor.array

  // where each scene is seen from. a: yaw, b: pitch, w/h: how much room it needs, side: where it sits beside the text
  const VIEW = [
    { a: .3, b: .2, w: 17.5, h: 8.4, y: -.2, side: .62, up: -.17 }, { a: -.35, b: .12, w: 13.5, h: 9, y: 0, side: 1 }, { a: 0, b: .02, w: 12.5, h: 11.4, y: 0, side: 1 }, { a: -.3, b: .1, w: 13, h: 9.6, y: 0, side: 1 },
    { a: -.34, b: .13, w: 13.4, h: 9.6, y: -.1, side: 1 }, { a: -.22, b: .02, w: 12.6, h: 10, y: 0, side: 1 }, { a: -.34, b: .16, w: 13.2, h: 8.6, y: -.3, side: 1 }, { a: -.6, b: .5, w: 13.4, h: 9.6, y: -.6, side: 1 }, { a: 0, b: -.02, w: 14, h: 9.5, y: 0, side: 0, up: .1 }]

  // ---- KNOT phone: the real screens
  const phone = new T.Group(); world.add(phone)
  const body = new T.Mesh(new RoundedBoxGeometry(3.7, 7.7, .42, 6, .2), new T.MeshStandardMaterial({ color: '#17132B', roughness: .35 })); body.castShadow = true
  const corner = (() => { const s = new T.Shape(), w = 1.71, h = 3.7, r = .34; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); const g = new T.ShapeGeometry(s, 8), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w) / (2 * w), (p.getY(i) + h) / (2 * h)); return g })()
  const load = new T.TextureLoader(), tex = [1, 2, 3, 4].map(i => { const t = load.load(`/knot${i}.webp`); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t })
  const screens = tex.map((t, i) => { const m = new T.Mesh(corner, new T.MeshBasicMaterial({ map: t, transparent: true, opacity: i ? 0 : 1, toneMapped: false })); m.position.z = .22 + i * .004; phone.add(m); return m }); phone.add(body)

  // ---- weights and the little truck
  const WMAX = 26, wm = new T.InstancedMesh(new RoundedBoxGeometry(.78, .78, .78, 3, .1), new T.MeshStandardMaterial({ color: '#FFCF2E', roughness: .5 }), WMAX); wm.castShadow = true; wm.frustumCulled = false; world.add(wm)
  const truck = new T.Group(); { const y = new T.MeshStandardMaterial({ color: '#FF5A3C', roughness: .4 }), k = new T.MeshStandardMaterial({ color: '#0A1B54' }), wh = new T.MeshStandardMaterial({ color: '#fff' }); const add = (g, m, x, y0, z) => { const o = new T.Mesh(g, m); o.position.set(x, y0, z); o.castShadow = true; truck.add(o); return o }; add(new RoundedBoxGeometry(.95, .62, .8, 3, .06), wh, -.28, .55, 0); add(new RoundedBoxGeometry(.5, .5, .76, 3, .1), y, .5, .48, 0); for (const x of [-.45, .45]) for (const z of [-.36, .36]) { const o = add(new T.CylinderGeometry(.17, .17, .14, 18), k, x, .19, z); o.rotation.x = Math.PI / 2 } } world.add(truck)

  // ---- bridge state
  const LIMIT = 8.4, B = L[0], nn = nodes.length, U = new Float64Array(nn * 2), UV = new Float64Array(nn * 2); let weights = [], force = members.map(() => 0), shown = members.map(() => 0), broken = 0, fixing = 0, breaks = 0, ripple = [], shake = 0
  const NB_ = B.tag.piers[0], fall = { p: new Float32Array(NB_ * 3), v: new Float32Array(NB_ * 3), q: Array.from({ length: NB_ }, () => new T.Quaternion()), w: new Float32Array(NB_ * 3) }
  const status = $('#status'), say = t => { if (status.textContent !== t) status.textContent = t }
  const lines = ['Go on, try to break my bridge.', 'One. It barely noticed.', 'Two. See the beams change colour?', 'Three. Red means close to the limit.', 'Four. It’s complaining now.', 'Five. I’d step back.', 'Six. Spreading the load, are you?', 'Seven. You’d make a good engineer.', 'Eight. Try the middle.']
  function drop(x) {
    if (broken || weights.length >= WMAX) return
    x = clamp(x ?? (Math.random() - .5) * 2.4, -5.4, 5.4); x = Math.round(x / .82) * .82
    const h = weights.filter(w => Math.abs(w.x - x) < .4).length
    weights.push({ x, h, y: 8.5 + h, v: 0, on: false, z: 0, r: (Math.random() - .5) * .5, vr: 0, vx: 0 })
  }
  function snap() {
    broken = .001; breaks++; shake = 1; thud(60, .7, .9); setTimeout(() => thud(95, .5, .6), 90)
    pose.fill(0); for (let i = 0; i < NB_; i++) { bridgeSlot(i); fall.p.set(tp, i * 3); fall.q[i].set(tq[0], tq[1], tq[2], tq[3]); const x = tp[0]; fall.v.set([(Math.random() - .5) * 3 + x * .1, Math.random() * 3.4, (Math.random() - .5) * 4], i * 3); fall.w.set([0, 1, 2].map(() => (Math.random() - .5) * 7), i * 3) }
    weights.forEach(w => { w.v = 1 + Math.random() * 2; w.vx = (Math.random() - .5) * 2; w.vr = (Math.random() - .5) * 5; w.on = false; w.free = true })
    say(['It broke. Good. That’s how I find out what to fix.', 'Broken again. You’re thorough.', 'Third time. You’d be great at QA.'][Math.min(breaks - 1, 2)])
  }

  // ---- sound, off until asked for
  let ac, loud = false
  $('#sound').onclick = e => { loud = !loud; if (loud) { ac ??= new AudioContext(); ac.resume(); thud(180, .15, .4) } e.target.textContent = loud ? 'Sound on' : 'Sound off'; e.target.setAttribute('aria-pressed', loud) }
  function thud(f, d, v) { if (!loud) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f * 2, t); o.frequency.exponentialRampToValueAtTime(f / 2, t + d); g.gain.setValueAtTime(v * .5, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d) }

  // ---- pointer
  const ptr = { x: 0, y: 0, nx: 0, ny: 0, in: false }, ray = new T.Raycaster(), plane = new T.Plane(), hit = new T.Vector3(), local = new T.Vector3(99, 99, 0), pv = new T.Vector2()
  addEventListener('pointermove', e => { ptr.nx = e.clientX / innerWidth * 2 - 1; ptr.ny = 1 - e.clientY / innerHeight * 2; ptr.in = e.pointerType !== 'touch' })
  document.addEventListener('pointerleave', () => { ptr.in = false })
  function toWorld(nx, ny) { ray.setFromCamera(pv.set(nx, ny), cam); plane.setFromNormalAndCoplanarPoint(new T.Vector3(0, 0, 1).transformDirection(world.matrixWorld), world.getWorldPosition(new T.Vector3())); return ray.ray.intersectPlane(plane, hit) ? world.worldToLocal(hit.clone()) : null }
  addEventListener('click', e => {
    if (e.target.closest('a,button,dialog')) return
    const p = toWorld(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); if (!p) return
    if (P < .3) drop(p.x); else pulse = { x: p.x, y: p.y, t: 0 }
  })
  $('#drop').onclick = () => drop()
  let pulse = null

  // ---- scene controls
  let sorted = 0, sortTo = 0, sortAuto = true
  $('#sort').onclick = e => { sortTo = sortTo ? 0 : 1; sortAuto = false; e.target.textContent = sortTo ? 'Mess them up' : 'Sort the notes' }
  const ASK = [['What is the malaria vaccine schedule?', [15, 154, 155, 156], 'Found in the WHO malaria guideline, pages 15 and 154 to 156.'], ['How is malaria diagnosed?', [164, 166], 'Found in the WHO malaria guideline, pages 164 and 166.'], ['When should ARNI or ACE inhibitors be used?', [478 + 34], 'Found in the 2022 heart failure guideline, page 34.']]
  let ask = -1, askT = 0
  ASK.forEach(([t], i) => { const b = document.createElement('button'); b.textContent = t; b.setAttribute('aria-pressed', false); b.onclick = () => pick(i); $('#asks').append(b) })
  function pick(i) { ask = i; askT = 0; $$('#asks button').forEach((b, j) => b.setAttribute('aria-pressed', i === j)); $('#found').textContent = 'Searching 616 pages.'; setTimeout(() => { if (ask === i) $('#found').textContent = ASK[i][2] }, calm ? 0 : 1300) }
  $('#total').textContent = L[7].total
  const best = L[7].tiles.reduce((a, b) => b.n > a.n ? b : a); let hot = L[7].tiles.indexOf(best), hotKey = -1

  // ---- where are we? 0 is the bridge, 8 is the end
  let P = 0, target = 0
  const mids = () => { let y = 0; return secs.map(s => { const o = s.offsetTop, h = s.offsetHeight; return [o, h] }) }
  let box = mids()
  function where() { // hold on a scene, then change during the last screen of its section
    const y = scrollY, vh = innerHeight
    for (let i = 0; i < box.length; i++) { const [o, h] = box[i], end = o + h; if (y < end - vh || i === box.length - 1) return i; if (y < end) return i + smooth((y - (end - vh)) / vh) }
  }

  // ---- one block at a time
  const tp = [0, 0, 0], tq = [0, 0, 0, 1], ts = [1, 1, 1], tc = [1, 1, 1], pose = new Float32Array(1), qa = new T.Quaternion(), qb = new T.Quaternion(), qc = new T.Quaternion(), ax = new T.Vector3(), tmpC = new T.Color()
  const rnd = Float32Array.from({ length: N * 4 }, () => Math.random()), off = new Float32Array(N * 3)
  const YEL = new T.Color('#FFCF2E'), WHT = new T.Color('#FFFFFF'), RED = new T.Color('#FF3B1F'), BASE = new T.Color('#B9CCFF')
  const node = i => [nodes[i][0] + U[i * 2], nodes[i][1] + U[i * 2 + 1]]
  const sagAt = x => { const p = clamp((x + SPAN / 2) / SPAN * (NB - 1), 0, NB - 1.001), i = Math.floor(p), t = p - i; return mix(U[i * 2 + 1], U[i * 2 + 3], t) }
  function take(l, i) { const j = i * 3, k = i * 4; tp[0] = l.p[j]; tp[1] = l.p[j + 1]; tp[2] = l.p[j + 2]; tq[0] = l.q[k]; tq[1] = l.q[k + 1]; tq[2] = l.q[k + 2]; tq[3] = l.q[k + 3]; ts[0] = l.s[j]; ts[1] = l.s[j + 1]; ts[2] = l.s[j + 2]; tc[0] = l.c[j]; tc[1] = l.c[j + 1]; tc[2] = l.c[j + 2] }
  const setC = c => { tc[0] = c.r; tc[1] = c.g; tc[2] = c.b }, inT = (l, n, i) => i >= l.tag[n][0] && i < l.tag[n][1]
  function bridgeSlot(i) {
    take(B, i)
    if (i < B.tag.members[1]) {
      const m = i % members.length, [a, b] = members[m], A = node(a), Z = node(b), dx = Z[0] - A[0], dy = Z[1] - A[1], an = Math.atan2(dy, dx) / 2
      tp[0] = (A[0] + Z[0]) / 2; tp[1] = (A[1] + Z[1]) / 2; tq[0] = tq[1] = 0; tq[2] = Math.sin(an); tq[3] = Math.cos(an); ts[0] = Math.hypot(dx, dy) + .1
      const f = shown[m], u = Math.abs(f) / LIMIT; tmpC.copy(BASE).lerp(f > 0 ? YEL : WHT, clamp(u * 3)).lerp(RED, smooth((u - .42) / .42)); setC(tmpC); ts[1] = ts[2] = .15 + u * .12
    } else if (i < B.tag.cross[1]) { const A = node(i - B.tag.cross[0]); tp[0] = A[0]; tp[1] = A[1] } else if (i < B.tag.deck[1]) tp[1] += sagAt(tp[0])
  }
  const live = [
    (i, t) => { // bridge
      if (i < NB_) {
        bridgeSlot(i)
        if (broken) { const j = i * 3, k = smooth(fixing), Q = fall.q[i]; qa.set(tq[0], tq[1], tq[2], tq[3]); qb.copy(Q).slerp(qa, k); for (let a = 0; a < 3; a++) tp[a] = mix(fall.p[j + a], tp[a], k); tp[1] += bell(fixing) * 2; tq[0] = qb.x; tq[1] = qb.y; tq[2] = qb.z; tq[3] = qb.w }
      } else { take(B, i); if (inT(B, 'water', i)) { let h = Math.sin(tp[0] * .55 + t * 1.1) * .11 + Math.sin(tp[2] * .8 - t * .9 + tp[0] * .2) * .1; for (const r of ripple) { const d = Math.hypot(tp[0] - r.x, tp[2] - r.z) - r.t * 5; h += Math.exp(-d * d * .8) * .6 * r.a * Math.exp(-r.t * 1.3) } h = h > .5 ? .5 + (h - .5) * .18 : h; tp[1] += h; const g = 1 + h * .9; tc[0] *= g; tc[1] *= g; tc[2] = Math.min(1, tc[2] * g) } }
    },
    (i, t) => { // signal running through the network
      const l = L[1]; take(l, i); const w = (t * 1.5) % 7.5
      if (i < l.tag.nodes[1]) { const g = Math.exp(-((w - l.layer[i]) ** 2) * 5); tmpC.setRGB(tc[0], tc[1], tc[2]).lerp(YEL, clamp(g * 1.4)); setC(tmpC); for (let a = 0; a < 3; a++) ts[a] *= 1 + g * .5 } else if (i < l.tag.wires[1]) { const g = Math.exp(-((w - .5 - l.layer[i]) ** 2) * 9); tmpC.setRGB(tc[0], tc[1], tc[2]).lerp(YEL, clamp(g * 1.5)); setC(tmpC); ts[1] = ts[2] = .035 + g * .055 } else { const a = Math.sin(t * .12) * .16, x = tp[0], z = tp[2] + 3; tp[0] = x * Math.cos(a) - z * Math.sin(a); tp[2] = x * Math.sin(a) + z * Math.cos(a) - 3 }
    },
    (i, t) => { // knot turns, mail flies in
      const l = L[2]; take(l, i)
      if (i < l.tag.knot[1]) { const a = Math.sin(t * .22) * .55, x = tp[0], z = tp[2] + 3; tp[0] = x * Math.cos(a) + z * Math.sin(a); tp[2] = -x * Math.sin(a) + z * Math.cos(a) - 3; const s = Math.floor(i / 6) / 142, g = Math.exp(-(((t * .13 - s) % 1 + 1) % 1) * 14); tmpC.setRGB(tc[0], tc[1], tc[2]).lerp(tmp2.set('#FFB020'), g); setC(tmpC) }
      else if (inT(l, 'mail', i)) { const k = i - l.tag.mail[0], u = (t * .16 + k / 26) % 1, a = k * 2.4, r = 1 - smooth(u * 1.15); tp[0] = Math.cos(a) * 8.5 * r + r * 1.5; tp[1] = Math.sin(a) * 5.4 * r; tp[2] = 1.4 + r * 3.2 * Math.abs(Math.sin(a * 1.7)); qa.setFromEuler(eul.set(r * Math.sin(a) * 1.3, r * Math.cos(a) * 1.4, r * a)); tq[0] = qa.x; tq[1] = qa.y; tq[2] = qa.z; tq[3] = qa.w; const s = smooth(u * 7) * (1 - smooth((u - .8) / .12)); ts[0] *= s; ts[1] *= s }
    },
    (i, t) => { // notes sort themselves
      const l = L[3]; take(l, i)
      if (i < 48) { const a = l.a[i], b = l.b[i], k = smooth(sorted * 1.6 - i / 48 * .6), an = mix(a[3], b[3], k) / 2; tp[0] = mix(a[0], b[0], k); tp[1] = mix(a[1], b[1], k) + Math.sin(t * 1.1 + i) * .04 * (1 - k); tp[2] = mix(a[2], b[2], k) + bell(k) * 1.8; tq[2] = Math.sin(an); tq[3] = Math.cos(an) }
      else if (inT(l, 'frames', i)) { const k = smooth(sorted * 2.4 - 1.4); ts[0] *= k; ts[1] *= k }
    },
    (i, t) => { // a reader's highlighter, then the check
      const l = L[4]; take(l, i); const c = t % 8
      if (inT(l, 'words', i)) { const r = l.row[i - l.tag.words[0]], s = c * 7.5 - 2, near = Math.exp(-((s - r) ** 2) * .9), keep = (r === 9 || r === 10) ? smooth((s - r) / 1.5) * (1 - smooth((c - 7.2) / .6)) : 0; tp[2] += near * .22 + keep * .3; tmpC.setRGB(tc[0], tc[1], tc[2]).lerp(YEL, clamp(near * .5 + keep)); setC(tmpC); ts[1] += keep * .07 }
      else if (inT(l, 'tick', i)) { const k = i - l.tag.tick[0], a = clamp((c - 3.6) * 3 - k * .12), s = (a < 1 ? a * (1 + bell(a) * .8) : 1) * (1 - smooth((c - 7.2) / .5)); ts[0] *= s * 1.6; ts[1] *= s * 1.6; ts[2] *= s; tp[0] = -1.75 + (tp[0] + 1.75) * 1.6; tp[1] = -2.6 + (tp[1] + 2.6) * 1.6 }
    },
    (i, t) => { // 616 pages, searched
      const l = L[5]; take(l, i); if (i >= 616) return
      const x = i % 28, y = Math.floor(i / 28), idle = Math.sin(x * .35 + t * .9) * Math.cos(y * .4 - t * .6) * .14; tp[2] += idle
      if (ask >= 0) { const hitp = ASK[ask][1].includes(i + 1), s = askT * 24 - 1, near = Math.exp(-((s - y) ** 2) * .5); tp[2] += near * .8; tmpC.setRGB(tc[0], tc[1], tc[2]); if (hitp) { const k = smooth((s - y) / 2); tmpC.lerp(YEL, k); tp[2] += k * 2.6 + Math.sin(t * 3) * .06 * k; const z = 1 + k * 1.25; ts[0] *= z; ts[1] *= z; const n = ASK[ask][1], o = n.indexOf(i + 1); if (n.length > 1 && o > 0) tp[0] += k * .42 * (o - n.length / 2) } else { tmpC.lerp(tmp2.set('#C24A60'), smooth((s - y) / 3) * .75).lerp(WHT, near * .7) } setC(tmpC) }
    },
    (i, t) => { // the cut blocks fall away, wait, and return
      const l = L[6]; take(l, i); if (i >= 200 || !l.gone[i]) return
      const c = t % 9, k = i % 100, a = Math.max(0, c - 1.2 - (99 - k) * .016), back = smooth((c - 7.6) / 1.2), r = i * 4
      if (a > 0) { const vx = (rnd[r] - .5) * 5, vz = 2 + rnd[r + 1] * 5, y0 = tp[1], fallen = Math.max(y0 + 2.2 * a - 7 * a * a, -9), h = a; tp[0] = mix(tp[0] + vx * h, tp[0], back); tp[1] = mix(fallen, y0, back); tp[2] = mix(vz * h, 0, back); qa.setFromEuler(eul.set(h * 4 * (1 - back), h * 3 * (rnd[r + 2] - .5) * (1 - back), 0)); tq[0] = qa.x; tq[1] = qa.y; tq[2] = qa.z; tq[3] = qa.w; if (innerWidth < 821) { const z = Math.max(1 - Math.min(a, 1) * (1 - back) * 1.5, .001); ts[0] *= z; ts[1] *= z; ts[2] *= z } }
    },
    (i, t) => { // city
      const l = L[7]; take(l, i)
      if (inT(l, 'towers', i)) { const o = l.owner[i - l.tag.towers[0]]; if (o === hot) { setC(YEL); ts[0] *= 1.12; ts[2] *= 1.12 } } else if (inT(l, 'stars', i)) { const s = .6 + .4 * Math.sin(t * 2 + i); ts[0] *= s; ts[1] *= s } else if (i < l.tag.tiles[1] && i === hot) setC(YEL)
    },
    (i, t) => { const l = L[8]; take(l, i); if (i < l.tag.letters[1]) { const w = Math.sin(tp[0] * .7 - t * 1.6 + tp[1] * .3); tp[2] += w * .28; tp[1] += w * .07 } }
  ]
  const tmp2 = new T.Color(), eul = new T.Euler(), a13 = new Float32Array(13)

  // ---- sizes
  let wide = true, W = 1, H = 1
  function size() { W = innerWidth; H = innerHeight; wide = W > 820; gl.setPixelRatio(Math.min(devicePixelRatio, wide ? 1.75 : 1.6) * quality); gl.setSize(W, H, false); cam.aspect = W / H; box = mids() }
  let quality = 1; size(); addEventListener('resize', size); new ResizeObserver(() => { box = mids() }).observe(document.body)
  const cols = secs.map(s => new T.Color(s.dataset.bg)), bg = scene.background

  let last = performance.now(), T0 = 0, tuned = false, tried = 0, before = 0, sumT = 0, cnt = 0, active = -1, intro = calm ? 1 : 0
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; step(dt)
    // if a machine can't keep up, draw fewer pixels; if that doesn't help, pixels weren't the problem, so put them back
    if (T0 > 3 && !tuned && document.visibilityState === 'visible') {
      sumT += dt; if (++cnt === 45) {
        const avg = sumT / cnt; sumT = cnt = 0
        if (tried && avg > before * .85) { quality = tried; tuned = true; size() }
        else if (avg < .024 || quality < .6) tuned = true
        else { before = avg; tried = quality; quality -= .25; size() }
      }
    }
  }
  function step(dt) {
    T0 += dt; const t = calm ? 2 : T0
    target = where(); P = calm ? Math.round(target) : P + (target - P) * (1 - Math.exp(-dt * 7)); if (Math.abs(P - target) < .0005) P = target
    intro = Math.min(1, intro + dt / 2.6)
    const k = Math.min(Math.floor(P), L.length - 2), f = P - k, near = Math.round(target)
    if (near !== active) { active = near; secs.forEach((s, i) => s.classList.toggle('on', i === near)); document.body.classList.toggle('onlight', secs[near].classList.contains('light')); document.body.classList.toggle('past', near > 0); if (near === 5 && ask < 0) setTimeout(() => { if (active === 5 && ask < 0) pick(0) }, 900) }
    simulate(dt, t)
    sorted += (sortTo - sorted) * (1 - Math.exp(-dt * 2.4)); if (near === 3 && sortAuto) { sortWait += dt; if (sortWait > 2.2) { sortTo = 1; sortAuto = false; $('#sort').textContent = 'Mess them up' } }
    askT += dt

    // camera: fit each scene beside its words
    const v0 = VIEW[k], v1 = VIEW[k + 1], e = smooth(f), fit = v => { const vw = wide ? (v.side === 1 ? .54 : .94) : (v.side ? .98 : .96), vh = wide ? (v.side === 1 ? .82 : .66) : (v.side === 1 ? .43 : .5), tan = Math.tan(cam.fov * Math.PI / 360); return Math.max(v.h / vh / (2 * tan), v.w / vw / (2 * tan * cam.aspect)) }
    const dist = mix(fit(v0), fit(v1), e) + bell(f) * 3
    const sx = v => wide ? .225 * v.side : 0, sy = v => wide ? (v.up || 0) : (v.side === 1 ? .24 : v.up > 0 ? .16 : -.05)
    cam.position.set(0, 0, dist); cam.setViewOffset(W, H, -W * mix(sx(v0), sx(v1), e), -H * -mix(sy(v0), sy(v1), e), W, H)
    ptr.x += ((ptr.in ? ptr.nx : 0) - ptr.x) * .06; ptr.y += ((ptr.in ? ptr.ny : 0) - ptr.y) * .06
    const spin = calm ? 0 : Math.sin(T0 * .25) * .05
    world.rotation.set(mix(v0.b, v1.b, e) - ptr.y * .07, mix(v0.a, v1.a, e) + ptr.x * .16 + spin + bell(f) * .5, 0); world.position.set((Math.random() - .5) * shake * .4, -mix(v0.y, v1.y, e) + (Math.random() - .5) * shake * .4, 0); shake *= Math.exp(-dt * 5); if (shake < .01) shake = 0
    bg.copy(cols[k]).lerp(cols[k + 1], smooth((f - .2) / .6)); scene.fog.color.copy(bg); scene.fog.near = dist + 7; scene.fog.far = dist + 34; world.updateMatrixWorld()
    hemi.intensity = mix(...[k, k + 1].map(i => i === 7 ? 1.7 : 2.1), e)

    // pointer in this scene's space
    const pl = ptr.in ? toWorld(ptr.nx, ptr.ny) : null; if (pl) local.copy(pl); else local.set(99, 99, 0)
    if (near === 7) pickDay()
    const push = P > .6 ? 1 : 0; if (pulse) { pulse.t += dt; if (pulse.t > 1.6) pulse = null }

    for (let i = 0; i < N; i++) {
      live[k](i, t); let g = 0
      if (f > 0) {
        const d = rnd[i * 4] * .38, h = smooth(clamp((f - d) / .62)); g = bell(h)
        a13[0] = tp[0]; a13[1] = tp[1]; a13[2] = tp[2]; qa.set(tq[0], tq[1], tq[2], tq[3]); a13[7] = ts[0]; a13[8] = ts[1]; a13[9] = ts[2]; a13[10] = tc[0]; a13[11] = tc[1]; a13[12] = tc[2]; qc.copy(qa)
        live[k + 1](i, t); qb.set(tq[0], tq[1], tq[2], tq[3]); qc.slerp(qb, h)
        for (let a = 0; a < 3; a++) { tp[a] = mix(a13[a], tp[a], h); ts[a] = mix(a13[7 + a], ts[a], h); tc[a] = mix(a13[10 + a], tc[a], h) }
        const an = rnd[i * 4 + 1] * 6.283 + f * 4, r = g * (1.4 + rnd[i * 4 + 2] * 3.2); tp[0] += Math.cos(an) * r; tp[1] += Math.sin(an) * r; tp[2] += g * (rnd[i * 4 + 3] * 6 - 1)
        ax.set(rnd[i * 4] - .5, rnd[i * 4 + 1] - .5, rnd[i * 4 + 2] - .5).normalize(); qb.setFromAxisAngle(ax, g * 2.6); qc.premultiply(qb)
      } else qc.set(tq[0], tq[1], tq[2], tq[3])
      if (intro < 1 && k === 0) { // first load: the bridge is delivered in pieces
        const u = i < NB_ ? clamp((intro - .25 - (i / NB_) * .4) / .3) : clamp((intro - rnd[i * 4] * .3) / .35), b = 1 - (1 - u) ** 3; tp[1] += (1 - b) * (i < NB_ ? 11 + rnd[i * 4 + 1] * 5 : -5); if (i < NB_) { qb.setFromAxisAngle(ax.set(.3, .2, 1).normalize(), (1 - b) * 3); qc.premultiply(qb) }
      }
      // blocks shy away from the pointer
      const j = i * 3; let fx = 0, fy = 0, fz = 0
      if (push && ts[0] < 1.6) { const dx = tp[0] - local.x, dy = tp[1] - local.y, d2 = dx * dx + dy * dy; if (d2 < 3.2 && Math.abs(tp[2]) < 3.4) { const w = (1 - d2 / 3.2) ** 2; fx = dx * w * .55; fy = dy * w * .55; fz = w * (k > 6 || near === 8 ? 1.6 : .75) } if (pulse) { const px = tp[0] - pulse.x, py = tp[1] - pulse.y, d = Math.hypot(px, py), w = Math.exp(-((d - pulse.t * 9) ** 2) * .7) * (1 - pulse.t / 1.6); fz += w * 2.2; fx += px / (d + .1) * w * .5; fy += py / (d + .1) * w * .5 } }
      const s = 1 - Math.exp(-dt * 11); off[j] += (fx - off[j]) * s; off[j + 1] += (fy - off[j + 1]) * s; off[j + 2] += (fz - off[j + 2]) * s
      write(i, tp[0] + off[j], tp[1] + off[j + 1], tp[2] + off[j + 2], qc, ts[0], ts[1], ts[2]); C[j] = tc[0]; C[j + 1] = tc[1]; C[j + 2] = tc[2]
    }
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true

    // the phone rides along with the knot
    const kp = 1 - clamp(Math.abs(P - 2) * 1.7), ke = smooth(kp); phone.visible = kp > 0; phone.scale.setScalar(.5 + ke * .34); phone.position.set(0, (1 - ke) * (P < 2 ? -11 : 11), 1.4 + ke * .4); phone.rotation.set(Math.sin(T0 * .7) * .04, (1 - ke) * 3 - .12 + Math.sin(T0 * .5) * .16 + ptr.x * .25, Math.sin(T0 * .6) * .02)
    const sl = (T0 / 2.8) % 4; screens.forEach((m, i) => { const d = (sl - i + 4) % 4; m.material.opacity = d < 1 ? smooth(d * 5) : d < 1.3 ? 1 : 0; m.position.z = .222 + (d < 1 ? .008 : 0) })
    if (!window.dry) gl.render(scene, cam)
  }
  let sortWait = 0
  function write(i, x, y, z, Q, sx, sy, sz) { // position, rotation and size straight into the matrix
    const o = i * 16, x2 = Q.x + Q.x, y2 = Q.y + Q.y, z2 = Q.z + Q.z, xx = Q.x * x2, xy = Q.x * y2, xz = Q.x * z2, yy = Q.y * y2, yz = Q.y * z2, zz = Q.z * z2, wx = Q.w * x2, wy = Q.w * y2, wz = Q.w * z2
    M[o] = (1 - yy - zz) * sx; M[o + 1] = (xy + wz) * sx; M[o + 2] = (xz - wy) * sx; M[o + 4] = (xy - wz) * sy; M[o + 5] = (1 - xx - zz) * sy; M[o + 6] = (yz + wx) * sy; M[o + 8] = (xz + wy) * sz; M[o + 9] = (yz - wx) * sz; M[o + 10] = (1 - xx - yy) * sz; M[o + 12] = x; M[o + 13] = y; M[o + 14] = z; M[o + 15] = 1
  }

  // ---- bridge physics: a static solve for the forces, a springy approach to the shape
  const dm = new T.Object3D(), place = d => { d %= 2; return (d < 1 ? d : 2 - d) * 22 - 11 }; let drive = .2
  function simulate(dt, t) {
    const show = 1 - smooth(P * 3); truck.visible = wm.visible = show > 0; truck.scale.setScalar(Math.max(show, .001)); if (!show) return
    // the truck waits on the bank while anything is on the deck
    const next = drive + dt * .09, tx1 = place(next), wait = (weights.length || broken) && Math.abs(tx1) < 7.2 && Math.abs(place(drive)) >= 7.2
    if (!wait && !(broken && Math.abs(place(drive)) < 7.2)) drive = next + (weights.length && Math.abs(tx1) < 7.2 ? dt * .3 : 0)
    const tx = place(drive), dir = drive % 2 < 1 ? 1 : -1, onDeck = Math.abs(tx) < 6 && intro > .95 && !broken
    const loads = weights.filter(w => w.on).map(w => [w.x, 1]); if (onDeck) loads.push([tx, 1.6]); const r = solve(loads); force = r.force
    for (let i = 0; i < U.length; i++) { UV[i] += ((r.u[i] * .62 - U[i]) * 210 - UV[i] * 9) * dt; U[i] += UV[i] * dt }
    let worst = 0; members.forEach((_, i) => { shown[i] += (force[i] - shown[i]) * (1 - Math.exp(-dt * 10)); worst = Math.max(worst, Math.abs(force[i])) })
    for (const w of weights) {
      if (w.free) { w.v -= 17 * dt; w.y += w.v * dt; w.x += w.vx * dt; w.r += w.vr * dt; if (w.y < -2.6 && !w.wet) { w.wet = true; ripple.push({ x: w.x, z: 0, t: 0, a: 1 }); w.v *= .25 } if (w.wet) w.v = Math.max(w.v, -1.6); continue }
      const rest = .6 + w.h * .8 + sagAt(w.x); if (!w.on) { w.v -= 26 * dt; w.y += w.v * dt; if (w.y <= rest) { w.on = true; w.y = rest; w.r = 0; const nd = Math.round((w.x + 6) / 2); UV[nd * 2 + 1] -= 3.4; shake = Math.max(shake, .22); thud(120 - w.h * 8, .22, .7); say(lines[Math.min(weights.filter(q => q.on).length, lines.length - 1)]) } } else w.y = rest
    }
    if (!broken && worst > LIMIT && weights.some(w => w.on)) snap()
    if (broken) {
      broken += dt
      for (let i = 0; i < NB_; i++) { const j = i * 3; if (fall.p[j + 1] > -5) { fall.v[j + 1] -= 15 * dt; for (let a = 0; a < 3; a++) fall.p[j + a] += fall.v[j + a] * dt; if (fall.p[j + 1] < -2.8 && fall.v[j + 1] < -2.5) { if (ripple.length < 14) ripple.push({ x: fall.p[j], z: fall.p[j + 2], t: 0, a: .7 }); fall.v[j] *= .3; fall.v[j + 1] = -1.4; fall.v[j + 2] *= .3; for (let a = 0; a < 3; a++) fall.w[j + a] *= .3 } ax.set(fall.w[j], fall.w[j + 1], fall.w[j + 2]); const wl = ax.length(); if (wl > .001) { qb.setFromAxisAngle(ax.divideScalar(wl), wl * dt); fall.q[i].premultiply(qb) } } }
      if (broken > 2.6) { if (!fixing) { weights = []; U.fill(0); UV.fill(0) } fixing = Math.min(1, fixing + dt / 1.5) }
      if (fixing >= 1) { broken = fixing = 0; say('Rebuilt. Same blocks, same bridge. Again, or scroll on?') }
    }
    ripple.forEach(q => q.t += dt); ripple = ripple.filter(q => q.t < 3)
    truck.position.set(tx, .2 + (Math.abs(tx) < 6 ? (broken ? -99 : sagAt(tx)) : 0), 0); truck.rotation.y = dir > 0 ? 0 : Math.PI; if (intro < .95) truck.visible = false
    for (let i = 0; i < WMAX; i++) { const w = weights[i]; if (w) { dm.position.set(w.x, w.y, w.z); dm.rotation.set(0, 0, w.r); dm.scale.setScalar(show) } else dm.scale.setScalar(0); dm.updateMatrix(); wm.setMatrixAt(i, dm.matrix) } wm.instanceMatrix.needsUpdate = true
  }
  const tv = new T.Vector3(), fmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' })
  function pickDay() { // nearest tower to the pointer on screen
    if (ptr.in && ptr.nx > (wide ? -.05 : -1)) { let b = 9; L[7].tiles.forEach((d, i) => { if (!d.n) return; for (const u of [0, .5, 1]) { tv.set(d.x, -2.5 + d.n * .165 * u, d.z).applyMatrix4(world.matrixWorld).project(cam); const e = Math.hypot((tv.x - ptr.nx) * cam.aspect, tv.y - ptr.ny); if (e < b) { b = e; if (e < .12) hot = i } } }) }
    if (hot !== hotKey) { hotKey = hot; const d = L[7].tiles[hot]; $('#day').textContent = `${fmt.format(d.t)}: ${d.n} contribution${d.n === 1 ? '' : 's'}${d === best ? ', my busiest day' : ''}.` }
  }
  if (new URLSearchParams(location.search).has('shot')) { window.step = step; window.jump = p => { scrollTo(0, p); }; window.drop = drop; window.settle = (s, d = 1 / 30) => { for (let i = 0; i < s / d; i++) step(d) }; step(1 / 30) } else gl.setAnimationLoop(frame)
}
