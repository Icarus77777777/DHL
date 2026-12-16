import * as T from "three";
import {
  $,
  pi,
  clamp,
  V,
  xs,
  zs,
  names,
  street,
  addresses,
  PERF,
  SPEED,
  weights,
  widths,
  foot,
  state,
} from "./config.js";
import { horn } from "./audio.js";
import {
  rand,
  mat,
  cube,
  leaf,
  cyl,
  flat,
  board,
  yellow,
  black,
  white,
  glass,
  red,
  asphalt,
  concrete,
  brick,
  cardboard,
  plaster,
  win,
  limits,
  parcelLabel,
} from "./textures.js";
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(70, 1, 0.025, 410),
  renderer = new T.WebGLRenderer({ canvas: $("world"), antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
scene.add(camera);
scene.background = new T.Color(0x9ed4ff);
scene.fog = new T.FogExp2(0xc9ddea, 0.006);
scene.add(new T.HemisphereLight(0xfffaff, 0xb6b8bf, 1.82));
const sun = new T.DirectionalLight(0xffedd2, 2.4);
sun.castShadow = true;
sun.shadow.mapSize.set(PERF.shadowSize, PERF.shadowSize);
Object.assign(sun.shadow.camera, {
  left: -PERF.shadowRadius,
  right: PERF.shadowRadius,
  top: PERF.shadowRadius,
  bottom: -PERF.shadowRadius,
  near: 1,
  far: 145,
});
sun.shadow.normalBias = 0.018;
scene.add(sun, sun.target);
const sky = new T.Mesh(
  new T.SphereGeometry(340, 32, 20),
  new T.ShaderMaterial({
    side: T.BackSide,
    vertexShader:
      "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader:
      "varying vec3 v;void main(){vec3 n=normalize(v);gl_FragColor=vec4(mix(vec3(.8,.89,1.),vec3(.075,.35,.76),pow(max(n.y,0.),.55)),1.);\n#include <colorspace_fragment>\n}",
  }),
);
scene.add(sky);
function group(parent = scene, x = 0, y = 0, z = 0) {
  let g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
function box(p, x, y, z, w, h, d, c, geo = cube) {
  let m = new T.Mesh(geo, Array.isArray(c) ? c.map(mat) : mat(c));
  p.add(m);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  return m;
}
function face(p, x, y, z, w, h, c, angle = 0) {
  let m = box(p, x, y, z, w, h, 1, c, flat);
  m.rotation.y = angle;
  m.castShadow = false;
  return m;
}
const town = group(),
  walls = [],
  stops = [],
  traffic = [],
  signals = [],
  radars = [];
function wall(x, z, w, d) {
  walls.push({ x, z, a: w / 2, b: d / 2 });
}
function block(x, y, z, w, h, d, c) {
  wall(x, z, w, d);
  return box(town, x, y, z, w, h, d, c);
}
function pole(x, z, h) {
  box(town, x, h / 2, z, 0.12, h, 0.12, 0x596068, cyl);
}
function tree(x, z) {
  box(town, x, 1.7, z, 0.38, 3.4, 0.38, 0x664635, cyl);
  wall(x, z, 0.45, 0.45);
  for (let i = 0; i < 5; i++)
    box(
      town,
      x + rand() * 2 - 1,
      4 + rand() * 2,
      z + rand() * 2 - 1,
      3.6,
      4,
      3.6,
      [0x658b38, 0x749e43, 0x537737][i % 3],
      leaf,
    );
}
box(town, 0, -0.18, -70, 500, 0.3, 460, 0x82985a);
const cross = [];
for (let x of xs)
  for (let z of zs) {
    cross.push({ x, z });
    box(town, x, 0, z, 12, 0.06, 12, 0x565b62);
    for (let i = 0; i < 8; i++) {
      let a = 11 + i * 8.3;
      if (z < 0) box(town, x, 0, z + a, 12, 0.06, 8.32, asphalt);
      if (x < 80) box(town, x + a, 0, z, 12, 0.06, 8.32, asphalt).rotation.y = pi / 2;
    }
    if (z < 0) {
      for (let j = -5; j <= 5; j++) box(town, x + j, 0.04, z + 7, 0.48, 0.015, 2, white);
    }
    if (x === 0 || z === -80)
      for (let k = 0; k < 4; k++) {
        let g = group(town, x, 0, z);
        g.rotation.y = (k * pi) / 2;
        box(g, 1, 0.043, 5.75, 4, 0.02, 0.22, white);
        box(g, 5.65, 1.6, 5.65, 0.12, 3.2, 0.12, black);
        box(g, 5.65, 3.1, 5.65, 0.46, 1.24, 0.4, black);
        let lights = [0, 1, 2].map((i) =>
          box(scene, 0, 0, 0, 0.29, 0.29, 0.1, new T.MeshBasicMaterial(), leaf),
        );
        for (let [i, l] of lights.entries()) {
          l.position.copy(g.localToWorld(new V(5.65, 3.5 - i * 0.39, 5.87)));
          l.rotation.y = g.rotation.y;
        }
        signals.push({ x, z, axis: k % 2, lights });
      }
  }
for (let x of xs)
  for (let z of [-120, -40]) for (let s of [-1, 1]) box(town, x + 7.5 * s, 0.02, z, 3, 0.12, 68, concrete);
for (let z of zs)
  for (let x of [-40, 40]) for (let s of [-1, 1]) box(town, x, 0.02, z + 7.5 * s, 68, 0.12, 3, concrete);
function house(x, z, s, n, id) {
  let g = group(town, x + 14 * s, 0, z);
  g.rotation.y = (-s * pi) / 2;
  let h = 6 + 3 * Math.floor(rand() * 3);
  box(g, 0, h / 2, -6, 13, h, 12, [brick, plaster, 0xe6b995, 0xc0caca][Math.floor(rand() * 4)]);
  wall(x + 20 * s, z, 12, 13);
  box(g, 0, h + 0.25, -6, 13.6, 0.5, 12.6, 0x464952);
  box(g, 4, h + 1, -6, 0.8, 2, 0.8, brick);
  for (let j = 0; j < h / 3; j++)
    for (let i = -2; i <= 2; i++)
      if (i || j) {
        face(g, i * 2.52, 1.65 + j * 3, 0.02, 1.38, 1.72, win);
        box(g, i * 2.52, 0.8 + j * 3, 0.1, 1.56, 0.11, 0.26, white);
      }
  box(g, 0, 1.2, 0.03, 1.8, 2.4, 0.1, black);
  let door = group(id >= 0 ? scene : town, x + s * 13.9, 0, z - s * 0.8);
  door.rotation.y = g.rotation.y;
  box(door, 0.8, 1.15, 0, 1.6, 2.3, 0.09, 0x65402a);
  box(door, 0.8, 1.54, 0.06, 1.05, 1, 0.03, glass);
  box(door, 1.4, 1, 0.09, 0.07, 0.45, 0.07, 0xd4b275);
  box(g, 0, 2.58, 0.5, 2.9, 0.18, 1.55, black);
  face(g, -1.3, 1.9, 0.06, 0.55, 0.45, board(n, "#182c45", "white", 128));
  box(g, -1.3, 1.32, 0.08, 0.28, 0.52, 0.1, 0xd5ad66);
  box(g, 1.6, 1.18, 0.18, 0.72, 0.69, 0.34, 0x394550);
  box(g, 1.6, 1.31, 0.36, 0.56, 0.08, 0.02, black);
  box(g, 0, 0.024, 2.5, 2.6, 0.09, 5, concrete);
  for (let k of [-1, 1]) {
    box(g, k * 3.94, 0.45, 4.8, 5, 0.9, 0.16, 0x735640);
    wall(x + s * 9.2, z + k * 3.94, 0.16, 5);
    box(g, k * 4, 0.65, 4.25, 4.8, 1.3, 0.84, 0x446630);
  }
  if (id >= 0)
    stops[id] = {
      x: x + s * 13.7,
      z,
      mail: { x: x + s * 13.6, z: z + s * 1.6 },
      road: x,
      door,
      angle: g.rotation.y,
      name: names[id],
      address: street[xs.indexOf(x)] + " " + n,
    };
}
for (let x of xs)
  for (let z of [-120, -40])
    for (let s of [-1, 1]) {
      let special = addresses.findIndex((a) => a[0] === x && a[2] === s && Math.abs(z - a[1]) < 35);
      let main = special < 0 ? z : addresses[special][1];
      house(x, main, s, special < 0 ? 32 : addresses[special][3], special);
      for (let j of [-24, -8, 8, 24]) if (Math.abs(z + j - main) > 14) house(x, z + j, s, 40 + j, -1);
      for (let j of [-30, 0, 30]) {
        pole(x + s * 6.6, z + j, 6);
        box(town, x + s * 6.1, 6, z + j, 1.2, 0.17, 0.42, black);
        tree(x + s * 8.1, z + j + 2);
      }
    }
for (let z of zs)
  for (let x of [-40, 40])
    for (let j = -22; j <= 22; j += 11) for (let s of [-1, 1]) if (Math.abs(j) < 13) tree(x + j, z + s * 10);
for (let x of xs)
  for (let z of [-152, -72]) {
    pole(x + 6.6, z, 3);
    face(town, x + 6.6, 2.8, z + 0.08, 3, 0.6, board(street[xs.indexOf(x)]));
  }
for (let [x, z, r] of [
  [0, -59, 0],
  [80, -99, 0],
  [-80, -103, 0],
  [59, 0, 1],
  [-55, -160, 1],
]) {
  radars.push({ x, z, r });
  let a = x + (r ? 0 : 6.35),
    b = z + (r ? 6.35 : 0);
  pole(a, b, 2);
  box(town, a, 2, b, 0.45, 0.84, 0.48, black);
  box(town, a, 2.17, b, 0.5, 0.18, 0.52, red);
}
for (let x of [31, 49]) {
  block(x, 0.68, -80, 0.3, 0.38, 12, white);
  for (let i = -5; i <= 5; i += 2) {
    box(town, x, 0.7, -80 + i, 0.38, 1.4, 0.55, white);
    for (let y of [0.4, 0.98]) box(town, x, y, -80 + i, 0.4, 0.26, 0.56, red);
    box(town, x, 1.5, -80 + i, 0.23, 0.26, 0.23, 0xff9200, cyl);
  }
}
box(town, 40, 0.04, -80, 17, 0.03, 12, 0x896d4e);
box(town, 0, -0.01, 23, 66, 0.08, 36, concrete);
for (let x = -26; x <= 26; x += 4) for (let z of [21, 33]) box(town, x, 0.04, z, 0.09, 0.014, 7, white);
for (let x of [-30, 30]) {
  block(x, 4, 22, 10, 8, 36, 0x697786);
  for (let z = 9; z < 40; z += 7) {
    box(town, x * 0.827, 2.1, z, 0.1, 4.2, 5, 0x384957);
    for (let j = 1; j <= 4; j++) box(town, x * 0.824, j, z, 0.12, 0.04, 5, 0xa9bac4);
  }
}
block(0, 5, 45, 62, 10, 11, 0x657481);
for (let x = -28; x <= 28; x += 7) {
  box(town, x, 2.7, 39.4, 5, 5.4, 0.15, 0x263646);
  box(town, x, 5.6, 39.25, 5.3, 0.32, 0.5, yellow);
}
face(town, 2, 7.7, 39.2, 17, 2, board("PAKETZENTRUM   /   NEUSTADT", "#ffcd00", "#252424", 1024), pi);
for (let x of [-6.6, 6.6]) {
  pole(x, 10, 3);
  face(town, x, 2.65, 10.1, 2.7, 1.3, board("Neustadt", "#ffd227", "#14191e", 300));
}
for (let x of [-18, 18]) {
  tree(x, 7);
  pole(x, 8, 9);
  box(town, x, 9, 8, 2, 0.4, 0.4, black);
}
for (let i = 0; i < 70; i++) {
  let x = rand() * 280 - 140,
    z = rand() * 250 - 195;
  if (Math.abs(x) > 110 || z < -177) {
    let h = 7 + rand() * 19;
    block(x, h / 2, z, 12, h, 12, 0x9ca6ad);
  }
}
const wheelGeo = new T.CylinderGeometry(0.39, 0.39, 0.26, 12);
function tires(g, w, l) {
  for (let s of [-1, 1])
    for (let f of [-1, 1]) {
      box(g, w * s, 0.425, l * f, 1, 1, 1, 0x161b22, wheelGeo).rotation.z = pi / 2;
      box(g, (w + 0.14) * s, 0.425, l * f, 0.45, 0.05, 0.45, 0x9da6ac, cyl).rotation.z = pi / 2;
      box(g, (w + 0.17) * s, 0.425, l * f, 0.22, 0.06, 0.22, black, cyl).rotation.z = pi / 2;
    }
}
for (let x of xs)
  for (let z of [-12, -92]) {
    pole(x + 6.3, z, 2.4);
    let sign = face(
      town,
      x + 6.3,
      2.4,
      z + 0.08,
      0.82,
      0.82,
      new T.MeshStandardMaterial({ map: limits[0], alphaTest: 0.5 }),
    );
    sign.material.side = T.DoubleSide;
  }
for (let z of zs)
  for (let x of [-61, 19]) {
    pole(x, z + 6.4, 2.4);
    face(
      town,
      x - 0.08,
      2.4,
      z + 6.4,
      0.82,
      0.82,
      new T.MeshStandardMaterial({ map: limits[1], alphaTest: 0.5 }),
      -pi / 2,
    );
  }
const table = group(town, 2, 0, 28);
wall(2, 28, 4.6, 1);
box(table, 0, 0.83, 0, 4.6, 0.13, 1, 0x596573);
for (let i = -2; i <= 2; i += 2) for (let j of [-0.38, 0.38]) box(table, i, 0.43, j, 0.09, 0.86, 0.09, black);
const parcels = stops.map((a, i) => {
  let kg = weights[i],
    w = widths[i],
    h = 0.32 + kg * 0.011;
  let code = "0034043419200" + (7193 + i * 37);
  let label = parcelLabel(a, kg, code);
  let g = group(scene, 2 + (i - 2.5) * 0.735, 0.9 + h / 2, 28);
  let mesh = box(g, 0, 0, 0, w, h, 0.44, cardboard);
  box(g, 0, 0, 0, 0.075, h + 0.006, 0.445, 0xe2b87e);
  face(g, 0, 0, -0.225, w * 0.88, h * 0.84, label, pi);
  face(g, 0, 0, 0.225, w * 0.88, h * 0.84, label);
  let top = face(g, 0, h / 2 + 0.005, 0, w * 0.84, 0.28, label, pi);
  top.rotation.order = "YXZ";
  top.rotation.x = -pi / 2;
  let p = { ...a, g, mesh, kg, code, h, i, status: "table", health: 100, scan: false, shift: 0 };
  mesh.userData.p = p;
  return p;
});
function car(x, z, axis, sign, color, park = false) {
  let g = group(park ? town : scene, x, 0, z);
  g.rotation.y = axis ? (-sign * pi) / 2 : sign > 0 ? pi : 0;
  box(g, 0, 0.77, 0, 1.86, 0.8, 4.16, color);
  box(g, 0, 1.35, 0.2, 1.68, 0.7, 2.41, glass);
  box(g, 0, 1.74, 0.2, 1.71, 0.09, 2.46, color);
  tires(g, 0.82, 1.32);
  for (let s of [-1, 1]) {
    box(g, s * 0.68, 0.95, -2.09, 0.42, 0.21, 0.03, white);
    box(g, s * 0.68, 0.95, 2.09, 0.5, 0.21, 0.03, red);
    box(g, s * 0.845, 1.37, 0.2, 0.04, 0.68, 0.15, black);
  }
  if (park) wall(x, z, 1.9, 4.2);
  else traffic.push({ g, axis, sign, v: 5, cool: 0 });
}
for (let x of xs) {
  car(x + 2, -17, 0, -1, 0x346490);
  car(x - 2, -143, 0, 1, 0xa63c32);
  for (let z of [-145, -114, -96, -61, -37, -21])
    car(x + 4.94, z, 0, -1, [0xced4d9, 0x48515b, 0x315778][Math.floor(rand() * 3)], true);
}
for (let z of [-160, 0]) {
  car(-34, z + 2, 1, 1, 0x447672);
  car(41, z - 2, 1, -1, 0xdbd6c6);
}
function light(axis) {
  let t = (state.time + axis * 13) % 26;
  return t < 10 ? 0 : t < 13 ? 1 : 2;
}
function ai(dt) {
  if (lastSignal !== light(0) || lastOther !== light(1)) {
    lastSignal = light(0);
    lastOther = light(1);
    for (const a of signals)
      for (let i = 0; i < 3; i++)
        a.lights[i].material.color.set(i === 2 - light(a.axis) ? signalColors[i] : 0x24282b);
  }
  for (let a of traffic) {
    let p = a.g.position,
      k = a.axis ? "x" : "z",
      j = a.axis ? "z" : "x",
      gap = 99,
      blocked = false;
    for (let c of cross) {
      let d = (c[k] - p[k]) * a.sign;
      if (Math.abs(c[j] - p[j]) < 4 && d > 6 && d < 25 && (c.x === 0 || c.z === -80) && light(a.axis) !== 0)
        gap = Math.min(gap, d - 9);
    }

    for (let i = -2; i < traffic.length; i++) {
      if ((i === -1 && state.drive) || traffic[i] === a) continue;
      const b = i === -2 ? vanPos : i === -1 ? foot : traffic[i].g.position;
      let d = (b[k] - p[k]) * a.sign;
      if (d > 0 && d < 14 && Math.abs(b[j] - p[j]) < (b === vanPos ? 3 : 2.2)) {
        gap = Math.min(gap, d - (b === foot ? 3.5 : 5.7));
        if (b === vanPos || b === foot) blocked = true;
      }
    }
    a.v = T.MathUtils.damp(a.v, clamp(gap * 1.45, 0, 8.2), 6, dt);
    p[k] += dt * a.sign * a.v;
    if ((a.axis ? Math.abs(p.x) : Math.abs(p.z + 80)) > 81) {
      a.sign *= -1;
      p[j] += a.sign * 4 * (a.axis ? 1 : -1);
      a.g.rotation.y += pi;
    }
    a.cool -= dt;
    if (blocked && a.v < 1 && a.cool <= 0) {
      horn();
      a.cool = 5;
    }
  }
}
function nearest(arr, v) {
  let nearest = arr[0];
  for (let i = 1; i < arr.length; i++) if (Math.abs(arr[i] - v) < Math.abs(nearest - v)) nearest = arr[i];
  return nearest;
}
// Kurzlebige Abfrage. Die Simulation behält keine Referenz über den Aufruf hinaus.
const roadInfo = {};
function road(p) {
  let x = nearest(xs, p.x),
    z = nearest(zs, p.z),
    dx = Math.abs(x - p.x),
    dz = Math.abs(z - p.z);
  roadInfo.x = x;
  roadInfo.z = z;
  roadInfo.dx = dx;
  roadInfo.dz = dz;
  roadInfo.limit = dz < 6 && dx > 6 ? SPEED.main : SPEED.city;
  roadInfo.on = (dx < 6 && p.z >= -166 && p.z <= 6) || (dz < 6 && Math.abs(p.x) < 86);
  return roadInfo;
}
let lastSignal = -1,
  lastOther = -1;
const signalColors = [0xff2211, 0xffbb00, 0x18ff76];
const van = group(scene, 2, 0, 22),
  vanPos = van.position;
const depot = { x: 2, z: 22, road: 0, address: "Paketzentrum" };
const pending = (p) => p.status !== "done" && p.status !== "return";
const todo = () => parcels.filter(pending),
  loaded = () => parcels.filter((p) => p.status === "van"),
  next = () => (state.phase === 4 ? null : state.held || state.active || parcels.find(pending)),
  target = () => next() || depot;
// Farbtöne liegen im Instanzpuffer. Nur unterschiedliche Texturen benötigen eigene Materialien.
function prepareInstances() {
  const standard = new T.MeshStandardMaterial({ roughness: 0.8 }),
    basic = new T.MeshBasicMaterial();
  function collect(root, dynamic) {
    const groups = new Map();
    root.traverse((m) => {
      if (!m.isMesh || m === sky || m.isInstancedMesh) return;
      const source = m.material;
      const material = source.map ? source : source.isMeshBasicMaterial ? basic : standard;
      const key = m.geometry.id + ":" + material.id;
      if (!groups.has(key)) groups.set(key, { material, objects: [] });
      groups.get(key).objects.push(m);
      if (dynamic) m.visible = false;
    });
    const result = [];
    for (const { objects, material } of groups.values()) {
      const batch = new T.InstancedMesh(objects[0].geometry, material, objects.length);
      batch.receiveShadow = !material.isMeshBasicMaterial;
      batch.castShadow = batch.receiveShadow && objects[0].castShadow;
      for (let i = 0; i < objects.length; i++) {
        const source = objects[i];
        batch.setMatrixAt(i, source.matrixWorld);
        if (!material.map) batch.setColorAt(i, source.material.color);
      }
      if (dynamic) {
        batch.frustumCulled = false;
        batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
        if (batch.instanceColor) batch.instanceColor.setUsage(T.DynamicDrawUsage);
        result.push({ objects, batch });
      } else batch.computeBoundingSphere();
      scene.add(batch);
    }
    return result;
  }
  scene.updateMatrixWorld(true);
  collect(town, false);
  scene.remove(town);
  town.clear();
  const moving = collect(scene, true);
  // Zwei Durchläufe der Szenenhierarchie vermeiden. Originale bleiben für Raycasts erhalten.
  scene.matrixWorldAutoUpdate = false;
  return function sync() {
    scene.updateMatrixWorld();
    for (const { objects, batch } of moving) {
      let count = 0;
      for (const source of objects) {
        let node = source.parent;
        while (node && node !== scene && node.visible) node = node.parent;
        if (node !== scene) continue;
        batch.setMatrixAt(count, source.matrixWorld);
        if (batch.instanceColor) batch.setColorAt(count, source.material.color);
        count++;
      }
      batch.count = count;
      batch.visible = count > 0;
      if (count) {
        batch.instanceMatrix.needsUpdate = true;
        if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
      }
    }
  };
}

export {
  scene,
  camera,
  renderer,
  sun,
  sky,
  group,
  box,
  face,
  walls,
  traffic,
  signals,
  radars,
  cross,
  tires,
  parcels,
  light,
  ai,
  road,
  van,
  vanPos,
  todo,
  loaded,
  next,
  target,
  prepareInstances,
};
