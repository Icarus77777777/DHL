import { $, pi, V, PERF, PHASE, state, duration } from "./config.js";
import { engine, relay } from "./audio.js";
import { scene, camera, renderer, sun, sky, ai, prepareInstances } from "./world.js";
import { bulbs, driving, parking, instruments } from "./vehicle.js";
import { walk } from "./player.js";
import { resume, finishRoute, hud } from "./ui.js";
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}
resize();
window.onresize = () => {
  resize();
  menuDrawn = false;
};

const sunOffset = new V(-33, 48, 29);
// Vor dem Schattenpass zurücksetzen, damit die Anzeige beide Renderpässe umfasst.
renderer.info.autoReset = false;
const syncInstances = prepareInstances();
let accumulator = 0,
  frames = 0,
  sample = performance.now();
const meter = document.createElement("output");
meter.id = "performance";
meter.hidden = !location.search.includes("perf");
document.body.append(meter);
window.addEventListener("keydown", (e) => {
  if (e.code === "F3") {
    e.preventDefault();
    meter.hidden = !meter.hidden;
  }
});
let menuDrawn = false,
  last = performance.now(),
  tick = -1,
  navTime = 0;

function simulate(dt) {
  state.notice -= dt;
  state.damageCD -= dt;
  // Phasenwechsel entstehen durch Abfahrt, Ausstieg, Tourabschluss oder Zeitablauf.
  if (state.phase !== PHASE.RETURN) {
    if (state.time >= duration) finishRoute();
    else if (state.drive) state.phase = PHASE.DRIVE;
    else if (state.phase === PHASE.DRIVE) state.phase = PHASE.DOOR;
  }
  if (!state.modal) {
    if (state.drive) driving(dt);
    else walk(dt);
    ai(dt);
  }

  if (state.drive && Math.abs(state.v) > 1) state.parkFine = false;
  const t = Math.floor(state.time * 2);
  if (t !== tick) {
    tick = t;
    if (state.hazard || state.blink) relay(t, state.drive);
    for (const b of bulbs)
      b.m.color.set(!(t % 2) && (state.hazard || state.blink === -b.s) ? 0xffc124 : 0x9e4b10);
  }
}
function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.max(0, (now - last) / 1000);
  const dt = Math.min(PERF.maxDelta, elapsed);
  last = now;
  if (!state.paused && !state.finished) {
    // Parkfrist und Schichtzeit bleiben auch bei niedriger Bildrate sekundengenau.
    state.time += elapsed;
    parking(elapsed);
    accumulator += dt;
    while (accumulator >= PERF.step) {
      simulate(PERF.step);
      accumulator -= PERF.step;
    }
    if (now >= navTime) {
      navTime = now + PERF.uiMs;
      if (state.drive) instruments();
      hud();
    }
  }
  engine(state.v, state.drive && !state.paused && !state.finished);
  if ((state.paused && state.started) || (!state.started && menuDrawn) || state.finished) return;
  menuDrawn = true;
  sky.position.copy(camera.position);
  sun.target.position.copy(camera.position);
  sun.position.copy(camera.position).add(sunOffset);
  syncInstances();
  renderer.info.reset();
  renderer.render(scene, camera);
  frames++;
  if (now - sample >= 1000) {
    if (!meter.hidden)
      meter.textContent =
        Math.round((frames * 1000) / (now - sample)) + " FPS · " + renderer.info.render.calls + " Draw Calls";
    sample = now;
    frames = 0;
  }
}
camera.position.set(-4.75, 2.13, 29.3);
camera.lookAt(-0.75, 1.45, 21.6);
camera.fov = 49;
camera.updateProjectionMatrix();
ai(0);
$("start").disabled = false;
$("start").innerHTML = "Schicht starten <span>→</span>";
$("start").onclick = () => {
  if (!state.started) {
    camera.fov = 70;
    camera.updateProjectionMatrix();
    camera.rotation.set(-0.305, pi + 0.18, 0, "YXZ");
    walk(0);
  }
  sample = last = performance.now();
  frames = 0;
  resume();
};
requestAnimationFrame(frame);
