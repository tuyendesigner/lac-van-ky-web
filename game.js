import { whenArmed } from "./arms.js";
import { loadClassic, summon, classic } from "./classic.js";
import { shimmer } from "./gear.js";
import { footing, heightAt, loadGround } from "./mat-san.js";
import { loadTown, markDoors } from "./thanh-tri.js";
import { panorama } from "./toan-canh.js";
import { directory } from "./danh-ba.js";
import { createEffects } from "./effects.js";
import { createPets } from "./pets.js";
import {
  createPack,
  emblem,
  glint,
  icon,
  labelOf,
  tints,
  worded,
} from "./pack.js";
import {
  bossName,
  callHerd,
  enlist,
  foe,
  hero,
  levelMark,
  loadBestiary,
  summonPet,
} from "./lands.js";
import * as T from "./three.module.js";
import { createSound } from "./sound.js";
import { createGate, guestKey, make } from "./gate.js";
import { brief, createDebut, crest, plaza, tales } from "./lobby.js";
import { createSquad } from "./squad.js";
import { ZOOM, createEye, eye, heading } from "./goc-nhin.js";
const { view } = window,
  settings = view.options,
  sound = createSound({
    music: settings.music / 100,
    sfx: settings.sfx / 100,
  });
// Đồ họa thấp, trung, cao: khoảng độ phân giải theo điểm ảnh thật, máy yếu tự lùi về mức dưới
const sharpness = [
    [0.7, 1],
    [1, 1.6],
    [1.4, 2.5],
  ],
  lite = settings.graphics === 0 || (view.phone && settings.graphics < 2);
const $ = (id) => document.getElementById(id),
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(43, 1, 0.1, 150),
  r = new T.WebGLRenderer({
    antialias: settings.graphics > 0,
    alpha: true,
    powerPreference: "high-performance",
  });
r.domElement.style.cssText = "width:100%;height:100%;position:fixed";
$("stage").append(r.domElement);
onresize = () => {
  view.fit();
  r.setPixelRatio(Math.min(sharpness[settings.graphics][1], devicePixelRatio));
  r.setSize(view.w, view.h, false);
  camera.aspect = view.w / view.h;
  camera.updateProjectionMatrix();
};
onresize();
scene.background = new T.Color(0x71818b);
scene.fog = new T.FogExp2(0x88969f, 0.0115);
scene.add(new T.HemisphereLight(0xbad5ee, 0x43384b, 1.45));
const sun = new T.DirectionalLight(0xffddb2, 2.15);
sun.position.set(-8, 15, 5);
scene.add(sun);
function mesh(g, geo, c, x, y, z) {
  const o = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ color: c, flatShading: true }),
  );
  o.position.set(x, y, z);
  g.add(o);
  return o;
}
const cyl = (g, c, x, y, z, a, b, h, n = 7) =>
  mesh(g, new T.CylinderGeometry(a, b, h, n), c, x, y, z);
const gem = (g, c, x, y, z, s) =>
  mesh(g, new T.OctahedronGeometry(s), c, x, y, z);
const gold = 0xc69a59,
  ink = 0x223042;
let world;
// Mỗi nơi một nền tạm, cảnh chi tiết tải khi tới gần và bỏ khi đã đi xa.
// island là số liệu của nơi đó; rìa đất chỉ để nhìn thì place là -1
const lands = [];
let doors = null;
function buildWorld(config) {
  world = config;
  enlist(world.herd, world.giants);
  loadGround(world.islands).catch((err) =>
    console.warn("Thiếu lưới mặt đất", err),
  );
  // Mặt biển quanh lục địa
  const sea = mesh(
    scene,
    new T.PlaneGeometry(1500, 2200).rotateX(-Math.PI / 2),
    0x2f86a0,
    -200,
    -2,
    -75,
  );
  sea.updateMatrix();
  [...world.islands, ...world.rims].forEach((island, n) => {
    const base = new T.Group(),
      [w, d] = island.half,
      own = n < world.islands.length;
    base.position.set(island.x, 0, island.z);
    // Trong hang thì ngoài mép là khoảng tối, nên không cần nền
    const slab = mesh(
      base,
      new T.PlaneGeometry(w * 2, d * 2).rotateX(-Math.PI / 2),
      own && !island.out ? island.mood.sky : 0x7f9a5c,
      0,
      -0.6,
      0,
    );
    slab.visible = own;
    scene.add(base);
    lands.push({ island, base, slab, group: null, place: own ? n : -1 });
  });
  doors = markDoors(world.doors);
  scene.add(doors);
}
let loading = Promise.resolve();
function prepareLand(entry) {
  if (entry.asked) return loading;
  entry.asked = true;
  loading = loading.then(async () => {
    // Xếp hàng lâu quá thì có khi người chơi đã đi nơi khác
    if (entry.gone) return (entry.asked = entry.gone = false);
    const { island } = entry,
      group = await loadTown(island, world.folk, heightAt);
    try {
      await r.compileAsync(group, camera, scene);
    } catch (err) {
      console.warn("Không thể chuẩn bị trước " + island.name, err);
    }
    entry.base.add(group);
    entry.slab.visible = entry.place >= 0 && !!group.userData.bare;
    entry.group = group;
  });
  return loading;
}
// Trả lại bộ nhớ của nơi đã ở xa
function leaveLand(entry) {
  if (!entry.asked) return;
  if (!entry.group) return void (entry.gone = true);
  entry.base.remove(entry.group);
  entry.group.userData.dispose();
  entry.group = null;
  entry.asked = false;
  entry.slab.visible = entry.place >= 0;
}
// Khoảng cách từ một điểm tới mép một nơi, 0 là đang ở trong
const apart = ({ x, z, half: [w, d] }, p) =>
  Math.hypot(
    Math.max(0, Math.abs(p.x - x) - w),
    Math.max(0, Math.abs(p.z - z) - d),
  );
const placeOf = (p) => world.islands.findIndex((i) => !apart(i, p));
await loadClassic();
// Mẫu của từng nghề, theo thứ tự roles trong skills.js
const cast = [
  "hiep-sy",
  "cung-thu",
  "phap-su",
  "thanh-nu",
  "chien-binh",
  "ky-sy",
  "javeliner",
  "ky-su",
];
const roles = cast.map((_, i) => i);
// Merge rigid parts per joint. Keep cloth, glow, hit trails and health bars independent.
function batchParts(parent) {
  if (parent.userData.asset) return;
  const sets = new Map();
  for (const child of parent.children) {
    if (child.isGroup) {
      batchParts(child);
      continue;
    }
    const m = child.material;
    if (
      !child.isMesh ||
      child === parent.bar ||
      !child.frustumCulled ||
      m.transparent ||
      m.emissive.getHex()
    )
      continue;
    const key = [m.side, m.flatShading, m.metalness, m.roughness].join("/");
    if (!sets.has(key)) sets.set(key, []);
    sets.get(key).push(child);
  }
  for (const parts of sets.values()) {
    if (parts.length < 2) continue;
    const pos = [],
      normal = [],
      colors = [],
      indices = [];
    const mat = parts[0].material.clone();
    mat.vertexColors = true;
    mat.color.set(0xffffff);
    for (const part of parts) {
      part.updateMatrix();
      const geo = part.geometry;
      geo.applyMatrix4(part.matrix);
      const offset = pos.length / 3;
      pos.push(...geo.attributes.position.array);
      normal.push(...geo.attributes.normal.array);
      for (let i = 0; i < geo.attributes.position.count; i++)
        part.material.color.toArray(colors, colors.length);
      if (geo.index) {
        for (const index of geo.index.array) indices.push(index + offset);
      } else
        for (let i = 0; i < geo.attributes.position.count; i++)
          indices.push(i + offset);
      parent.remove(part);
      geo.dispose();
      part.material.dispose();
    }
    const merged = new T.BufferGeometry();
    for (const [key, values] of Object.entries({
      position: pos,
      normal,
      color: colors,
    }))
      merged.setAttribute(key, new T.Float32BufferAttribute(values, 3));
    merged.setIndex(indices);
    parent.add(new T.Mesh(merged, mat));
  }
}

// role = null là Lang Tro; mẫu chưa tải được thì chỉ có bóng dưới chân
function model(role) {
  const g = classic(role === null ? "lang-tro" : cast[role]) || new T.Group();
  scene.add(g);
  return g;
}
let role = 1,
  id,
  state,
  joined = false,
  joinedAt = 0;
const hall = new T.Scene();
// Mẫu nhân vật nặng 3 đến 4 MB nên nghề nào cần tới mới tải nghề đó
const ready = new Set(),
  arriving = [];
function call(i) {
  arriving[i] ||= summon(cast[i]).then(() => ready.add(i));
  return arriving[i];
}
const preview = roles.map(() => null),
  enemies = [],
  heroes = new Map();
// Người chơi đã tự bấm chọn nghề thì không đổi hộ
let touched = false;
// look = null là bộ trưng bày; nhân vật đã có thì hiện đúng đồ đang mặc
function select(i, look = null) {
  role = i;
  roles.forEach((j) => {
    if (preview[j]) preview[j].visible = j === i;
    $("roles").children[j].classList.toggle("active", i === j);
  });
  if (rules) {
    brief($("brief"), i, rules, slot < 0 ? null : saved[slot]);
    const [name, title] = $("billing").children;
    name.textContent = rules.roles[i].name;
    title.textContent = tales[i].title;
  }
  $("fetching").hidden = ready.has(i);
  debut.stop();
  if (!ready.has(i)) {
    call(i).then(() => role === i && !joined && select(i, look));
    return;
  }
  if (!preview[i]) {
    preview[i] = model(i);
    preview[i].hall = true;
    batchParts(preview[i]);
    hall.add(preview[i]);
  }
  preview[i].wear?.(look);
  const style = slot < 0 ? head : saved[slot].head || 0;
  preview[i].crown?.(style, slot < 0 ? 1 : saved[slot].tier);
  $("heads").hidden = !preview[i].crown;
  label("heads", "Kiểu đầu " + (style + 1) + "/3");
  // Đang tạo nhân vật thì nghề vừa chọn có màn ra mắt
  if (slot < 0 && rules && !still.matches) debut.start(i);
}
Array.from($("roles").children).forEach((el, i) => {
  el.prepend(crest(i));
  el.onclick = () => {
    touched = true;
    select(i);
  };
});
// ---------- Danh sách nhân vật của tài khoản ----------
let saved = [],
  slot = -1,
  erasing = -1,
  // Kiểu đầu đang chọn cho nhân vật mới
  head = 0;
$("heads").onclick = () => {
  const next = ((slot < 0 ? head : saved[slot].head || 0) + 1) % 3;
  if (slot < 0) head = next;
  else {
    saved[slot].head = next;
    send({ restyle: slot, head: next });
  }
  preview[role]?.crown?.(next, slot < 0 ? 1 : saved[slot].tier);
  label("heads", "Kiểu đầu " + (next + 1) + "/3");
};
// Nghề tạm đóng: không tạo và không vào chơi, nhân vật cũ vẫn nằm trong danh sách
const shut = (i) => !!rules?.roles[i].closed;
// i = -1 là đang tạo nhân vật mới
function choose(i) {
  slot = i;
  erasing = -1;
  const making = i < 0;
  $("nick").hidden = $("roles").hidden = !making;
  if (!$("go").disabled) enablePlay();
  if (making) {
    if (!touched || shut(role)) role = roles.find((k) => !shut(k));
    select(role);
  } else select(saved[i].role, saved[i].look);
  label("menuNote", "");
  drawRoster();
}
function drawRoster() {
  const list = $("roster");
  list.hidden = !saved.length;
  $("hint").hidden = !!saved.length;
  const row = (text, note, on) => {
    const b = document.createElement("button"),
      name = document.createElement("b"),
      small = document.createElement("span");
    name.textContent = text;
    small.textContent = note;
    b.classList.toggle("active", on);
    b.append(name, small);
    return b;
  };
  // Đang tạo thì thu danh sách lại một dòng để khỏi che nhân vật
  if (slot < 0 && saved.length) {
    const back = row("‹ Chọn nhân vật đã có", String(saved.length), false);
    back.id = "back";
    back.onclick = () => choose(0);
    list.replaceChildren(back);
    return;
  }
  list.replaceChildren(
    ...saved.map((h, i) => {
      const line = document.createElement("div"),
        b = row(
          h.name,
          rules.roles[h.role].name +
            " · Cấp " +
            h.lv +
            (shut(h.role) ? " · Tạm đóng" : ""),
          i === slot,
        ),
        x = document.createElement("button");
      b.onclick = () => choose(i);
      x.className = "erase";
      x.textContent = erasing === i ? "Xóa hẳn?" : "✕";
      x.classList.toggle("sure", erasing === i);
      x.setAttribute("aria-label", "Xóa " + h.name);
      // Chạm lần đầu để hỏi lại, lần hai mới xóa
      x.onclick = () => {
        if (erasing === i) return send({ erase: i, name: h.name });
        erasing = i;
        drawRoster();
      };
      line.append(b, x);
      return line;
    }),
  );
  if (saved.length < rules.heroes) {
    const more = row(
      "＋ Tạo nhân vật mới",
      saved.length + " / " + rules.heroes,
      slot < 0,
    );
    more.id = "more";
    more.onclick = () => choose(-1);
    list.append(more);
  }
}
function lobby(list, notice) {
  const grown = saved.length,
    usable = list.findIndex((h) => !shut(h.role));
  saved = list;
  if (joined) toMenu();
  choose(
    usable < 0
      ? -1
      : slot >= 0 && slot < list.length && shut(list[slot].role)
        ? usable
        : slot >= 0 && slot < list.length
          ? slot
          : grown > list.length
            ? usable
            : list.findLastIndex((h) => !shut(h.role)),
  );
  label("menuNote", notice || "");
}
const hud = [
  "stats",
  "gold",
  "help",
  "exp",
  "arts",
  "vitals",
  "panel",
  "boosts",
  "tuneArts",
  "belt",
  "aim",
  "auto",
  "satchel",
  "shop",
  "rest",
  "squad",
];
// Về màn hình đầu mà không tải lại trang
function toMenu() {
  resetInput();
  joined = false;
  state = null;
  closeTalk();
  $("bag").close();
  $("options").close();
  pack?.forget();
  squad.dismiss();
  toggleMap(false);
  for (const el of [
    ...hud,
    "perf",
    "quests",
    "mini",
    "controls",
    "fallen",
    "talk",
    "toast",
    "foe",
  ])
    $(el).hidden = true;
  for (const k of [...heroes.keys()]) retire(k);
  drawDrops([]);
  $("numbers").hidden = true;
  lastChapter = undefined;
  journalKey = undefined;
  yaw = -0.21;
  $("menu").hidden = false;
}
$("swap").onclick = () => {
  $("options").close();
  send({ leave: 1 });
};
const connect = () => new WebSocket(globalThis.gameSocket);
let ws = connect(),
  // Chỗ đang điều khiển; các nhân vật khác trên máy nằm trong squad
  seat = { ws, id: 0, account: "", hero: "" };
const send = (m) => {
  if (ws.readyState === 1) ws.send(JSON.stringify(m));
};
// ---------- Tài khoản ở màn hình đầu ----------
const door = createGate();
let trying = "",
  answer = null,
  remember = true;
const guest = () => ws.account || guestKey();
function visit(account) {
  trying = account?.name || "";
  send(account ? { token: account.token } : { account: guest() });
}
function welcomed(f) {
  $("gateClose").hidden = false;
  $("gate").oncancel = null;
  const name = f.login || "";
  if (f.token) door.add(name, f.token, remember);
  door.settle(name);
  if (name !== seat.account) {
    seat.account = name;
    saved = [];
    slot = -1;
  }
  answer?.("");
  answer = null;
  $("gate").close();
  $("account").replaceChildren(
    make("b", name || "Khách"),
    make("span", name ? "Đổi tài khoản" : "Đăng nhập · Đăng ký"),
  );
  $("account").hidden = false;
}
function denied(f) {
  if (answer) {
    answer(f.denied);
    answer = null;
    return;
  }
  // Phiên đã nhớ hết hạn: bỏ khỏi danh sách, vào như khách và nhắc đăng nhập lại
  if (f.expired && trying) door.drop(trying);
  visit(null);
  stale = f.denied;
}
let stale = "",
  // Đã mở nút vào chơi lần đầu chưa
  opening = false;
let loginRequired = false;
function drawGate() {
  const line = (name, note, act, drop) => {
    const el = make("div"),
      b = make("button", "", { type: "button" });
    b.append(make("b", name), make("span", note));
    b.onclick = act;
    el.append(b);
    if (drop) {
      const x = make("button", "✕", { type: "button", className: "erase" });
      x.setAttribute("aria-label", "Đăng xuất " + name);
      x.onclick = drop;
      el.append(x);
    }
    return el;
  };
  $("gateBody").replaceChildren(
    ...door.accounts().map((a) =>
      line(
        a.name,
        a.name === seat.account ? "Đang vào" : "Vào",
        () => visit(a),
        () => {
          door.drop(a.name);
          send({ logout: a.token });
        },
      ),
    ),
    ...(loginRequired
      ? []
      : [
          line("Khách trên máy này", seat.account ? "Vào" : "Đang vào", () =>
            visit(null),
          ),
        ]),
    door.form(
      (m, keep) =>
        new Promise((resolve) => {
          remember = keep;
          answer = resolve;
          send(m);
        }),
      !seat.account && saved.length ? guest() : "",
    ),
  );
}
$("account").onclick = () => {
  drawGate();
  $("gate").showModal();
};
$("gateClose").onclick = () => $("gate").close();
// ---------- Đội và nhân vật đi cùng ----------
const squad = createSquad({
  $,
  // Cài đặt đội tự động nằm chung với cài đặt tự đánh
  habits: () => pack?.habits(),
  connect,
  gate: door,
  notify: (text) => notify(text),
  seat: () => seat,
  rules: () => rules,
  sit(next) {
    resetInput();
    seat.ws.onclose = null;
    seat = next;
    ws = next.ws;
    id = next.id;
    ws.onmessage = receive;
    ws.onclose = lost;
    trail = [];
    lastChapter = undefined;
    closeTalk();
    pack.forget();
  },
});
$("teamOpen").onclick = () => squad.show();
function enablePlay() {
  $("go").disabled = false;
  $("go").textContent = slot < 0 ? "Tạo nhân vật" : "Vào game";
}
function lost() {
  resetInput();
  $("controls").hidden = true;
  $("help").classList.add("notice");
  $("help").hidden = false;
  $("help").textContent = "Mất kết nối · Tải lại trang để vào lại";
}
seat.ws.onclose = lost;
$("go").onclick = () => {
  if (slot >= 0 && shut(saved[slot].role))
    return label("menuNote", "Nghề này đang tạm đóng.");
  // Mẫu chưa tải xong thì chờ rồi vào luôn
  if (!ready.has(role)) {
    $("go").disabled = true;
    $("go").textContent = "Đang tải nhân vật…";
    return call(role).then(() => {
      enablePlay();
      select(role, slot < 0 ? null : saved[slot].look);
      $("go").onclick();
    });
  }
  if (debut.on || preview[role]?.vault) {
    // Đang diễn dở thì đưa về dáng đứng, kẻo ảnh trong túi đồ dính giữa động tác
    debut.stop();
    preview[role].vault = null;
    preview[role].power = false;
    striking = -1e9;
    const now = performance.now();
    for (let i = 0; i < 20; i++)
      preview[role].animate?.(now + i * 50, false, 0);
  }
  send(
    slot < 0 ? { name: $("nick").value.trim(), role, head } : { play: slot },
  );
  portrait(
    slot < 0 ? undefined : saved[slot].look,
    slot < 0 ? head : saved[slot].head,
    slot < 0 ? 1 : saved[slot].tier,
  );
  joined = true;
  joinedAt = performance.now();
  // Ai cũng vào game ở thành của nghề mình
  const home =
    slot < 0
      ? world.islands.findIndex((i) => i.roles?.includes(role))
      : saved[slot].home;
  prepareLand(lands[home]);
  ping();
  $("perf").hidden = false;
  $("quests").hidden = false;
  $("mini").hidden = false;
  $("controls").hidden = false;
  $("menu").hidden = true;
  for (const g of preview) if (g) g.visible = false;
  for (const el of [...hud, "numbers"]) $(el).hidden = false;
};
const keys = new Set(),
  stick = $("stick"),
  knob = stick.firstElementChild;
// Predict only the local render position; movement and hits remain server-authoritative.
let motion = null;
WebAssembly.instantiateStreaming(fetch("./motion.wasm"))
  .then(({ instance }) => {
    motion = instance.exports;
  })
  .catch((err) =>
    console.warn("Không tải được Rust, dùng nội suy vị trí", err),
  );
let inputMask = 0,
  receivedAt = 0,
  frames = 0,
  measureStart = 0,
  roundTrip = null;
const opened = (i) => ((i.need || 0) & ~state.flags) === 0;
const validFooting = footing;
// Đường đi đều giữa các khung máy chủ: vẽ chậm hơn hiện tại LATE để luôn có hai mốc mà nội suy.
// Trước đây đuổi theo vị trí mới nhất nên cứ mỗi khung lại vọt lên rồi chậm lại, chạy càng nhanh càng giật
const LATE = 100,
  traces = new Map(),
  reference = new T.Vector3();
let beat = 0,
  drawnAt = 0;
// Khung tới lúc sớm lúc muộn; mốc giờ bám nhịp 50 ms của máy chủ và chỉ chỉnh dần theo giờ tới thật
function pulse(now) {
  const due = beat + 50;
  beat = Math.abs(now - due) > 150 ? now : due + (now - due) * 0.1;
}
function trace(key, x, z) {
  let way = traces.get(key);
  if (!way) traces.set(key, (way = []));
  const last = way.at(-1);
  // Dịch chuyển hoặc vừa trở lại tầm nhìn: bỏ đường cũ, hiện ngay chỗ mới
  if (
    last &&
    (Math.hypot(x - last[1], z - last[2]) > 3 || beat - last[0] > 400)
  )
    way.length = 0;
  way.push([beat, x, z]);
  if (way.length > 8) way.shift();
}
// Ghi vị trí lúc này vào to; chưa có mốc nào thì dùng x, z
function along(key, to, x, z) {
  const way = traces.get(key),
    at = drawnAt - LATE;
  to.set(x, 0, z);
  if (!way?.length) return to;
  let i = way.length - 1;
  while (i > 0 && way[i][0] > at) i--;
  const [t0, x0, z0] = way[i],
    [t1, x1, z1] = way[i + 1] || way[i],
    k = t1 > t0 ? Math.min(1, Math.max(0, (at - t0) / (t1 - t0))) : 1;
  return to.set(x0 + (x1 - x0) * k, 0, z0 + (z1 - z0) * k);
}
// Như along nhưng đứng đúng trên mặt sàn
const stand = (key, to, x, z) => {
  const was = to.y;
  along(key, to, x, z);
  return to.setY(heightAt(to.x, to.z, was));
};
// Đi theo đường đều. Chỗ đang vẽ lệch với đường (vừa thả cần điều khiển) thì bớt dần độ lệch, không giật lại
function follow(g, key, x, z, dt) {
  const spot = along(key, goalPosition, x, z);
  g.drift ||= new T.Vector3();
  if (g.led !== false) g.drift.copy(g.position).sub(spot).setY(0);
  g.led = false;
  if (g.drift.lengthSq() > 9) g.drift.set(0, 0, 0);
  g.drift.multiplyScalar(Math.exp(-dt / 130));
  g.position.x = spot.x + g.drift.x;
  g.position.z = spot.z + g.drift.z;
  g.position.y = heightAt(g.position.x, g.position.z, g.position.y);
}
// Cùng công thức với advance trong motion.rs, nhận vận tốc theo hướng bất kỳ
function advance(at, authoritative, velocity, dt, trip) {
  const ms = Math.min(50, Math.max(0, dt)),
    next = at + velocity * ms,
    lead = Math.min(70, Math.max(0, trip)) * 0.5;
  return next + ((authoritative + velocity * lead - next) * ms) / (160 + ms);
}
function predict(pos, p, dt) {
  const age = performance.now() - receivedAt;
  if (!inputMask || age > 155 || Math.hypot(pos.x - p.x, pos.z - p.z) > 1.5)
    return false;
  if (!motion) return false;
  // Đi bộ bằng nửa tốc độ chạy
  const k = (p.tired ? 0.5 : 1) * (p.swift || 1),
    trip = (roundTrip || 0) * k;
  // Góc nhìn 3D đi theo hướng máy quay nên không dùng được mặt nạ tám hướng của Rust
  const [ax, az] = heading(inputMask),
    turned = eye.turn !== 0;
  // Mốc so là đường đều lúc nãy đẩy tới hiện tại, vì vị trí thô nhảy từng khung 50 ms
  const speed = 0.005 / Math.max(1, Math.hypot(ax, az)),
    ahead = speed * k * LATE,
    from = along("p" + p.id, reference, p.x, p.z),
    step = (at, start, way, axis) =>
      turned
        ? advance(at, start + way * ahead, way * speed, dt * k, trip)
        : motion.advance(
            at,
            start + way * ahead,
            axis,
            inputMask,
            dt * k,
            0,
            trip,
          ),
    x = step(pos.x, from.x, ax, 0),
    z = step(pos.z, from.z, az, 1);
  if (!validFooting(x, z)) return false;
  pos.set(x, heightAt(x, z, pos.y), z);
  return true;
}
async function ping() {
  if (!joined || document.hidden) return;
  const start = performance.now();
  try {
    const response = await fetch("./", {
      method: "HEAD",
      cache: "no-store",
      signal: AbortSignal.timeout(2500),
    });
    roundTrip = response.ok ? Math.round(performance.now() - start) : null;
  } catch {
    roundTrip = null;
  }
}
setInterval(ping, 3000);
let slowWindows = 0,
  fastWindows = 0;
function meter(t) {
  if (!measureStart) measureStart = t;
  frames++;
  if (t - measureStart < 1000) return;
  label(
    "perf",
    Math.round((1000 * frames) / (t - measureStart)) +
      " FPS · " +
      (roundTrip ?? "—") +
      " ms",
  );
  const measured = (1000 * frames) / (t - measureStart);
  {
    const [least, most] = sharpness[settings.graphics];
    slowWindows = measured < 33 ? slowWindows + 1 : 0;
    fastWindows = measured > 49 ? fastWindows + 1 : 0;
    if (slowWindows >= 2 || fastWindows >= 6) {
      const next = T.MathUtils.clamp(
        r.getPixelRatio() + (slowWindows >= 2 ? -0.1 : 0.1),
        Math.min(least, devicePixelRatio),
        Math.min(most, devicePixelRatio),
      );
      if (Math.abs(next - r.getPixelRatio()) > 0.01) r.setPixelRatio(next);
      slowWindows = fastWindows = 0;
    }
  }
  frames = 0;
  measureStart = t;
}

let movement = 0,
  // Hướng máy quay lúc gửi lệnh đi gần nhất
  steered = 0,
  steeredAt = 0;
function dir() {
  const keyboard = ["KeyA", "KeyD", "KeyW", "KeyS"].reduce(
    (d, k, i) => d + (keys.has(k) << i),
    0,
  );
  inputMask = movement || keyboard;
  steered = eye.turn;
  steeredAt = performance.now();
  if (joined)
    send(steered ? { dir: inputMask, yaw: steered } : { dir: inputMask });
}
// Đang đi mà xoay góc nhìn thì hướng đi xoay theo
function steer() {
  if (inputMask && eye.turn !== steered && performance.now() - steeredAt > 80)
    dir();
}
function moveStick(e) {
  const rect = stick.getBoundingClientRect();
  const [x, y] = view.shift(
    e.clientX - rect.left - rect.width / 2,
    e.clientY - rect.top - rect.height / 2,
  );
  const length = Math.hypot(x, y),
    scale = Math.min(1, 32 / (length || 1));
  knob.style.transform = "translate(" + x * scale + "px," + y * scale + "px)";
  const index = (Math.round((Math.atan2(y, x) * 4) / Math.PI) + 8) % 8;
  const next = length < 10 ? 0 : [2, 10, 8, 9, 1, 5, 4, 6][index];
  if (next !== movement) {
    movement = next;
    dir();
  }
}
// Ô đầu là nút lớn, thay cho nút Đánh trước đây
// Num1 đến Num6 trên bàn phím số; máy không có bàn phím số thì dùng Space Q R T C V
const spareKeys = ["Space", "KeyQ", "KeyR", "KeyT", "KeyC", "KeyV"],
  artKeys = spareKeys.map((_, i) => "Numpad" + (i + 1)),
  artButtons = [...$("arts").children];
const self = () => state?.ps.find((a) => a.id === id);
for (const b of artButtons) {
  const el = glint();
  // Chỉ nghe ngôi sao tắt sau cùng
  el.lastChild.onanimationend = () => b.classList.remove("spark");
  b.append(el);
}
// Ô chiêu đang dùng lấp lánh; đang lấp lánh thì để chạy hết
const sparkle = (i) => artButtons[i]?.classList.add("spark");
// Phép cao hơn đang có hiệu lực đã gộp sức của phép n (above trong skills.js)
function merged(p, n) {
  const { active } = rules.skills[p.role];
  if (active[n].radius) return null;
  for (const i of p.aura)
    for (let m = active[i].above; m !== undefined; m = active[m].above)
      if (m === n) return active[i];
  return null;
}
const readied = (p, n) =>
  p.arts[n] > 0 &&
  !p.cds[n] &&
  !merged(p, n) &&
  affords(p, rules.skills[p.role].active[n], p.arts[n]);
const grow = (v, rank) =>
  v.length > 2 ? v[rank - 1] : v[0] + v[1] * (rank - 1);
// Đủ MP và STM cho chiêu ở bậc này
const affords = (p, art, rank) =>
  p.mp >= grow(art.cost, rank) && p.sp >= grow(art.tire || [0, 0], rank);
function fire() {
  const p = self();
  if (!p || !joined) return;
  const pressed = (b, i) =>
    keys.has(artKeys[i]) ||
    keys.has(spareKeys[i]) ||
    b.classList.contains("held");
  let n = artButtons.findIndex((b, i) => pressed(b, i) && readied(p, p.bar[i]));
  if (n < 0 && !pressed(artButtons[0], 0)) return;
  // Chiêu ở nút lớn chưa sẵn sàng thì máy chủ chọn chiêu khác;
  // không còn chiêu nào, thường là cạn MP, mới đánh thường
  send(n < 0 ? { best: "hit" } : { hit: p.bar[n] + 2 });
}
// Hàng phép bổ trợ và gọi thú đã học: chạm để bật ngay, tự đánh cũng tự bật
const boosts = new Map();
let boosted = "";
function drawBoosts(p) {
  const { active } = rules.skills[p.role],
    list = active.flatMap((a, n) =>
      a.kind === "buff" && p.arts[n] ? [n] : [],
    ),
    key = p.role + ":" + list;
  if (key !== boosted) {
    boosted = key;
    boosts.clear();
    $("boosts").replaceChildren(
      ...list.map((n) => {
        const b = document.createElement("button"),
          left = document.createElement("span");
        b.type = "button";
        b.dataset.art = n;
        b.setAttribute("aria-label", "Bật " + active[n].name);
        b.append(emblem(p.role, n, tints[p.role]), left);
        tapped(b, () => {
          const q = self();
          if (!q || q.dead) return;
          const over = merged(q, n);
          if (over)
            return notify(
              over.name +
                " đang có hiệu lực, đã gộp sức của " +
                active[n].name +
                ".",
            );
          if (q.cds[n])
            return notify(
              active[n].name +
                " còn hồi " +
                Math.ceil(q.cds[n] / 20) +
                " giây.",
            );
          if (!affords(q, active[n], q.arts[n]))
            return notify("Chưa đủ MP hoặc STM cho " + active[n].name + ".");
          send({ hit: n + 2 });
        });
        boosts.set(n, b);
        return b;
      }),
    );
  }
  for (const [n, b] of boosts) {
    const glow = p.glow?.find(([k]) => k === p.role * 100 + n),
      wait = p.cds[n],
      // Phép cùng loại do đồng đội ban cũng là đang có hiệu lực
      on = !!glow || p.aura.includes(n) || p.pets.some(([k]) => k === n),
      over = !on && !!merged(p, n),
      text = glow?.[1] <= 10 ? String(glow[1]) : "";
    b.classList.toggle("lit", on);
    b.classList.toggle("ending", !!text);
    b.classList.toggle("cooling", !on && !!wait);
    b.classList.toggle("dry", !affords(p, active[n], p.arts[n]));
    b.classList.toggle("merged", over);
    // Hết hiệu lực thì xám, bật lại mới có màu
    b.classList.toggle("off", !on && !over);
    b.setAttribute("aria-pressed", String(on));
    const say = text || (!on && wait ? String(Math.ceil(wait / 20)) : "");
    if (b.lastChild.textContent !== say) b.lastChild.textContent = say;
  }
}
// ---------- Thông tin kỹ năng ----------
// Trỏ chuột vào chiêu thì hiện ngay; trên điện thoại giữ ngón tay ba giây.
// Phần tử nào mang data-art (số chiêu của nghề mình) đều dùng được
const HOLD = 3000;
let holding = 0,
  hinted = null,
  lastTouch = null;
function hideHint() {
  clearTimeout(holding);
  hinted = null;
  const box = $("artTip");
  box.classList.remove("shown");
  if (box.matches?.(":popover-open")) box.hidePopover();
}
function showHint(el, e) {
  const body = pack?.brief(+el.dataset.art);
  if (!body) return;
  hinted = el;
  const box = $("artTip");
  box.replaceChildren(body);
  box.classList.add("shown");
  // Lớp trên cùng, để nổi trên cả bảng đang mở
  if (box.showPopover && !box.matches(":popover-open")) box.showPopover();
  const [x, y] = view.at(e),
    w = box.offsetWidth,
    h = box.offsetHeight,
    clamp = (v, size, all) =>
      Math.max(6, Math.min(all - size - 6, v)) + size / 2 - all / 2,
    // Đứng phía trên chỗ trỏ; sát mép trên thì xuống dưới
    top = y - h - 26 > 0 ? y - h - 26 : y + 30;
  box.style.transform =
    "translate(-50%, -50%) rotate(var(--turn)) translate(" +
    clamp(x - w / 2, w, view.w) +
    "px, " +
    clamp(top, h, view.h) +
    "px)";
}
document.addEventListener("pointerover", (e) => {
  if (e.pointerType !== "mouse") return;
  const el = e.target.closest?.("[data-art]");
  if (el === hinted) return;
  hideHint();
  if (el && !e.buttons) showHint(el, e);
});
document.documentElement.addEventListener("pointerleave", (e) => {
  if (e.pointerType === "mouse") hideHint();
});
addEventListener(
  "pointerdown",
  (e) => {
    hideHint();
    if (e.pointerType === "mouse") return;
    const el = e.target.closest?.("[data-art]");
    if (!el) return;
    lastTouch = { id: e.pointerId, x: e.clientX, y: e.clientY };
    holding = setTimeout(() => showHint(el, e), HOLD);
  },
  true,
);
addEventListener(
  "pointermove",
  (e) => {
    // Ngón tay trượt đi là đang cuộn, không phải đang giữ
    if (
      !hinted &&
      e.pointerId === lastTouch?.id &&
      Math.hypot(e.clientX - lastTouch.x, e.clientY - lastTouch.y) > 14
    )
      clearTimeout(holding);
  },
  true,
);
// Nhấc tay sau khi đã hiện thông tin thì không tính là bấm; bảng ở lại tới lần chạm sau
let muted = 0;
for (const type of ["pointerup", "pointercancel"])
  addEventListener(
    type,
    (e) => {
      if (e.pointerId !== lastTouch?.id) return;
      clearTimeout(holding);
      lastTouch = null;
      if (!hinted || type !== "pointerup") return;
      muted = performance.now() + 400;
      if (!hinted.closest("#arts")) e.stopPropagation();
    },
    true,
  );
addEventListener(
  "click",
  (e) => {
    if (performance.now() > muted) return;
    muted = 0;
    e.stopPropagation();
    e.preventDefault();
  },
  true,
);
const releases = [];
for (const control of [stick, ...artButtons]) {
  let pointer = null;
  function release(e) {
    if (pointer === null || (e && pointer !== e.pointerId)) return;
    pointer = null;
    control.classList.remove("held");
    if (control === stick) {
      movement = 0;
      knob.style.transform = "";
      dir();
    }
  }
  releases.push(release);
  control.onpointerdown = (e) => {
    if (!joined || pointer !== null || e.button !== 0) return;
    e.preventDefault();
    pointer = e.pointerId;
    control.setPointerCapture(pointer);
    control.classList.add("held");
    if (control === stick) moveStick(e);
    else {
      const n = artButtons.indexOf(control);
      // Kỹ năng chưa học thì mở bảng kỹ năng
      const p = self();
      if (n > 0 && !p?.arts[p.bar[n]]) {
        release();
        return openBag("pageArts");
      }
      const over = n >= 0 && p && merged(p, p.bar[n]);
      if (over)
        notify(
          over.name +
            " đang có hiệu lực, đã gộp sức của " +
            rules.skills[p.role].active[p.bar[n]].name +
            ".",
        );
      if (n >= 0 && readied(p, p.bar[n])) sparkle(n);
      fire();
    }
  };
  control.onpointermove = (e) => {
    if (control === stick && pointer === e.pointerId) moveStick(e);
  };
  control.onlostpointercapture =
    control.onpointerup =
    control.onpointercancel =
      release;
  control.oncontextmenu = (e) => e.preventDefault();
}
// Trò chuyện với người trong thành và trong làng
let near = null,
  // Số thứ tự cánh cửa đang đứng cạnh, -1 là không có
  portal = -1,
  talking = null,
  line = 0;
function showLine() {
  const last = line === talking.lines.length - 1;
  label(
    "speaker",
    talking.who ? talking.who + " · " + talking.name : talking.name,
  );
  label("speech", talking.lines[line]);
  label("next", last ? "Tạm biệt" : "Tiếp");
}
function guideLamp() {
  const group = new T.Group();
  const core = mesh(group, new T.OctahedronGeometry(0.36), 0x9fffee, 0, 0, 0);
  core.material.emissive.setHex(0x57fadd);
  core.scale.y = 1.35;
  for (const side of [-1, 1])
    mesh(
      group,
      new T.CylinderGeometry(0.25, 0.25, 0.1, 6),
      0xd59543,
      0,
      0.33 * side,
      0,
    );
  mesh(group, new T.TorusGeometry(0.16, 0.035, 5, 12), 0xeab45b, 0, 0.51, 0);
  return group;
}
const beacon = guideLamp();
beacon.visible = false;
scene.add(beacon);
let rules, pack, lastChapter, toastTimer;
const fx = createEffects(scene, $("numbers")),
  menagerie = createPets(T, summonPet),
  // Linh thú đang có mặt: "người-chiêu" → vật thể
  pets = new Map();
const flasks = ["hp", "mp", "sp"];
const drinkFrom = (i) => {
  sound.play("drink");
  send({ use: flasks[i] });
};
// Ngón đang giữ cần điều khiển thì trình duyệt không báo click cho ngón thứ hai,
// nên nhận lúc nhấc ngón; click chỉ còn cho bàn phím
function tapped(b, act) {
  b.onpointerup = (e) => e.button || act();
  b.onclick = (e) => e.detail || act();
}
Array.from($("belt").children).forEach((b, i) => tapped(b, () => drinkFrom(i)));
$("auto").onclick = () => {
  const p = state?.ps.find((a) => a.id === id);
  if (!p || p.dead) return;
  send({ auto: !p.auto });
  notify(
    p.auto
      ? "Đã tắt tự đánh."
      : pack.habits()?.boss || pack.habits()?.world
        ? "Đang tự đánh và săn boss. Boss nào xuất hiện thì tự tới đó."
        : world.islands[placeOf(p)]?.calm
          ? "Ở đây không có quái. Bấm thanh nhiệm vụ để tới bãi săn."
          : "Đang tự đánh. Vào Cài đặt, mục Tự đánh để chọn khu vực, săn boss, kỹ năng và mức uống thuốc.",
  );
};
// Chuyển sang quái kế tiếp trong tầm mắt, từ gần tới xa rồi quay lại con đầu
$("aim").onclick = () => {
  const p = self();
  if (!p || p.dead) return;
  const far = (i) => Math.hypot(state.mobs[i].x - p.x, state.mobs[i].z - p.z),
    list = state.mobs
      .map((_, i) => i)
      .filter((i) => {
        const a = state.mobs[i];
        // Kình Đá chỉ đánh được khi đã thức
        return a.hp > 0 && (!a.b || state.kills >= 3) && far(i) < 16;
      })
      .sort((a, b) => far(a) - far(b));
  if (!list.length) return notify("Không có quái nào ở gần.");
  // Đã xét hết thì bắt đầu vòng mới
  let next = list.find((i) => i !== p.lock && !aimed.has(i));
  if (next === undefined) {
    aimed.clear();
    next = list.find((i) => i !== p.lock) ?? list[0];
  }
  aimed.add(next);
  send({ target: next });
};
const aimed = new Set();
$("rise").onclick = () => send({ revive: 1 });
$("satchel").onclick = () => openBag();
$("shop").onclick = () => openBag("pageShop");
let wasTired = false;
$("rest").onclick = () => {
  const p = self();
  if (!p || p.dead) return;
  if (!p.sit) sound.play("rest");
  send({ sit: !p.sit });
};
for (const [key, face] of [
  ["aim", "crit"],
  ["auto", "auto"],
  ["rest", "rest"],
  ["satchel", "satchel"],
  ["setting", "gear"],
  ["shop", "shop"],
  ["tuneArts", "trade"],
  ["teamOpen", "team"],
])
  $(key).append(icon(face, "#ffe2a5"));
// Mọi nút đều có tiếng bấm; nút đánh và kỹ năng đã có tiếng riêng
document.addEventListener("click", (e) => {
  if (
    e.target.closest?.("button") &&
    !e.target.closest("#controls, #arts, #belt")
  )
    sound.play("click");
});
// ---------- Cài đặt chung: âm thanh, đồ họa, hướng màn hình ----------
// Hai mục: Chung và Tự đánh; mục Tự đánh chỉ có khi đã vào game
function openOptions(page = "general") {
  resetInput();
  const tabs = [
    ["Chung", "general"],
    ["Tự đánh", "auto"],
  ].map(([text, value]) => {
    const b = document.createElement("button");
    b.textContent = text;
    b.setAttribute("role", "tab");
    b.setAttribute("aria-pressed", String(value === page));
    b.onclick = () => openOptions(value);
    return b;
  });
  $("optionTabs").replaceChildren(...tabs);
  $("optionTabs").hidden = !joined;
  if (page === "auto") $("optionsBody").replaceChildren(...pack.tune());
  else drawOptions();
  $("swap").hidden = !joined || page === "auto";
  $("options").scrollTop = 0;
  if (!$("options").open) $("options").showModal();
}
$("setting").onclick = () => openOptions();
function drawOptions() {
  const slider = (k, name, [min, max], text, change, done) => {
    const row = document.createElement("label"),
      title = document.createElement("b"),
      input = document.createElement("input"),
      say = document.createElement("output");
    row.className = "sip loud";
    title.textContent = name;
    Object.assign(input, { type: "range", min, max, step: 5 });
    input.value = settings[k];
    const show = () => (say.textContent = text(+input.value));
    input.oninput = () => {
      change(+input.value);
      show();
    };
    input.onchange = () => done?.();
    show();
    row.append(title, input, say);
    return row;
  };
  const rows = [
    ["music", "Nhạc nền"],
    ["sfx", "Hiệu ứng"],
  ].map(([k, name]) => {
    const row = slider(
      k,
      name,
      [0, 100],
      (v) => (v ? v + "%" : "Tắt"),
      (v) => {
        settings[k] = v;
        sound.set(k, v / 100);
      },
      () => {
        view.save();
        if (k === "sfx") sound.play("hit");
      },
    );
    row.querySelector("input").id = "volume-" + k;
    return row;
  });
  const far = slider(
    "zoom",
    "Tầm nhìn",
    ZOOM,
    (v) => (v < 80 ? "Gần" : v > 115 ? "Xa" : "Vừa"),
    gaze.setZoom,
  );
  far.querySelector("input").id = "zoom";
  const choice = (k, options, done) => {
    const row = document.createElement("div");
    row.className = "picks";
    for (const [text, value] of options) {
      const b = document.createElement("button");
      b.textContent = text;
      b.setAttribute("aria-pressed", String(settings[k] === value));
      b.onclick = () => {
        settings[k] = value;
        view.save();
        for (const o of row.children)
          o.setAttribute("aria-pressed", String(o === b));
        onresize();
        done?.();
      };
      row.append(b);
    }
    return row;
  };
  const head = (text) => {
    const h = document.createElement("h3");
    h.textContent = text;
    return h;
  };
  const hint = document.createElement("p");
  hint.textContent =
    "Độ nét đổi ngay. Khử răng cưa và mật độ cây cỏ áp dụng từ lần mở game sau.";
  const swipe = document.createElement("p");
  swipe.textContent =
    "Chụm hai ngón tay trên cảnh (hoặc lăn chuột) để nhìn gần, xa. Ở góc nhìn 3D, vuốt một ngón trên cảnh để xoay.";
  $("optionsBody").replaceChildren(
    head("Góc nhìn"),
    choice("camera", [
      ["2D cố định", "2d"],
      ["3D xoay được", "3d"],
    ]),
    far,
    swipe,
    head("Âm thanh"),
    ...rows,
    head("Đồ họa"),
    choice("graphics", [
      ["Thấp", 0],
      ["Trung bình", 1],
      ["Cao", 2],
    ]),
    hint,
    head("Hướng màn hình"),
    choice("turn", [
      ["Tự xoay", "auto"],
      ["Dọc", "tall"],
      ["Ngang", "wide"],
    ]),
  );
}
$("optionsClose").onclick = () => $("options").close();

const roman = ["I", "II", "III", "IV", "V"];
// Nhiệm vụ thăng hạng đang mở với người chơi: mục tiêu, tiến độ và chỗ cần tới; null là chưa có
function trialOf(p) {
  const [tier, taken, hunted, slain, done] = p.trial || [],
    t = rules.trials[tier - 1];
  return t && { ...t, tier, taken, hunted, slain, done, ready: p.lv >= t.lv };
}
const steps = [
  "Gặp người giao việc trong thành",
  "Tìm ngọn đèn ở phía Nam Làng Hoang Cổ",
  "Mang đèn tới Mặc Khanh ở Làng Hoang Cổ",
  "Đã tìm thấy Đèn Dẫn Lối",
];
// Đèn là nhiệm vụ cá nhân. Hai nửa mực và các trùm thuộc cả phòng. tales: trùm cần hạ
function story(flags) {
  const [west, east, forest, altar] = world.tales;
  if (flags & altar.flag)
    return {
      title: "V · Những cái tên đã mất",
      note: "Kẻ Xóa Tên đã ngã. Tên quê bạn hiện lại trong sổ của Mặc Khanh.",
      tales: [],
    };
  if (flags & forest.flag)
    return {
      title: "V · Những cái tên đã mất",
      note: "Hạ Kẻ Xóa Tên ở Vùng Đất Hỗn Mang để trả lại tên quê.",
      tales: [3],
    };
  const missing = [west, east]
    .map((tale, i) => (flags & tale.flag ? -1 : i))
    .filter((i) => i >= 0);
  if (!missing.length)
    return {
      title: "IV · Mẫu Bướm Tối",
      note: "Hai nửa Mực Trăng đã hợp lại. Hạ Mẫu Bướm Tối ở Lõi Thiên Cơ.",
      tales: [2],
    };
  return {
    title: "III · Mực Trăng",
    note:
      missing.length === 2
        ? "Tìm hai nửa mực ở Vùng Đất Lãng Quên và Chiến Trường Cổ Đại."
        : "Đã có một nửa. Tìm nửa còn lại.",
    tales: missing,
  };
}
// Việc hạ một boss: nơi, chỗ đứng nhìn thấy nó, và số thứ tự của nó để tự đánh nhắm tới
function prowl(boss) {
  const { island, stand } = world.lairs.find(
    (o) => o.x === boss.h && o.z === boss.k,
  );
  return { island, to: stand, hunt: roster.indexOf(boss) };
}
// Trùm cốt truyện số n
const lair = (n) => prowl(roster.find((a) => a.boss && a.land === n));
let journalKey;
function drawJournal(p) {
  const key = [state.flags, p.chapter, p.dead > 0].join("/");
  if (key === journalKey) return;
  journalKey = key;
  label("storyGo", task ? "Làm ngay · " + task.text : "");
  $("storyGo").hidden = !task || !!p.dead;
  const routes = $("storyRoutes");
  routes.replaceChildren();
  if (!state.open)
    return label(
      "journal",
      "Gom ba mảnh âm rồi hạ Kình Đá ở vùng đất ngay ngoài thành.",
    );
  const lines = [
    "II · Ngọn đèn dưới nước",
    p.chapter || !task ? steps[p.chapter] : task.text,
  ];
  if (p.chapter === 3) {
    const stage = story(state.flags);
    lines.push(stage.title, stage.note);
    for (const n of stage.tales) {
      const goal = lair(n);
      const button = document.createElement("button"),
        level = document.createElement("small");
      button.textContent = "Đến chỗ " + bossName(n);
      level.textContent =
        world.islands[goal.island].name + " · cấp " + world.tales[n].lv;
      button.append(level);
      button.disabled = !!p.dead;
      button.onclick = () => {
        $("bag").close();
        pursue(goal);
      };
      routes.append(button);
    }
  }
  label("journal", lines.join("\n"));
}
function refreshPack(p) {
  drawJournal(p);
  const t = trialOf(p);
  $("ascent").hidden = !p.trial;
  if (p.trial)
    label(
      "ascent",
      "Thăng hạng · đang ở hạng " +
        roman[p.trial[0] - 1] +
        "\n" +
        (!t
          ? "Đã đạt hạng cao nhất."
          : !t.ready
            ? "Cấp " + t.lv + " sẽ nhận được nhiệm vụ lên hạng " + roman[t.tier]
            : !t.taken
              ? "Gặp người dạy kỹ năng trong thành để nhận nhiệm vụ."
              : "Quái cấp " +
                t.min +
                " trở lên: " +
                t.hunted +
                " / " +
                t.foes +
                "\n" +
                bossName(t.land) +
                ": " +
                (t.slain ? "đã hạ" : "chưa hạ") +
                (t.done
                  ? "\nVề thành gặp người dạy kỹ năng để lên hạng."
                  : "")),
    );
  label("gear", "Gold " + p.tro + "  ·  Vũ khí rèn +" + p.rank);
  label(
    "drink",
    "Thuốc Đào Hoa × " + p.potions + "  ·  Hồi " + rules.heal + " HP",
  );
  $("drink").disabled = !p.potions || p.hp >= p.max || !!p.dead;
  label(
    "lamp",
    p.chapter < 3
      ? "Đèn Dẫn Lối · Chưa mở"
      : (p.lamp ? "Cất" : "Đeo") +
          " Đèn Dẫn Lối · Giảm " +
          rules.guard +
          " sát thương",
  );
  $("lamp").disabled = p.chapter < 3 || !!p.dead;
}
function service(p) {
  if (!talking) return;
  const t = trialOf(p);
  $("service").hidden =
    !["scribe", "elder", "healer", "trial"].includes(talking.id) ||
    (talking.id === "trial" && !t);
  label(
    "service",
    {
      scribe: [
        "Nhận việc · Tìm đèn",
        "Hỏi đường",
        "Trao đèn · Nhận thưởng",
        "Hỏi chỗ Mực Trăng",
      ][p.chapter],
      elder: p.chapter ? "Hỏi việc kế tiếp" : "Nhận việc",
      healer:
        "Mua thuốc · " +
        rules.price +
        " gold (" +
        p.potions +
        "/" +
        p.hold +
        ")",
      trial:
        t &&
        (!t.ready
          ? "Cần cấp " + t.lv
          : t.done
            ? "Lên hạng " + roman[t.tier]
            : t.taken
              ? "Tiến độ " + t.hunted + "/" + t.foes
              : "Nhận nhiệm vụ hạng " + roman[t.tier]),
    }[talking.id],
  );
}
$("stats").onclick = () => openBag("pageStats");
$("tuneArts").onclick = () => openBag("pageArts");
function openBag(page = "pageGear") {
  const p = state?.ps.find((a) => a.id === id);
  if (!p) return;
  resetInput();
  closeTalk();
  refreshPack(p);
  pack.draw(p);
  pose.turn = pose.lift = 0;
  portrait();
  label("bagNote", "");
  $("bag").showModal();
  pack.show(page);
}
$("packClose").onclick = () => $("bag").close();
for (const action of ["drink", "lamp"])
  $(action).onclick = () => send({ action });
$("service").onclick = () => {
  if (talking) send({ action: talking.id });
};
function notify(text) {
  clearTimeout(toastTimer);
  label("toast", text);
  $("toast").hidden = false;
  toastTimer = setTimeout(() => ($("toast").hidden = true), 4500);
}

// Chủ kho, đài dịch chuyển, thợ rèn và người bán hàng mở thẳng bảng của mình, không qua lời thoại
const STALLS = { merchant: "Vũ khí", alchemist: "Thuốc" };
function serve(npc) {
  if (npc.id === "vault") openBag("pageVault");
  else if (npc.id === "smith") openBag("pageForge");
  else if (npc.id === "teleport") toggleMap(true, true);
  else if (npc.id in STALLS) {
    pack.browse(STALLS[npc.id]);
    openBag("pageShop");
  } else return false;
  return true;
}
function talk() {
  if (!talking) {
    if (portal >= 0) return send({ door: portal });
    if (!near) return;
    if (serve(near)) return;
    talking = near;
    label("receipt", "");
    service(state.ps.find((a) => a.id === id));
    line = 0;
  } else if (++line >= talking.lines.length) {
    closeTalk();
    return;
  }
  showLine();
  $("talk").hidden = true;
  $("dialog").hidden = false;
}
function closeTalk() {
  talking = null;
  $("dialog").hidden = true;
  $("talk").hidden = !near && portal < 0;
}
function updateTalk(p) {
  const reach = (f) => Math.hypot(f.x - p.x, f.z - p.z);
  near = p.dead
    ? null
    : world.folk
        .filter((f) => reach(f) < 2.6)
        .sort((a, b) => reach(a) - reach(b))[0] || null;
  // Cửa hang, ngục, tháp ở sát bên thì nút này là đi qua cửa
  portal = p.dead
    ? -1
    : world.doors.findIndex((d) => reach(d) < (near ? 1.7 : 2.2));
  if (portal >= 0) near = null;
  if (talking && (p.dead || reach(talking) > 3.6)) closeTalk();
  if (p.dir || p.dead) seeking = null;
  if (seeking && !talking && reach(seeking.npc) < 2.4) {
    const { npc, open } = seeking;
    seeking = null;
    open(npc);
  }
  if (jumping && near?.id !== "teleport") toggleMap(false);
  if (near?.id === "vault") label("talk", "Mở " + near.name.toLowerCase());
  else if (near?.id === "smith") label("talk", "Mở lò rèn");
  else if (near?.id === "teleport") label("talk", "Dịch chuyển");
  else if (near) label("talk", "Nói chuyện · " + near.name);
  if (portal >= 0) label("talk", world.doors[portal].name);
  $("talk").hidden = (!near && portal < 0) || !!talking;
}
$("talk").onclick = $("next").onclick = talk;
$("bye").onclick = closeTalk;
// Chạm ra ngoài bảng đang mở thì đóng bảng đó. Phải bấm xuống từ ngoài,
// kẻo kéo thanh trượt hay xoay nhân vật quá mép lại thành đóng
for (const name of ["bag", "options", "gate", "team"]) {
  const panel = $(name),
    outside = (e) => {
      if (e.target !== panel) return false;
      const { left, right, top, bottom } = panel.getBoundingClientRect();
      return (
        e.clientX < left ||
        e.clientX > right ||
        e.clientY < top ||
        e.clientY > bottom
      );
    };
  let pressed = false;
  panel.addEventListener("pointerdown", (e) => (pressed = outside(e)));
  panel.addEventListener("click", (e) => {
    if (pressed && outside(e)) panel.close();
    pressed = false;
  });
}
addEventListener(
  "pointerdown",
  (e) => {
    const map = !$("world").hidden && !$("world").contains(e.target),
      speech = !$("dialog").hidden && !$("dialog").contains(e.target);
    if ((!map && !speech) || e.target.closest?.("#mini, dialog")) return;
    if (map) toggleMap(false);
    if (speech) closeTalk();
    // Chạm xuống nền để đóng bảng thì không thành lệnh đi hay đánh
    if (e.target === r.domElement) {
      e.stopPropagation();
      e.preventDefault();
    }
  },
  true,
);
onkeydown = (e) => {
  if (
    !joined ||
    e.repeat ||
    $("bag").open ||
    $("options").open ||
    $("team").open
  )
    return;
  if (e.code === "KeyP") return squad.show();
  if (
    e.code === "KeyB" ||
    (e.target === $("stats") && ["Enter", "Space"].includes(e.code))
  ) {
    e.preventDefault();
    openBag(e.target === $("stats") ? "pageStats" : "pageGear");
    return;
  }
  if (e.code === "KeyM") return toggleMap();
  if (e.code === "KeyX") return $("rest").click();
  if (e.code === "KeyG") return openOptions("auto");
  if (e.code === "KeyK") return openBag("pageArts");
  if (e.code === "KeyF") return $("auto").click();
  if (e.code === "Tab") {
    e.preventDefault();
    return $("aim").click();
  }
  if (/^Digit[123]$/.test(e.code)) return drinkFrom(+e.code[5] - 1);
  if (e.code === "Enter" && !$("fallen").hidden) return $("rise").click();
  if (e.code === "Escape" && !$("world").hidden) return toggleMap(false);
  if (e.code === "KeyE") return talk();
  if (e.code === "Escape" && talking) return closeTalk();
  keys.add(e.code);
  if (artKeys.includes(e.code) || spareKeys.includes(e.code)) fire();
  else dir();
};
onkeyup = (e) => {
  keys.delete(e.code);
  dir();
};
// ---------- Bản đồ nhỏ và bản đồ thế giới ----------
let roster = [],
  mobState = [];
// Toàn cảnh thu nhỏ của cả thế giới, chạm vào đâu thì đi tới đó
let globe = null,
  // Danh sách NPC và boss để chọn nơi đi, xem danh-ba.js
  book = null;
function buildChart() {
  book = directory($("folkList"), world, {
    nameOf: titleOf,
    onFolk(npc, island) {
      if (!upright()) return;
      toggleMap(false);
      approach({ island, to: npc.stand, meet: npc }, chat);
    },
    onBoss(o) {
      if (!upright()) return;
      toggleMap(false);
      seeking = null;
      send({ island: o.island, to: o.stand });
    },
  });
  globe = panorama($("sheet"), world.atlas, {
    src: sight.src,
    marks: world.lairs.map((o) => ({ x: o.x, z: o.z, text: titleOf(o) })),
    open: (o) => o.island !== undefined,
    onShut: (o) => notify(o.ten + " chưa mở."),
    onPick(o, x, z) {
      seeking = null;
      const p = self();
      // Sang vùng khác thì đứng ngay ở cổng dịch chuyển vùng đó, không đi tiếp tới điểm chạm
      send(
        jumping
          ? { teleport: o.island }
          : p && placeOf(p) === o.island
            ? { island: o.island, to: [Math.round(x), Math.round(z)] }
            : { island: o.island },
      );
      toggleMap(false);
    },
  });
}
let jumping = false;
function toggleMap(show = $("world").hidden, jump = false) {
  jumping = jump;
  label("worldTitle", jump ? "Vân Môn · chọn nơi đến" : "Bản đồ");
  $("mapTabs").hidden = jump;
  turnMap(jump ? "all" : "here");
  $("world").hidden = !show;
}
$("mini").onclick = () => toggleMap();
$("shut").onclick = () => toggleMap(false);
// Ảnh toàn cảnh cũng là nền của bản đồ nhỏ và bản đồ khu
const sight = new Image();
sight.src = "./assets/dia-do/toan-canh.webp";
let lastMini = 0,
  // Đường máy chủ đã tính cho chuyến đi hiện tại: [x, z, 1 nếu bước qua cổng]
  trail = [],
  // Bản đồ lớn đang mở trang nào, xem tabs
  sheet = "here";
const pen = $("mini").firstElementChild.getContext("2d"),
  sheetPen = $("area").getContext("2d");
const facing = () => Math.PI - (heroes.get(id)?.rotation.y || 0);
// Vẽ bản đồ quanh (cx, cz), k điểm ảnh một mét. big: bản lớn, có tên và số liệu trong tầm r
function plot(pen, w, h, cx, cz, k, me, t, big) {
  const at = (x, z) => [(x - cx) * k + w / 2, (z - cz) * k + h / 2],
    out = (x, z, pad = 6) =>
      Math.abs(x - cx) * k > w / 2 + pad * k ||
      Math.abs(z - cz) * k > h / 2 + pad * k,
    unit = big?.unit || 1;
  const disc = (x, z, radius, color) => {
    pen.fillStyle = color;
    pen.beginPath();
    pen.arc(...at(x, z), radius, 0, 7);
    pen.fill();
  };
  const words = [];
  const say = (text, x, z, color = "#fff4d8", drop = 0) =>
    big && !out(x, z, 0) && words.push([text, x, z, color, drop]);
  pen.fillStyle = "#1a2c38";
  pen.fillRect(0, 0, w, h);
  if (globe && sight.complete && sight.naturalWidth) {
    // Cắt đúng khung nhìn trong ảnh; ảnh chụp nghiêng nên chiều dọc được kéo dài lại
    const [u, v] = globe.toImage(cx - w / 2 / k, cz - h / 2 / k),
      [a, b] = globe.toImage(cx + w / 2 / k, cz + h / 2 / k);
    pen.drawImage(sight, u, v, a - u, b - v, 0, 0, w, h);
  }
  for (const i of world.islands) {
    const land = world.lands[i.land];
    if (!land || Math.abs(i.x - cx) > 400) continue;
    for (const [a, b, herd] of land.fields) {
      const x = i.x + a,
        z = i.z + b;
      if (out(x, z, 8)) continue;
      disc(x, z, land.radius * k, "#6b3a2a55");
      if (!big) continue;
      const lv = roster
        .filter(
          (o) =>
            !o.boss &&
            !o.b &&
            !o.epic &&
            Math.hypot(o.h - x, o.k - z) < land.radius + 0.5,
        )
        .map((o) => o.lv);
      const [low, high] = [Math.min(...lv), Math.max(...lv)];
      // Đủ rộng mới ghi thêm tên con đầu đàn, kẻo chữ đè lên nhau
      if (k / unit > 3.6) say(world.names[herd[0]], x, z);
      say(low === high ? "Cấp " + low : low + " – " + high, x, z, "#ffd98f", 1);
    }
  }
  for (const f of world.folk)
    if (!out(f.x, f.z)) {
      disc(f.x, f.z, 5 * unit, f.gate ? "#4fd8ff" : "#ffd98f");
      say(f.name, f.x, f.z, f.gate ? "#8fe9ff" : "#ffd98f", 1);
    }
  for (const d of world.doors)
    if (!out(d.x, d.z)) {
      disc(d.x, d.z, 5 * unit, "#c79bff");
      say(world.islands[d.to].name, d.x, d.z, "#d9bcff", 1);
    }
  if (big)
    for (const a of roster)
      if ((a.boss || a.epic || a.b) && !out(a.h, a.k)) {
        disc(a.h, a.k, 8 * unit, "#ff7a2e");
        say((a.b ? "" : "Trùm ") + titleOf(a), a.h, a.k, "#ffb27a", 1);
      }
  for (const a of state.mobs)
    if (a.hp > 0 && (!a.b || state.kills >= 3) && !out(a.x, a.z))
      disc(
        a.x,
        a.z,
        (a.boss || a.b || a.epic ? 9 : big ? 3 : 5) * unit,
        a.boss || a.b || a.epic ? "#ff9a2e" : "#ff4a3d",
      );
  // Đường đi: vạch sáng với các mũi tên chạy về phía đích
  if (trail.length) {
    const legs = [[[me.x, me.z]]];
    for (const [x, z, warp] of trail)
      warp ? legs.push([[x, z]]) : legs.at(-1).push([x, z]);
    pen.lineCap = pen.lineJoin = "round";
    for (const leg of legs) {
      if (leg.length < 2) continue;
      for (const [width, color] of [
        [7, "#0b1118aa"],
        [4, "#ffe27a"],
      ]) {
        pen.lineWidth = width * unit;
        pen.strokeStyle = color;
        pen.beginPath();
        leg.forEach((q, n) => pen[n ? "lineTo" : "moveTo"](...at(...q)));
        pen.stroke();
      }
      const gap = 26 * unit;
      let next = ((t / 40) * unit) % gap;
      for (let n = 1; n < leg.length; n++) {
        const [ax, ay] = at(...leg[n - 1]),
          [bx, by] = at(...leg[n]),
          long = Math.hypot(bx - ax, by - ay),
          turn = Math.atan2(by - ay, bx - ax);
        for (; next < long; next += gap) {
          const x = ax + ((bx - ax) * next) / long,
            y = ay + ((by - ay) * next) / long;
          if (x < 0 || y < 0 || x > w || y > h) continue;
          pen.save();
          pen.translate(x, y);
          pen.rotate(turn);
          pen.scale(unit, unit);
          pen.fillStyle = "#fff";
          pen.strokeStyle = "#7a4a10";
          pen.lineWidth = 1.5;
          pen.beginPath();
          pen.moveTo(8, 0);
          pen.lineTo(-5, -6);
          pen.lineTo(-2, 0);
          pen.lineTo(-5, 6);
          pen.closePath();
          pen.fill();
          pen.stroke();
          pen.restore();
        }
        next -= long;
      }
    }
    const [x, z] = trail.at(-1);
    disc(x, z, 7 * unit, "#fff");
    disc(x, z, 4.5 * unit, "#e8562e");
  }
  for (const p of state.ps)
    if (p.id !== id && !out(p.x, p.z))
      disc(p.x, p.z, 6 * unit, squad.ally(p) ? "#6dffa0" : "#7fd0ff");
  if (big) {
    pen.textAlign = "center";
    pen.lineJoin = "round";
    pen.font = "600 " + 11 * unit + "px system-ui, sans-serif";
    pen.strokeStyle = "#0b1118dd";
    pen.lineWidth = 3 * unit;
    for (const [text, x, z, color, drop] of words) {
      const half = pen.measureText(text).width / 2 + 4 * unit,
        [px, py] = at(x, z),
        tx = Math.min(w - half, Math.max(half, px)),
        ty = py + (3 + 14 * drop) * unit;
      pen.strokeText(text, tx, ty);
      pen.fillStyle = color;
      pen.fillText(text, tx, ty);
    }
  }
  // Mũi tên chỉ hướng của bạn
  pen.save();
  pen.translate(...at(me.x, me.z));
  pen.rotate(facing());
  pen.scale(unit * (big ? 1.25 : 1), unit * (big ? 1.25 : 1));
  pen.fillStyle = "#fff";
  pen.strokeStyle = "#0b1118";
  pen.lineWidth = 2;
  pen.beginPath();
  pen.moveTo(0, -11);
  pen.lineTo(8, 9);
  pen.lineTo(0, 4);
  pen.lineTo(-8, 9);
  pen.closePath();
  pen.fill();
  pen.stroke();
  pen.restore();
}
// Khung nhìn của bản đồ khu: trọn nơi đang đứng
function region(me) {
  const index = Math.max(0, placeOf(me)),
    island = world.islands[index],
    [cx, cz, a, b] = island.view,
    k = Math.min($("area").width / 2 / a, $("area").height / 2 / b);
  return { index, island, x: island.x + cx, z: island.z + cz, k };
}
let centred = false;
function drawWorld(me) {
  // Bản đồ rộng hơn khung: mở ra là thấy ngay chỗ mình đứng
  const el = $("sheet");
  if (!centred && el.clientWidth) {
    const [u, v] = globe.toImage(me.x, me.z),
      [x, y, w, h] = globe.el.getAttribute("viewBox").split(" ");
    el.scrollLeft = ((u - x) / w) * el.scrollWidth - el.clientWidth / 2;
    el.scrollTop = ((v - y) / h) * el.scrollHeight - el.clientHeight / 2;
    centred = true;
  }
  globe.update(
    { x: me.x, z: me.z, turn: heroes.get(id)?.rotation.y || 0 },
    trail,
  );
}
function drawArea(me, t) {
  const el = $("area"),
    ratio = Math.min(2, devicePixelRatio || 1),
    w = Math.round(el.clientWidth * ratio),
    h = Math.round(el.clientHeight * ratio);
  if (!w || !h) return;
  if (el.width !== w || el.height !== h)
    Object.assign(el, { width: w, height: h });
  const { island, x, z, k } = region(me);
  label("areaName", island.name + " · " + (island.level || "Khu an toàn"));
  plot(sheetPen, w, h, x, z, k, me, t, { unit: ratio });
}
// Chạm vào bản đồ khu để đi tới đó; bản đồ vẫn mở để xem đường
$("area").onclick = (e) => {
  const me = state?.ps.find((p) => p.id === id);
  if (!me) return;
  const el = $("area"),
    box = el.getBoundingClientRect(),
    // Khung có thể đang xoay 90 độ, nên quy về hệ của màn chơi trước
    [px, py] = view.at(e),
    [ax, ay] = view.at({ clientX: box.left, clientY: box.top }),
    [bx, by] = view.at({ clientX: box.right, clientY: box.bottom }),
    ratio = el.width / el.clientWidth,
    { index, x, z, k } = region(me),
    goal = {
      x: x + ((px - Math.min(ax, bx)) * ratio - el.width / 2) / k,
      z: z + ((py - Math.min(ay, by)) * ratio - el.height / 2) / k,
    },
    // Chạm trúng chấm của ai thì tới gặp người đó
    away = (f) => (Math.hypot(f.x - goal.x, f.z - goal.z) * k) / ratio,
    npc = world.folk
      .filter((f) => away(f) < 14)
      .sort((a, b) => away(a) - away(b))[0];
  if (!upright()) return;
  if (npc) {
    // Đóng bản đồ để thấy lời thoại khi tới nơi
    toggleMap(false);
    return approach({ island: index, to: npc.stand, meet: npc }, chat);
  }
  seeking = null;
  send({ island: index, to: [goal.x, goal.z] });
};
const tabs = {
  here: "mapHere",
  all: "mapAll",
  folk: "mapFolk",
  boss: "mapBoss",
};
for (const page in tabs) $(tabs[page]).onclick = () => turnMap(page);
function turnMap(page) {
  sheet = page;
  for (const k in tabs)
    $(tabs[k]).setAttribute("aria-pressed", String(k === page));
  $("areaBox").hidden = page !== "here";
  $("sheet").hidden = page !== "all";
  const listed = page === "folk" || page === "boss",
    me = self();
  $("folkList").hidden = !listed;
  if (listed && me) book.show(page, placeOf(me), me.home);
  lastMini = 0;
  centred = false;
}
function drawMini(t, me) {
  if (t - lastMini < 120) return;
  lastMini = t;
  plot(pen, 192, 192, me.x, me.z, 192 / 62, me, t);
  if ($("world").hidden) return;
  if (sheet === "here") drawArea(me, t);
  else if (sheet === "all") drawWorld(me);
}
// Trùm cốt truyện chưa hạ, theo cấp; đang đứng ở đâu thì ưu tiên trùm ở đó
const quarry = (flags, here) =>
  world.tales
    .map((tale, n) => ({ ...tale, n }))
    .filter((o) => o.flag && !(flags & o.flag))
    .sort(
      (u, v) => (v.island === here) - (u.island === here) || u.lv - v.lv,
    )[0];
function objective(f, here) {
  if (!(f.flags & 1))
    return f.kills >= 3
      ? "Hạ Kình Đá ngoài cổng thành"
      : "Mảnh âm　" + f.kills + " / 3";
  const next = quarry(f.flags, here);
  if (!next) return "Mọi cái tên đã được trả lại";
  const boss = f.mobs.find((a) => a.boss && a.land === next.n);
  return (
    "Trùm　" +
    bossName(next.n) +
    (boss.hp > 0 && boss.hp < boss.max
      ? " · " + Math.ceil((boss.hp * 100) / boss.max) + "%"
      : "")
  );
}
// Việc kế tiếp và chỗ phải tới, dùng cho thanh nhiệm vụ
function bearings(p) {
  // Tới gặp một người: đứng trước mặt họ, phía chỗ xuất hiện của nơi đó
  const visit = (npc) => {
    return {
      island: world.islands.findIndex((i) => i.code === npc.city),
      to: npc.stand,
      meet: npc,
    };
  };
  const town = world.islands[p.home].code,
    folk = (key, city) =>
      world.folk.find((o) => o.id === key && (!city || o.city === city)),
    gap = (a) => Math.hypot(a.h - p.x, a.k - p.z),
    common = (a) => !a.boss && !a.b && !a.epic,
    home = (a) => placeOf({ x: a.h, z: a.k });
  return { visit, town, folk, gap, common, home };
}
function errand(f, p, here) {
  const { visit, town, folk, common, home } = bearings(p);
  if (!p.chapter) {
    const npc = folk("elder", town);
    return {
      text: "Gặp " + npc.who + " nhận việc",
      note: npc.who + " đứng dưới bảng " + npc.name + " trong thành.",
      ...visit(npc),
    };
  }
  if (!(f.flags & 1)) {
    // Mỗi thành có một con Kình Đá ở vùng ngay ngoài cổng
    const door = { x: world.islands[p.home].x, z: world.islands[p.home].z },
      span = (a) => Math.hypot(a.h - door.x, a.k - door.z),
      stone = roster.filter((a) => a.b).sort((u, v) => span(u) - span(v))[0];
    if (f.kills >= 3)
      return {
        text: "Hạ Kình Đá",
        tally: "Đã hạ 0 / 1",
        ...prowl(stone),
      };
    // Quái thường gần nhất vừa sức ở vùng đang đứng, còn trong thành thì ra vùng ngay ngoài cổng
    const field = here >= 0 && !world.islands[here].calm ? here : home(stone),
      weak = roster.some(
        (a) => common(a) && home(a) === field && a.lv <= p.lv + 4,
      ),
      island = weak ? field : home(stone),
      { x, z, hub } = world.islands[island],
      from = island === here ? p : { x: x + hub[0], z: z + hub[1] },
      near = (a) => Math.hypot(a.h - from.x, a.k - from.z),
      a = roster
        .filter((a) => common(a) && home(a) === island && a.lv <= p.lv + 4)
        .sort((u, v) => near(u) - near(v))[0];
    return {
      text: "Gom mảnh âm",
      tally: "Quái đã hạ: " + f.kills + " / 3",
      note: "Hạ quái vừa sức để lấy đủ ba mảnh âm, rồi đánh thức Kình Đá.",
      island,
      to: a && [a.h, a.k + 2],
      hunt: "any",
    };
  }
  if (p.chapter === 1)
    return {
      text: steps[1],
      island: placeOf(world.lantern),
      to: world.lantern.stand,
    };
  if (p.chapter === 2) return { text: steps[2], ...visit(folk("scribe")) };
  const next = quarry(f.flags, here);
  if (!next) return { text: "Mọi cái tên đã được trả lại", island: p.home };
  return {
    text: "Hạ " + bossName(next.n),
    tally: "Đã hạ 0 / 1",
    ...lair(next.n),
  };
}
// Việc thăng hạng: đủ cấp thì thành một dòng riêng dưới nhiệm vụ chính
function ascent(p) {
  const { town, folk, gap, common, home, visit } = bearings(p),
    t = trialOf(p);
  if (!t?.ready) return null;
  const text = "Thăng hạng " + roman[t.tier],
    teacher = folk("trial", town),
    lord = bossName(t.land) + ": " + (t.slain ? "đã hạ" : "chưa hạ"),
    counts = "Quái cấp " + t.min + "+: " + t.hunted + " / " + t.foes,
    note =
      "Hạ " +
      t.foes +
      " quái cấp " +
      t.min +
      " trở lên và " +
      bossName(t.land) +
      ", rồi về gặp thầy để mở bộ kỹ năng hạng " +
      roman[t.tier] +
      ".";
  if (!t.taken)
    return { text, tally: "Gặp thầy để nhận việc", note, ...visit(teacher) };
  if (t.done)
    return {
      text,
      tally: "Đã xong, về gặp thầy",
      note,
      ready: true,
      ...visit(teacher),
    };
  const tally = counts + " · " + lord;
  // Quái vừa cấp gần nhất; quá cao so với mình thì thôi
  const prey =
    t.hunted < t.foes &&
    roster
      .filter((a) => common(a) && a.lv >= t.min && a.lv <= p.lv + 5)
      .sort((u, v) => gap(u) - gap(v))[0];
  return prey
    ? {
        text,
        tally,
        note,
        island: home(prey),
        to: [prey.h, prey.k + 2],
        hunt: "trial",
      }
    : { text, tally, note, ...lair(t.land) };
}
let task = null,
  trial = null;
const titleOf = (a) =>
  a.b
    ? "Kình Đá"
    : a.boss
      ? bossName(a.land)
      : (a.epic
          ? ""
          : world.herd[a.kind]?.[2]
            ? "Trùm "
            : a.lead
              ? "Thủ lĩnh "
              : "") + world.names[a.kind];
// Tên, cấp và máu của mục tiêu đang khóa, ở giữa phía trên
function drawFoe(p, a) {
  const shown = !!a && a.hp > 0 && !p.dead;
  $("foe").hidden = !shown;
  if (!shown) return;
  const part = Math.min(1, a.hp / a.max);
  $("foe").classList.toggle("great", !!(a.b || a.boss || a.epic || a.lead));
  label(
    "foeName",
    "Lv " + a.lv + " · " + titleOf(a) + " · " + world.clans[world.clan[a.kind]],
  );
  $("foeBar").style.transform = "scaleX(" + part + ")";
  label("foeText", Math.max(1, Math.round(part * 100)) + "%");
}
// Dòng đang mở để xem kỹ: "main", "trial" hoặc chưa mở dòng nào
let unfolded = "";
function drawTask(f, p, here) {
  task = errand(f, p, here);
  trial = ascent(p);
  $("trialRow").hidden = !trial;
  if (!trial && unfolded === "trial") unfolded = "";
  for (const [key, id, job] of [
    ["main", "task", task],
    ["trial", "trial", trial],
  ]) {
    if (!job) continue;
    const far = job.to && Math.hypot(job.to[0] - p.x, job.to[1] - p.z),
      there = far < 4;
    label(id + "Name", job.text);
    label(id + "Tally", job.tally || "");
    $(id + "Tally").hidden = !job.tally;
    label(
      id + "Where",
      there
        ? "Bạn đã tới nơi"
        : world.islands[job.island].name +
            (far ? " · " + Math.round(far) + " m" : ""),
    );
    $(id).setAttribute("aria-expanded", String(unfolded === key));
    $(id + "More").hidden = unfolded !== key;
    label(
      id + "Note",
      job.note ||
        (job.meet
          ? "Gặp " + job.meet.who + " (" + job.meet.name + ") để nói chuyện."
          : ""),
    );
    $(id + "Note").hidden = !$(id + "Note").textContent;
    label(id + "Go", job.meet && there ? "Nói chuyện" : "Đi đến nơi");
    $(id + "Go").disabled = !!p.dead;
  }
}
// Việc cần gặp ai thì đi tới người đó, tới nơi tự mở lời thoại và tự nhận hoặc trả việc
// Nhiệm vụ thì tới thẳng chỗ đó; việc săn quái thì tự bật tự đánh, nhắm quái của nhiệm vụ
function pursue(job = task) {
  if (!job) return;
  const p = self();
  if (job.hunt !== undefined && p && !p.auto)
    notify("Đã bật tự đánh quái nhiệm vụ.");
  approach(job, greet, true);
}
// Đi tới một chỗ; có người cần gặp thì tới nơi gọi open(người đó)
function approach({ island, to, meet: npc, hunt }, open, jump) {
  const p = self();
  seeking = null;
  if (npc && p && Math.hypot(npc.x - p.x, npc.z - p.z) < 2.6) return open(npc);
  send({ island, to, hunt, jump });
  if (npc) seeking = { npc, open };
}
let seeking = null;
// Gục rồi thì chưa đi đâu được
function upright() {
  const p = self();
  if (p?.dead) notify("Hồi sinh rồi hãy đi tiếp.");
  return !!p && !p.dead;
}
// Chọn trên bản đồ hoặc chạm vào người thì chỉ mở lời, như bấm nút Nói chuyện: không tự rèn, không tự mua
function chat(npc) {
  closeTalk();
  portal = -1;
  near = npc;
  talk();
}
function greet(npc) {
  seeking = null;
  if (serve(npc)) return;
  talking = npc;
  line = 0;
  label("receipt", "");
  service(self());
  showLine();
  $("talk").hidden = true;
  $("dialog").hidden = false;
  send({ action: npc.id });
}
// Bấm vào nhiệm vụ chỉ mở ra xem; muốn đi thì bấm nút Đi đến nơi
for (const [key, id, job] of [
  ["main", "task", () => task],
  ["trial", "trial", () => trial],
]) {
  $(id).onclick = () => {
    unfolded = unfolded === key ? "" : key;
    const p = self();
    if (p) drawTask(state, p, placeOf(p));
  };
  $(id + "Go").onclick = () => {
    unfolded = "";
    pursue(job());
  };
}
$("storyGo").onclick = () => {
  $("bag").close();
  pursue();
};
const news = {
  1: "Chuông đã rung! Tới Làng Hoang Cổ, phía Nam làng có ánh đèn lạ.",
  2: "Chúa Hồ Đèn đã ngã. Bạn có một nửa Mực Trăng!",
  4: "Tinh Thạch Vương đã vỡ. Bạn có một nửa Mực Trăng!",
  8: "Mẫu Bướm Tối tan biến. Dấu vết Kẻ Xóa Tên dẫn tới Vùng Đất Hỗn Mang!",
  16: "Kẻ Xóa Tên đã ngã. Tên quê bạn trở lại trong sổ!",
  32: "Người Giữ Chuông Chìm đã ngã. Dưới nước, chuông đáp lại một tiếng!",
};
const toast = (text) => notify(text);
function resetInput() {
  keys.clear();
  releases.forEach((fn) => fn());
  dir();
}
onblur = resetInput;
document.addEventListener("visibilitychange", () => {
  if (document.hidden) resetInput();
});
setInterval(fire, 80);
r.domElement.onclick = (e) => {
  if (!joined || movement || gaze.swiped) return;
  const [touchX, touchY] = view.at(e);
  const ray = new T.Raycaster();
  ray.setFromCamera(
    new T.Vector2((touchX / view.w) * 2 - 1, 1 - (touchY / view.h) * 2),
    camera,
  );
  // Chạm trúng quái thì khóa nó và đánh tới khi hạ được
  let prey = -1,
    closest = Infinity;
  state?.mobs.forEach((a, i) => {
    const g = enemies[i];
    if (!g?.visible || a.hp <= 0) return;
    const at = g.position
        .clone()
        .setY(
          g.position.y +
            (a.epic ? g.tall * 0.4 : Math.min(1.6, (g.tall || 1.5) * 0.5)),
        ),
      off =
        ray.ray.distanceToPoint(at) / (a.epic ? 4.4 : a.boss || a.b ? 2 : 1.05);
    if (off < 1 && off < closest) {
      closest = off;
      prey = i;
    }
  });
  if (prey >= 0) return send({ target: prey });
  // Chạm trúng một người thì đi tới và nói chuyện, hoặc mở luôn lò rèn, kho
  const me = self();
  let npc = null,
    aside = 0.9;
  if (me && !me.dead)
    for (const f of world.folk) {
      if (Math.hypot(f.x - me.x, f.z - me.z) > 45) continue;
      const foot = new T.Vector3(f.x, heightAt(f.x, f.z), f.z),
        off = Math.sqrt(
          ray.ray.distanceSqToSegment(foot, foot.clone().setY(foot.y + 2.4)),
        );
      if (off < aside) {
        aside = off;
        npc = f;
      }
    }
  if (npc)
    return approach({ island: placeOf(npc), to: npc.stand, meet: npc }, chat);
  const v = ray.ray.intersectPlane(
    new T.Plane(new T.Vector3(0, 1, 0), -(heroes.get(id)?.position.y || 0)),
    new T.Vector3(),
  );
  if (v) send({ x: v.x, z: v.z });
};
function label(id, text) {
  const el = $(id);
  if (el.textContent !== text) el.textContent = text;
}
async function receive(e) {
  const f = JSON.parse(e.data);
  if (f.sheet) {
    pack.update(f.sheet);
    return;
  }
  if (f.trail) {
    trail = f.trail;
    return;
  }
  if (f.advice) {
    pack.advise(f.advice);
    return;
  }
  if (f.preview) {
    pack.foresee(f.preview);
    return;
  }
  if (f.denied) return denied(f);
  if (f.requireLogin) {
    seat.account = "";
    saved = [];
    loginRequired = true;
    drawGate();
    $("gateClose").hidden = true;
    $("gate").oncancel = (e) => e.preventDefault();
    $("gate").showModal();
    return;
  }
  if (f.out) {
    if (seat.account && !door.find(seat.account)) visit(null);
    else drawGate();
    return;
  }
  if (f.heroes) {
    loginRequired = !!f.requireAccount;
    if (joined) toMenu();
    welcomed(f);
    lobby(f.heroes, f.notice || stale);
    stale = "";
    if (!opening) enablePlay();
    opening = true;
    return;
  }
  if (f.invite) return squad.welcome(f.invite);
  if (f.notice) {
    if ($("bag").open) label("bagNote", f.notice);
    else if (talking) label("receipt", f.notice);
    else notify(f.notice);
    return;
  }
  if (f.id) {
    rules = f.rules;
    if (rules) brief($("brief"), role, rules, saved[slot]);
    if (rules)
      // Tên và chỗ của các boss cho mục Săn boss
      rules.bosses = () =>
        world.lairs
          .map((o) => ({
            code: o.code,
            name: titleOf(o),
            place: world.islands[o.island].name,
            lv: o.lv,
            epic: !!o.epic,
          }))
          .sort((a, b) => a.lv - b.lv);
    if (rules)
      pack = createPack(
        send,
        rules,
        () => sound.play("learn"),
        () => {
          $("bag").close();
          if (!upright()) return;
          toggleMap(true);
          turnMap("all");
        },
      );
    id = seat.id = f.id;
    rules?.roles.forEach(
      (r, i) => ($("roles").children[i].hidden = !!r.closed),
    );
    if (!f.world || !rules) {
      $("go").disabled = true;
      $("go").textContent = "Hãy khởi động lại máy chủ";
      return;
    }
    roster = f.roster;
    mobState = roster.map((a) => ({ ...a, x: a.h, z: a.k, hp: 0 }));
    buildWorld(f.world);
    buildChart();
    $("go").textContent = "Đang chuẩn bị thế giới…";
    loading = loadBestiary();
    await loading;
    const warmCamera = camera.clone();
    warmCamera.clearViewOffset();
    warmCamera.position.set(0, 23, 23);
    warmCamera.lookAt(0, 0, 2);
    const wolf = classic("lang-tro");
    if (wolf) scene.add(wolf);
    try {
      await r.compileAsync(scene, warmCamera);
      const target = new T.WebGLRenderTarget(96, 96);
      r.setRenderTarget(target);
      try {
        r.render(scene, warmCamera);
      } finally {
        r.setRenderTarget(null);
        target.dispose();
      }
    } catch (err) {
      console.warn("Không thể chuẩn bị trước shader", err);
    } finally {
      if (wolf) {
        scene.remove(wolf);
        wolf.userData.dispose();
        wolf.traverse((o) => {
          if (o.isMesh && !o.userData.shared) {
            o.geometry.dispose();
            o.material.dispose();
          }
        });
      }
    }
    if (ws.readyState === 1) {
      visit(door.last());
    }
    return;
  }
  if (!joined || !f.ps) return;
  f.seen = f.mobs;
  // Máy chủ chỉ gửi quái ở gần; con không có trong khung coi như ngoài tầm nhìn.
  for (const a of mobState) a.hp = a.sleep = a.cd = a.warn = a.act = 0;
  for (const [i, x, z, hp, cd, warn, sleep, ail = 0, ...lord] of f.mobs) {
    Object.assign(mobState[i], { x, z, hp, cd, warn, sleep, ail });
    // Trùm lớn gửi thêm chiêu đang ra, số nhịp, hướng mặt, nổi giận
    if (mobState[i].epic) {
      const [act = 0, age = 0, aim = 0, mad = 0] = lord;
      Object.assign(mobState[i], { act, age, aim, mad });
    } else mobState[i].ally = ail & 16 ? lord : null;
  }
  f.mobs = mobState;
  pulse(performance.now());
  for (const [i, x, z] of f.seen) trace("m" + i, x, z);
  for (const q of f.ps) {
    trace("p" + q.id, q.x, q.z);
    for (const [n, x, z] of q.pets || []) trace(q.id + "-" + n, x, z);
  }
  // Người đã rời phòng và linh thú đã tan không còn khung mới thì bỏ
  if (traces.size > 400)
    for (const [key, way] of traces)
      if (beat - way.at(-1)[0] > 5000) traces.delete(key);
  const playing = !!state?.ps.some((a) => a.id === id);
  if (playing)
    for (const bit in news)
      if (f.flags & ~state.flags & bit) {
        toast(news[bit]);
        if (bit === "4" || bit === "2")
          if ((f.flags & 6) === 6)
            toast("Hai nửa Mực Trăng đã hợp lại. Hãy tìm Mẫu Bướm Tối!");
      }
  state = f;
  receivedAt = performance.now();
  const p = f.ps.find((a) => a.id === id);
  if (!p) return;
  seat.hero = p.name;
  squad.update(f);
  label("who", p.name);
  label("rank", "Cấp " + p.lv + (p.trial ? " · " + roman[p.trial[0] - 1] : ""));
  label(
    "purse",
    p.tro < 1e5 ? p.tro.toLocaleString("vi") : Math.floor(p.tro / 1e3) + "k",
  );
  // Còn điểm thuộc tính hay kỹ năng thì khung nhân vật sáng lên
  label("force", p.force.toLocaleString("vi-VN"));
  // Phần lực chiến do phép đang có hiệu lực
  label(
    "surge",
    p.surge
      ? "(" +
          (p.surge > 0 ? "+" : "−") +
          Math.abs(p.surge).toLocaleString("vi-VN") +
          ")"
      : "",
  );
  $("stats").classList.toggle("spare", p.points > 0 || p.spareArts > 0);
  if (pictureOf(p.look, p) !== pictured && !pose.from) portrait();
  for (const [key, now, max] of [
    ["hp", p.hp, p.max],
    ["mp", p.mp, p.maxmp],
    ["sp", p.sp, p.maxsp],
    ["xp", p.xp, p.need],
  ]) {
    $(key + "Bar").style.transform =
      (key === "xp" ? "scaleX(" : "scaleY(") +
      Math.max(0, Math.min(1, now / max)) +
      ")";
    label(
      key + "Text",
      key === "xp"
        ? "EXP " + ((now * 100) / max).toFixed(1) + "%"
        : now + "/" + max,
    );
  }
  $("vitals").classList.toggle("low", !p.dead && p.hp < p.max * 0.3);
  flasks.forEach((key, i) => {
    const count = p[rules.potions[key].field];
    label(key + "Count", String(count));
    $("belt").children[i].classList.toggle("empty", !count);
  });
  $("auto").classList.toggle("on", !!p.auto);
  $("auto").setAttribute("aria-pressed", String(!!p.auto));
  $("rest").classList.toggle("on", p.sit);
  $("rest").setAttribute("aria-pressed", String(p.sit));
  $("vitals").classList.toggle("tired", p.tired);
  if (p.tired && !wasTired)
    notify("Cạn STM, chỉ còn đi bộ. Uống thuốc hoặc ngồi nghỉ để hồi.");
  wasTired = p.tired;
  artButtons.forEach((b, i) => {
    const n = p.bar[i],
      art = rules.skills[p.role].active[n],
      face = p.role + "-" + n,
      left = p.cds[n];
    if (b.dataset.face !== face) {
      b.dataset.face = face;
      b.querySelector("svg, .sigil")?.remove();
      b.prepend(emblem(p.role, n, tints[p.role]));
      b.setAttribute("aria-label", art.name);
      b.removeAttribute("title");
      b.dataset.art = n;
    }
    b.classList.toggle("unlearned", !p.arts[n]);
    b.classList.toggle("dry", !!p.arts[n] && !affords(p, art, p.arts[n]));
    b.classList.toggle("cooling", !!left);
    b.classList.toggle("lit", p.aura.includes(n));
    b.style.setProperty(
      "--cool",
      left / (art.cd * (1 - rules.quick * Math.max(0, p.arts[n] - 1))),
    );
    const text = left ? (left / 20).toFixed(left < 200 ? 1 : 0) : "";
    const tag = b.querySelector("span");
    if (tag.textContent !== text) tag.textContent = text;
  });
  drawBoosts(p);
  if (p.dead && $("fallen").hidden) sound.play("fall");
  $("fallen").hidden = !p.dead;
  if (p.dead) {
    const wait = Math.max(0, Math.ceil((p.dead - 160) / 20));
    label(
      "fallenText",
      "Bạn sẽ hồi sinh ở " +
        world.islands[p.home].name +
        " sau " +
        Math.ceil(p.dead / 20) +
        " giây.",
    );
    $("rise").disabled = wait > 0;
    label("rise", wait ? "Chờ " + wait + " giây" : "Về điểm hồi sinh ngay");
    if ($("bag").open) $("bag").close();
    if ($("options").open) $("options").close();
  }
  drawDrops(f.drops || []);
  for (const e of f.fx || []) react(e, p);
  const here = placeOf(p);
  updateTalk(p);
  service(p);
  if ($("bag").open) refreshPack(p);
  pack.draw(p);
  if (lastChapter === 1 && p.chapter === 2)
    notify(
      "Trên quai đèn có nét chữ quen… Mang tới cho Mặc Khanh, người chép sử trong làng.",
    );
  lastChapter = p.chapter;
  const calm = world.islands[here]?.calm;
  label(
    "quest",
    (world.islands[here]?.name.toUpperCase() || "") +
      "\n" +
      (calm
        ? "Khu an toàn\n" +
          (p.chapter < 3 ? steps[p.chapter] : objective(f, here))
        : (here < 0 ? "" : world.islands[here].level + "\n") +
          objective(f, here)) +
      (roster.some((a) => a.b && placeOf({ x: a.h, z: a.k }) === here)
        ? " · " + f.wins + " lần rung\n"
        : "\n") +
      f.ps.length +
      " người trong phòng",
  );
  drawTask(f, p, here);
  drawFoe(p, f.mobs[p.lock]);
  sound.mood(calm ? "town" : world.islands[here]?.out ? "wild" : "dark");
  $("help").hidden = performance.now() - joinedAt > 25000 || !!p.dead;
  label(
    "help",
    "WASD / Click · Đi　 Num1-6 / Space Q R T C V · Kỹ năng　 K · Bảng kỹ năng　 F · Tự đánh　 Tab · Chọn mục tiêu　 G · Cài đặt　 X · Ngồi nghỉ　 1 2 3 · HP MP STM　 B · Túi đồ　 P · Đội　 E · Trò chuyện　 M · Bản đồ",
  );
  for (const [k, g] of heroes)
    if (
      !f.ps.some((a) => a.id === k) ||
      g.role !== f.ps.find((a) => a.id === k).role
    )
      retire(k);
}
seat.ws.onmessage = receive;
function retire(k) {
  const g = heroes.get(k);
  scene.remove(g);
  g.userData.dispose?.();
  heroes.delete(k);
  g.traverse((o) => {
    if (o.userData.shared) return;
    o.geometry?.dispose();
    o.material?.dispose();
  });
}
// Quái ở xa quá mười giây thì trả bộ nhớ, tới gần dựng lại. Trước đây giữ mãi nên đi càng nhiều càng nặng
const AWAY = 10000;
function forget(i) {
  const g = enemies[i];
  scene.remove(g);
  if (g.oath) {
    scene.remove(g.oath);
    g.oath.traverse((o) => {
      if (!o.isSprite) o.geometry?.dispose();
      o.material?.map?.dispose();
      o.material?.dispose();
    });
    g.oath = null;
  }
  // Boss thế giới chỉ có một con mỗi loài và hiệu ứng gắn liền mẫu nên chỉ cất đi
  if (g.giant) {
    g.stored = true;
    return;
  }
  delete enemies[i];
  g.userData.dispose?.();
  g.traverse((o) => {
    if (o.userData.shared) return;
    o.geometry?.dispose();
    // Bảng tên có ảnh riêng từng con; bóng và mẫu dùng ảnh chung
    if (o.isSprite) o.material.map?.dispose();
    o.material?.dispose();
  });
}
const aimRing = new T.Group();
for (let i = 0; i < 4; i++)
  aimRing.add(
    new T.Mesh(
      new T.RingGeometry(0.82, 0.98, 14, 1, (i * Math.PI) / 2, 1.05).rotateX(
        -Math.PI / 2,
      ),
      new T.MeshBasicMaterial({
        color: 0xff4a34,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        fog: false,
      }),
    ),
  );
aimRing.visible = false;
scene.add(aimRing);
// ---------- Diễn lại sự kiện chiến đấu của máy chủ ----------
const spot = new T.Vector3();
// Băng bọc quanh quái đông cứng, bọt độc trên quái trúng độc
function ail(g, a, t) {
  const cold = a.hp > 0 && a.ail & 1;
  if (cold && !g.ice) {
    g.add((g.ice = fx.frost()));
    g.ice.scale.setScalar((g.tall || 1.5) / 1.5);
  }
  if (g.ice) g.ice.visible = !!cold;
  const dizzy = a.hp > 0 && a.ail & 4;
  if (dizzy && !g.stars) {
    g.add((g.stars = fx.stars()));
    g.stars.position.y = (g.tall || 1.5) + 0.25;
  }
  if (g.stars) {
    g.stars.visible = !!dizzy;
    g.stars.rotation.y = t * 0.005;
  }
  // Đồng minh: vòng sáng dưới chân, thanh máu xanh và số giây còn lại trên đầu
  const ally = a.hp > 0 && a.ally;
  if (ally && !g.oath) scene.add((g.oath = oath()));
  if (g.oath) {
    g.oath.visible = !!ally && g.visible;
    if (g.oath.visible) {
      g.oath.position.copy(g.position);
      g.oath.life.position.y = (g.tall || 1.5) + 0.45;
      g.oath.life.quaternion.copy(camera.quaternion);
      g.oath.life.children[1].scale.x = Math.max(0.001, a.hp / a.max);
      g.oath.note.position.y = (g.tall || 1.5) + 0.85;
      g.oath.write(
        (ally[0] === id ? "Đồng minh " : "Đồng đội ") + ally[1] + " giây",
      );
    }
  }
  if (a.hp > 0 && a.ail & 26 && g.visible && t > (g.drip || 0)) {
    g.drip = t + 130;
    fx.seep(
      g.position.clone().setY((g.tall || 1.5) * 0.6),
      a.ail & 16 ? 2 : a.ail & 8 ? 1 : 0,
    );
  }
}
// Dấu của quái đã bị thu phục
function oath() {
  const o = new T.Group(),
    canvas = document.createElement("canvas"),
    pen = canvas.getContext("2d");
  canvas.width = 256;
  canvas.height = 48;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  o.note = new T.Sprite(
    new T.SpriteMaterial({ map, depthTest: false, fog: false }),
  );
  o.note.scale.set(2.4, 0.45, 1);
  o.note.renderOrder = 8;
  const ring = new T.Mesh(
    new T.RingGeometry(0.75, 0.9, 40).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0x6df09a,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    }),
  );
  ring.position.y = 0.07;
  o.life = petBar();
  o.add(ring, o.life, o.note);
  let said = "";
  o.write = (text) => {
    if (text === said) return;
    said = text;
    pen.clearRect(0, 0, 256, 48);
    pen.font = "700 28px system-ui";
    pen.textAlign = "center";
    pen.lineWidth = 6;
    pen.strokeStyle = "#0b1a12";
    pen.strokeText(text, 128, 34);
    pen.fillStyle = "#8dffb4";
    pen.fillText(text, 128, 34);
    map.needsUpdate = true;
  };
  return o;
}
function mobPoint(i) {
  const g = enemies[i],
    a = mobState[i];
  return new T.Vector3(
    g ? g.position.x : a.x,
    Math.min(2.2, (g?.tall || 1.5) * 0.55),
    g ? g.position.z : a.z,
  );
}
// Linh thú: đi bộ theo chỗ máy chủ gửi; bay thì lượn quanh chủ, ra đòn thì lao tới quái
// Thanh máu của thú triệu hồi, luôn quay về máy quay
function petBar() {
  const bar = new T.Group();
  for (const [color, w, h, z] of [
    [0x10181c, 1.5, 0.2, 0],
    [0x5fe07a, 1.42, 0.12, 0.01],
  ]) {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h).translate(w / 2, 0, z),
      new T.MeshBasicMaterial({
        color,
        fog: false,
        depthTest: false,
        transparent: true,
      }),
    );
    m.position.x = -w / 2;
    m.renderOrder = 6 + z;
    bar.add(m);
  }
  return bar;
}
// Quái quay mặt về thú triệu hồi đang chặn trước nó, không có thì về phía người chơi
function facedBy(a, me) {
  let to = me,
    near = 5;
  // Đồng minh nhìn con quái gần nhất, quái thường nhìn đồng minh đang chặn trước nó
  for (const m of state.mobs) {
    if (m === a || !(m.hp > 0) || !m.ally === !a.ally) continue;
    const far = Math.hypot(m.x - a.x, m.z - a.z);
    if (far < near) [to, near] = [m, far];
  }
  for (const p of state.ps)
    for (const [, x, z, hp] of p.pets || []) {
      const far = Math.hypot(x - a.x, z - a.z);
      if (hp && far < near) [to, near] = [{ x, z }, far];
    }
  return to;
}
const petSize = ({ size }, rank) => {
  if (size) return size;
  const [low, high] = rules.pet.size;
  return low + ((high - low) * (rank - 1)) / 9;
};
function drawPets(t, dt) {
  const seen = new Set();
  for (const p of state.ps) {
    const g = heroes.get(p.id);
    if (!g?.visible || p.dead) continue;
    (p.pets || []).forEach(([n, x, z, hp, max], i) => {
      const pet = rules.skills[p.role].active[n].pet,
        { form } = pet,
        key = p.id + "-" + n,
        size = petSize(pet, p.arts[n] || 1);
      seen.add(key);
      let o = pets.get(key);
      if (!o) {
        o = menagerie.make(form);
        if (!o) return;
        pets.set(key, o);
        o.position.set(x, menagerie.walks.has(form) ? 0 : 5, z);
        o.born = t;
        if (max) {
          scene.add((o.life = petBar()));
          o.tall = new T.Box3().setFromObject(o).max.y - o.position.y;
        }
        scene.add(o);
        fx.flash(new T.Vector3(x, 1, z), hues[p.role], 3, 0.4);
        fx.ring({ x, z }, hues[p.role], 0.3, 2 * Math.max(1, size), 0.5);
      }
      // Mới gọi thì lớn dần lên trong nửa giây
      o.scale.setScalar(size * Math.min(1, 0.3 + (t - o.born) / 600));
      const s = t / 1000,
        old = spot.copy(o.position).clone();
      let far = 1 - Math.exp(-dt * 0.012);
      if (menagerie.walks.has(form)) along(key, goalPosition, x, z);
      else {
        const a = s * 1.5 + i * 2.6 + n,
          dive = o.prey ? (t - o.prey.from) / 420 : 9;
        goalPosition.set(
          g.position.x + Math.cos(a) * (1 + size * 0.75),
          2.2 + size * 0.35 + i * 0.35 + Math.sin(s * 2 + i) * 0.18,
          g.position.z + Math.sin(a) * (1 + size * 0.75),
        );
        if (!o.shot && dive < 1) {
          goalPosition.lerp(mobPoint(o.prey.mob), Math.sin(dive * Math.PI));
          far = 1 - Math.exp(-dt * 0.03);
        }
      }
      if (o.position.distanceTo(goalPosition) > 14)
        o.position.copy(goalPosition);
      else o.position.lerp(goalPosition, far);
      const dx = o.position.x - old.x,
        dz = o.position.z - old.z,
        step = Math.hypot(dx, dz),
        struck = o.prey && t - o.prey.from < 420 && mobPoint(o.prey.mob);
      if (struck || step > 0.004) {
        const want = struck
            ? Math.atan2(struck.x - o.position.x, struck.z - o.position.z)
            : Math.atan2(dx, dz),
          turn = want - o.rotation.y;
        o.rotation.y +=
          Math.atan2(Math.sin(turn), Math.cos(turn)) *
          (1 - Math.exp(-dt * 0.014));
      }
      o.animate(s, step > dt * 0.0012);
      if (o.life) {
        o.life.position
          .copy(o.position)
          .setY(o.position.y + o.tall * size + 0.35);
        o.life.quaternion.copy(camera.quaternion);
        o.life.children[1].scale.x = Math.max(0.001, hp / max);
      }
    });
  }
  for (const [key, o] of pets)
    if (!seen.has(key)) {
      pets.delete(key);
      scene.remove(o);
      if (o.life) {
        scene.remove(o.life);
        o.life.traverse((m) => {
          m.geometry?.dispose();
          m.material?.dispose();
        });
      }
      o.traverse((m) => {
        // Khung xương là của riêng từng con
        m.skeleton?.dispose();
        if (m.userData.shared) return;
        m.geometry?.dispose();
        m.material?.dispose();
      });
    }
}
function handOf(hero, role) {
  // Mẫu mới tự biết đầu gậy, mũi lao hay lưỡi kiếm của mình ở đâu
  if (hero.tip) return hero.tip();
  if (hero.muzzle === undefined)
    hero.muzzle = hero.getObjectByName(role === 1 ? "Arrow" : "HandR") || null;
  if (!hero.muzzle)
    return hero.position
      .clone()
      .add(spot.set(0, 1.45, 0))
      .clone();
  const p = hero.muzzle.getWorldPosition(new T.Vector3());
  // Đầu trượng cao hơn nắm tay
  if (role === 2 || role === 3)
    p.add(
      spot
        .set(0, 0.55, 0.6)
        .applyAxisAngle(spot.clone().set(0, 1, 0), hero.rotation.y),
    );
  return p;
}
const hues = [
  0x9fd0ff, 0xd6f5a0, 0xff9a4a, 0xffe9a8, 0xffb070, 0x9ff0c0, 0x8ff0ea,
  0xffb878,
];
// Lao rời tay sau a giây và trúng đích sau b giây; ném liền nhiều mũi thì tay trống tới mũi cuối
function loose(hero, a, b) {
  const now = performance.now(),
    old = hero.loosed,
    from = now + a * 1000,
    until = now + b * 1000 + 60;
  hero.loosed =
    old && old[1] > now
      ? [Math.min(old[0], from), Math.max(old[1], until)]
      : [from, until];
}
// Đánh gần: đòn thường là nhát chém, không phóng đạn
const melee = (role) => rules.roles[role].reach < 5;
// Chiêu nào dùng động tác Skill của mẫu: xoáy kiếm, giương cung lên trời, vung trượng
const flourish = [
  [1, 3, 6, 7, 11, 12, 17],
  [0, 3, 4, 7, 10, 12, 16],
  Array.from({ length: 19 }, (_, i) => i).filter((i) => i !== 1),
  Array.from({ length: 19 }, (_, i) => i).filter(
    (i) => ![0, 1, 6, 8].includes(i),
  ),
  [6, 8, 11, 16],
  [7, 9, 11, 15],
  [2, 3, 6, 8, 9, 10, 11, 13, 15, 16, 17, 18],
  [0, 1, 2, 4, 5, 7, 9, 10, 12, 13, 14, 15, 17],
];
// Giống beats trong skills.js
function beats({ hits, gap = 0, span = Infinity }, rank) {
  const n =
    hits?.length > 2
      ? hits[rank - 1]
      : hits
        ? Math.round(
            hits[0] + ((hits[1] - hits[0]) * (rank - 1)) / (rules.ranks - 1),
          )
        : 1;
  return Array.from({ length: n }, (_, k) =>
    Math.round(k * Math.min(gap, span / (n - 1 || 1))),
  );
}
// Chiêu có act dùng động tác riêng trong classic.js. Các act này xong đúng lúc trúng nhát đầu,
// còn lại kéo dài tới nhát cuối
const early = new Set(
  "crash drill plant swell charge cleave upper roar rush thrust glide pray bless bolt invoke".split(
    " ",
  ),
);
// Động tác riêng của chiêu, gắn vào hero.vault
// Nhát quá sát nhau thì gộp, tối đa năm lần vung
function spread(times) {
  const out = [];
  for (const t of times)
    if (!out.length || t - out.at(-1) > 0.16) out.push(Math.min(1, t));
  if (out.length > 5)
    return out.filter((_, i) => i % 2 === 0 || i === out.length - 1);
  return out;
}
// Chiêu chưa có động tác riêng: phép bổ trợ giơ vũ khí, chiêu đánh thì vung theo từng nhát
function actOf(role, art) {
  const magic = rules.roles[role].kin === 2;
  if (!swings[role]) return art?.act ? art : null;
  if (magic)
    return {
      ...art,
      act:
        !art || ["volley", "line"].includes(art.kind)
          ? "bolt"
          : art.power
            ? "invoke"
            : "bless",
    };
  if (art?.act) return art;
  return { ...art, act: !art?.power && art ? "bless" : "hit" };
}
// Các nghề ra đòn theo quỹ đạo vũ khí trong moves.js
const swings = [1, 0, 1, 1, 1, 1, 0, 0];
let swung = 0;
function leapFor(art, rank, life, long, hits, turn = 0) {
  const { act } = art,
    air = early.has(act) ? life : Math.max(long, 0.3);
  return {
    act,
    // Lúc trúng từng nhát, để mỗi nhát vung một lần
    times: hits && spread(hits.map((t) => t / air)),
    turn,
    from: performance.now(),
    air: air * 1000,
    rest: Math.max(420, (long - air) * 1000 + 260),
    turns:
      { flip: Math.max(1, Math.round(long / 0.42)), drill: 3 }[art.act] ||
      (/whirl|slide|shadow|cyclone|reaper/.test(art.act)
        ? Math.max(1, Math.round(long / 0.36))
        : 1),
    big: art.swell ? grow(art.swell, rank) : 1,
  };
}
function react([kind, ...e], me) {
  if (kind === "s") {
    const [who, hit, mob, ticks] = e,
      hero = heroes.get(who),
      p = state.ps.find((a) => a.id === who);
    if (!hero || !p) return;
    const n = hit - 2;
    hero.power = flourish[p.role].includes(n);
    hero.prey = mob;
    const life = ticks * 0.05;
    if (n >= 0) {
      if (who === id) sparkle(p.bar.indexOf(n));
      const art = rules.skills[p.role].active[n],
        body = hero.position,
        aim = () => (mob < 0 ? body.clone().setY(1) : mobPoint(mob)),
        hits = beats(art, p.arts[n] || 1).map((t) => life + t * 0.05),
        long = hits.at(-1),
        around = art.kind === "around" || mob < 0;
      const from = art.kind === "dash" ? body.clone() : handOf(hero, p.role);
      // Nhân vật còn đang xoay người, giơ tay: chỗ phép bắn ra chạy theo tay tới lúc rời tay
      if (art.kind !== "dash" && rules.roles[p.role].tiered)
        for (let s = 0.05; s < life - 0.2; s += 0.05)
          fx.later(s, () => from.copy(handOf(hero, p.role)));
      fx.cast(p.role, n, {
        p: around ? body.clone() : aim(),
        from,
        body,
        aim,
        life,
        long,
        hits,
        length: art.length && art.length + (p.far || 0),
        rank: p.arts[n] || 1,
        radius: Array.isArray(art.radius)
          ? grow(art.radius, p.arts[n] || 1)
          : art.radius,
        blade: hero.blade && (() => hero.blade()),
        spear:
          hero.spear &&
          ((big) => {
            const o = hero.spear();
            o?.scale.multiplyScalar(Math.max(1, big));
            return o;
          }),
        loose: hero.spear && ((a, b) => loose(hero, a, b)),
        // Hạng của chiêu quyết định độ hoành tráng; máy yếu bỏ màn kết của người khác
        tier: rules.roles[p.role].tiered
          ? 1 + Math.min(4, Math.floor(art.lv / 20))
          : 3,
        hue: hues[p.role],
        blessing: art.kind === "buff" || art.kind === "heal",
        around: art.kind === "around",
        own: who === id,
        plain: lite && who !== id,
      });
      // Chiêu một nhát lên bậc có thêm đòn vọng: mỗi đòn một vòng sóng ở chỗ trúng
      if (art.hits?.[0] === 1)
        for (const t of hits.slice(1))
          fx.later(t, () =>
            fx.ring(
              around ? body : aim(),
              hues[p.role],
              0.4,
              art.kind === "line" || !art.radius
                ? 1.8
                : Array.isArray(art.radius)
                  ? grow(art.radius, p.arts[n] || 1)
                  : art.radius,
              0.4,
            ),
          );
      sound.cast(p.role, n, life, long, hits);
      const move = actOf(p.role, art);
      if (move) {
        hero.vault = leapFor(move, p.arts[n] || 1, life, long, hits, swung++);
        if (art.act === "shadow")
          hero.shades = {
            until: performance.now() + long * 1000 + 350,
            count: lite ? 1 : 2,
            pivot: aim(),
          };
      }
      if (!melee(p.role))
        fx.later(0.2, () =>
          fx.flash(handOf(hero, p.role), hues[p.role], 2, 0.4),
        );
    } else if (melee(p.role)) {
      sound.play("swing");
      if (swings[p.role])
        hero.vault = leapFor(actOf(p.role), 1, life, life, [life], swung++);
    } else {
      const release = 0.28;
      if (swings[p.role]) hero.vault = leapFor(actOf(p.role), 1, release, life);
      fx.later(release, () => {
        const from = handOf(hero, p.role),
          flight = Math.max(0.08, life - release);
        const shot = [1, 6].includes(p.role);
        fx.flash(from, hues[p.role], shot ? 0.5 : 1.4);
        sound.play(shot ? "arrow" : "orb");
        if (p.role === 1) fx.arrow(from, () => mobPoint(mob), flight);
        else if (p.role === 6) {
          loose(hero, 0, flight);
          fx.javelin(
            from,
            () => mobPoint(mob),
            flight,
            null,
            0,
            0.25,
            undefined,
            hero.spear?.(),
          );
        } else if (p.role === 3)
          // Đòn thường của Thánh Nữ là tia sét phóng tới lúc trúng
          fx.later(Math.max(0, flight - 0.1), () => {
            const a = handOf(hero, 3),
              b = mobPoint(mob);
            fx.bolt(a, b, 0xffffff, 0.22, 0.05);
            fx.bolt(a, b, 0x9fc4ff, 0.3, 0.13);
          });
        else fx.orb(from, () => mobPoint(mob), flight);
      });
    }
  } else if (kind === "h") {
    const [mob, amount, crit, magic, who] = e,
      at = mobPoint(mob),
      role = state.ps.find((a) => a.id === who)?.role ?? 0,
      hue = hues[role];
    if (enemies[mob]) enemies[mob].struck = performance.now();
    sound.play(crit ? "crit" : "hit");
    if (melee(role)) fx.cut(at, 0xfff0c8, crit ? 1.7 : 1.15, camera);
    fx.flash(at, hue, crit ? 2.6 : 1.6);
    fx.burst(at, hue, crit ? 20 : 11, crit ? 6 : 4.2, 0.3, 0.4);
    if (magic) fx.ring(at, 0x9d6bff, 0.2, 1.2, 0.3);
    at.y += 0.5;
    fx.number(
      at,
      (crit ? "Chí mạng " : "") + amount,
      (magic ? "magic" : "hit") + (crit ? " crit" : ""),
    );
  } else if (kind === "z") {
    const [who, n, mob] = e,
      g = pets.get(who + "-" + n);
    if (!g) return;
    g.strike();
    g.prey = { mob, from: performance.now() };
    if (g.shot)
      fx.dart(
        g.position.clone().setY(g.position.y + (g.hand || 0)),
        () => mobPoint(mob),
        g.shot,
      );
  } else if (kind === "w" || kind === "x") {
    // Thú triệu hồi trúng đòn, hoặc hết máu và tan đi
    const [who, n, amount] = e,
      g = pets.get(who + "-" + n);
    if (!g) return;
    const at = g.position
      .clone()
      .setY(g.position.y + (g.tall || 1) * g.scale.x * 0.7);
    if (kind === "x") {
      const role = state.ps.find((a) => a.id === who)?.role ?? 0;
      fx.flash(at, hues[role], 3, 0.5);
      fx.ring(g.position, hues[role], 2 * g.scale.x, 0.3, 0.5);
      if (who === id) notify("Thú triệu hồi đã gục. Chờ hồi chiêu để gọi lại.");
      return;
    }
    fx.burst(at, 0xff9a50, 6, 2.6, 0.2, 0.3);
    if (who === id) fx.number(at, "-" + amount, "hurt");
  } else if (kind === "c") {
    const [who, ...line] = e,
      hero = heroes.get(who);
    if (hero) fx.chain([handOf(hero, 3), ...line.map(mobPoint)]);
  } else if (kind === "+") {
    const hero = heroes.get(e[0]);
    if (!hero) return;
    fx.mend(hero.position);
    sound.play("heal");
    fx.number(hero.position.clone().setY(2), "+" + e[1], "heal");
  } else if (kind === "p") {
    const hero = heroes.get(e[0]);
    if (!hero) return;
    const at = hero.position.clone().add(new T.Vector3(0, 1.2, 0));
    if (!e[1]) {
      at.y += 0.7;
      if (e[0] === id) fx.number(at, "Né", "dodge");
      return;
    }
    fx.burst(at, 0xff4030, 8, 3.2, 0.24, 0.35);
    at.y += 0.7;
    if (e[0] === id) {
      sound.play("hurt");
      fx.number(at, (e[2] ? "Đỡ −" : "-") + e[1], e[2] ? "dodge" : "hurt");
    }
  } else if (kind === "v") {
    const at = mobPoint(e[0]);
    fx.burst(at, 0x9af04a, 8, 2.4, 0.26, 0.5);
    at.y += 0.5;
    fx.number(at, "" + e[1], "venom");
  } else if (kind === "b") {
    const hero = heroes.get(e[0]);
    if (hero && e[0] === id)
      fx.number(hero.position.clone().setY(2), "+" + e[1], "heal");
  } else if (kind === "u") {
    // Phép bổ trợ vừa có hiệu lực: tên phép, rồi từng chỉ số được cộng hoặc bị trừ
    const [who, role, n, sums] = e,
      hero = heroes.get(who),
      art = rules.skills[role].active[n];
    if (!hero || who !== id) return;
    const lines = [
        [labelOf(art).toUpperCase() + " · " + art.name, "boost name"],
        ...sums.map(([k, v]) => [worded(k, v), "boost"]),
      ],
      at = hero.position.clone().setY(2);
    // Dùng hai phép liền nhau thì chữ của phép trước nhường chỗ, dời lên trên
    fx.lift(lines.length * 19 + 6);
    lines.forEach(([text, look], i) =>
      fx.number(at, text, look, (i - lines.length) * 19 - 8),
    );
  } else if (kind === "q" && e[0] === id) {
    sound.play("level");
    notify(
      "Xong nhiệm vụ thăng hạng! Về thành gặp người dạy kỹ năng để lên hạng.",
    );
  } else if (kind === "r") {
    const hero = heroes.get(e[0]);
    if (!hero) return;
    const at = hero.position.clone();
    fx.rune(at, 0xffd070, 3.4, 2);
    for (let i = 0; i < 4; i++)
      fx.ring(at, i % 2 ? 0xfff2c0 : 0x5fe89a, 0.4, 5, 0.8, i * 0.16);
    fx.pillar(at, 0xffd070, 1.5, 9, 1.5);
    fx.rays(at, 0xfff0c0, 5, 1);
    at.y = 2.5;
    fx.number(at, "THĂNG HẠNG " + roman[e[1] - 1], "level");
    if (e[0] === id) sound.play("level");
  } else if (kind === "l") {
    const hero = heroes.get(e[0]);
    if (!hero) return;
    const at = hero.position.clone();
    fx.ring(at, 0xffe08a, 0.3, 3, 0.7);
    fx.ring(at, 0xfff6cc, 0.2, 2, 0.8, 0.15);
    fx.burst(at.clone().setY(0.4), 0xffd76a, 34, 2.2, 0.34, 1, -2, 2.4);
    at.y = 2.4;
    if (e[0] === id) sound.play("level");
    fx.number(at, "LÊN CẤP!", "level");
    if (e[0] === id)
      notify(
        "Lên cấp " +
          me.lv +
          "! Có " +
          rules.points +
          " điểm thuộc tính và 1 điểm kỹ năng để cộng." +
          (me.trial && rules.trials[me.trial[0] - 1]?.lv === me.lv
            ? " Đã đủ cấp nhận nhiệm vụ thăng hạng, hãy về thành gặp người dạy kỹ năng."
            : ""),
      );
  } else if (kind === "t") {
    const hero = heroes.get(e[0]);
    if (!hero) return;
    fx.warp(hero.position.clone());
    if (e[0] === id) sound.play("warp");
  } else if (kind === "f") {
    // Lò rèn: tóe sáng vàng
    const at = heroes.get(e[0])?.position.clone().setY(1.2);
    if (!at) return;
    fx.flash(at, 0xffd872, 4, 0.3);
    if (e[0] === id) sound.play("gem");
  } else if (kind === "g" && e[0] === id) {
    const [, key, mark, gold] = e,
      rare = mark % 10,
      spec = mark > 9 ? " · Spec." : "";
    sound.play(rare > 1 || spec || rules.stones[key] ? "gem" : "loot");
    const item = rules.potions[key] || rules.stones[key] || rules.catalog[key];
    fx.number(
      heroes.get(id)?.position.clone().setY(2.1) || spot.set(0, 2, 0),
      gold < 0
        ? "Mặc " + item.name
        : gold
          ? "Tách " + item.name + " +" + gold + " gold"
          : "+ " + item.name + spec,
      "loot r" + rare,
    );
  }
}
// Vật phẩm rơi trên mặt đất
const ground = new Map(),
  beam = new T.PlaneGeometry(0.5, 2.6).translate(0, 1.3, 0),
  beamMap = (() => {
    const c = document.createElement("canvas");
    c.width = 32;
    c.height = 128;
    const p = c.getContext("2d");
    for (let x = 0; x < 32; x++) {
      const g = p.createLinearGradient(0, 128, 0, 0),
        a = Math.sin((x / 31) * Math.PI) ** 2;
      g.addColorStop(0, `rgba(255,255,255,${a * 0.8})`);
      g.addColorStop(1, "rgba(255,255,255,0)");
      p.fillStyle = g;
      p.fillRect(x, 0, 1, 128);
    }
    return new T.CanvasTexture(c);
  })();
const flaskShape = new T.LatheGeometry(
  [
    [0, 0],
    [0.13, 0.02],
    [0.17, 0.12],
    [0.13, 0.22],
    [0.05, 0.28],
    [0.05, 0.36],
    [0, 0.36],
  ].map(([x, y]) => new T.Vector2(x, y)),
  10,
);
const pebble = new T.OctahedronGeometry(0.2)
  .scale(1, 1.5, 1)
  .translate(0, 0.32, 0);
const crate = new T.BoxGeometry(0.36, 0.24, 0.28).translate(0, 0.12, 0),
  band = new T.BoxGeometry(0.38, 0.05, 0.3).translate(0, 0.17, 0),
  blade = new T.BoxGeometry(0.07, 0.95, 0.03).translate(0, 0.5, 0),
  hilt = new T.BoxGeometry(0.3, 0.05, 0.06).translate(0, 0.75, 0);
function drawDrops(list) {
  const seen = new Set();
  for (const [n, x, z, key, mark] of list) {
    seen.add(n);
    if (ground.has(n)) continue;
    // Máy chủ cộng 10 vào độ quý của món có Spec.
    const rare = mark % 10,
      spec = mark > 9;
    const g = new T.Group(),
      stone = rules.stones[key],
      potion = rules.potions[key] || stone,
      hue = potion ? potion.color : rules.rarity[rare].color,
      paint = (c) =>
        new T.MeshLambertMaterial({
          color: c,
          emissive: c,
          emissiveIntensity: 0.35,
        });
    if (stone) g.add(new T.Mesh(pebble, paint(hue)));
    else if (potion) g.add(new T.Mesh(flaskShape, paint(hue)));
    else if (rules.catalog[key].slot === "weapon") {
      const sword = new T.Group();
      sword.add(
        new T.Mesh(blade, paint(0xb9c4cc)),
        new T.Mesh(hilt, paint(hue)),
      );
      sword.rotation.set(0.25, 0, Math.PI - 0.3);
      sword.position.y = 0.95;
      g.add(sword);
    } else
      g.add(new T.Mesh(crate, paint(0x6e4a2c)), new T.Mesh(band, paint(hue)));
    const light = new T.Mesh(
      beam,
      new T.MeshBasicMaterial({
        map: beamMap,
        color: hue,
        transparent: true,
        opacity: stone ? 0.8 : potion ? 0.35 : 0.5 + rare * 0.1,
        blending: T.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    light.scale.set(
      potion ? 0.8 : 1 + rare * 0.24,
      stone ? 1 : potion ? 0.5 : 0.8 + rare * 0.24,
      1,
    );
    g.add(light);
    if (spec) {
      const halo = new T.Mesh(
        new T.RingGeometry(0.42, 0.54, 28).rotateX(-Math.PI / 2),
        new T.MeshBasicMaterial({
          color: 0x7fe6ff,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
          fog: false,
        }),
      );
      halo.position.y = 0.05;
      g.add(halo);
    }
    g.floor = heightAt(x, z);
    g.position.set(x, g.floor + 0.08, z);
    g.born = performance.now();
    scene.add(g);
    ground.set(n, g);
  }
  for (const [n, g] of ground)
    if (!seen.has(n)) {
      scene.remove(g);
      g.traverse((o) => o.material?.dispose());
      ground.delete(n);
    }
}

hall.add(new T.HemisphereLight(0xf0f6ff, 0x9b82a6, 1.47));
for (const [x, y, z, c, a] of [
  [-3, 5, 4, 0xffe1bc, 2.3],
  [2, 3, -3, 0x54e6ff, 4],
  [4, 1, 3, 0x98beff, 1.15],
]) {
  const lamp = new T.DirectionalLight(c, a);
  lamp.position.set(x, y, z);
  hall.add(lamp);
}
// Bệ và vòng sao chỉ còn ở ô nhân vật trong túi đồ; màn hình chọn nhân vật đứng giữa quảng trường
const shrine = new T.Group(),
  square = plaza(),
  // Hiệu ứng của màn ra mắt, ẩn cùng quảng trường để không lọt vào ảnh trong túi đồ
  stage = new T.Group();
hall.add(shrine, square, stage);
cyl(shrine, 0x112132, 0, 0.013, 0, 1.33, 1.4, 0.13, 80);
for (const radius of [0.83, 1.19, 1.28]) {
  mesh(
    shrine,
    new T.RingGeometry(radius, radius + 0.009, 100),
    gold,
    0,
    0.082,
    0,
  ).rotation.x = -Math.PI / 2;
}
const halo = new T.Group();
shrine.add(halo);
halo.position.set(0, 1.36, -0.72);
for (const radius of [1.12, 1.16, 1.24]) {
  mesh(
    halo,
    new T.RingGeometry(radius, radius + 0.004, 120),
    0xb29765,
    0,
    0,
    0,
  );
}
for (let i = 0; i < 48; i++) {
  const a = (i * Math.PI) / 24;
  const star = gem(
    halo,
    0xd6ad66,
    1.2 * Math.cos(a),
    1.2 * Math.sin(a),
    0,
    i % 6 ? 0.009 : 0.028,
  );
  star.scale.x = 3;
  star.rotation.z = a;
}
const dust = new T.BufferGeometry();
dust.setAttribute(
  "position",
  new T.Float32BufferAttribute(
    Array.from({ length: 1100 }, () => Math.random() * 8 - 4).slice(0, 1098),
    3,
  ),
);
const sparks = new T.Points(
  dust,
  new T.PointsMaterial({ color: 0xffdf91, size: 0.011 }),
);
shrine.add(sparks);
let yaw = -0.21,
  drag = null;
r.domElement.onpointerdown = (e) => {
  seeking = null;
  if (!joined) {
    // Chạm vào cảnh để bỏ qua màn ra mắt
    debut.stop();
    drag = view.at(e)[0];
    r.domElement.setPointerCapture(e.pointerId);
  }
};
r.domElement.onpointermove = (e) => {
  if (drag !== null) {
    yaw += (view.at(e)[0] - drag) * 0.012;
    drag = view.at(e)[0];
  }
};
r.domElement.onlostpointercapture = () => (drag = null);
// Khoảng cách từ mép trên màn chơi, tính cả khi khung bị xoay
const drop = (el) => (el ? el.offsetTop + drop(el.offsetParent) : 0);
let menuTop = -1;
// Màn ra mắt: diễn một chiêu tiêu biểu của nghề ngay giữa sân
let stagefx = null,
  striking = -1e9;
const debut = createDebut((i, { show, far }) => {
  const g = preview[i],
    art = rules.skills[i].active[show],
    life = art.delay * 0.05,
    rank = 5,
    hits = beats(art, rank).map((t) => life + t * 0.05),
    long = hits.at(-1),
    body = g.position,
    around = art.kind === "around";
  stagefx ||= createEffects(stage, document.createElement("div"));
  g.updateMatrixWorld(true);
  const aim = () =>
      new T.Vector3(
        Math.sin(g.rotation.y) * far,
        1,
        Math.cos(g.rotation.y) * far,
      ),
    source = handOf(g, i);
  for (let s = 0.05; s < life - 0.2; s += 0.05)
    stagefx.later(s, () => source.copy(handOf(g, i)));
  g.power = true;
  striking = performance.now();
  stagefx.cast(i, show, {
    p: around ? body.clone() : aim(),
    from: source,
    body,
    aim,
    life,
    long,
    hits,
    length: art.length,
    rank,
    radius: Array.isArray(art.radius) ? grow(art.radius, rank) : art.radius,
    blade: g.blade && (() => g.blade()),
    spear:
      g.spear &&
      ((big) => {
        const o = g.spear();
        o?.scale.multiplyScalar(Math.max(1, big));
        return o;
      }),
    loose: g.spear && ((a, b) => loose(g, a, b)),
    tier: 3,
    hue: hues[i],
    around,
    own: true,
    plain: lite,
  });
  const move = actOf(i, art);
  if (move) g.vault = leapFor(move, rank, life, long, hits);
  sound.cast(i, show, life, long, hits);
});
const resting = { from: new T.Vector3(), look: new T.Vector3() };
let staged = 0;
function showHero(t) {
  const portrait = view.w <= 760 && view.h >= view.w,
    // Khối chọn bên dưới cao thấp tùy số nhân vật, nhân vật đứng gọn phía trên
    low = portrait
      ? view.h -
        Math.min(
          ...[$("back") ? "roles" : "roster", "roles", "brief", "nick", "go"]
            .filter((k) => $(k).offsetHeight)
            .map((k) => drop($(k))),
        )
      : 0;
  if (low !== menuTop) {
    menuTop = low;
    $("hint").style.bottom = low ? low + 2 + "px" : "";
  }
  const g = preview[role],
    dt = Math.min(100, t - staged);
  staged = t;
  shrine.visible = false;
  square.visible = stage.visible = true;
  const distance = portrait
    ? Math.max(
        3.4 / camera.aspect,
        (3.2 * view.h) / Math.max(180, view.h - low - 70),
      )
    : Math.max(4.3, 6.2 / camera.aspect);
  resting.from.set(0, 1.05 + distance * 0.03, distance);
  resting.look.set(0, portrait ? 1.15 : 1.28, 0);
  camera.position.copy(resting.from);
  camera.lookAt(resting.look);
  const { calm, turn, side = 0 } = debut.frame(t, camera, resting),
    wide = $("brief").offsetWidth;
  $("menu").classList.toggle("debut", debut.on);
  if (stagefx?.shaken && !still.matches)
    camera.position.y += Math.sin(t * 0.093) * stagefx.shaken ** 2 * 0.07;
  camera.setViewOffset(
    view.w,
    view.h,
    // Nhân vật đứng giữa khoảng trống, giữa cột nghề và bảng thông tin
    portrait ? 0 : ((wide - 150) / 2) * calm,
    portrait ? (low - 40) / 2 : 0,
    view.w,
    view.h,
  );
  if (g) {
    const spent = (performance.now() - striking) / 50;
    g.rotation.y = side + (yaw + 0.065 * Math.sin(t * 0.001) - side) * turn;
    g.animate?.(t, false, spent < 15 ? 15 - spent : 0);
  }
  stagefx?.update(dt, camera);
  r.render(hall, camera);
  camera.clearViewOffset();
}

// Chụp nhân vật đang chọn vào ô trang bị
let pictured = "";
// Đồ, kiểu tóc và hạng quyết định hình trong túi; khác đi thì vẽ lại
const pictureOf = (look, p) =>
  [look.join(), p?.head || 0, p?.trial?.[0] || 1].join("/");
const still = matchMedia("(prefers-reduced-motion: reduce)");
// Vuốt trên ô nhân vật để xoay ngang và nhìn từ cao xuống thấp
const pose = { turn: 0, lift: 0, from: null };
$("figure").onpointerdown = (e) => {
  pose.from = view.at(e);
  $("figure").setPointerCapture(e.pointerId);
};
$("figure").onpointermove = (e) => {
  if (!pose.from) return;
  const at = view.at(e);
  pose.turn += (at[0] - pose.from[0]) * 0.014;
  pose.lift = Math.max(
    -0.35,
    Math.min(1, pose.lift + (at[1] - pose.from[1]) * 0.007),
  );
  pose.from = at;
  portrait();
};
$("figure").onlostpointercapture = () => (pose.from = null);
whenArmed(() => (pictured = ""));
function portrait(
  look = state?.ps.find((a) => a.id === id)?.look || Array(10).fill(0),
  style = self()?.head,
  tier = self()?.trial?.[0],
) {
  pictured = pictureOf(look, self());
  const pen = $("figure").getContext("2d"),
    { width, height } = $("figure"),
    canvas = r.domElement;
  const mine = state?.ps.find((a) => a.id === id);
  if (mine) role = mine.role;
  if (!preview[role]) return;
  preview.forEach((g, i) => g && (g.visible = i === role));
  preview[role].rotation.y = 0.3 + pose.turn;
  preview[role].wear?.(look);
  preview[role].crown?.(style, tier);
  shrine.visible = true;
  square.visible = stage.visible = false;
  camera.clearViewOffset();
  camera.position.set(
    0,
    1.45 + Math.sin(pose.lift) * 4.6,
    5.9 * Math.cos(pose.lift),
  );
  camera.lookAt(0, 1.16, 0);
  r.render(hall, camera);
  const h = canvas.height * 0.5,
    w = Math.min(canvas.width, (h * width) / height),
    tall = (w * height) / width;
  pen.clearRect(0, 0, width, height);
  pen.drawImage(
    canvas,
    (canvas.width - w) / 2,
    (canvas.height - tall) / 2,
    w,
    tall,
    0,
    0,
    width,
    height,
  );
  // Khuôn mặt cho bảng nhân vật ở góc trái, chỉ chụp khi đang nhìn thẳng
  if (pose.turn || pose.lift) return;
  const face = $("face").getContext("2d");
  face.clearRect(0, 0, 96, 96);
  // Lấy khung quanh đầu theo khớp thật nên mẫu cao thấp khác nhau vẫn đúng chỗ
  const skull =
    preview[role].getObjectByName("head") ||
    preview[role].getObjectByName("Head");
  const at = skull
    ? skull.getWorldPosition(new T.Vector3())
    : new T.Vector3(0, 1.7, 0);
  at.y += 0.12;
  at.project(camera);
  const fx0 = width / 2 + ((at.x * canvas.width) / 2 / w) * width - 56,
    fy0 = Math.max(
      0,
      height / 2 - ((at.y * canvas.height) / 2 / tall) * height - 56,
    );
  face.drawImage($("figure"), fx0, fy0, 112, 112, 0, 0, 96, 96);
}

// Chuyển dần màu trời, sương và nắng khi sang vùng khác
const air = { sky: new T.Color(0x71818b), fog: new T.Color(0x88969f) },
  home = { sky: air.sky.clone(), fog: air.fog.clone() },
  sunTint = new T.Color(),
  shade = new T.Color();
let away = 0;
function blend(mood, dt) {
  const k = 1 - Math.exp(-dt / 420);
  scene.background.lerp(mood ? shade.set(mood.sky) : home.sky, k);
  scene.fog.color.lerp(mood ? shade.set(mood.fog) : home.fog, k);
  if (mood) sunTint.set(mood.sun);
  away += ((mood ? 1 : 0) - away) * k;
  sun.color.lerp(sunTint, away);
  if (mood) sun.intensity += (mood.power - sun.intensity) * away;
}
let previousFrame = 0,
  eyeline = 0;
const goalPosition = new T.Vector3(),
  gaze = createEye({
    camera,
    scene,
    canvas: r.domElement,
    view,
    heightAt,
    playing: () => joined,
  });
function draw(t) {
  shimmer(t);
  const dt = Math.min(100, t - previousFrame);
  previousFrame = drawnAt = t;
  const me = state?.ps.find((a) => a.id === id);
  if (me) {
    meter(t);
    for (const p of state.ps) {
      if (!heroes.has(p.id)) {
        // Mẫu của người chơi khác tới nơi mới hiện họ lên
        if (!ready.has(p.role)) {
          call(p.role);
          continue;
        }
        const h = model(p.role);
        batchParts(h);
        h.position.set(p.x, heightAt(p.x, p.z), p.z);
        heroes.set(p.id, h);
        h.role = p.role;
        h.ring = mesh(
          h,
          new T.RingGeometry(0.95, 1, 48),
          p.id === id ? gold : 0xffffff,
          0,
          0.12,
          0,
        );
        h.ring.rotation.x = -Math.PI / 2;
      }
      const g = heroes.get(p.id);
      g.visible = p.id === id || gaze.sees(me, p.x, p.z);
      g.ring.visible = !p.dead;
      g.wear?.(p.look);
      g.crown?.(p.head, p.trial?.[0]);
      g.tired = p.tired;
      g.swift = p.swift || 1;
      g.veiled =
        !p.dead &&
        p.aura.some((n) => rules.skills[p.role].active[n].gives.hide);
      // Đốm sáng bay lên trong lúc ngồi nghỉ
      if (p.sit && t > (g.breath || 0)) {
        g.breath = t + 650;
        fx.mend(g.position);
      }
      // Dấu hiệu của từng phép bổ trợ đang có hiệu lực
      g.dress ||= fx.dress(g);
      g.dress(p.dead ? [] : p.glow, t, dt, lite && p.id !== id);
      if (p.lamp && !g.guide) {
        g.guide = beacon.clone();
        g.guide.traverse((o) => (o.userData.shared = true));
        g.guide.scale.setScalar(0.56);
        g.add(g.guide);
      }
      if (g.guide) {
        g.guide.visible = p.lamp && !p.dead;
        g.guide.position.set(0.85, 1.4 + 0.09 * Math.sin(t * 3), 0);
      }
      if (!g.visible) {
        g.position.set(p.x, heightAt(p.x, p.z), p.z);
        continue;
      }
      g.animate?.(
        t,
        Boolean(
          (p.id === id && inputMask) ||
          Math.hypot(g.position.x - p.x, g.position.z - p.z) > 0.06,
        ),
        p.cd,
        p.dead,
        p.sit,
      );
      goalPosition.set(p.x, heightAt(p.x, p.z, g.position.y), p.z);
      if (g.position.distanceToSquared(goalPosition) > 25) {
        g.position.copy(goalPosition);
        g.drift?.set(0, 0, 0);
        g.led = false;
      } else if (p.id === id && predict(g.position, p, dt)) g.led = true;
      else follow(g, "p" + p.id, p.x, p.z, dt);
      if (p.dead) continue;
      {
        const steering = p.id === id && inputMask;
        const [dx, dz] = steering
          ? heading(inputMask)
          : [p.x - g.position.x, p.z - g.position.z];
        const prey = state.mobs[g.prey];
        const target =
          p.cd &&
          (prey?.hp > 0 && Math.hypot(prey.x - p.x, prey.z - p.z) < 11
            ? prey
            : null ||
              state.mobs
                .filter((a) => a.hp > 0 && (!a.b || state.kills >= 3))
                .sort(
                  (a, b) =>
                    Math.hypot(a.x - p.x, a.z - p.z) -
                    Math.hypot(b.x - p.x, b.z - p.z),
                )[0]);
        if (p.cd && target)
          g.rotation.y = Math.atan2(target.x - p.x, target.z - p.z);
        else if (Math.hypot(dx, dz) > 0.035) g.rotation.y = Math.atan2(dx, dz);
      }
      g.ring.scale.setScalar(0.62);
    }
    let mood = null;
    for (const entry of lands) {
      const { island, base } = entry,
        gap = apart(island, me);
      base.visible = gap < (20 + camera.aspect * 21) * gaze.reach;
      if (gap < 48 * gaze.reach) {
        entry.gone = false;
        prepareLand(entry);
      } else if (gap > 110) leaveLand(entry);
      if (base.visible) entry.group?.animate(t, me, dt);
      if (!gap && entry.place >= 0) mood = island.mood;
    }
    blend(mood, dt);
    drawPets(t, dt);
    drawMini(t, me);
    beacon.visible =
      me.chapter === 1 &&
      Math.hypot(me.x - world.lantern.x, me.z - world.lantern.z) < 40;
    if (beacon.visible)
      beacon.position.set(
        world.lantern.x,
        heightAt(world.lantern.x, world.lantern.z) +
          1.2 +
          0.18 * Math.sin(t * 3),
        world.lantern.z,
      );
    const focus = heroes.get(id).position;
    // Lên xuống bậc thang thì máy quay đuổi theo từ từ
    eyeline += (focus.y - eyeline) * (1 - Math.exp(-dt / 160));
    if (Math.abs(focus.y - eyeline) > 6) eyeline = focus.y;
    hero.value.set(focus.x, focus.y + 1, focus.z);
    doors.animate(t, me);
    const far = still.matches ? 0 : fx.shaken ** 2 * 0.22;
    gaze.place(focus, eyeline, dt, [
      Math.sin(t * 0.071) * far,
      Math.sin(t * 0.093) * far,
    ]);
    steer();
    gaze.settle();
  } else {
    return showHero(t);
  }
  state.mobs.forEach((a, i) => {
    let g = enemies[i];
    const near = gaze.sees(me, a.x, a.z, a.epic ? 12 : 4);
    if (g) {
      if (near) {
        g.nearAt = t;
        if (g.stored) {
          g.stored = false;
          scene.add(g);
        }
      } else if (g.stored) return;
      else if (t - (g.nearAt ||= t) > AWAY) return forget(i);
      ail(g, a, t);
    }
    // Quái chỉ dựng khi người chơi tới gần; mẫu tải trước từ lúc vào tầm máy chủ gửi
    if (!g) {
      if (a.hp > 0) callHerd(a.kind);
      if (!near || a.hp <= 0) return;
      if (a.kind === "wolf") {
        g = model(null);
        batchParts(g);
        const mark = levelMark(a.lv);
        mark.position.y = 2.1;
        g.add(mark);
      } else {
        g = foe(a, titleOf(a) + " · Lv " + a.lv);
        scene.add(g);
      }
      enemies[i] = g;
      g.position.set(a.x, heightAt(a.x, a.z), a.z);
    }
    g.health?.quaternion.copy(camera.quaternion);
    // Xác nằm lại khoảng ba giây rồi chìm xuống đất
    const dead = a.hp <= 0 && a.sleep > 0;
    if (!dead) g.fellAt = 0;
    else g.fellAt ||= g.visible ? t : -1;
    const lying = dead && g.fellAt > 0 ? (t - g.fellAt) / 1000 : Infinity;
    if (g.foe) {
      g.visible = near && (a.hp > 0 || lying < (g.linger || 3.3));
      if (!g.visible) {
        g.position.set(a.x, heightAt(a.x, a.z), a.z);
        return;
      }
      if (dead) return g.fall(lying);
      goalPosition.set(a.x, 0, a.z);
      const dx = a.x - g.position.x,
        dz = a.z - g.position.z,
        moving = Math.hypot(dx, dz) > 0.02;
      const to = facedBy(a, me);
      if (Math.hypot(to.x - a.x, to.z - a.z) < 8)
        g.face(Math.atan2(to.x - a.x, to.z - a.z));
      else if (moving) g.face(Math.atan2(dx, dz));
      stand("m" + i, g.position, a.x, a.z);
      // Đông cứng thì giữ nguyên giờ của động tác
      g.late = (g.late || 0) + (a.ail & 1 ? dt : 0);
      g.update(t - g.late, a, a.max, moving, i);
      return;
    }
    g.visible = (a.hp > 0 || (g.userData.asset && lying < 3.3)) && near;
    if (!g.visible) return;
    goalPosition.set(
      a.x,
      g.userData.asset
        ? dead
          ? -Math.max(0, lying - 2.3) * 0.7
          : 0
        : 0.08 + Math.sin(t * 0.004 + i) * 0.07,
      a.z,
    );
    const sunk = goalPosition.y;
    stand("m" + i, g.position, a.x, a.z).y += sunk;
    goalPosition.y = g.position.y;
    if (g.userData.asset) {
      const moving = g.position.distanceToSquared(goalPosition) > 0.0002;
      g.late = (g.late || 0) + (a.ail & 1 ? dt : 0);
      g.animate(t - g.late, moving, a.cd || 0, a.hp <= 0);
      g.bar.scale.x = Math.max(0, a.hp / a.max);
      g.bar.position.x = (g.bar.scale.x - 1) * 0.565;
      if (a.hp > 0) {
        const to = facedBy(a, me);
        g.demon.rotation.y = Math.atan2(to.x - a.x, to.z - a.z);
      }
      return;
    }
    g.demon.rotation.y = Math.atan2(me.x - a.x, me.z - a.z);
    g.bar.scale.y = a.hp / a.max;
  });
  // Vòng đỏ dưới chân mục tiêu đang khóa
  const prey = me.lock >= 0 && state.mobs[me.lock],
    body = enemies[me.lock];
  aimRing.visible = !!(prey && prey.hp > 0 && body?.visible);
  if (aimRing.visible) {
    aimRing.position.set(
      body.position.x,
      body.position.y + 0.14,
      body.position.z,
    );
    aimRing.scale.setScalar(
      (prey.epic ? 5.6 : prey.boss || prey.b ? 2.4 : 1) *
        (1 + 0.06 * Math.sin(t * 0.008)),
    );
    aimRing.rotation.y = t * 0.002;
  }
  for (const g of ground.values()) {
    const age = (t - g.born) / 1000;
    g.rotation.y = eye.turn;
    g.position.y =
      g.floor +
      0.1 +
      (age < 0.5 ? Math.sin(age * 2 * Math.PI) * 0.7 : 0) +
      0.05 * Math.sin(t * 0.003);
    g.children[0].rotation.y = t * 0.0015;
  }
  fx.update(dt, camera);
  r.render(scene, camera);
}
document.addEventListener("visibilitychange", () => {
  measureStart = frames = 0;
  r.setAnimationLoop(document.hidden ? null : draw);
});
r.setAnimationLoop(draw);
