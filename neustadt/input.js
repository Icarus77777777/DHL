export const names = {
  KeyW: 'Vorwärts / Gas',
  KeyS: 'Zurück / Bremse',
  KeyA: 'Links',
  KeyD: 'Rechts',
  KeyF: 'Interaktion',
  KeyG: 'Ablegen',
  KeyR: 'Drehen',
  Space: 'Sprint',
  KeyC: 'Ducken',
  ShiftLeft: 'Scanner',
  Tab: 'Tablet',
  KeyI: 'Zündung',
  KeyB: 'Handbremse',
  KeyU: 'Gurt',
  KeyL: 'Licht',
  KeyV: 'Wischer',
  KeyQ: 'Blinker links',
  KeyE: 'Blinker rechts',
  KeyH: 'Hupe',
  KeyX: 'Zum Ziel schauen',
  KeyT: 'Fahrertür / Aussteigen',
  KeyM: 'Rückfahrkamera',
  KeyP: 'Scanner laden',
  KeyO: 'Falschen Karton greifen',
  ArrowLeft: 'Blick links',
  ArrowRight: 'Blick rechts',
  ArrowUp: 'Blick hoch',
  ArrowDown: 'Blick runter',
}
export let keys = {},
  bind = {}
export const pretty = (k) =>
  ({ Click: 'Klick', ShiftLeft: 'Umschalt', Space: 'Leertaste' })[bind[k] || k] ||
  (bind[k] || k).replace('Key', '')
export function clear() {
  for (let k in keys) delete keys[k]
}
export function install(c, api) {
  let drag = false,
    last = 0
  window.onkeydown = (e) => {
    if (api.remap(e.code)) return e.preventDefault()
    if (e.code === 'Escape') {
      api.pause()
      return
    }
    if (!api.live()) return
    e.preventDefault()
    if (e.repeat) return
    let k = Object.keys(names).find((a) => (bind[a] || a) === e.code)
    if (k) {
      keys[k] = true
      api.press(k)
    }
  }
  window.onkeyup = (e) => {
    for (let k in names) if ((bind[k] || k) === e.code) delete keys[k]
  }
  c.onmousedown = (e) => {
    if (api.live()) {
      drag = true
      if (!e.button && performance.now() - last > 280) {
        api.press('Click')
        last = performance.now()
      }
    }
  }
  window.onmouseup = () => (drag = false)
  window.onmousemove = (e) => {
    if (api.live() && (drag || document.pointerLockElement)) api.look(e.movementX, e.movementY)
  }
  window.onblur = () => {
    clear()
    api.pause(true)
  }
  document.onvisibilitychange = () => {
    if (document.hidden) api.pause(true)
  }
  document.onpointerlockchange = () => {
    if (!document.pointerLockElement && api.live()) api.pause(true)
  }
}
