import * as T from "three";
import { SPEED } from "./config.js";
let seed = 72;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function canvas(w, h, draw) {
  let c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw?.(c.getContext("2d"), w, h);
  let t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const mats = new Map(),
  cube = new T.BoxGeometry(),
  cyl = new T.CylinderGeometry(0.5, 0.5, 1, 10),
  leaf = new T.IcosahedronGeometry(0.5, 0),
  flat = new T.PlaneGeometry();
function mat(c) {
  if (c.isMaterial) return c;
  if (!mats.has(c))
    mats.set(c, new T.MeshStandardMaterial(c.isTexture ? { map: c } : { color: c, roughness: 0.78 }));
  return mats.get(c);
}

const cache = new Map();
function board(...args) {
  const key = JSON.stringify(args);
  if (!cache.has(key)) cache.set(key, makeBoard(...args));
  return cache.get(key);
}
function makeBoard(s, bg = "#174071", fg = "white", w = 512, h = 128) {
  return canvas(w, h, (c) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = fg;
    c.lineWidth = 5;
    c.strokeRect(7, 7, w - 14, h - 14);
    c.fillStyle = fg;
    c.font = "bold " + h * 0.62 + "px Arial";
    c.textAlign = "center";
    c.fillText(s, w / 2, h * 0.72, w * 0.88);
  });
}
const yellow = 0xffc500,
  black = 0x202730,
  white = 0xfafafa,
  glass = 0x35526a,
  red = 0xcd1423;
const logo = canvas(768, 220, (c) => {
  c.fillStyle = "#ffca00";
  c.fillRect(0, 0, 768, 220);
  c.fillStyle = "#d40511";
  c.transform(1.52, 0, -0.25, 1, 0, 0);
  c.font = "1000 188px Arial";
  c.fillText("DHL", 90, 176);
  for (let i = 0; i < 3; i++) for (let x of [18, 480]) c.fillRect(x, 104 + 24 * i, 67, 13);
});
function texture(base, kind) {
  return canvas(512, 512, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 512, 512);
    if (kind === "brick")
      for (let y = 0; y < 512; y += 16)
        for (let x = -(y % 32); x < 512; x += 48) {
          c.fillStyle = "rgba(73,24,10," + (0.35 + rand() * 0.28) + ")";
          c.fillRect(x, y, 46, 14);
        }
    for (let i = 0; i < 38000; i++) {
      c.fillStyle = rand() < 0.5 ? "#ffffff16" : "#0000001a";
      c.fillRect(rand() * 512, rand() * 512, 2, 2);
    }
    if (kind === "road") {
      c.fillStyle = "#eee9d9";
      for (let x of [15, 492]) c.fillRect(x, 0, 5, 512);
      c.fillRect(252, 60, 8, 186);
    }
  });
}
const asphalt = texture("#535962", "road"),
  concrete = texture("#a4a8a8"),
  brick = texture("#d29f83", "brick"),
  cardboard = texture("#bc884d"),
  plaster = texture("#e6dfce");
const win = canvas(128, 192, (c) => {
  let g = c.createLinearGradient(0, 0, 60, 192);
  g.addColorStop(0, "#8baabc");
  g.addColorStop(1, "#213847");
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 192);
  c.strokeStyle = "#f9f6ec";
  c.lineWidth = 10;
  c.strokeRect(0, 0, 128, 192);
  c.fillStyle = "#eee";
  c.fillRect(60, 0, 6, 192);
  c.fillRect(0, 54, 128, 6);
});
const limits = [SPEED.city, SPEED.main].map((n) =>
  canvas(128, 128, (c) => {
    c.fillStyle = "white";
    c.beginPath();
    c.arc(64, 64, 58, 0, 7);
    c.fill();
    c.strokeStyle = "#d71c1f";
    c.lineWidth = 12;
    c.stroke();
    c.fillStyle = "#111";
    c.font = "bold 61px Arial";
    c.textAlign = "center";
    c.fillText(n, 64, 86);
  }),
);

function parcelLabel(a, kg, code) {
  if (cache.has(code)) return cache.get(code);
  let label = canvas(512, 320, (c) => {
    c.fillStyle = "#fffcf4";
    c.fillRect(0, 0, 512, 320);
    c.fillStyle = "#c51412";
    c.font = "italic 1000 43px Arial";
    c.fillText("DHL", 20, 48);
    c.fillStyle = "#161716";
    c.font = "bold 25px monospace";
    c.fillText("PAKET   " + kg + " kg", 260, 45);
    c.font = "bold 38px Arial";
    c.fillText(a.name, 20, 99);
    c.fillText(a.address, 20, 145);
    c.font = "24px Arial";
    c.fillText("01234 Neustadt", 20, 178);
    for (let x = 22; x < 486; ) {
      let b = 1 + Math.floor(rand() * 6);
      c.fillRect(x, 195, b, 72);
      x += b + 2 + rand() * 4;
    }
    c.font = "22px monospace";
    c.fillText(code, 140, 298);
  });

  cache.set(code, label);
  return label;
}
function display(w, h) {
  let texture = canvas(w, h);
  texture.generateMipmaps = false;
  texture.minFilter = T.LinearFilter;
  texture.anisotropy = 1;
  return texture;
}

export {
  rand,
  canvas,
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
  logo,
  asphalt,
  concrete,
  brick,
  cardboard,
  plaster,
  win,
  limits,
  parcelLabel,
  display,
};
