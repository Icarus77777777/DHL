import { stops } from './tour.js'
export const road = { left: -9, right: 9, start: 17, end: stops.at(-1)[3] - 17 }
export function local(v, x, z) {
  return [v.x + x * Math.cos(v.a) + z * Math.sin(v.a), v.z - x * Math.sin(v.a) + z * Math.cos(v.a)]
}
export function inside(v, x, z, w = 1.35, l = 2.85) {
  let [a, b] = local({ x: 0, z: 0, a: -v.a }, x - v.x, z - v.z)
  return Math.abs(a) < w && Math.abs(b) < l
}
export function fits(v) {
  return [-1.1, 1.1].every((x) =>
    [-2.55, 2.55].every((z) => {
      let [a, b] = local(v, x, z)
      return (
        a > road.left &&
        a < road.right &&
        b > road.end &&
        b < road.start &&
        !(a < -2 && a > -5 && b > 1 && b < 3)
      )
    }),
  )
}
export function blocked(s) {
  return s.doors
    ? 'Hecktüren schließen'
    : !s.secured && (s.rack.length || s.parcels.some((e) => e.loc === 'Transport'))
      ? 'Regal sichern'
      : !s.v.motor
        ? 'Zündung einschalten'
        : !s.v.belt
          ? 'Gurt anlegen'
          : s.v.park
            ? 'Handbremse lösen'
            : s.v.fuel <= 0
              ? 'Energie leer · Bergung im Pausenmenü'
              : ''
}
export function drive(s, k, dt) {
  let v = s.v,
    load = s.rack.length * 0.045,
    brake = ((v.park ? 10 : 7) / (1 + load)) * (s.ice ? 0.6 : 1)
  let gas = k.KeyW ? 1 : k.KeyS && v.reverse ? -1 : 0
  if (blocked(s) || (k.KeyS && !v.reverse) || (k.KeyW && v.s < 0))
    v.s = Math.sign(v.s) * Math.max(0, Math.abs(v.s) - brake * dt)
  else if (gas) v.s = Math.max(-7, Math.min(14, v.s + (gas * dt * 4) / (1 + load)))
  else v.s = Math.sign(v.s) * Math.max(0, Math.abs(v.s) - dt * 1.6)
  v.steer = (v.steer || 0) + (+!!k.KeyA - !!k.KeyD - (v.steer || 0)) * dt * 5
  let a = v.a + (v.steer * v.s * dt * 0.245) / (1 + Math.abs(v.s) * 0.08),
    x = v.x - Math.sin(a) * dt * v.s,
    z = v.z - Math.cos(a) * dt * v.s
  if (fits({ x, z, a }) && !(s.detour && barriers({ x, z, a }))) {
    Object.assign(v, { a, x, z })
    v.fuel = Math.max(0, v.fuel - Math.abs(v.s) * dt * 0.012)
  } else v.s = 0
}
export const works = { x: 0, z: -52, w: 5, d: 2 }
export function barriers(v) {
  const dx = works.x - v.x,
    dz = works.z - v.z,
    c = Math.cos(v.a),
    t = Math.sin(v.a)
  return (
    Math.abs(dx) < 2.5 + Math.abs(c) * 1.1 + Math.abs(t) * 2.55 &&
    Math.abs(dz) < 1 + Math.abs(t) * 1.1 + Math.abs(c) * 2.55 &&
    Math.abs(dx * c - dz * t) < 1.1 + 2.5 * Math.abs(c) + Math.abs(t) &&
    Math.abs(dx * t + dz * c) < 2.55 + 2.5 * Math.abs(t) + Math.abs(c)
  )
}
export function path(s, goal) {
  let v = s.v,
    route = []
  if (s.detour) {
    let dir = Math.sign(goal[1] - v.z)
    for (let z of [works.z - dir * 9, works.z + dir * 9]) {
      if ((goal[1] - z) * dir > 0 && (z - v.z) * dir > 0) route.push([v.x < -3 ? -5 : 5, z])
    }
  }
  return [...route, goal]
}
