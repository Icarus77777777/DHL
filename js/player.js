import * as T from "three";
import { PointerLockControls } from "three/addons/controls/PointerLockControls.js";
import { $, clamp, V, dist, keys, foot, state } from "./config.js";
import { thud, beep } from "./audio.js";
import { camera, renderer, walls, traffic, parcels, van, vanPos, loaded } from "./world.js";
import { doors, rack, enter, leave, signalKey } from "./vehicle.js";
import { bearing, fallback, msg, pause, bells, complete, report, map } from "./ui.js";
const controls = new PointerLockControls(camera, renderer.domElement);

const ray = new T.Raycaster(),
  direction = new V(),
  movement = new V(),
  forward = new V(),
  relative = new V();
// Lokales Einheitsvolumen aller Kartons. Auch bei Drehung und Skalierung exakt.
const reticle = new T.Vector2(),
  inverse = new T.Matrix4(),
  localRay = new T.Ray(),
  hitPoint = new V();
const packageBox = new T.Box3(new V(-0.5, -0.5, -0.5), new V(0.5, 0.5, 0.5));
function local(p) {
  return van.worldToLocal(relative.set(p.x, 0, p.z));
}
function collision(x, z, r, walk = false) {
  if (Math.abs(x) > 100 || z < -179 || z > 38) return true;
  for (const b of walls) if (Math.abs(x - b.x) < b.a + r && Math.abs(z - b.z) < b.b + r) return true;
  for (const a of traffic)
    if (
      Math.abs(x - a.g.position.x) < r + (a.axis ? 2 : 0.9) &&
      Math.abs(z - a.g.position.z) < r + (a.axis ? 0.9 : 2)
    )
      return true;
  if (walk) {
    const l = van.worldToLocal(relative.set(x, 0, z));
    if (Math.abs(l.x) < 1.1 + r && Math.abs(l.z) < 2.7 + r) return true;
  }
  return false;
}
function walk(dt) {
  let f = +keys.has("KeyW") - keys.has("KeyS"),
    s = +keys.has("KeyD") - keys.has("KeyA"),
    dir = camera.getWorldDirection(direction);
  dir.y = 0;
  dir.normalize();
  let delta = movement.set(-dir.z, 0, dir.x).multiplyScalar(s).addScaledVector(dir, f).normalize(),
    load = state.held?.kg || 0,
    moving = !!(s || f),
    run = moving && keys.has("Space") && !state.exhausted;
  state.stamina = clamp(state.stamina + dt * (run ? -14 - load : 10), 0, 100);
  if (!state.stamina) state.exhausted = true;
  if (state.stamina > 22) state.exhausted = false;
  delta.multiplyScalar((dt * (run ? 5.4 : 2.86)) / (1 + load * 0.043));
  if (!collision(foot.x + delta.x, foot.z, 0.24, true)) foot.x += delta.x;
  if (!collision(foot.x, foot.z + delta.z, 0.24, true)) foot.z += delta.z;
  if (moving) state.bob += delta.length() * 3.6;
  camera.position.copy(foot);
  camera.position.y = 1.69 + (moving ? 0.034 * Math.sin(state.bob * 2) : 0);
}
function pick(p) {
  state.held = p;
  state.active = p;
  p.status = "held";
  camera.add(p.g);
  p.g.position.set(-0.19, -0.38, -0.69);
  p.g.scale.setScalar(0.68);
  p.g.rotation.set(0.16, 0.18, 0);
  state.mde = false;
  thud();
}
function aim() {
  state.focus = null;
  if (state.drive || state.held) return;
  camera.updateMatrixWorld();

  ray.setFromCamera(reticle, camera);
  ray.far = 3.45;
  let closest = ray.far;
  const rearVisible = state.open && local(foot).z > 2.66;
  for (const p of parcels) {
    if (p.status !== "table" && !(rearVisible && p.status === "van")) continue;
    const mesh = p.mesh;
    mesh.updateWorldMatrix(true, false);
    inverse.copy(mesh.matrixWorld).invert();
    localRay.copy(ray.ray).applyMatrix4(inverse);
    if (!localRay.intersectBox(packageBox, hitPoint)) continue;
    const distance = hitPoint.applyMatrix4(mesh.matrixWorld).distanceTo(ray.ray.origin);
    if (distance < closest) {
      closest = distance;
      state.focus = p;
    }
  }
}
function scan() {
  aim();
  if (!state.mde || state.drive) return;
  $("laser").hidden = false;
  setTimeout(() => ($("laser").hidden = true), 140);
  if (!state.focus || state.phase === 4 || (state.phase === 1 && state.focus.status !== "table")) {
    beep(false);
    return msg("Kein gültiger Barcode");
  }
  state.focus.scan = true;
  if (state.phase !== 1) state.active = state.focus;
  beep(true);
  msg((state.phase === 1 ? "Beladung" : "Zustellung") + " ✓  " + state.focus.name);
}
function interaction(doIt = false) {
  let l = local(foot),
    back = l.z > 2.46 && l.z < 5.2 && Math.abs(l.x) < 1.94,
    side = Math.abs(l.x) < 3 && l.z < 0.3 && l.z > -3.4;
  function action(txt, fn) {
    if (doIt) fn();
    return "<kbd>F</kbd> " + txt;
  }
  if (state.drive) return action("Aussteigen", leave);
  let facing =
    camera
      .getWorldDirection(direction)
      .dot(forward.set(-Math.sin(state.heading), 0, -Math.cos(state.heading))) > 0.24;
  if (back && state.held && !state.open)
    return action("Hecktüren öffnen", () => {
      state.open = true;
      doors();
      thud();
    });
  if (back && state.held && state.phase === 1 && !facing) return "Zum Laderaum umdrehen · F zum Ablegen";
  if (state.phase === 4 && dist(vanPos, { x: 2, z: 22 }) < 10 && dist(foot, vanPos) < 6)
    return action("Schicht abrechnen", report);
  if (state.held && back && state.open && facing)
    return action("Ins Regal legen", () => {
      state.held.g.scale.setScalar(1);
      rack(state.held);
      state.card = null;
      if (loaded().length === 6 && state.phase === 1) msg("Heck schließen und zur Fahrertür gehen");
    });
  if (state.held && state.phase !== 1 && state.phase !== 4) {
    if (state.card && dist(foot, state.held.mail) < 1.6)
      return action("Karte einwerfen", () => complete(false));
    if (dist(foot, state.held) < 2.45 && !state.card) return action("Klingelbrett öffnen", bells);
    if (state.card)
      return "Briefkasten rechts neben der Tür · " + Math.round(dist(foot, state.held.mail)) + " m";
    return bearing(state.held) + state.held.address + " · " + Math.round(dist(foot, state.held)) + " m";
  }
  if (state.held) return "Zum offenen Heck gehen";
  if (state.focus && state.phase !== 4 && !(state.phase === 1 && state.focus.status === "van")) {
    let name = state.focus.name + " · " + state.focus.address;
    return state.focus.scan
      ? action(name + " aufnehmen", () => pick(state.focus))
      : name +
          "<br>" +
          (state.mde ? "<kbd>Klick</kbd> Barcode scannen" : "<kbd>Shift</kbd> Scanner aktivieren");
  }
  if (back && facing)
    return action(state.open ? "Hecktüren schließen" : "Hecktüren öffnen", () => {
      state.open = !state.open;
      doors();
      thud();
    });
  if (side) return action("Einsteigen", enter);
  if (state.phase === 1)
    return loaded().length === 6
      ? state.open
        ? "Am Heck daneben zielen und F drücken"
        : "Zur Fahrertür gehen"
      : "Paket auf dem Sortiertisch anvisieren";
  return bearing(vanPos) + "Transporter · " + Math.round(dist(foot, vanPos)) + " m";
}
window.addEventListener("keydown", (e) => {
  if (state.modal || state.paused || !state.started) return;
  keys.add(e.code);
  if (e.repeat) return;
  switch (e.code) {
    case "KeyP":
    case "Escape":
      pause();
      break;
    case "KeyM":
      map();
      break;
    case "KeyF":
      aim();
      interaction(true);
      break;
    case "ShiftLeft":
      if (!state.drive) state.mde = !state.mde;
      break;
    case "KeyQ":
    case "KeyE":
    case "KeyX":
      signalKey(e.code);
      break;
  }
});
window.addEventListener("keyup", (e) => keys.delete(e.code));
window.addEventListener("blur", () => {
  keys.clear();
  pause();
});
$("world").onmousedown = (e) => {
  if (!state.paused && !state.modal && !state.drive && e.button === 0) scan();
};
document.addEventListener("mousemove", (e) => {
  if (state.paused || state.modal || (!controls.isLocked && !(state.drag && e.buttons))) return;
  if (state.drive) {
    state.look = clamp(state.look - e.movementX * 0.002, -1.7, 1.7);
    state.pitch = clamp(state.pitch - e.movementY * 0.002, -0.6, 0.65);
  } else if (state.drag) {
    camera.rotation.y -= e.movementX * 0.003;
    camera.rotation.x = clamp(camera.rotation.x - e.movementY * 0.003, -1.54, 1.54);
  }
});
controls.addEventListener("lock", () => (state.drag = false));
controls.addEventListener("unlock", () => {
  if (!state.modal) pause();
});
document.addEventListener("pointerlockerror", fallback);

export { controls, walk, collision, aim, interaction, scan, pick, local };
