import * as T from "three";
import { $, pi, clamp, V, dist, xs, zs, SPEED, keys, foot, state } from "./config.js";
import { tone, thud, shutter } from "./audio.js";
import { rand, cyl, board, yellow, black, white, glass, red, logo, display } from "./textures.js";
import {
  camera,
  group,
  box,
  face,
  radars,
  cross,
  tires,
  light,
  road,
  van,
  vanPos,
  loaded,
  target,
} from "./world.js";
import { walk, collision } from "./player.js";
import { msg, fine, report } from "./ui.js";
const rear = [],
  bulbs = [];
tires(van, 0.94, 1.78);
box(van, 0, 0.61, 0, 2.12, 0.36, 5.36, black);
box(van, 0, 0.84, 0, 2.12, 0.13, 5.26, 0x847661);
box(van, 0, 1.68, -0.58, 2.1, 1.9, 0.13, yellow);
box(van, 0, 2.63, 0.24, 2.22, 0.16, 4.86, yellow);
box(van, 0, 1.1, -1.62, 2.17, 0.77, 2.12, yellow);
box(van, 0, 1.99, -1.97, 2.06, 1.04, 0.09, glass).rotation.x = 0.29;
box(van, 0, 1.39, -2.36, 2.18, 0.27, 0.68, yellow);
box(van, 0, 1.13, -2.7, 1.26, 0.45, 0.05, black);
for (let s of [-1, 1]) {
  box(van, s * 1.04, 1.69, 1.03, 0.12, 1.94, 3.24, yellow);
  box(van, s * 1.047, 1.96, -1.31, 0.1, 0.97, 1.24, glass);
  box(van, s * 1.047, 2, -1.97, 0.13, 1.14, 0.12, yellow).rotation.x = 0.29;
  box(van, s * 1.055, 2.48, -1.29, 0.13, 0.23, 1.64, yellow);
  box(van, s * 1.2, 1.77, -1.78, 0.32, 0.44, 0.17, black);
  box(van, s * 1.09, 1, -0.04, 0.05, 0.11, 5.14, black);
  box(van, s * 1.11, 1.37, -0.84, 0.045, 0.08, 0.28, black);
  face(van, s * 1.105, 1.87, 1, 2.96, 0.89, logo, (s * pi) / 2);
  box(van, s * 0.86, 1.22, -2.71, 0.42, 0.26, 0.055, white);
  box(van, s * 1.015, 1.38, 2.67, 0.17, 0.84, 0.09, red);
  for (let z of [-2.75, 2.73]) {
    let m = new T.MeshBasicMaterial({ color: 0xbe6011 });
    bulbs.push({ m, s });
    box(van, s * 0.99, 1.21, z, 0.17, 0.15, 0.06, m);
  }
  let g = group(van, s * 1.04, 0, 2.65);
  rear.push(g);
  box(g, -s * 0.52, 1.71, 0, 1.04, 1.79, 0.084, yellow);
  box(g, -s * 0.52, 1.69, -0.05, 0.86, 1.45, 0.03, 0x5b6264);
  box(g, -s * 0.17, 1.65, -0.08, 0.04, 1.4, 0.05, 0xb8bec3);
  box(g, -s * 0.92, 1.5, 0.07, 0.07, 0.36, 0.06, black);
  face(g, -s * 0.52, 2.08, 0.049, 0.96, 0.31, logo);
}
face(van, 0, 0.61, 2.696, 0.74, 0.18, board("NE · DH 421", "#fff", "#111"));
box(van, 0, 1.5, 2.16, 1.96, 0.065, 0.89, 0x646e72);
const cockpit = group(),
  nav = display(512, 352),
  speedo = display(384, 208);
function screen(t, x, y, z, w, h) {
  box(cockpit, x, y, z, w + 0.036, h + 0.04, 0.04, black);
  return face(cockpit, x, y, z + 0.023, w, h, new T.MeshBasicMaterial({ map: t }));
}
box(cockpit, 0.4, -0.54, -0.82, 2.32, 0.56, 0.39, 0x282e36);
box(cockpit, 0.4, -0.286, -0.8, 2.32, 0.052, 0.38, 0x434a50);
screen(nav, 0.406, -0.165, -0.588, 0.346, 0.238);
screen(speedo, 0, -0.213, -0.635, 0.32, 0.174);
for (let x of [-0.36, 0.41, 0.67]) {
  box(cockpit, x, -0.36, -0.61, 0.156, 0.085, 0.023, black);
  for (let i = 0; i < 5; i++) box(cockpit, x, -0.39 + i * 0.015, -0.594, 0.137, 0.005, 0.01, 0x69717a);
}
for (let x of [0.285, 0.375, 0.465])
  box(cockpit, x, -0.46, -0.601, 0.062, 0.025, 0.062, 0x111921, cyl).rotation.x = pi / 2;
box(cockpit, 0.406, -0.252, -0.69, 0.062, 0.15, 0.1, black);
for (let s of [-0.63, 1.41]) {
  box(cockpit, s, 0.09, -0.89, 0.084, 1.16, 0.11, black).rotation.x = 0.24;
  box(cockpit, s, -0.43, 0, 0.11, 0.44, 2, black);
}
box(cockpit, 0.38, 0.55, -0.8, 2.17, 0.16, 0.4, black);
const steering = group(cockpit, 0, -0.271, -0.495);
steering.rotation.order = "YXZ";
steering.rotation.x = -0.25;
box(steering, 0, 0, 0, 1, 1, 1, black, new T.TorusGeometry(0.181, 0.021, 12, 48));
box(steering, 0, 0, 0, 0.34, 0.035, 0.025, 0x454a52);
box(steering, 0, -0.09, 0, 0.04, 0.16, 0.025, black);
box(steering, 0, 0, 0.015, 0.136, 0.105, 0.05, black);
face(steering, 0, 0, 0.043, 0.083, 0.026, logo);
cockpit.visible = false;

const centerPoint = new V(),
  exitPoint = new V();
function signalKey(code) {
  if (!state.drive) return;
  if (code === "KeyX") {
    state.hazard = !state.hazard;
    state.blink = 0;
    tone(790, 0.05);
    return;
  }
  const side = code === "KeyQ" ? 1 : -1;
  state.blink = state.blink === side ? 0 : side;
  state.hazard = false;
  tone(930, 0.055);
}
function doors() {
  rear.forEach((g, i) => (g.rotation.y = (i ? 1 : -1) * (state.open ? 1.86 : 0)));
}
doors();
function driveBlocked(x, z, h) {
  const dx = Math.sin(h) * 1.76,
    dz = Math.cos(h) * 1.76;
  return collision(x, z, 1.04) || collision(x + dx, z + dz, 1.04) || collision(x - dx, z - dz, 1.04);
}
function hurt(force) {
  if (state.damageCD > 0 || !loaded().length) return;
  state.damageCD = 1.4;
  thud();
  for (let p of loaded()) {
    p.shift = clamp(p.shift + Math.sign(force) * (0.05 + 0.055 * rand()), -0.08, 0.08);
    p.g.position.x = ((p.i % 3) - 1) * 0.63 + p.shift;
    p.g.position.z = 2.28 + rand() * 0.16;
    p.health = Math.max(0, p.health - Math.ceil(rand() * Math.abs(force) * 0.86));
  }
  msg("Ladung verrutscht · Paketschaden");
}
function driving(dt) {
  let gas = +keys.has("KeyW") - keys.has("KeyS"),
    wheel = +keys.has("KeyA") - keys.has("KeyD"),
    old = state.v;
  state.steer = T.MathUtils.damp(state.steer, wheel, 6, dt);
  steering.rotation.z = state.steer * 2.7;
  if (keys.has("Space")) state.v = Math.sign(state.v) * Math.max(0, Math.abs(state.v) - dt * 12);
  else if (gas) state.v += gas * dt * (gas * state.v < 0 ? 9.8 : gas > 0 ? 4.6 : 2.9);
  else state.v = Math.sign(state.v) * Math.max(0, Math.abs(state.v) - dt * 1.35);
  state.v = clamp(state.v * (1 - dt * 0.032), -5, 23);
  let da = (state.v * dt * Math.tan((state.steer * 0.59) / (1 + 0.055 * Math.abs(state.v)))) / 3.35,
    h = state.heading + da,
    x = vanPos.x - Math.sin(h) * state.v * dt,
    z = vanPos.z - Math.cos(h) * state.v * dt;
  if (Math.abs(old) > 6 && (Math.abs(old) - Math.abs(state.v)) / dt > 8) hurt(8);
  if (Math.abs((da * state.v) / dt) > 6.8) hurt((da * state.v) / dt);
  if (driveBlocked(x, z, h)) {
    if (Math.abs(state.v) > 2) {
      hurt(state.v);
      fine("Kollision", 18);
      thud();
    }
    state.v = 0;
    da = 0;
  } else {
    for (let c of cross)
      if ((c.x === 0 || c.z === -80) && Math.abs(c.x - x) < 6 && Math.abs(c.z - z) < 6) {
        let axis = Math.abs(vanPos.x - c.x) >= 6 ? 1 : Math.abs(vanPos.z - c.z) >= 6 ? 0 : -1;
        if (axis >= 0 && light(axis) === 2) fine("Rotlicht", 30);
      }
    vanPos.set(x, 0, z);
    van.rotation.y = state.heading = h;
  }
  if (Math.abs(state.steer) > 0.12 && Math.abs(state.v) > 0.2) {
    if (state.turn * da < 0) {
      state.turn = 0;
      state.wasBlink = false;
    }
    state.turn += da;
    if (state.blink === Math.sign(da) && !state.hazard) state.wasBlink = true;
    if (Math.abs(state.turn) > 0.85) {
      if (!state.wasBlink) fine("Ohne Blinker", 8);
      state.turn = 0;
      state.wasBlink = false;
      state.blink = 0;
    }
  } else if (Math.abs(state.steer) < 0.08) {
    state.turn = 0;
    state.wasBlink = false;
  }
  for (let a of radars)
    if (
      dist(a, vanPos) < 6 &&
      state.time > (a.last || 0) &&
      Math.abs(state.v) * 3.6 > (a.r ? SPEED.main : SPEED.city) + 2
    ) {
      a.last = state.time + 10;
      fine("Blitzer", 20);
      $("flash").hidden = false;
      setTimeout(() => ($("flash").hidden = true), 170);
      shutter();
    }
  let center = van.localToWorld(centerPoint.set(-0.4, 1.87, -1.23));
  cockpit.position.copy(center);
  cockpit.rotation.y = state.heading;
  camera.position.copy(center);
  camera.rotation.set(-0.102 + state.pitch, state.heading + state.look, 0, "YXZ");
}
function parking(dt) {
  if (state.drive || !road(vanPos).on) {
    state.parked = 0;
    return;
  }
  state.parked += dt;
  if (!state.parkFine && (!state.hazard || state.parked >= 60)) {
    fine("Falschparken", 15);
    state.parkFine = true;
  }
}
function enter() {
  if (state.held) return msg("Zuerst Paket ablegen");
  if (state.phase === 1 && loaded().length !== 6) return msg("Alle sechs Pakete verladen");
  if (state.open) return msg("Hecktüren zuerst schließen");

  state.notice = 0;
  state.drive = true;
  van.visible = false;
  cockpit.visible = true;
  state.mde = false;
  state.look = state.pitch = 0;
  driving(0.001);
  tone(67, 0.5, 0.15, "triangle", 147);
}
function leave() {
  if (Math.abs(state.v) > 0.12) return msg("Zum Aussteigen anhalten · Leertaste bremst");
  for (let x of [-1.65, 1.65, -2.2, 2.2])
    for (let z of [-1.25, 0, 1.5]) {
      let p = van.localToWorld(exitPoint.set(x, 0, z));
      if (!collision(p.x, p.z, 0.24, true)) {
        foot.copy(p);
        state.v = 0;
        state.drive = false;

        van.visible = true;
        cockpit.visible = false;
        camera.rotation.set(0, state.heading + (x < 0 ? pi / 2 : -pi / 2), 0, "YXZ");
        walk(0);
        thud();
        if (state.phase === 4 && dist(vanPos, { x: 2, z: 22 }) < 10) report();
        return;
      }
    }
  msg("Kein Platz zum Aussteigen");
}
// Feste Knoten und wiederverwendbare Puffer für Dijkstra.
const from = { x: 0, z: 0 },
  to = { x: 0, z: 0 },
  nodes = [from, ...cross, to];
const cost = new Float64Array(nodes.length),
  prev = new Int16Array(nodes.length),
  seen = new Uint8Array(nodes.length),
  path = [];
function route() {
  const r = road(vanPos),
    dest = target();
  from.x = r.x;
  from.z = clamp(vanPos.z, -160, 0);
  to.x = dest.road;
  to.z = Math.min(dest.z, 0);
  if (r.dz < r.dx && vanPos.z < 6) {
    from.x = clamp(vanPos.x, -80, 80);
    from.z = r.z;
  }
  cost.fill(Infinity);
  prev.fill(-1);
  seen.fill(0);
  cost[0] = 0;
  for (let iter = 0; iter < nodes.length; iter++) {
    let i = -1;
    for (let k = 0; k < nodes.length; k++) if (!seen[k] && (i < 0 || cost[k] < cost[i])) i = k;
    if (i < 0 || i === nodes.length - 1) break;
    seen[i] = 1;
    const p = nodes[i];
    for (let k = 0; k < nodes.length; k++) {
      const q = nodes[k];
      if (seen[k] || (p.x !== q.x && p.z !== q.z)) continue;
      if (p.z === -80 && q.z === -80 && Math.min(p.x, q.x) < 40 && Math.max(p.x, q.x) > 40) continue;
      const d = cost[i] + dist(p, q);
      if (d < cost[k]) {
        cost[k] = d;
        prev[k] = i;
      }
    }
  }
  path.length = 0;
  path.push(dest);
  for (let i = nodes.length - 1; i >= 0; i = prev[i]) path.push(nodes[i]);
  path.push(vanPos);
  return path.reverse();
}
function instruments() {
  let c = nav.image.getContext("2d"),
    dest = target(),
    r = road(vanPos),
    on = Math.floor(state.time * 2) % 2 === 0;
  c.fillStyle = "#192e38";
  c.fillRect(0, 0, 512, 352);
  c.save();
  c.translate(256, 185);
  let scale = clamp(142 / (dist(dest, vanPos) + 20), 0.85, 3.8);
  c.scale(scale, scale);
  c.rotate(state.heading);
  c.translate(-vanPos.x, -vanPos.z);
  function line(x, z, u, w, col, size) {
    c.beginPath();
    c.moveTo(x, z);
    c.lineTo(u, w);
    c.strokeStyle = col;
    c.lineWidth = size;
    c.stroke();
  }
  for (let x of xs) line(x, -160, x, x === 0 ? 24 : 0, "#677681", 11);
  for (let z of zs) line(-80, z, 80, z, "#677681", 11);
  let path = route();
  for (let i = 1; i < path.length; i++) {
    let p = path[i - 1],
      q = path[i];
    line(p.x, p.z, q.x, q.z, "#2adaff", 6 / scale);
  }
  line(31, -80, 49, -80, "#ff553c", 11);
  c.fillStyle = "#ffcb00";
  c.beginPath();
  c.arc(dest.x, dest.z, 11 / scale, 0, 7);
  c.fill();
  c.restore();
  c.fillStyle = "white";
  c.beginPath();
  c.moveTo(256, 164);
  c.lineTo(271, 200);
  c.lineTo(256, 194);
  c.lineTo(241, 200);
  c.fill();
  c.fillStyle = "#081820";
  c.fillRect(0, 0, 512, 54);
  c.fillStyle = "#ffd21e";
  c.font = "bold 30px Arial";
  c.fillText(dest.address, 14, 37, 342);
  c.fillStyle = "white";
  c.fillText(Math.round(dist(dest, vanPos)) + " m", 386, 37);
  c.beginPath();
  c.arc(457, 298, 39, 0, 7);
  c.fill();
  c.lineWidth = 9;
  c.strokeStyle = "#e53430";
  c.stroke();
  c.fillStyle = "black";
  c.font = "bold 42px Arial";
  c.fillText(r.limit, 434, 313);
  nav.needsUpdate = true;
  c = speedo.image.getContext("2d");
  c.fillStyle = "#0a1119";
  c.fillRect(0, 0, 384, 208);
  c.textAlign = "center";
  c.fillStyle = "white";
  c.font = "bold 81px Arial";
  c.fillText(Math.round(Math.abs(state.v) * 3.6), 192, 98);
  c.font = "bold 28px monospace";
  c.fillText((state.v < 0 ? "R" : "D") + "  km/h", 192, 135);
  c.fillStyle = "#49ff85";
  c.font = "bold 52px Arial";
  if (on && (state.blink === 1 || state.hazard)) c.fillText("◀", 47, 85);
  if (on && (state.blink === -1 || state.hazard)) c.fillText("▶", 337, 85);
  speedo.needsUpdate = true;
}
function rack(p) {
  van.add(p.g);
  p.g.rotation.set(0, 0, 0);
  p.g.position.set(((p.i % 3) - 1) * 0.63 + p.shift, (p.i < 3 ? 0.91 : 1.54) + p.h / 2, 2.32);
  p.status = "van";
  p.scan = false;
  state.held = null;
  state.active = null;
  thud();
}

export { bulbs, doors, rack, enter, leave, driving, parking, instruments, route, signalKey };
