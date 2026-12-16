export const clock = (t) =>
  [Math.floor(t / 60) % 24, Math.floor(t) % 60].map((n) => String(n).padStart(2, '0')).join(':')
export function label(p) {
  return '<b>' + p.id + '</b> · ' + p.kg + ' kg · ' + p.size + ' cm<br>' + p.type
}
export function tone(f = 660, d = 0.12, vol = 0.09) {
  let c = globalThis.sound
  if (!c) return
  let o = c.createOscillator(),
    g = c.createGain()
  o.connect(g)
  g.connect(c.destination)
  o.frequency.value = f
  g.gain.value = vol * (window.volume ?? 0.6)
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + d)
  o.start()
  o.stop(c.currentTime + d)
}
