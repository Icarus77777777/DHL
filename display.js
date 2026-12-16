import { glass } from './weather.js'
import * as T from './three.js'
import { scene, cam, update, light, wiper } from './world.js'
import { local, works } from './vehicle.js'
import { current, pending, hand, addr, stops } from './tour.js'
import { clock, label } from './scanner.js'
import { pretty } from './input.js'
export const $ = (id) => document.getElementById(id)
const canvas = $('view'),
  map = $('map'),
  ctx = map.getContext('2d')
let renderer
try {
  renderer = new T.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true })
} catch {
  $('menu').innerHTML =
    '<article><h2>WebGL 2 fehlt</h2>Bitte Hardwarebeschleunigung aktivieren und einen aktuellen Browser verwenden.</article>'
  throw Error('WebGL 2 fehlt')
}
const reverse = new T.PerspectiveCamera(88, 1.64, 0.1, 80)
export function resize(cfg) {
  renderer.setPixelRatio(cfg.low ? 0.6 : Math.min(devicePixelRatio, 1.5))
  renderer.setSize(innerWidth, innerHeight)
  cam.aspect = innerWidth / innerHeight
  cam.fov = cfg.fov
  cam.updateProjectionMatrix()
}
export function render(s, dt, home, sign) {
  update(s, dt, home, sign)
  let v = s.v
  light.visible = !!v.light
  wiper.rotation.z = v.wipe ? Math.sin(v.swing || 0) * 0.78 : 0
  renderer.render(scene, cam)
  if (s.driving) {
    let big = v.reverse || v.camera,
      [x, z] = local(v, 0, 2.69)
    reverse.position.set(x, 2.21, z)
    reverse.rotation.set(big ? -0.38 : -0.1, v.a + Math.PI, 0, 'YXZ')
    let w = innerWidth * (big ? 0.32 : 0.17),
      h = w / 1.64,
      y = innerHeight - h - 15,
      l = (innerWidth - w) / 2
    renderer.setScissorTest(true)
    renderer.setScissor(l, y, w, h)
    renderer.setViewport(l, y, w, h)
    renderer.render(scene, reverse)
    renderer.setScissorTest(false)
    renderer.setViewport(0, 0, innerWidth, innerHeight)
  }
}
function nav(s, a) {
  let v = s.v,
    [x, z] = a.pos,
    dist = Math.hypot(x - v.x, z - v.z),
    k = Math.min(9, 110 / Math.max(1, dist))
  ctx.fillStyle = '#203b4f'
  ctx.fillRect(0, 0, 300, 300)
  ctx.save()
  ctx.translate(150, 145)
  ctx.rotate(v.a)
  ctx.translate(-v.x * k, -v.z * k)
  ctx.scale(k, k)
  ctx.fillStyle = '#668197'
  ctx.fillRect(-9, -191, 18, 208)
  if (s.detour) {
    ctx.fillStyle = '#ff614a'
    ctx.fillRect(-2.5, works.z - 1, 5, 2)
  }
  ctx.fillStyle = '#d5faff'
  for (let i = 1; i < 9; i++) ctx.fillRect(10, stops[i][3] - 3, 6, 6)
  ctx.beginPath()
  ctx.moveTo(v.x, v.z)
  if (!s.detour) ctx.lineTo(0, v.z)
  ctx.lineTo(x, z)
  ctx.strokeStyle = '#ffce31'
  ctx.lineWidth = 7 / k
  ctx.stroke()
  ctx.fillStyle = '#ffcf32'
  ctx.beginPath()
  ctx.arc(x, z, 10 / k, 0, 7)
  ctx.fill()
  ctx.restore()
  ctx.fillStyle = 'white'
  ctx.font = 'bold 23px sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('▲', 150, 152)
  ctx.fillStyle = '#112837'
  ctx.fillRect(0, 251, 300, 49)
  ctx.fillStyle = 'white'
  ctx.fillText(Math.round(dist) + ' m   ·   ' + clock(s.time + dist / 40) + ' Uhr', 150, 284)
}
function html(id, str) {
  let el = $(id)
  if (el.raw !== str) {
    el.innerHTML = str
    el.raw = str
  }
}
export function hud(s, a, ready, sign, cfg, fps) {
  let p = current(s) || pending(s),
    h = hand(s),
    v = s.v,
    dr = s.driving
  html(
    'status',
    '<b>' +
      clock(s.time) +
      '</b>　Tag ' +
      s.day +
      '　·　' +
      s.parcels.filter((e) => e.stage === 'fertig').length +
      ' / ' +
      s.parcels.length +
      (cfg.fps ? '　' + fps + ' FPS' : '') +
      (s.stamina < 99 ? '<br>Sprint ' + Math.round(s.stamina) + ' %' : ''),
  )
  html(
    'target',
    '<small>' +
      (s.phase < 5
        ? 'Depot Nord'
        : pending(s) && !current(s)
          ? 'Packstation 01'
          : p
            ? stops[p.n][2]
            : 'Rückfahrt') +
      '</small><br>' +
      (p ? addr(p) + ' · ' + p.type : 'Depot Nord'),
  )
  $('laser').hidden = !s.scanner || !h || sign || !a.text.startsWith('Barcode')
  html(
    'device',
    s.scanner || sign
      ? '<small>' +
          (s.offlineUntil ? 'Offline · ' + s.proof.filter((e) => !e.synced).length : 'Post') +
          ' • ' +
          clock(s.time) +
          '　' +
          Math.round(s.battery) +
          ' %</small><br>' +
          (p
            ? '<strong>' +
              addr(h || p) +
              '</strong><br>' +
              label(h || p) +
              '<hr>' +
              stops[(h || p).n][1] +
              '<br>' +
              (sign
                ? '<svg viewBox="0 0 200 80"><path d="M5 52 Q65 -22 43 50 T77 25 Q55 95 92 42 T115 50 L133 37 Q132 58 154 42 T190 41 M20 66 L183 55" stroke="#154185" stroke-width="3" fill="none"/></svg>'
                : a.text)
            : 'Tour abgeschlossen')
      : '',
  )
  html(
    'prompt',
    sign ? 'Unterschrift …' : (a.key && ready ? '<kbd>' + pretty(a.key) + '</kbd> ' : '') + a.text,
  )
  let keys = ['KeyW', 'KeyA', 'KeyS', 'KeyD'].map(pretty)
  html(
    'hint',
    dr
      ? keys.join('') + ' Fahren　 ' + pretty('KeyF') + ' Aussteigen　 ' + pretty('Tab') + ' Tablet'
      : pretty('KeyX') +
          ' Ziel ansehen　 ' +
          keys.join('') +
          ' Gehen　 ' +
          pretty('Tab') +
          ' Tablet　 Esc Pause',
  )
  html(
    'instruments',
    dr
      ? '<b>' +
          Math.round(Math.abs(v.s) * 3.6) +
          ' km/h</b>　' +
          (v.reverse ? 'R' : 'D') +
          '　' +
          Math.round(v.fuel) +
          ' % ' +
          (v.park ? ' Ⓟ' : '') +
          (v.ind === 1 ? ' ◀' : v.ind === 2 ? ' ▶' : '') +
          (v.light ? ' ☀' : '')
      : '',
  )
  glass(s)
  map.hidden = !dr
  if (dr) nav(s, a)
  if (!cfg.guides || s.mode === 'Hardcore' || sign) {
    html('marker', '')
    return
  }
  let [x, z] = a.pos,
    pt = new T.Vector3(x, dr ? 0.44 : 1.28, z).project(cam)
  let dx = x - cam.position.x,
    dz = z - cam.position.z,
    r = Math.hypot(dx, dz),
    side = dx * Math.cos(cam.rotation.y) - dz * Math.sin(cam.rotation.y)
  let behind = pt.z > 1 || pt.z < -1,
    el = $('marker')
  el.style.left = (behind ? (side > 0 ? 93 : 7) : Math.max(7, Math.min(93, 50 + pt.x * 50))) + '%'
  el.style.top = (behind ? 49 : Math.max(19, Math.min(71, 50 - pt.y * 50))) + '%'
  html(
    'marker',
    ready && !dr
      ? ''
      : (behind || Math.abs(pt.x) > 1 ? (side > 0 ? '▶ ' : '◀ ') : '◆ ') + Math.round(r) + ' m',
  )
}
