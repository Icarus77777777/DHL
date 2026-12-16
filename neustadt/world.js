import * as T from './three.js'
import { stops, addr, hand } from './tour.js'
import { road, inside, works } from './vehicle.js'
export const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(72, 1, 0.035, 225),
  sun = new T.DirectionalLight(0xffefd4, 2.1),
  sky = new T.HemisphereLight(0xfffaff, 0xded6cc, 1.9)
scene.add(sun, sky, cam)
sun.position.set(-30, 60, -25)
scene.background = new T.Color(0x84cff8)
scene.fog = new T.FogExp2(0xbee6f6, 0.009)
const mats = {},
  cube = new T.BoxGeometry(),
  cyl = new T.CylinderGeometry(0.5, 0.5, 1, 16),
  ball = new T.DodecahedronGeometry(0.5)
export const yellow = 0xffbe05,
  ink = 0x203447,
  white = 0xfff9eb,
  red = 0xe44932,
  glass = 0x42778a
export function group(parent = scene, x = 0, y = 0, z = 0, a = 0) {
  let m = new T.Group()
  parent.add(m)
  m.position.set(x, y, z)
  m.rotation.y = a
  return m
}
export function box(parent, x, y, z, w, h, d, c, geo = cube) {
  let m = new T.Mesh(geo, (mats[c] ??= new T.MeshStandardMaterial({ color: c, roughness: 0.82 })))
  parent.add(m)
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  return m
}
const textures = new Map()
export function sign(parent, x, y, z, w, h, str, bg = '#193549', fg = '#fff', a = 0, barcode = false) {
  let key = [str, bg, fg, w, h, barcode].join('|'),
    mat = textures.get(key)
  if (!mat) {
    let cv = document.createElement('canvas')
    cv.width = 512
    cv.height = Math.max(42, Math.round((512 * h) / w))
    let ctx = cv.getContext('2d')
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, 512, cv.height)
    ctx.fillStyle = fg
    ctx.font = '900 ' + Math.floor(cv.height * (barcode ? 0.24 : 0.68)) + 'px sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(str, 256, cv.height * (barcode ? 0.23 : 0.53), 473)
    if (barcode)
      for (let i = 40; i < 470; i += 7)
        ctx.fillRect(i, cv.height * 0.46, 1 + ((i * str.charCodeAt(i % str.length)) % 6), cv.height * 0.42)
    let tx = new T.CanvasTexture(cv)
    tx.colorSpace = T.SRGBColorSpace
    tx.anisotropy = 4
    mat = new T.MeshBasicMaterial({ map: tx })
    textures.set(key, mat)
  }
  let m = new T.Mesh(plane, mat)
  parent.add(m)
  m.position.set(x, y, z)
  m.scale.set(w, h, 1)
  m.rotation.y = a
  return m
}
const plane = new T.PlaneGeometry()
let seed = 32
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const lawn = 0x91c962,
  concrete = 0xd6d2c2
box(scene, 0, -0.22, -88, 400, 0.35, 420, lawn)
box(scene, 0, -0.08, (road.end + road.start) / 2, 18, 0.16, road.start - road.end, 0x596576)
for (let z = 14; z > road.end; z -= 5) {
  box(scene, -3, 0.01, z, 0.14, 0.018, 2, white)
  for (let i of [-1, 1]) {
    box(scene, i * 10, 0.025, z, 2, 0.07, 5, concrete)
    box(scene, i * 8.6, 0.01, z, 0.12, 0.02, 5, white)
    box(scene, i * 9, 0.045, z, 0.18, 0.1, 4.96, white)
  }
}
function tree(x, z) {
  let h = 2 + rnd() * 1.4
  box(scene, x, h / 2, z, 0.45, h, 0.45, 0x956644, cyl)
  for (let j = 0; j < 3; j++)
    box(
      scene,
      x + rnd() * 1.6 - 0.8,
      h + j * 0.72,
      z,
      3.8 - j * 0.55,
      3.5,
      3.5 - j * 0.4,
      [0x328158, 0x55a551, 0x81bf49][j],
      ball,
    )
  box(scene, x, 0.02, z, 4, 0.04, 3, 0x709d54, cyl)
}
for (let j = 0; j < 62; j++) {
  let z = 26 - rnd() * 240,
    x = (rnd() > 0.5 ? 1 : -1) * (26 + rnd() * 65)
  box(scene, x, 0, z, 45, 10 + rnd() * 28, 52, 0x6da893, ball)
  box(scene, x, 17 + rnd() * 14, z, 18, 4, 9, white, ball)
}
let doors = [],
  people = [],
  colors = [0xfad190, 0xf6e7c7, 0x90d5cf, 0xffaa81, 0xd3dce7, 0x8dabbb, 0xffdfa6, 0xf5c49e, 0x77aba4]
export function person(g) {
  let b = group(g)
  box(b, 0, 1.12, 0, 0.53, 0.69, 0.36, 0x097e83)
  box(b, 0, 1.64, 0, 0.47, 0.51, 0.45, 0xf2b586, ball)
  box(b, 0, 1.83, -0.03, 0.51, 0.25, 0.49, 0x653d2e, ball)
  for (let i of [-1, 1]) {
    box(b, i * 0.09, 1.64, 0.211, 0.045, 0.045, 0.04, ink)
    box(b, i * 0.14, 0.42, 0, 0.2, 0.81, 0.26, ink)
    box(b, i * 0.32, 1.08, 0.14, 0.14, 0.5, 0.18, 0xf2b586).rotation.x = -0.5
  }
  return b
}
export function height(x, z) {
  return Math.abs(z + 84) < 1.6 ? Math.max(0, Math.min(1.6, (x - 8.9) * 0.5)) : 0
}
const solids = []
function solid(x, z, w, d) {
  solids.push([x, z, w / 2 + 0.24, d / 2 + 0.24])
}
export function free(s, x, z) {
  if (s.detour && Math.abs(x) < 2.8 && Math.abs(z - works.z) < 1.25) return false
  if (
    Math.abs(x) > 19 ||
    z > 17 ||
    z < road.end ||
    solids.some(([a, b, w, d]) => Math.abs(x - a) < w && Math.abs(z - b) < d)
  )
    return false
  let v = s.v,
    dx = x - v.x,
    dz = z - v.z,
    u = dx * Math.cos(v.a) - dz * Math.sin(v.a),
    t = dx * Math.sin(v.a) + dz * Math.cos(v.a)
  return !inside(v, x, z) || (s.doors && !s.secured && Math.abs(u) < 0.61 && t > 0.08)
}
for (let i = 0; i < 9; i++) {
  let [name, owner, area, z] = stops[i],
    h = i === 4 ? 12 : i === 5 ? 5 : 6.5,
    base = i === 4 ? 1.6 : 0
  for (let side of [-1, 1]) {
    let g = group(scene, side * 13, 0, z, (-side * Math.PI) / 2)
    box(g, 0, h / 2, -3.5, 12, h, 7, colors[side === 1 ? i : 8 - i])
    solid(side * 16.5, z, 7, 12)
    box(g, 0, h, -3.5, 12.6, 0.42, 7.6, ink)
    if (i !== 4 && i !== 5 && i !== 8)
      for (let k of [-1, 1])
        box(g, 0, h + 0.64, -3.5 + k * 1.94, 12.7, 0.35, 4.4, i % 2 ? 0xc5573c : 0x37536e).rotation.x =
          k * 0.4
    box(g, 4, h + 0.7, -4, 0.79, 2, 0.84, 0xac5843)
    for (let y = 1.65; y < h - 0.5; y += 2.95)
      for (let k of [-4, -2, 2, 4]) {
        if (y < 3 && i === 3 && k === 4) continue
        box(g, k, y, 0.06, 1.57, 1.84, 0.12, white)
        box(g, k, y, 0.14, 1.32, 1.56, 0.06, glass)
        box(g, k, y, 0.2, 0.08, 1.6, 0.07, white)
        box(g, k, y - 0.92, 0.19, 1.73, 0.14, 0.42, white)
      }
    if (side === -1 || i === 0 || i === 8) continue
    let door = (doors[i] = group(g, -0.68, base, 0.12))
    box(
      door,
      0.68,
      1.23,
      0,
      1.36,
      2.46,
      0.14,
      [red, 0x117d72, red, 0x185b97, ink, red, 0x128285, 0xab4737][i],
    )
    box(door, 1.13, 1.1, 0.12, 0.1, 0.24, 0.1, yellow)
    box(door, 0.68, 1.81, 0.08, 0.91, 0.58, 0.04, glass)
    let b = (people[i] = person(g))
    b.position.set(0, base, 0.42)
    b.visible = false
    sign(g, 0, base + 2.86, 0.28, 3.4, 0.61, name)
    sign(g, -1.06, base + 1.55, 0.29, 0.7, 0.25, owner, '#fff', '#132737')
    box(g, -1.04, base + 1.22, 0.19, 0.28, 0.31, 0.23, ink)
    box(g, -1.04, base + 1.22, 0.33, 0.13, 0.13, 0.08, yellow)
    box(g, 1.43, base + 1.05, 0.34, 0.88, 0.68, 0.44, red)
    sign(g, 1.43, base + 1.11, 0.57, 0.79, 0.22, name)
    if (i === 2) {
      box(g, 4, 2.72, 2, 4, 0.19, 4.8, ink)
      box(g, 5.75, 1.35, 4, 0.18, 2.7, 0.18, ink)
      sign(g, 4, 1.22, 0.28, 2, 0.48, 'Carport')
    }
    if (i === 3) {
      box(g, 4, 1.2, 0.23, 1.4, 2.4, 0.2, 0x337363)
      sign(g, 4, 1.63, 0.37, 1.3, 0.33, '9 · Frau Roth')
    }
    if (i === 4) {
      for (let j = 0; j < 10; j++)
        box(g, 0, (j + 1) * 0.08, 4 - j * 0.32, 3.15, (j + 1) * 0.16, 0.33, concrete)
      box(g, 0, 0.8, 0.6, 3.15, 1.6, 1.17, concrete)
      sign(g, 3, 1.5, 0.4, 2.5, 0.45, 'Aufzug defekt', '#ba351e')
    }
  }
  tree(11.5, z - 7.5)
  tree(-10.7, z - 7.4)
  box(scene, -8, 0.5, z, 0.16, 1, 0.16, ink)
  box(scene, -8, 3, z, 0.1, 6, 0.1, ink)
  box(scene, -7.45, 6, z, 1.3, 0.2, 0.38, ink)
  sign(scene, 8.85, 2.65, z - 3, 4, 0.72, area, '#2167aa')
  box(scene, 8.85, 1.3, z - 3.1, 0.1, 2.6, 0.1, ink)
  solid(8.85, z - 3, 0.12, 0.12)
}
box(scene, -3, 1, 2, 0.85, 2, 0.52, ink)
solid(-3, 2, 0.85, 0.52)
sign(scene, -3, 1.59, 2.27, 0.79, 0.37, '08:00', '#ffca11', '#142034')
sign(scene, -3, 1.16, 2.27, 0.8, 0.22, 'Stechuhr')
box(scene, -2, 0.47, 5, 2, 0.94, 0.8, 0x455665)
solid(-2, 5, 2, 0.8)
sign(scene, -2, 0.7, 4.59, 1.94, 0.39, 'Ausgabe', undefined, undefined, Math.PI)
sign(scene, -13, 4, 0, 9, 1.65, 'DHL  /  DEPOT NORD', '#ffc300', '#ba2215', Math.PI / 2)
box(scene, -4, 4.5, 4, 11, 0.33, 6, yellow)
for (let z of [1.3, 6.7]) box(scene, -8, 2.25, z, 0.25, 4.5, 0.25, ink)
let lockers = []
for (let j = 0; j < 4; j++) {
  let z = -176 + j * 1.4
  box(scene, 12.45, 1.18, z, 1, 2.36, 1.4, ink)
  let g = (lockers[j] = group(scene, 11.9, 0, z - 0.68, -Math.PI / 2))
  box(g, 0.68, 1.2, 0, 1.29, 2.2, 0.11, yellow)
  sign(g, 0.68, 1.5, 0.08, 0.8, 0.51, '0' + (j + 1))
}
solid(12.45, -174, 1, 6)
sign(scene, 11.85, 2.68, -174, 5, 0.59, 'PACKSTATION  01', undefined, undefined, -Math.PI / 2)
export const van = group(),
  hood = group(van),
  rear = [],
  wheel = group(van, -0.48, 1.35, -1.92),
  dash = group(van),
  boxes = group(),
  outline = box(van, 0, 1.18, 2.25, 1.21, 0.73, 0.51, 0x00ee99)
outline.material = new T.MeshBasicMaterial({ color: 0x38ffbd, wireframe: true })
box(van, 0, 0.39, 0, 2.19, 0.44, 5.1, yellow)
box(van, 0, 2.66, 0.25, 2.2, 0.17, 4.63, yellow)
box(van, 0, 1.59, -0.34, 2.14, 2, 0.13, ink)
box(van, 0, 0.86, -2.24, 2.18, 0.63, 0.64, yellow)
box(van, 0, 0.58, -2.57, 1.1, 0.39, 0.07, ink)
box(van, 0, 0.32, -2.58, 2.25, 0.25, 0.15, ink)
box(van, 0, 1.07, -1.99, 2.1, 0.28, 0.49, ink)
box(van, -0.48, 0.93, -0.82, 0.72, 0.24, 0.7, ink)
box(van, 0, 1.61, -2.08, 2.02, 0.92, 0.05, glass).name = 'front'
for (let i of [-1, 1]) {
  box(van, i * 1.04, 1.57, 1.09, 0.12, 2.12, 2.87, yellow)
  box(van, i * 1.04, 0.92, -1.18, 0.13, 0.79, 1.62, yellow)
  box(van, i * 1.04, 1.94, -1.2, 0.07, 1.28, 1.65, glass).name = 'front'
  box(van, i * 1.04, 1.88, -1.97, 0.13, 1.48, 0.15, yellow)
  box(van, i * 1.27, 1.62, -1.79, 0.31, 0.43, 0.15, ink)
  box(van, i * 0.81, 0.82, -2.577, 0.42, 0.26, 0.08, white)
  box(van, i * 1.13, 1.21, -0.68, 0.06, 0.09, 0.28, ink)
  sign(van, i * 1.112, 1.64, 1.09, 2.55, 0.76, '➤ POST', '#ffbf05', '#b52f20', (i * Math.PI) / 2)
  let door = group(van, i * 1.06, 0, 2.5)
  rear.push(door)
  box(door, -i * 0.53, 1.59, 0, 1.05, 2.04, 0.12, yellow)
  box(door, -i * 0.15, 1.05, 0.07, 0.17, 0.48, 0.06, red)
  box(door, -i * 0.91, 1.46, 0.09, 0.09, 0.32, 0.08, ink)
  for (let z of [-1.66, 1.71]) {
    box(van, i * 1.05, 0.47, z, 0.88, 0.3, 0.88, 0x152334, cyl).rotation.z = Math.PI / 2
    box(van, i * 1.21, 0.47, z, 0.48, 0.05, 0.48, 0xbec9c9, cyl).rotation.z = Math.PI / 2
  }
  for (let y of [0.68, 1.51]) box(van, i * 0.73, y, 1.15, 0.52, 0.09, 2.77, 0x97aaa8)
}
let rim = new T.Mesh(new T.TorusGeometry(0.245, 0.035, 7, 30), mats[ink])
wheel.add(rim)
box(wheel, 0, 0, 0, 0.48, 0.068, 0.07, ink)
const latch = box(van, 0, 1.32, 2.35, 2, 0.12, 0.1, red)
const model = new Map()
function carton(p) {
  if (model.has(p.id)) return model.get(p.id)
  let g = group(boxes)
  box(g, 0, 0, 0, 0.54, 0.39, 0.49, 0xcb8845)
  box(g, 0, 0.198, 0, 0.12, 0.008, 0.49, 0xffd69a)
  for (let a of [0, Math.PI])
    sign(g, 0, 0.018, 0.247 * Math.cos(a), 0.44, 0.26, addr(p) + ' ' + p.id, '#fffae8', '#132733', a, true)
  model.set(p.id, g)
  return g
}
export function update(s, dt, menu, signing) {
  fence.visible = !!s.detour
  let v = s.v
  van.position.set(v.x, 0, v.z)
  van.rotation.y = v.a
  van.children.forEach((o) => {
    if (o.name === 'front') o.visible = !s.driving
  })
  wheel.rotation.z = (v.steer || 0) * 2
  rear.forEach(
    (g, i) => (g.rotation.y += ((s.doors ? (2 * i - 1) * 1.92 : 0) - g.rotation.y) * Math.min(1, dt * 11)),
  )
  latch.visible = s.secured
  outline.visible = s.phase === 4 && s.doors && !!hand(s) && !s.secured && s.mode !== 'Hardcore'
  for (let [id, m] of model) m.visible = false
  let j = 0,
    returns = 0
  cart.visible = s.mode === 'Neustadt 01' || s.parcels.some((e) => e.n === 4)
  if (s.cart) {
    cam.add(cart)
    cart.position.set(-0.35, -1.62, -0.91)
    cart.rotation.y = 0
  } else {
    scene.add(cart)
    cart.position.set(9.8, 0, -81)
    cart.rotation.y = -Math.PI / 2
  }
  card.visible = s.parcels.some((e) => e.stage === 'Karte' || e.stage === 'Nachbarkarte')
  card.children[2].visible = s.parcels.some((e) => e.stage === 'Nachbarkarte')
  card.children[3].visible = !card.children[2].visible
  for (let p of s.parcels) {
    let g = carton(p)
    g.visible = true
    g.rotation.set(0, 0, 0)
    if (p.loc === 'Regal') {
      let i = s.rack.indexOf(p.id)
      van.add(g)
      g.position.set(
        i % 2 ? 0.71 : -0.71,
        0.93 + Math.floor(i / 6) * 0.83,
        0.24 + Math.floor((i % 6) / 2) * 0.86,
      )
    } else if (p.loc === 'Transport') {
      van.add(g)
      g.position.set(0.66, 1.79, 0.22 + 0.76 * returns++)
    } else if (p.loc === 'Fach offen') {
      boxes.add(g)
      g.position.set(11.62, 1.1, -176 + s.slot * 1.4)
      g.rotation.y = -Math.PI / 2
    } else if (p.loc === 'Hand' && !s.driving) {
      cam.add(g)
      g.position.set(-0.34, -0.28, -0.83)
      g.rotation.set(0.33, s.turn || 0, 0)
      g.scale.setScalar(p.kg === 30 ? 0.98 : 0.75)
      continue
    } else if (p.loc === 'Band' || p.loc === 'Boden' || p.loc === 'Carport') {
      boxes.add(g)
      if (p.loc === 'Band') {
        g.position.set(-2.66 + (j % 3) * 0.65, 1.14 + Math.floor(j / 3) * 0.4, 5)
        g.rotation.y = Math.PI
        j++
      } else g.position.set(p.x, height(p.x, p.z) + 0.21, p.z)
    } else g.visible = false
    g.scale.setScalar(1)
  }
  doors.forEach((d, i) => {
    let show = s.open === i
    people[i].position.x = i === 3 ? 4 : 0
    people[i].rotation.y = Math.atan2(s.z - stops[i][3] - people[i].position.x, 12.58 - s.x)
    d.rotation.y += ((show ? -1.49 : 0) - d.rotation.y) * Math.min(1, dt * 8)
    people[i].visible = show
    people[i].children.at(-1).rotation.x = signing ? -1.45 : -0.5
  })
  lockers.forEach(
    (d, i) => (d.rotation.y += ((s.slot === i ? -1.5 : 0) - d.rotation.y) * Math.min(1, dt * 8)),
  )
  if (menu) {
    cam.position.set(-5.7, 2.05, -6.2)
    cam.lookAt(2.55, 1.2, -2.36)
  } else if (s.driving) {
    cam.position
      .set(-0.46, 1.78, -1.05)
      .applyAxisAngle(new T.Vector3(0, 1, 0), v.a)
      .add(van.position)
    cam.rotation.set(s.pitch, v.a + s.a, 0, 'YXZ')
  } else {
    cam.position.set(
      s.x,
      1.68 + height(s.x, s.z) + (inside(v, s.x, s.z, 1.05, 2.51) ? 0.53 : 0) - (s.crouch ? 0.54 : 0),
      s.z,
    )
    cam.rotation.set(s.pitch, s.a, 0, 'YXZ')
  }
  let night = s.time % 1440 >= 1140 || s.time % 1440 < 360
  sky.intensity = night ? 0.83 : 1.9
  sun.intensity = night ? 0.38 : 2.1 - (s.wet || 0)
  scene.background.set(night ? 0x233663 : 0x84cff8).lerp(overcast, s.wet || 0)
  scene.fog.color.set(night ? 0x344961 : 0xbee6f6).lerp(overcast, s.wet || 0)
}
export const light = new T.SpotLight(0xffedb5, 150, 34, 0.58, 0.4)
van.add(light)
light.position.set(0, 1.05, -2.65)
light.target = group(van, 0, 0, -12)
export const wiper = box(van, 0, 1.36, -1.95, 0.86, 0.025, 0.02, ink)
const cart = group()
for (let i of [-1, 1]) {
  box(cart, i * 0.29, 0.72, 0, 0.056, 1.38, 0.06, red)
  box(cart, i * 0.31, 0.18, 0.01, 0.36, 0.13, 0.36, ink, cyl).rotation.z = 1.57
}
box(cart, 0, 1.4, 0, 0.67, 0.085, 0.08, ink)
box(cart, 0, 0.09, 0.26, 0.7, 0.07, 0.63, red)
const card = group(cam, -0.42, -0.22, -0.78)
box(card, 0, 0, 0, 0.49, 0.25, 0.02, 0xff8212)
sign(card, 0, 0.026, 0.015, 0.44, 0.09, 'Benachrichtigung', '#ff8321', '#203447')
sign(card, 0, -0.055, 0.015, 0.42, 0.055, 'Zustellung bei Ersatzempfang', '#fff', '#203447')
sign(card, 0, -0.055, 0.015, 0.42, 0.055, 'Abholung an Packstation 01', '#fff', '#203447')
for (let z = -182; z < 14; z += 7) {
  for (let side of [-1, 1]) {
    box(scene, side * 6.4, 0.015, z, 3.8, 0.025, 0.095, white)
    box(scene, side * 4.5, 0.015, z, 0.09, 0.025, 1.2, white)
  }
}
for (let [name, n, area, z] of stops) {
  if (z === 0) continue
  box(scene, 11.86, 0.016, z, 2.21, 0.04, 3.12, concrete)
  for (let i of [-1, 1]) {
    box(scene, 11.5, 0.36, z + 5.33 * i, 1, 0.75, 1.62, 0x459450)
    solid(11.5, z + 5.33 * i, 1, 1.62)
    for (let j = 0; j < 4; j++)
      box(scene, 11.5, 0.77, z + 5.33 * i + (j - 1.5) * 0.4, 0.31, 0.25, 0.32, j % 2 ? white : 0xff9169, ball)
  }
}
for (let i of [-1, 1]) {
  box(van, i * 1.05, 2.34, -1.15, 0.135, 0.48, 1.72, yellow)
  box(van, i * 1.04, 1.81, -0.44, 0.15, 1.47, 0.19, yellow)
  box(van, i * 0.81, 0.82, -2.62, 0.29, 0.15, 0.025, 0xfde5a6)
  box(van, i * 1.112, 0.75, 0.93, 0.025, 0.09, 2.85, ink)
  box(van, i * 1.115, 2.36, 1.25, 0.025, 0.055, 2.45, 0xffd544)
}
box(van, 0, 2.33, -2.016, 2.17, 0.54, 0.12, yellow)
box(van, 0, 1.14, -2.27, 2.15, 0.14, 0.67, yellow)
for (let i = 0; i < 3; i++) box(van, 0, 0.5 + i * 0.09, -2.614, 1, 0.023, 0.02, 0x74818c)
sign(van, 0, 0.294, -2.674, 0.76, 0.158, 'NS • PX 101', '#fffbec', '#162843', Math.PI)
box(van, 0, 0.025, 0, 2.71, 0.033, 5.77, 0x414951, cyl)
for (let x of [-7, -4, 4, 7, 10]) {
  tree(x, 15.4)
  box(scene, x, 2.6, 19, 4.4, 5.2, 5, colors[Math.abs(x) % 7])
  box(scene, x, 5.26, 19, 4.7, 0.45, 5.35, ink)
}
for (let i of [-1, 1]) box(scene, -6.5, 2.2, 4 + i * 2.7, 0.15, 4.38, 0.15, ink)
sign(scene, -3, 4.08, 1.025, 7, 0.68, 'DEPOT  NORD    /    01', '#15364f', '#fff', Math.PI)
sign(scene, -3, 1.45, 1.728, 0.74, 0.38, 'ZEIT', '#ffca23', '#15364f', Math.PI)
const batches = new Map()
scene.updateMatrixWorld(true)
scene.traverse((o) => {
  if (!o.isMesh || o.geometry === plane) return
  for (let g = o; g; g = g.parent)
    if (
      g === van ||
      g === cam ||
      doors.includes(g) ||
      people.includes(g) ||
      lockers.includes(g) ||
      g === cart
    )
      return
  let key = o.geometry.uuid + o.material.uuid
  if (!batches.has(key)) batches.set(key, [])
  batches.get(key).push(o)
})
for (let list of batches.values()) {
  if (list.length < 3) continue
  let batch = new T.InstancedMesh(list[0].geometry, list[0].material, list.length)
  list.forEach((o, i) => {
    batch.setMatrixAt(i, o.matrixWorld)
    o.removeFromParent()
  })
  scene.add(batch)
}

const fence = group(scene, 0, 0, works.z)
for (let z of [-0.95, 0.95]) {
  for (let i = 0; i < 10; i++) box(fence, -2.25 + i * 0.5, 0.83, z, 0.5, 0.37, 0.09, i % 2 ? white : red)
  for (let i of [-2, 0, 2]) {
    box(fence, i, 0.54, z, 0.08, 1.08, 0.08, ink)
    box(fence, i, 1.22, z, 0.23, 0.23, 0.23, yellow, ball)
  }
  sign(fence, 0, 1.58, z, 2.4, 0.51, 'UMLEITUNG', '#ffcb14', '#142839', z > 0 ? 0 : Math.PI)
}

const overcast = new T.Color(0x9caec2)
