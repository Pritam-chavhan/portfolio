import { Quaternion, Euler, Color } from 'three'
import { nodes, members, SPAN } from './truss.js'
export const N = 900
const q = new Quaternion(), e = new Euler(), c = new Color()
let seed = 11
const R = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647) }

// A layout is N slots: position, rotation, size, colour. Every scene is one of these.
export class Layout {
  constructor() { this.p = new Float32Array(N * 3); this.q = new Float32Array(N * 4); this.s = new Float32Array(N * 3); this.c = new Float32Array(N * 3); this.k = 0; this.tag = {} }
  put(x, y, z, sx, sy, sz, col, rx = 0, ry = 0, rz = 0) {
    const i = this.k++; if (i >= N) throw Error('too many blocks')
    this.p.set([x, y, z], i * 3); q.setFromEuler(e.set(rx, ry, rz)); this.q.set([q.x, q.y, q.z, q.w], i * 4)
    this.s.set([sx, sy, sz], i * 3); c.set(col); this.c.set([c.r, c.g, c.b], i * 3); return i
  }
  mark(name, fn) { const a = this.k; fn(); this.tag[name] = [a, this.k] }
  rest(col = '#ffffff', y = -3.4) { // spare blocks shrink out of sight until they're needed
    this.tag.rest = [this.k, N]
    while (this.k < N) this.put(R(-6, 6), y + R(-.2, .2), R(-5, -2), .001, .001, .001, col)
    return this
  }
}
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(b[0] - a[0], b[1] - a[1]), Math.atan2(b[1] - a[1], b[0] - a[0])]

export function bridge() {
  const L = new Layout()
  L.mark('members', () => { for (const z of [-1.1, 1.1]) for (const [a, b] of members) { const [x, y, l, r] = mid(nodes[a], nodes[b]); L.put(x, y, z, l + .1, .17, .17, '#fff', 0, 0, r) } })
  L.mark('cross', () => { for (const nd of nodes) L.put(nd[0], nd[1], 0, .15, .15, 2.35, '#B9CCFF') })
  L.mark('deck', () => { for (let i = 0; i < 30; i++) L.put(-SPAN / 2 + (i + .5) * SPAN / 30, .14, 0, .36, .1, 1.9, i % 2 ? '#DDE6FF' : '#C6D5FF') })
  L.mark('piers', () => { for (const s of [-1, 1]) for (let j = 0; j < 5; j++) L.put(s * 6.1, -.42 - j * .62, 0, .9 + j * .1, .56, 2.7 + j * .1, '#9DB6FF') })
  L.mark('banks', () => { for (const s of [-1, 1]) for (let j = 0; j < 14; j++) { const w = R(1.4, 2.6); L.put(s * (8.2 + (j % 5) * 2), -.62 - R(0, .25) - (j > 4 ? 1.1 : 0), (j % 3 - 1) * 2.2, 2.4, j > 4 ? 2 : 1, 2.4, ['#2FA866', '#38BB74', '#279457'][j % 3]) } })
  L.mark('water', () => { for (let z = 0; z < 19; z++) for (let x = 0; x < 38; x++) L.put((x - 18.5) * .98, -3.1, (z - 11) * .98, .92, .5, .92, ['#2458EA', '#2D63F4', '#1D4EDB'][(x * 7 + z * 13) % 3]) })
  return L.rest('#2D63F4', -4)
}

export function brain() {
  const L = new Layout(), lay = [3, 5, 6, 6, 4, 1], pts = []
  lay.forEach((n, l) => { pts.push([]); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + l * .5, r = n === 1 ? 0 : 1 + n * .3; pts[l].push([-5.4 + l * 2.16, Math.sin(a) * r, Math.cos(a) * r * .8]) } })
  L.mark('nodes', () => pts.forEach((a, l) => a.forEach(([x, y, z]) => L.put(x, y, z, l === 5 ? 1.1 : .52, l === 5 ? 1.1 : .52, l === 5 ? 1.1 : .52, '#fff', .4, .5, .2))))
  L.layer = []; pts.forEach((a, l) => a.forEach(() => L.layer.push(l)))
  L.mark('wires', () => { for (let l = 0; l < 5; l++) for (const a of pts[l]) for (const b of pts[l + 1]) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d); L.put((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, n, .035, .035, '#5C86FF', 0, -Math.atan2(d[2], Math.hypot(d[0], 0)), Math.asin(d[1] / n)); fixDir(L, L.k - 1, d, n); L.layer.push(l) } })
  L.mark('dust', () => { while (L.k < N) { const a = R(-1.15, 1.9), u = R(-1, 1), r = R(6.6, 11.5), s = R(.04, .13), w = Math.sqrt(1 - u * u); L.put(Math.cos(a) * w * r, u * r * .8, Math.sin(a) * w * r - 3, s, s, s, R() < .2 ? '#FFCF2E' : '#7FA0FF', R(0, 3), R(0, 3)) } })
  return L
}
import { Vector3 } from 'three'
const X = new Vector3(1, 0, 0), D = new Vector3()
function fixDir(L, i, d, n) { q.setFromUnitVectors(X, D.set(d[0] / n, d[1] / n, d[2] / n)); L.q.set([q.x, q.y, q.z, q.w], i * 4) }

export function trefoil() {
  const L = new Layout(), K = t => [Math.sin(t) + 2 * Math.sin(2 * t), Math.cos(t) - 2 * Math.cos(2 * t), -Math.sin(3 * t) * 1.15], S = 1.98, steps = 142, ring = 6
  L.mark('knot', () => {
    for (let i = 0; i < steps; i++) {
      const t = i / steps * Math.PI * 2, a = K(t), b = K(t + .01), T = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), U = new Vector3(0, 0, 1).cross(T).normalize(), V = T.clone().cross(U)
      for (let j = 0; j < ring; j++) { const g = j / ring * 6.283 + i * .11, r = .72, x = a[0] * S + (U.x * Math.cos(g) + V.x * Math.sin(g)) * r, y = a[1] * S + (U.y * Math.cos(g) + V.y * Math.sin(g)) * r, z = a[2] * S + (U.z * Math.cos(g) + V.z * Math.sin(g)) * r; L.put(x, y, z - 3, .45, .45, .45, ['#8B74FF', '#7D63FF', '#9C88FF'][(i + j) % 3], g, t, 0) }
    }
  })
  L.mark('mail', () => { for (let i = 0; i < 26; i++) L.put(-7, 0, 0, .8, .54, .07, i % 4 ? '#fff' : '#FFB020') })
  return L.rest('#8B74FF', -6)
}

const NOTE = ['#FFCF2E', '#FF92BE', '#6FD3AE', '#7FA8FF']
export function board() {
  const L = new Layout(); L.a = []; L.b = []
  const per = [0, 0, 0, 0]
  L.mark('notes', () => {
    for (let i = 0; i < 48; i++) {
      const g = Math.floor(R(0, 3.999)), full = per[g] >= 12, k = full ? per.findIndex(n => n < 12) : g, n = per[k]++
      const A = [R(-5.6, 5.6), R(-3.7, 3.7), .25 + i * .012, R(-.35, .35)], B = [(k % 2 ? 3.05 : -3.05) + (n % 4 - 1.5) * 1.24, (k < 2 ? 2.1 : -2.1) + (1 - Math.floor(n / 4)) * 1.2, .25, 0]
      L.a.push(A); L.b.push(B); L.put(A[0], A[1], A[2], 1.08, 1.04, .07, NOTE[k], 0, 0, A[3])
    }
  })
  L.mark('frames', () => { for (const [x, y, k] of [[-3.05, 2.1, 0], [3.05, 2.1, 1], [-3.05, -2.1, 2], [3.05, -2.1, 3]]) for (const [dx, dy, w, h] of [[0, 1.98, 5.5, .07], [0, -1.98, 5.5, .07], [-2.72, 0, .07, 4], [2.72, 0, .07, 4]]) L.put(x + dx, y + dy, .2, w, h, .07, '#1440C4') })
  L.mark('grid', () => { for (let y = 0; y < 19; y++) for (let x = 0; x < 38; x++) L.put((x - 18.5) * .72, (y - 9) * .72, -.4, .07, .07, .04, '#A9BDF2') })
  return L.rest('#A9BDF2', -8)
}

export function rules() {
  const L = new Layout(); L.row = []
  L.mark('sheets', () => { for (let i = 0; i < 6; i++) L.put(-2.9 + i * .07, .1 - i * .06, -.12 - i * .16, 5.9, 7.9, .1, i ? '#DCEBE6' : '#fff', 0, 0, i ? R(-.035, .035) : 0) })
  L.mark('words', () => { for (let r = 0; r < 24; r++) { let x = -5.4; const end = r % 6 === 5 ? -2.4 : -.45; while (x < end - .2) { const w = Math.min(R(.24, .8), end - x); L.put(x + w / 2, 3.45 - r * .293, .02, w, .12, .07, r % 6 ? '#8FB0A7' : '#29574C'); L.row.push(r); x += w + .13 } } })
  L.mark('tick', () => { const g = [[0, 0], [1, -1], [2, -2], [3, -1], [4, 0], [5, 1], [6, 2]]; for (const [x, y] of g) for (const d of [0, 1]) L.put(-1.75 + x * .2, -2.6 + y * .2 + d * .2, .5, .19, .19, .24, '#FFCF2E') })
  L.mark('house', () => {
    const X0 = 3.7, w = 4, d = 3, by = -3.6, B = ['#E9734E', '#F08562', '#D9623E']
    for (let c = 0; c < 9; c++) for (const side of [0, 1, 2, 3]) { const long = side < 2, n = long ? 9 : 6, len = (long ? w : d) / n; for (let i = 0; i < n; i++) { const o = (i + .5 + (c % 2 ? .0 : .0)) * len - (long ? w : d) / 2; if (side === 0 && c < 5 && i > 5 && i < 8) continue; if (side === 0 && c > 3 && c < 7 && i > 0 && i < 4) continue; L.put(X0 + (long ? o : (side === 2 ? -1 : 1) * w / 2), by + .15 + c * .32, long ? (side ? -1 : 1) * d / 2 : o, long ? len - .035 : .3, .29, long ? .3 : len - .035, B[(c * 3 + i * 5 + side) % 3]) } }
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) L.put(X0 - w / 2 + (i + .5) * w / 8 + 0, by + 3.05 + (3 - j) * .34, s * (j + .5) * .47, w / 8 - .02, .1, .56, (i + j) % 2 ? '#2B4FA8' : '#23428F', s * .63)
  })
  L.mark('plot', () => { const x = 3.7, y = -3.72; for (const [a, b, sx, sz] of [[0, 2.7, 6, .1], [0, -2.7, 6, .1], [-3, 0, .1, 5.4], [3, 0, .1, 5.4]]) L.put(x + a, y, b, sx, .08, sz, '#FFCF2E'); L.put(x, y - .1, 0, 6.6, .1, 6, '#1B8A76') })
  return L.rest('#1B8A76', -6)
}

export function pages() { // 28 by 22 is exactly 616
  const L = new Layout(), cols = 28, rows = 22, r = 13
  L.mark('pages', () => { for (let i = 0; i < 616; i++) { const x = i % cols, y = Math.floor(i / cols), a = (x - (cols - 1) / 2) * .0335; L.put(Math.sin(a) * r, (10.5 - y) * .405, r - Math.cos(a) * r - 1.5, .33, .345, .06, '#F3A8B4', 0, -a) } })
  return L.rest('#C94A63', -6)
}

export function walls() { // two walls of 100: what is left after the cut
  const L = new Layout(); L.gone = []
  const wall = (x0, cut, col, dark) => { for (let i = 0; i < 100; i++) { const x = i % 10, y = Math.floor(i / 10), out = i >= 100 - cut; L.gone.push(out); L.put(x0 + (x - 4.5) * .54, -2.7 + y * .54, 0, .5, .5, .5, (x + y) % 2 ? col : dark) } }
  L.mark('walls', () => { wall(-3.1, 66, '#1440C4', '#1B4AD6'); wall(3.1, 40, '#0A1B54', '#122668') })
  L.mark('floor', () => L.put(0, -3.07, 0, 12.6, .12, 4.4, '#FFE07A'))
  return L.rest('#E8B400', -4.6)
}

export function city(days) {
  const L = new Layout(), day = 864e5, first = Date.UTC(2026, 8, 27), last = Date.UTC(2026, 11, 24), G = ['#1F8A4A', '#2FB863', '#5BEB86']
  L.tiles = []; L.owner = []
  const all = []; for (let t = first; t <= last; t += day) all.push(t)
  const at = i => [(Math.floor(i / 7) - 6) * .86, (i % 7 - 3) * .86]
  L.mark('tiles', () => all.forEach((t, i) => { const [x, z] = at(i), k = new Date(t).toISOString().slice(0, 10); L.tiles.push({ t, n: days[k] || 0, x, z }); L.put(x, -2.6, z, .78, .14, .78, days[k] ? '#17633A' : '#1A2A66') }))
  L.mark('towers', () => L.tiles.forEach((d, i) => { for (let j = 0; j < d.n; j++) { L.owner.push(i); L.put(d.x, -2.46 + j * .165, d.z, .6, .13, .6, j === d.n - 1 ? '#B6FFCB' : G[Math.min(2, Math.floor(d.n / 12))]) } }))
  L.total = L.owner.length
  L.mark('stars', () => { while (L.k < N) { const s = R(.03, .09); L.put(R(-22, 22), R(-3, 12), R(-20, -9), s, s, s, '#DCE6FF') } })
  return L
}

export function words(text) { // sample real letterforms, then stand a block on each point
  const L = new Layout(), W = 560, H = 300, cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = cv.getContext('2d', { willReadFrequently: true })
  g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.font = '900 150px Overpass, sans-serif'; g.textAlign = 'center'; text.forEach((t, i) => g.fillText(t, W / 2, 128 + i * 132))
  const d = g.getImageData(0, 0, W, H).data; let pts, st = 5
  for (; ; st += .2) { pts = []; for (let y = 0; y < H; y += st) for (let x = 0; x < W; x += st) if (d[(Math.floor(y) * W + Math.floor(x)) * 4] > 128) pts.push([x, y]); if (pts.length <= N) break }
  const k = 13 / W
  L.mark('letters', () => pts.forEach(([x, y], i) => L.put((x - W / 2) * k, (H / 2 - y) * k + .3, 0, st * k * .92, st * k * .92, .42, (i * 7) % 9 ? '#fff' : '#FFCF2E')))
  return L.rest('#8FAEFF', -5)
}
