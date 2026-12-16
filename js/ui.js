import { $, pi, V, xs, zs, keys, foot, state, fines, duration } from "./config.js";
import { tone, soundOn, ring, engine } from "./audio.js";
import { camera, parcels, road, vanPos, todo, loaded, target } from "./world.js";
import { rack, route } from "./vehicle.js";
import { controls, aim, interaction } from "./player.js";
const bearingDir = new V();
function msg(s) {
  $("toast").hidden = false;
  $("toast").textContent = s;
  state.notice = 3;
}
function fine(s, n) {
  fines[s] = (fines[s] || 0) + n;
  msg(s + "   −" + n + " €");
  tone(275, 0.32, 0.1, "triangle", 96);
}
function panel(title, body, buttons, style = "") {
  state.modal = true;
  keys.clear();
  if (document.pointerLockElement) controls.unlock();
  $("veil").hidden = false;
  let d = $("dialog");
  d.className = style;
  d.innerHTML = "<h2>" + title + "</h2>" + body;
  for (let [label, fn] of buttons) {
    let b = document.createElement("button");
    b.textContent = label;
    b.onclick = fn;
    d.appendChild(b);
  }
}
function resume() {
  if (state.finished) return;
  state.modal = state.paused = false;
  state.started = true;
  $("veil").hidden = $("menu").hidden = true;
  $("hud").hidden = false;
  soundOn();
  try {
    controls.lock();
  } catch {
    fallback();
  }
}
function fallback() {
  if (!state.modal && !state.paused) {
    state.drag = true;
    msg("Maus ziehen zum Umsehen · P für Pause");
  }
}
function pause() {
  if (!state.started || state.modal || state.finished || state.paused) return;
  state.paused = true;
  keys.clear();
  if (document.pointerLockElement) controls.unlock();
  $("hud").hidden = true;
  $("menu").hidden = false;
  $("shift").textContent = "Schicht pausiert";
  $("intro").innerHTML =
    "Leertaste bremst im Fahrzeug. M öffnet die Karte.<br>Beim Aussteigen auf der Straße vorher X drücken.";
  $("start").innerHTML = "Fortsetzen <span>→</span>";
}
function bells() {
  const correct = state.held.name.split(" ").pop(),
    list = ["Fischer", "Wagner", "Schulz", "Koch", "Maier"];
  list.splice((state.held.i * 5 + 2) % 6, 0, correct);
  panel(
    state.held.address,
    "<small>Bitte klingeln</small>",
    [
      ...list.map((n) => [
        n,
        () => {
          ring();
          if (n !== correct) {
            state.time += 6;
            return panel("Falsche Klingel", "„Hier wohnt niemand mit diesem Namen.“", [["Zurück", bells]]);
          }
          state.held.home ??= Math.random() < 0.66;
          if (state.held.home) signature(state.held.name);
          else absent();
        },
      ]),
      ["Zurück", resume],
    ],
    "brass",
  );
}
function absent() {
  panel("Niemand öffnet", "<p>" + state.held.name + " ist nicht zu Hause.</p>", [
    [
      "Bei Fischer klingeln · +25 s",
      () => {
        state.time += 25;
        ring();
        signature("Familie Fischer");
      },
    ],
    ["Benachrichtigung ausfüllen", writeCard],
    ["Später versuchen", resume],
  ]);
}
function writeCard() {
  panel(
    "Benachrichtigung",
    "Für " +
      state.held.name +
      " · " +
      state.held.address +
      '<br>Ab morgen in Filiale 12 abholbar.<input id="surname" placeholder="Nachname des Empfängers" autocomplete="off">',
    [
      [
        "Karte mitnehmen",
        () => {
          if (
            $("surname").value.trim().toLocaleLowerCase("de") !==
            state.held.name.split(" ").pop().toLocaleLowerCase("de")
          )
            return ($("surname").style.outline = "3px solid red");
          state.card = state.held;
          resume();
          msg("F am Briefkasten rechts neben der Tür");
        },
      ],
      ["Zurück", absent],
    ],
    "card",
  );
  $("surname").focus();
}
function signature(name) {
  state.held.door.rotation.y = state.held.angle + 1.35;
  panel(
    "Empfang bestätigen",
    "<b>" +
      name +
      '</b><p>Mit gedrückter Maustaste unterschreiben.</p><canvas id="sign" width="600" height="230"></canvas>',
    [
      [
        "Paket übergeben",
        () => {
          if (length > 50) complete(true);
          else $("sign").style.outline = "3px solid #fc0";
        },
      ],
      ["Neu zeichnen", () => signature(name)],
    ],
  );
  let el = $("sign"),
    c = el.getContext("2d"),
    down = false,
    last,
    length = 0;
  c.lineWidth = 4;
  c.lineCap = "round";
  c.strokeStyle = "#163a78";
  function point(e) {
    let r = el.getBoundingClientRect();
    return [((e.clientX - r.left) * 600) / r.width, ((e.clientY - r.top) * 230) / r.height];
  }
  el.onpointerdown = (e) => {
    down = true;
    el.setPointerCapture(e.pointerId);
    last = point(e);
  };
  el.onpointermove = (e) => {
    if (!down) return;
    let p = point(e);
    length += Math.hypot(p[0] - last[0], p[1] - last[1]);
    c.beginPath();
    c.moveTo(...last);
    c.lineTo(...p);
    c.stroke();
    last = p;
  };
  el.onpointerup = el.onpointercancel = () => (down = false);
}
function complete(ok) {
  let p = state.held;
  p.door.rotation.y = p.angle;
  if (ok) {
    p.g.removeFromParent();
    p.status = "done";
  } else {
    p.g.scale.setScalar(1);
    rack(p);
    p.status = "return";
  }
  state.held = state.active = state.card = null;
  tone(1150, 0.22);
  resume();
  if (!todo().length) finishRoute();
  else msg(ok ? "Zugestellt ✓" : "Karte eingeworfen · Paket zur Filiale");
}
function finishRoute() {
  if (state.held) {
    state.held.door.rotation.y = state.held.angle;
    state.held.g.scale.setScalar(1);
    rack(state.held);
  }
  state.phase = 4;
  state.active = state.card = null;
  state.mde = false;
  if (state.modal) {
    panel("Schichtende", "Bitte zum Depot zurückfahren.", [["Zurück zur Tour", resume]]);
  }
  msg("Tour beendet · Zurück ins Depot");
}
function stats() {
  let count = parcels.filter((p) => p.status === "done").length,
    cost = Object.values(fines).reduce((a, b) => a + b, 0),
    loss = parcels.reduce((s, p) => s + 100 - p.health, 0) * 0.35,
    bonus = count === 6 ? Math.floor(Math.max(0, duration - state.time) / 90) : 0;
  return { count, cost, loss, bonus, net: 64 + count * 7 + bonus - cost - loss };
}
const currency = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" });
function euro(n) {
  return currency.format(n || 0);
}
function report() {
  state.finished = true;
  let { count, cost, loss, bonus, net } = stats();
  $("hud").hidden = true;
  engine(0, false);
  panel(
    "Schichtbericht · " + clock(),
    [
      ["Zugestellt", count + " / 6 · " + Math.round((count / 6) * 100) + " %"],
      ["Benachrichtigt", parcels.filter((p) => p.status === "return").length],
      ["Grundlohn + Stücklohn", euro(64 + count * 7)],
      ["Zeitbonus", euro(bonus)],
      ...["Falschparken", "Ohne Blinker", "Blitzer", "Rotlicht", "Kollision"].map((k) => [
        k,
        euro(-(fines[k] || 0)),
      ]),
      ["Beschädigt · " + parcels.filter((p) => p.health < 100).length + " Pakete", euro(-loss)],
      ["<b>Nettoverdienst</b>", euro(net)],
    ]
      .map(([a, b]) => '<div class="row"><span>' + a + "</span><strong>" + b + "</strong></div>")
      .join(""),
    [["Neue Schicht", () => location.reload()]],
  );
}
function clock() {
  let m = 420 + Math.floor((state.time * 480) / duration);
  return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
}
function map() {
  panel(
    "Tour · Neustadt",
    '<canvas id="city" width="500" height="490" style="width:100%"></canvas><p>Gelb zeigt das Ziel, Weiß deinen Standort und Rot die Sperrung. Norden ist oben.</p>',
    [["Zurück", resume]],
  );
  let c = $("city").getContext("2d");
  c.translate(250, 368);
  c.scale(2, 2);
  function path(points, color, width) {
    c.beginPath();
    points.forEach((p) => c.lineTo(p.x, p.z));
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
  }
  xs.forEach((x) =>
    path(
      [
        { x, z: -160 },
        { x, z: x ? 0 : 22 },
      ],
      "#617384",
      11,
    ),
  );
  zs.forEach((z) =>
    path(
      [
        { x: -80, z },
        { x: 80, z },
      ],
      "#617384",
      11,
    ),
  );
  path(route(), "#29dfea", 3);
  path(
    [
      { x: 31, z: -80 },
      { x: 49, z: -80 },
    ],
    "red",
    11,
  );
  for (let p of [...todo(), target(), vanPos, state.drive ? vanPos : foot]) {
    c.fillStyle =
      p === target() || p.address === "Paketzentrum"
        ? "#fc0"
        : p.address
          ? "#879aa8"
          : p === vanPos
            ? "orange"
            : "white";
    c.beginPath();
    c.arc(p.x, p.z, 4, 0, 7);
    c.fill();
  }
  c.fillStyle = "white";
  c.font = "bold 8px Arial";
  c.fillText("Depot", 9, 25);
  c.fillText(target().address, -110, 49);
}
function html(id, s) {
  let e = $(id);
  if (e._s !== s) {
    e.innerHTML = s;
    e._s = s;
  }
}
function bearing(p) {
  let d = camera.getWorldDirection(bearingDir),
    dx = p.x - foot.x,
    dz = p.z - foot.z;
  return (
    ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"][
      (Math.round((Math.atan2(-d.z * dx + d.x * dz, d.x * dx + d.z * dz) * 4) / pi) + 8) % 8
    ] + " "
  );
}
function hud() {
  aim();
  let a = target(),
    p = state.held || state.focus || state.active,
    s = stats();
  html(
    "task",
    "<small><b>" +
      (state.phase === 1
        ? "01  /  Beladung"
        : state.phase === 4
          ? "04  /  Rückfahrt"
          : state.drive
            ? "02  /  Tour"
            : "03  /  Zustellung") +
      "</b> · M Karte</small><br>" +
      (state.phase === 1 ? loaded().length + " / 6 im Laderaum" : a.address + " · " + (a.name || "Depot")) +
      (state.held ? "<br>" + state.held.kg + " kg · " + state.held.health + " % Zustand" : ""),
  );
  html(
    "money",
    "<b>" +
      clock() +
      " Uhr</b> &nbsp; " +
      euro(s.net) +
      "<br><small>" +
      s.count +
      " / 6 zugestellt · " +
      (s.cost ? "−" : "") +
      s.cost +
      " €</small>" +
      (!state.drive && road(vanPos).on && !state.parkFine
        ? "<br>Parkfrist " + Math.ceil(60 - state.parked) + " s"
        : ""),
  );
  $("energy").hidden = $("dot").hidden = state.drive;
  $("bar").style.width = state.stamina + "%";
  $("device").hidden = !state.mde || state.drive;
  if (state.mde)
    html(
      "device",
      "<strong>MDE &nbsp; / &nbsp; " +
        (state.phase === 1 ? "Beladung" : "Zustellung") +
        "</strong>" +
        (p
          ? p.name +
            "<br>" +
            p.address +
            "<br>" +
            p.kg +
            " kg · " +
            p.health +
            " %<br>" +
            (p.scan ? p.code : "Scan ausstehend")
          : "Bereit zum Scannen<br>Paket anvisieren"),
    );
  $("action").hidden = state.drive;
  html("action", interaction());
  $("dash").hidden = !state.drive;
  if (state.drive)
    html(
      "dash",
      (state.hazard
        ? "<b>⚠ WARNBLINKER</b>"
        : state.blink === 1
          ? "◀ Links"
          : state.blink === -1
            ? "Rechts ▶"
            : "Q / E Blinker · X Warnblinker") +
        " &nbsp; · &nbsp; " +
        (Math.abs(state.v) < 0.12 ? "F Aussteigen" : "Space Bremse"),
    );
  if (state.notice <= 0) $("toast").hidden = true;
}

export {
  bearing,
  fallback,
  msg,
  fine,
  panel,
  resume,
  pause,
  bells,
  complete,
  finishRoute,
  report,
  map,
  hud,
  stats,
};
