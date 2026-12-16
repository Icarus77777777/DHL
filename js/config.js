import * as T from "three";
const $ = (id) => document.getElementById(id),
  pi = Math.PI,
  clamp = T.MathUtils.clamp,
  V = T.Vector3,
  dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const xs = [-80, 0, 80],
  zs = [-160, -80, 0];
const names = ["Lea Hoffmann", "Emil Yılmaz", "Mia Becker", "Jonas Klein", "Sophie Weber", "Ali Özdemir"],
  street = ["Parkweg", "Lindenstraße", "Marktstraße"];
const addresses = [
  [0, -34, 1, 12],
  [0, -110, -1, 25],
  [-80, -138, 1, 4],
  [-80, -46, -1, 19],
  [80, -54, 1, 16],
  [80, -122, -1, 7],
];

const PERF = Object.freeze({ shadowSize: 1024, shadowRadius: 24, step: 1 / 60, maxDelta: 0.08, uiMs: 100 });
const SPEED = Object.freeze({ city: 30, main: 50 });
const weights = [3, 12, 1, 18, 6, 9],
  widths = [0.49, 0.56, 0.4, 0.59, 0.51, 0.54];
const PHASE = Object.freeze({ DEPOT: 1, DRIVE: 2, DOOR: 3, RETURN: 4 });
const keys = new Set(),
  foot = new V(2, 0, 26);
const state = {
  drive: false,
  started: false,
  paused: true,
  modal: false,
  finished: false,
  heading: 0,
  v: 0,
  steer: 0,
  blink: 0,
  hazard: false,
  open: true,
  mde: false,
  held: null,
  focus: null,
  stamina: 100,
  bob: 0,
  time: 0,
  phase: 1,
  parked: 0,
  parkFine: false,
  turn: 0,
  wasBlink: false,
  damageCD: 0,
  notice: 0,
  card: null,
  active: null,
  look: 0,
  pitch: 0,
  drag: false,
  exhausted: false,
};
const fines = {},
  duration = 1800;

export {
  $,
  pi,
  clamp,
  V,
  dist,
  xs,
  zs,
  names,
  street,
  addresses,
  PERF,
  SPEED,
  weights,
  widths,
  PHASE,
  keys,
  foot,
  state,
  fines,
  duration,
};
