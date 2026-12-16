let audio, motor, gain;
function soundOn() {
  if (!audio) {
    audio = new AudioContext();
    motor = audio.createOscillator();
    motor.type = "triangle";
    gain = audio.createGain();
    gain.gain.value = 0;
    motor.connect(gain).connect(audio.destination);
    motor.start();
  }
  audio.resume();
}
function tone(f, d = 0.12, vol = 0.09, type = "sine", end = f, delay = 0) {
  if (!audio) return;
  let t = audio.currentTime + delay,
    o = audio.createOscillator(),
    a = audio.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(end, t + d);
  a.gain.setValueAtTime(vol, t);
  a.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(a).connect(audio.destination);
  o.start(t);
  o.stop(t + d);
}
function thud() {
  tone(134, 0.37, 0.38, "triangle", 31);
}
function ring() {
  tone(785, 0.6, 0.18);
  tone(620, 0.8, 0.14, "sine", 620, 0.3);
}

let running = false;
function engine(speed, enabled) {
  if (!audio) return;
  motor.frequency.value = 44 + Math.abs(speed) * 5.4;
  if (running !== enabled) {
    running = enabled;
    gain.gain.setTargetAtTime(enabled ? 0.082 : 0, audio.currentTime, 0.045);
  }
}
function horn() {
  tone(360, 0.64, 0.08, "sawtooth");
  tone(435, 0.55, 0.06, "triangle");
}
function relay(t, inside) {
  tone(t % 2 ? 734 : 1100, 0.052, inside ? 0.05 : 0.015, "square", 190);
}
function beep(ok) {
  if (!ok) return tone(213, 0.25);
  tone(1520, 0.17);
  tone(1990, 0.11, 0.08, "sine", 1990, 0.085);
}
function shutter() {
  tone(950, 0.09, 0.18, "square", 140);
}

export { tone, soundOn, ring, engine, thud, beep, relay, horn, shutter };
