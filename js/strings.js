// Shared by the bridge and the little harp: when does a moving finger cross a string,
// and how does a ringing string look.

// Does the finger's path from (x0,y0) to (x1,y1) cross the string from (ax,ay) to (bx,by)?
// Testing the whole path, not just where the finger is now, means a fast sweep can't
// jump over a string between two frames. Returns +1 or -1 for the direction, or 0.
export function crosses (x0, y0, x1, y1, ax, ay, bx, by) {
  const d1 = side(ax, ay, bx, by, x0, y0), d2 = side(ax, ay, bx, by, x1, y1)
  if (d1 * d2 > 0 || (d1 === 0 && d2 === 0)) return 0
  const d3 = side(x0, y0, x1, y1, ax, ay), d4 = side(x0, y0, x1, y1, bx, by)
  if (d3 * d4 > 0) return 0
  return d1 < 0 ? 1 : -1
}
const side = (ax, ay, bx, by, px, py) => Math.sign((bx - ax) * (py - ay) - (by - ay) * (px - ax))

// Draw a string between two ends, bowed by its first two modes of vibration.
export function vibrate (ctx, ax, ay, bx, by, amp, age, hz) {
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len
  ctx.beginPath(); ctx.moveTo(ax, ay)
  if (Math.abs(amp) < .3) { ctx.lineTo(bx, by); ctx.stroke(); return }
  const w = 2 * Math.PI * hz * age, n = 28
  for (let i = 1; i <= n; i++) {
    const s = i / n
    const off = amp * (Math.sin(Math.PI * s) * Math.cos(w) + .3 * Math.sin(2 * Math.PI * s) * Math.cos(w * 2.01 + 1))
    ctx.lineTo(ax + dx * s + nx * off, ay + dy * s + ny * off)
  }
  ctx.stroke()
}
