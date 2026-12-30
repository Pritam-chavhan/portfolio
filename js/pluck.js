// Plucked strings, synthesized with the Karplus–Strong algorithm.
// Each note is rendered once into a buffer and cached, so plucking is cheap.

let ac = null, out = null, on = false
const cache = new Map()
const listeners = new Set()

export const sound = {
  get on () { return on },
  async set (v) {
    on = v
    if (on) {
      if (!ac) setup()
      if (ac.state !== 'running') await ac.resume()
    }
    listeners.forEach(f => f(on))
  },
  toggle () { return this.set(!on) },
  listen (f) { listeners.add(f) }
}

function setup () {
  ac = new (window.AudioContext || window.webkitAudioContext)()
  // a little room: a soft feedback delay on the side, then a gentle limiter
  const dry = ac.createGain(), wet = ac.createGain(), delay = ac.createDelay(1), fb = ac.createGain(), tone = ac.createBiquadFilter()
  const comp = ac.createDynamicsCompressor()
  out = ac.createGain(); out.gain.value = .55
  delay.delayTime.value = .19; fb.gain.value = .28; tone.type = 'lowpass'; tone.frequency.value = 2400; wet.gain.value = .22
  comp.threshold.value = -14; comp.ratio.value = 6
  out.connect(dry).connect(comp)
  out.connect(delay); delay.connect(tone).connect(fb).connect(delay); tone.connect(wet).connect(comp)
  comp.connect(ac.destination)
}

// render one string: a burst of noise, fed back through a delay line and an averaging filter
function render (freq, bright) {
  const key = Math.round(freq * 10) + ':' + bright.toFixed(1)
  if (cache.has(key)) return cache.get(key)
  const sr = ac.sampleRate, secs = Math.min(3.2, 1.4 + 160 / freq), len = Math.floor(sr * secs)
  const buf = ac.createBuffer(1, len, sr), y = buf.getChannelData(0)
  // the averaging filter adds half a sample to the loop, so take it off the delay
  const N = Math.max(2, Math.round(sr / freq - .5))
  // lose a little each trip round the loop, so the note dies away over the buffer
  const decay = Math.pow(0.001, 1 / (secs * freq))
  let prev = 0
  for (let i = 0; i < N + 2; i++) { // a softer pick blurs the noise
    const r = Math.random() * 2 - 1
    prev = prev + (r - prev) * (0.25 + bright * 0.7)
    y[i] = prev
  }
  for (let i = N + 2; i < len; i++) {
    y[i] = decay * .5 * (y[i - N] + y[i - N - 1])
  }
  // fade the tail and remove any offset
  let mean = 0; for (let i = 0; i < len; i++) mean += y[i]; mean /= len
  const fade = Math.floor(sr * .25)
  for (let i = 0; i < len; i++) { y[i] -= mean; if (i > len - fade) y[i] *= (len - i) / fade }
  cache.set(key, buf)
  return buf
}

export function pluck (freq, vel = .6, pan = 0) {
  if (!on || !ac) return
  const src = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null
  src.buffer = render(freq, Math.min(1, Math.max(0, vel)))
  g.gain.value = .18 + vel * .5
  src.connect(g)
  if (p) { p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p).connect(out) } else g.connect(out)
  src.start()
}

// snap a frequency to the nearest note of a scale (semitones above the root)
export function snap (freq, root = 146.83, scale = [0, 2, 4, 7, 9]) {
  const semis = 12 * Math.log2(freq / root)
  const oct = Math.floor(semis / 12)
  let best = 0, bd = 99
  for (const s of [...scale, 12]) { const d = Math.abs(semis - oct * 12 - s); if (d < bd) { bd = d; best = s } }
  return root * 2 ** ((oct * 12 + best) / 12)
}
