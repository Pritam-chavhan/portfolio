// A plane truss, solved by the stiffness method. Nothing about the bridge is keyframed.
export const NB = 7, NT = 6, SPAN = 12
export const nodes = [], members = []
for (let i = 0; i < NB; i++) nodes.push([-SPAN / 2 + i * SPAN / (NB - 1), 0])
for (let i = 0; i < NT; i++) nodes.push([-SPAN / 2 + (i + .5) * SPAN / (NB - 1), 1.75])
for (let i = 0; i < NB - 1; i++) members.push([i, i + 1])
for (let i = 0; i < NT - 1; i++) members.push([NB + i, NB + i + 1])
for (let i = 0; i < NT; i++) members.push([i, NB + i], [NB + i, i + 1])
const n = nodes.length * 2, fixed = [0, 1, (NB - 1) * 2 + 1], EA = 150
const geo = members.map(([a, b]) => { const dx = nodes[b][0] - nodes[a][0], dy = nodes[b][1] - nodes[a][1], L = Math.hypot(dx, dy); return { a, b, c: dx / L, s: dy / L, L } })
const inv = (() => { // invert once, then every load case is one multiplication
  const K = Array.from({ length: n }, (_, i) => { const r = new Float64Array(n * 2); r[n + i] = 1; return r })
  for (const { a, b, c, s, L } of geo) { const v = [-c, -s, c, s], d = [a * 2, a * 2 + 1, b * 2, b * 2 + 1]; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) K[d[i]][d[j]] += EA / L * v[i] * v[j] }
  for (const f of fixed) { for (let j = 0; j < n; j++) K[f][j] = K[j][f] = 0; K[f][f] = 1 }
  for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(K[r][i]) > Math.abs(K[p][i])) p = r;[K[i], K[p]] = [K[p], K[i]]; const d = K[i][i]; for (let j = 0; j < 2 * n; j++) K[i][j] /= d; for (let r = 0; r < n; r++) if (r !== i) { const f = K[r][i]; if (f) for (let j = 0; j < 2 * n; j++) K[r][j] -= f * K[i][j] } }
  return K.map(r => r.slice(n))
})()
export function solve(loads) { // loads: [x, weight] on the deck
  const f = new Float64Array(n)
  for (const [x, w] of loads) { const p = Math.min(Math.max((x + SPAN / 2) / SPAN * (NB - 1), 0), NB - 1.001), i = Math.floor(p), t = p - i; f[i * 2 + 1] -= w * (1 - t); f[i * 2 + 3] -= w * t }
  for (const k of fixed) f[k] = 0
  const u = new Float64Array(n); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) u[i] += inv[i][j] * f[j]
  const force = geo.map(({ a, b, c, s, L }) => EA / L * ((u[b * 2] - u[a * 2]) * c + (u[b * 2 + 1] - u[a * 2 + 1]) * s))
  return { u, force } // tension is positive
}
