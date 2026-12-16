import { tone } from './scanner.js'
let step = 0,
  rain = 0
export function ambience(s, dt) {
  let v = s.v,
    wet = s.wet || 0
  if (s.driving && v.wipe) {
    v.swing = (v.swing || 0) + dt * 5
    if (v.swing > Math.PI * 2) {
      v.swing -= Math.PI * 2
      tone(240, 0.12, 0.021)
    }
  }
  if (s.driving && v.motor) {
    step += dt
    if (step > 0.14) {
      tone(54 + Math.abs(v.s) * 3, 0.34, 0.035)
      step = 0
    }
  } else if (!s.driving) {
    if (s.moving && step <= 0) {
      tone(Math.abs(s.x) > 9 ? 145 : 98, 0.07, 0.045)
      step = 0.38
    }
    step -= dt
  }
  if (wet > 0.2 && s.driving) {
    rain -= dt
    if (rain <= 0) {
      tone(1450 + Math.random() * 800, 0.032, 0.009)
      rain = 0.1
    }
  }
}
export function glass(s) {
  let el = document.querySelector('#rain')
  el.hidden = !s.wet || !s.driving
  if (el.hidden) return
  el.style.opacity = s.wet * 0.9
  el.style.backgroundPosition = '0 ' + Math.round(s.time * 40) + 'px'
  el.style.maskImage = s.v.wipe ? 'radial-gradient(ellipse at 45% 60%,transparent 42%,black 53%)' : 'none'
}
