import { whenArmed } from "./arms.js";
import { loadClassic, summon, standIn, classic, sanctuary } from "./classic.js";
import { shimmer } from "./gear.js";
import { loadHarbor } from "./harbor.js";
import { createEffects } from "./effects.js";
import { createPets } from "./pets.js";
import { createPack, emblem, glint, icon, tints } from "./pack.js";
import {
  bossName,
  buildPortal,
  foe,
  hero,
  levelMark,
  loadBestiary,
  loadLand,
  moods,
  seeThrough,
} from "./lands.js";
import * as T from "./three.module.js";
import { createSound } from "./sound.js";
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
const districts = [],
  floating = [];
function buildWorld(config) {
  world = config;
  for (const island of world.islands) {
    foundation(island);
    if (island.harbor) {
      continue;
    }
    if (world.lands[island.land].flag) continue;
    if (!island.x) continue;
    // Lầu đèn lồng và vòng tinh tú, đặt ở đầu bắc của đảo
    const terrain = new T.Group(),
      g = new T.Group(),
      east = island.x > 0,
      west = !east;
    terrain.position.set(island.x, 0, 0);
    g.position.z = -12;
    terrain.add(g);
    scene.add(terrain);
    districts.push(terrain);
    const metal = east ? 0x8999ed : 0xba3538;
    // Stepped sanctuary with a hanging crystal or a three-tiered tiled roof.
    for (let i = 0; i < 3; i++)
      cyl(
        g,
        0x374663,
        0,
        0.11 + i * 0.19,
        -9,
        2.8 - i * 0.3,
        2.95 - i * 0.3,
        0.22,
        12,
      );
    for (const x of [-1.7, 1.7])
      for (const z of [-10, -8]) {
        cyl(g, metal, x, 2.05, z, 0.19, 0.26, 3.1);
        for (const y of [0.65, 3.36]) cyl(g, gold, x, y, z, 0.31, 0.31, 0.14);
      }
    if (west) {
      mesh(g, new T.BoxGeometry(5, 0.15, 0.15), 0xad3634, 0, 3.2, -6.61);
      for (let i = 0; i < 3; i++) {
        const y = 3.5 + i * 0.86,
          w = 3.62 - i * 0.92;
        cyl(g, 0x175967, 0, y, -9, w * 0.42, w, 0.78, 4).rotation.y = 0.785;
        cyl(g, gold, 0, y - 0.39, -9, w, w, 0.075, 4).rotation.y = 0.785;
        cyl(
          g,
          0xb7373f,
          0,
          y + 0.51,
          -9,
          w * 0.47,
          w * 0.47,
          0.39,
          4,
        ).rotation.y = 0.785;
      }
      gem(g, gold, 0, 6.19, -9, 0.38).scale.y = 1.85;
      for (let i = -2; i <= 2; i++) {
        const lamp = mesh(
          g,
          new T.SphereGeometry(0.24, 10, 8),
          0xff5636,
          i * 0.95,
          2.81,
          -6.61,
        );
        lamp.scale.y = 1.4;
        lamp.material.emissive.set(0xbb3219);
        cyl(g, gold, i * 0.95, 2.42, -6.61, 0.041, 0.04, 0.32);
      }
    } else {
      for (const radius of [1.6, 1.88])
        mesh(g, new T.TorusGeometry(radius, 0.052, 6, 48), gold, 0, 2.65, -9);
      const core = gem(g, 0x87f8ff, 0, 2.65, -9, 0.92);
      core.scale.y = 1.6;
      core.material.emissive.set(0x138acb);
      floating.push(core);
      for (let i = 0; i < 16; i++) {
        const a = i * 0.39;
        if (Math.sin(a) > 0.5) continue;
        const shard = gem(
          g,
          i % 2 ? 0x39bed9 : 0x9695ff,
          Math.cos(a) * 10.7,
          0.85,
          Math.sin(a) * 10.7,
          0.72,
        );
        shard.scale.y = 2 + (i % 4);
        shard.rotation.z = Math.cos(a) * 0.39;
      }
    }
    g.traverse((o) => {
      if (o.isMesh) seeThrough(o.material);
    });
  }
  // Wooden spans, brass rails and lanterns, batched by material.
  const blocks = [],
    dummy = new T.Object3D();
  function plank(x, y, z, w, h, d, color) {
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    blocks.push([dummy.matrix.clone(), new T.Color(color)]);
  }
  const z = world.bridgeZ;
  for (const side of [-1, 1])
    for (const [start, count] of [
      [25.75, 24],
      [89.75, 24],
    ]) {
      const length = count * 0.5;
      for (let i = 0; i < count; i++)
        plank(
          side * (start + i * 0.5),
          0.007,
          z,
          0.477,
          0.085,
          4.88,
          i % 3 === 0 ? 0xa76546 : 0x865038,
        );
      for (const edge of [-1, 1]) {
        const rail = z + edge * 2.39;
        for (const y of [0.34, 0.82])
          plank(
            side * (start + length / 2 - 0.25),
            y,
            rail,
            length,
            0.104,
            0.104,
            y > 0.5 ? 0xd99654 : 0x572e30,
          );
        for (let j = 0; j <= 4; j++) {
          const x = side * (start - 0.1 + (j * (length - 0.3)) / 4);
          plank(x, 0.41, rail, 0.23, 1.26, 0.23, 0x492a32);
          plank(x, 1.07, rail, 0.32, 0.13, 0.32, gold);
          if (j % 2 === 0) {
            plank(x, 1.38, rail, 0.34, 0.54, 0.34, 0xffcb64);
            plank(x, 1.69, rail, 0.55, 0.12, 0.55, ink);
          }
        }
      }
    }
  // Cầu dọc xuống Bến Mực
  for (let i = 0; i < 26; i++)
    plank(
      0,
      0.007,
      25.75 + i * 0.5,
      4.88,
      0.085,
      0.477,
      i % 3 === 0 ? 0xa76546 : 0x865038,
    );
  for (const edge of [-1, 1]) {
    const rail = edge * 2.39;
    for (const y of [0.34, 0.82])
      plank(rail, y, 32, 0.104, 0.104, 10.2, y > 0.5 ? 0xd99654 : 0x572e30);
    for (let j = 0; j <= 4; j++) {
      const at = 26.9 + j * 2.55;
      plank(rail, 0.41, at, 0.23, 1.26, 0.23, 0x492a32);
      plank(rail, 1.07, at, 0.32, 0.13, 0.32, gold);
      if (j % 2 === 0) {
        plank(rail, 1.38, at, 0.34, 0.54, 0.34, 0xffcb64);
        plank(rail, 1.69, at, 0.55, 0.12, 0.55, ink);
      }
    }
  }
  buildHaven();
  buildSeal();
  const span = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshStandardMaterial(),
    blocks.length,
  );
  blocks.forEach(([m, c], i) => {
    span.setMatrixAt(i, m);
    span.setColorAt(i, c);
  });
  scene.add(span);
}
// Nền tạm và biển mây quanh vùng rộng, dùng cho tới khi cảnh chi tiết tải xong.
const lands = [],
  portals = [];
function foundation(island) {
  const mood = moods[island.land ?? 5],
    base = new T.Group(),
    size = island.r;
  base.position.set(island.x, 0, island.z);
  const slab = mesh(
    base,
    new T.CylinderGeometry(size + 1, size * 0.5, 11.9, 64),
    mood.fog,
    0,
    -6.05,
    0,
  );
  slab.visible = !island.harbor;
  // Hầm nằm dưới lòng đất nên quanh nó chỉ là bóng tối
  if (world.lands[island.land]?.vault) {
    slab.visible = false;
    scene.add(base);
    lands.push({ island, base, slab, group: null });
    return;
  }
  const count = Math.round(size * 0.9) + 6;
  const clouds = new T.InstancedMesh(
      new T.IcosahedronGeometry(5, 1),
      new T.MeshLambertMaterial({
        color: new T.Color(mood.fog).lerp(new T.Color(0xffffff), 0.35),
        flatShading: true,
      }),
      count,
    ),
    dummy = new T.Object3D();
  for (let i = 0; i < count; i++) {
    const a = (i * 2 * Math.PI) / count,
      d = size + 7 + (i % 3) * 5;
    dummy.position.set(Math.cos(a) * d, -7 - (i % 2) * 2, Math.sin(a) * d);
    dummy.scale.set(1.9, 0.45, 1.2);
    dummy.updateMatrix();
    clouds.setMatrixAt(i, dummy.matrix);
  }
  base.add(clouds);
  scene.add(base);
  lands.push({ island, base, slab, group: null });
}
let loading = Promise.resolve();
function prepareLand(entry) {
  if (entry.asked || entry.island.harbor) return loading;
  entry.asked = true;
  loading = loading.then(async () => {
    const group = await loadLand(entry.island, world, lite);
    try {
      await r.compileAsync(group, camera, scene);
    } catch (err) {
      console.warn("Không thể chuẩn bị trước " + entry.island.name, err);
    }
    entry.base.add(group);
    entry.slab.visible = false;
    entry.group = group;
  });
  return loading;
}
// Dải ấn đỏ chắn cầu cho tới khi chuông rung lần đầu.
let seal = null,
  harbor = null;
// Vòng an toàn quanh điểm xuất phát
function buildHaven() {
  const { x, z, r } = world.haven;
  for (const [inner, outer, opacity] of [
    [r - 0.09, r, 0.75],
    [0, r - 0.09, 0.09],
  ]) {
    const ring = new T.Mesh(
      new T.RingGeometry(inner, outer, 64),
      new T.MeshBasicMaterial({
        color: 0x8ff2d0,
        transparent: true,
        opacity,
        depthWrite: false,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.07, z);
    scene.add(ring);
  }
}
function buildSeal() {
  seal = new T.Group();
  seal.position.z = 27.6;
  scene.add(seal);
  for (const s of [-1, 1]) {
    cyl(seal, 0x6d2c21, s * 2.05, 1.3, 0, 0.14, 0.17, 2.6, 8);
    gem(seal, gold, s * 2.05, 2.75, 0, 0.21);
    for (let i = 0; i < 9; i++) {
      const link = mesh(
        seal,
        new T.TorusGeometry(0.13, 0.036, 5, 9),
        0x59606a,
        s * (1.86 - i * 0.2),
        2.1 - i * 0.12,
        0,
      );
      link.rotation.set(i % 2 ? Math.PI / 2 : 0, 0, s * 0.54);
    }
  }
  const paper = mesh(
    seal,
    new T.PlaneGeometry(0.72, 1.35),
    0xc93a2c,
    0,
    1,
    0.05,
  );
  paper.material.emissive.set(0x5a140c);
  mesh(seal, new T.RingGeometry(0.15, 0.21, 20), 0xffd98f, 0, 1.18, 0.06);
  gem(seal, 0xffd98f, 0, 0.72, 0.06, 0.08);
}
function openHarbor(announce) {
  seal.visible = false;
  if (!announce) return;
  toast(
    "Chuông đã rung! Thị trấn trung tâm hiện ra ở phía Nam, lối xuống Hầm Chuông Chìm mở dưới tháp chuông.",
  );
}
async function prepareHarbor() {
  const island = world.islands.find((i) => i.harbor);
  const group = await loadHarbor(island, world.folk);
  try {
    await r.compileAsync(group, camera, scene);
  } catch (err) {
    console.warn("Không thể chuẩn bị trước thị trấn", err);
  }
  scene.add(group);
  harbor = group;
  for (const p of world.portals) {
    const g = buildPortal(p);
    portals.push(g);
    scene.add(g);
  }
}
const gate = sanctuary(scene);
gate.position.z = -9.6;
gate.traverse((o) => {
  if (o.isMesh) seeThrough(o.material);
});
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
function adventurer(g, role) {
  const archer = role === 1 || role === 6,
    mage = role === 2 || role === 3;
  const navy = mage ? 0x211c31 : archer ? 0x152623 : 0x171f28,
    steel = mage ? 0x52456a : archer ? 0x415547 : 0x53606a,
    brass = 0xb58b52,
    ice = mage ? 0xcca7ff : archer ? 0xb6d8a5 : 0x93d9e3,
    red = mage ? 0x382754 : archer ? 0x264838 : 0x651729,
    skin = 0xe3a57f;
  function joint(parent, x, y, z) {
    const j = new T.Group();
    parent.add(j);
    j.position.set(x, y, z);
    return j;
  }
  function part(parent, geo, c, x, y, z) {
    const m = mesh(parent, geo, c, x, y, z);
    const metal = [navy, steel, brass].includes(c);
    Object.assign(m.material, {
      flatShading: false,
      metalness: metal ? 0.43 : 0,
      roughness: metal ? 0.31 : 0.65,
      side: T.DoubleSide,
    });
    if (c === ice) m.material.emissive.set(0x25444d);
    return m;
  }
  function oval(p, c, x, y, z, a, b, d) {
    const m = part(p, new T.SphereGeometry(1, 16, 12), c, x, y, z);
    m.scale.set(a, b, d);
    return m;
  }
  // Cross sections are [height, half width, depth, forward offset, side offset].
  function shape(p, c, rows, n = 16) {
    const v = [],
      idx = [];
    rows.forEach(([y, w, d, z = 0, x = 0], i) => {
      for (let j = 0; j < n; j++) {
        const t = (j * 2 * Math.PI) / n;
        v.push(x + Math.sin(t) * w, y, z + Math.cos(t) * d);
        if (i) {
          const a = (i - 1) * n + j,
            b = (i - 1) * n + ((j + 1) % n);
          idx.push(a, b, a + n, b, b + n, a + n);
        }
      }
    });
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return part(p, geo, c, 0, 0, 0);
  }
  function jewel(p, c, x, y, z, w, h) {
    const o = gem(p, c, x, y, z, 1);
    o.scale.set(w, h, w * 0.66);
    if (c === ice) o.material.emissive.set(0x28515e);
    return o;
  }
  const root = joint(g, 0, 0, 0),
    body = joint(root, 0, 1.03, 0),
    head = joint(body, 0, 0.83, 0.025),
    legs = [],
    arms = [];
  root.scale.set(0.91, 1.09, 0.95);
  head.scale.setScalar(0.76);
  head.position.y = 0.797;
  shape(body, navy, [
    [-0.33, 0.32, 0.21],
    [-0.04, 0.195, 0.134],
    [0.18, 0.214, 0.14],
    [0.43, 0.326, 0.193],
    [0.53, 0.293, 0.143],
    [0.585, 0.094, 0.09],
  ]);
  for (let i = 0; i < 3; i++) {
    const y = 0.09 + i * 0.085,
      w = 0.207 + i * 0.019;
    shape(body, steel, [
      [y, w, 0.145 + i * 0.009],
      [y + 0.08, w + 0.015, 0.157 + i * 0.009],
    ]);
    shape(body, brass, [
      [y, w + 0.004, 0.15 + i * 0.009],
      [y + 0.012, w + 0.004, 0.15 + i * 0.009],
    ]);
  }
  shape(body, brass, [
    [-0.045, 0.214, 0.156],
    [0.042, 0.21, 0.155],
  ]);
  shape(body, red, [
    [-0.032, 0.218, 0.16],
    [0.03, 0.216, 0.16],
  ]);
  shape(
    body,
    navy,
    [
      [-0.55, 0, 0, 0.218],
      [-0.25, 0.125, 0.028, 0.196],
      [0, 0.09, 0.028, 0.15],
    ],
    6,
  );
  jewel(body, brass, 0, -0.224, 0.232, 0.038, 0.155);
  jewel(body, brass, 0, 0, 0.17, 0.078, 0.084);
  jewel(body, ice, 0, 0, 0.203, 0.04, 0.05);
  shape(body, skin, [
    [0.53, 0.09, 0.09],
    [0.76, 0.083, 0.09],
  ]);
  shape(body, red, [
    [0.485, 0.234, 0.18],
    [0.56, 0.18, 0.158],
    [0.633, 0.124, 0.117],
  ]);
  shape(
    head,
    skin,
    [
      [-0.205, 0.022, 0.045, 0.083],
      [-0.173, 0.092, 0.097, 0.043],
      [-0.082, 0.153, 0.149, 0.014],
      [0.07, 0.164, 0.155],
      [0.16, 0.113, 0.118],
      [0.18, 0, 0],
    ],
    24,
  );
  oval(head, 0xb67760, 0, -0.132, 0.152, 0.038, 0.004, 0.005);
  shape(
    head,
    skin,
    [
      [-0.1, 0.022, 0.009, 0.16],
      [-0.074, 0.018, 0.016, 0.169],
      [0.006, 0.012, 0.006, 0.153],
    ],
    8,
  );
  oval(
    head,
    archer ? 0x332b25 : 0x747682,
    0,
    0.085,
    -0.041,
    0.19,
    0.196,
    0.185,
  );
  for (let s of [-1, 1]) {
    oval(head, skin, s * 0.155, -0.044, 0.008, 0.034, 0.058, 0.026);
    const eye = joint(head, s * 0.071, -0.032, 0.151);
    eye.rotation.y = s * 0.41;
    eye.rotation.z = s * 0.19;
    eye.scale.set(0.88, 0.71, 1);
    oval(eye, 0x351e2b, 0, 0.006, 0, 0.049, 0.022, 0.008);
    oval(eye, 0xfff5de, 0, 0, 0.003, 0.046, 0.016, 0.008);
    oval(eye, 0x12667c, 0, 0, 0.01, 0.016, 0.017, 0.005);
    oval(eye, ink, 0, 0, 0.014, 0.007, 0.012, 0.003);
    oval(eye, 0xffffff, 0.005, 0.007, 0.018, 0.004, 0.004, 0.002);
    oval(eye, 0x394260, 0, 0.044, 0, 0.053, 0.009, 0.008).rotation.z = s * 0.16;
    for (let i = 0; i < 8; i++) {
      const a = i * 0.41,
        dx = s * Math.sin(a),
        dz = Math.cos(a);
      shape(
        head,
        (archer
          ? [0x372b26, 0x503931, 0x291e1c]
          : mage
            ? [0xa9a5b5, 0x93899e, 0xcac2d3]
            : [0xa7a8ac, 0x737b85, 0xd5d0c7])[i % 3],
        [
          [
            -0.04 - i * 0.031 + (i % 2) * 0.06,
            0.001,
            0.001,
            dz * 0.19,
            s * 0.055 + dx * 0.15,
          ],
          [0.096, 0.063, 0.052, dz * 0.157, dx * 0.155],
          [0.215, 0.067, 0.068, dz * 0.076 - 0.027, dx * 0.096 - s * 0.034],
          [0.277, 0.009, 0.008, -0.056, -0.028 * s],
        ],
        9,
      );
    }
    jewel(head, brass, s * 0.177, -0.137, 0.04, 0.018, 0.061);
    const leg = joint(root, s * 0.127, 0.926, s * 0.042);
    legs.push(leg);
    leg.rotation.z = s * 0.105;
    shape(leg, navy, [
      [-0.8, 0.083, 0.093],
      [-0.55, 0.08, 0.082],
      [-0.39, 0.095, 0.097],
      [-0.15, 0.124, 0.129],
      [0.05, 0.11, 0.107],
    ]);
    oval(leg, ink, 0, -0.769, 0.042, 0.1, 0.083, 0.174);
    shape(leg, steel, [
      [-0.74, 0.091, 0.109],
      [-0.56, 0.105, 0.119],
      [-0.433, 0.107, 0.096],
    ]);
    for (const y of [-0.72, -0.48])
      shape(leg, brass, [
        [y, 0.11, 0.121],
        [y + 0.02, 0.11, 0.123],
      ]);
    jewel(leg, brass, 0, -0.411, 0.085, 0.101, 0.163);
    jewel(leg, navy, 0, -0.407, 0.104, 0.087, 0.131);
    const arm = joint(body, s * 0.313, 0.478, 0);
    arms.push(arm);
    arm.rotation.z = s * 0.185;
    shape(arm, navy, [
      [-0.62, 0.062, 0.068],
      [-0.38, 0.087, 0.086],
      [-0.29, 0.071, 0.07],
      [0, 0.103, 0.108],
    ]);
    shape(arm, steel, [
      [-0.55, 0.079, 0.08],
      [-0.349, 0.104, 0.103],
    ]);
    for (const y of [-0.56, -0.37])
      shape(arm, brass, [
        [y, 0.095, 0.101],
        [y + 0.023, 0.105, 0.109],
      ]);
    oval(arm, navy, 0, -0.621, 0, 0.08, 0.095, 0.082);
    for (let j = 0; j < 3; j++) {
      const y = -0.162 + j * 0.075,
        w = 0.123 + j * 0.021;
      shape(arm, j === 2 ? steel : navy, [
        [y, w, w],
        [y + 0.09, w * 0.86, w * 0.86],
        [y + 0.146, 0, 0],
      ]);
      shape(arm, brass, [
        [y, w + 0.006, w + 0.006],
        [y + 0.018, w + 0.004, w + 0.004],
      ]);
    }
    jewel(arm, brass, s * 0.101, 0.092, 0, 0.057, 0.17).rotation.z = -s * 0.58;
    jewel(arm, ice, 0, -0.025, 0.166, 0.033, 0.058);
    const wing = joint(body, 0, 0.312, 0.193);
    wing.rotation.z = s * 0.55;
    jewel(wing, brass, s * 0.17, 0, 0, 0.183, 0.055);
    jewel(wing, steel, s * 0.178, 0.01, 0.024, 0.14, 0.032);
  }
  jewel(body, brass, 0, 0.353, 0.219, 0.088, 0.128);
  jewel(body, ice, 0, 0.353, 0.26, 0.049, 0.082);
  const cloth = part(body, new T.PlaneGeometry(1, 1, 16, 12), red, 0, 0, 0);
  cloth.frustumCulled = false;
  const pos = cloth.geometry.attributes.position;
  const sword = joint(arms[1], 0, -0.615, 0.042);
  if (!archer && !mage) {
    sword.scale.set(0.65, 0.95, 0.8);
    shape(sword, brass, [
      [-0.25, 0, 0],
      [-0.19, 0.046, 0.046],
      [0.21, 0.035, 0.035],
    ]);
    shape(sword, ink, [
      [-0.153, 0.039, 0.039],
      [0.151, 0.039, 0.039],
    ]);
    shape(
      sword,
      0xd7faff,
      [
        [0.174, 0.098, 0.038],
        [0.38, 0.128, 0.039],
        [1.29, 0.068, 0.022],
        [1.59, 0, 0],
      ],
      4,
    );
    shape(
      sword,
      steel,
      [
        [0.18, 0.072, 0.046],
        [0.38, 0.099, 0.044],
        [1.29, 0.049, 0.025],
        [1.517, 0, 0],
      ],
      4,
    );

    for (const s of [-1, 1]) {
      jewel(sword, ice, 0, 0.833, 0.035 * s, 0.038, 0.605);
      jewel(sword, brass, s * 0.147, 0.242, 0, 0.188, 0.047).rotation.z =
        s * 0.44;
    }
    jewel(sword, brass, 0, 0.234, 0, 0.105, 0.217);
    jewel(sword, ice, 0, 0.239, 0.064, 0.061, 0.115);
  } else if (archer) {
    const limb = new T.CatmullRomCurve3(
      [
        [-0.08, -0.81, 0],
        [0.11, -0.66, 0],
        [0.26, -0.39, 0],
        [0.025, 0, 0],
        [0.26, 0.39, 0],
        [0.11, 0.66, 0],
        [-0.08, 0.81, 0],
      ].map((v) => new T.Vector3(...v)),
    );
    part(sword, new T.TubeGeometry(limb, 28, 0.03, 6, false), brass, 0, 0, 0);
    cyl(sword, 0xe5d8bd, -0.08, 0, 0, 0.005, 0.005, 1.62);
    for (const s of [-1, 1])
      jewel(sword, steel, 0.23, s * 0.41, 0, 0.064, 0.152);
    const quiver = joint(body, -0.21, 0.27, -0.205);
    quiver.rotation.z = 0.52;
    cyl(quiver, 0x472e24, 0, 0, 0, 0.119, 0.078, 0.75);
    for (let i = -2; i <= 2; i++) {
      cyl(quiver, brass, 0.037 * i, 0.428, 0, 0.01, 0.012, 0.43);
      jewel(
        quiver,
        0xaba395,
        0.037 * i,
        0.615 + Math.cos(i) * 0.04,
        0,
        0.022,
        0.105,
      );
    }
  } else {
    cyl(sword, brass, 0, 0.13, 0, 0.027, 0.037, 1.96);
    for (const s of [-1, 1])
      jewel(sword, brass, 0.12 * s, 1.16, 0, 0.042, 0.31).rotation.z =
        -s * 0.28;
    part(sword, new T.TorusGeometry(0.147, 0.018, 6, 20), brass, 0, 1.19, 0);
    jewel(sword, ice, 0, 1.22, 0, 0.061, 0.206);
    shape(body, red, [
      [-0.91, 0.319, 0.254],
      [-0.58, 0.3, 0.2],
      [-0.24, 0.27, 0.199],
    ]);
  }
  if (archer || mage) {
    shape(head, navy, [
      [-0.233, 0.216, 0.195, -0.059],
      [0.015, 0.215, 0.208, -0.07],
      [0.242, 0.18, 0.16, -0.038],
      [0.341, 0.046, 0.078, -0.116],
    ]);
  } else {
    shape(head, navy, [
      [-0.232, 0.082, 0.099, 0.045],
      [-0.141, 0.159, 0.165, 0.016],
      [-0.092, 0.168, 0.178, 0.015],
      [-0.068, 0.098, 0.149, 0.036],
    ]);
    for (let i = -2; i <= 2; i++)
      jewel(
        head,
        brass,
        i * 0.028,
        -0.14,
        0.18 - Math.abs(i) * 0.007,
        0.006,
        0.043,
      );
  }
  const trail = part(
    root,
    new T.RingGeometry(0.88, 1.42, 36, 1, 0, 2.4),
    ice,
    0,
    1,
    0,
  );
  trail.rotation.x = -1.3;
  trail.material.transparent = true;
  trail.material.depthWrite = false;
  g.animate = (time, moving, cd, dead = false) => {
    root.rotation.x = dead ? -1.5 : 0;
    root.position.y = dead ? 0.2 : 0;
    const t = time * 0.001,
      stride = moving ? Math.sin(t * 13) * 0.61 : 0,
      attack = Math.sin((cd * Math.PI) / 8);
    body.position.y = 1.03 + 0.009 * Math.sin(t * 2.6);
    legs[0].rotation.x = stride;
    legs[1].rotation.x = -stride;
    arms[0].rotation.x = -stride * 0.65;
    arms[1].rotation.x = -0.27 + 0.14 * stride - 0.54 * attack;
    sword.rotation.z = -0.85 - 0.032 * Math.sin(t * 2) + attack * 1.74;
    sword.rotation.x = 0.25 + attack * 1.13;
    body.rotation.y = -0.14 + 0.09 * stride + attack * 0.94;
    head.rotation.y = 0.15 + 0.084 * Math.sin(t * 1.4);
    trail.visible = !archer && !mage && cd > 0;
    if (archer || mage) {
      sword.rotation.z = -0.21 - 0.047 * Math.sin(t * 2);
      sword.rotation.x = 0.15 + attack * 0.65;
    }
    trail.material.opacity = 0.46 * attack;
    trail.rotation.z = cd * 0.47;
    for (let i = 0; i < pos.count; i++) {
      const u = (i % 17) / 8 - 1,
        v = Math.floor(i / 17) / 12;
      pos.setXYZ(
        i,
        u * (0.24 + v * 0.34) - v * v * (0.28 + 0.16 * Math.sin(t * 2)),
        0.54 - v * (1.38 - 0.15 * u * u),
        -0.085 -
          v * (0.52 + (moving ? 0.43 : 0)) +
          0.056 * Math.cos(u * 14 + v * 2) +
          v * 0.085 * Math.sin(t * 3 - v * 5),
      );
    }
    pos.needsUpdate = true;
    cloth.geometry.computeVertexNormals();
  };
  return g;
}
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

function model(role, b = false, home = 0) {
  const custom =
    role !== null
      ? standIn(cast[role])
      : !b && Math.abs(home) < 12
        ? classic("lang-tro")
        : null;
  if (custom) {
    scene.add(custom);
    return custom;
  }
  const g = new T.Group();
  scene.add(g);

  const shadow = cyl(g, 0x0a0e14, 0, 0.069, 0, 0.48, 0.48, 0.01, 16);
  shadow.material.transparent = true;
  shadow.material.opacity = 0.46;
  if (role != null) return adventurer(g, role);
  {
    const tint = home > 20 ? 0x374463 : home < -20 ? 0x563648 : 0x472e2b;
    const armor = b ? 0x988058 : 0x34333a;
    const demon = new T.Group();
    g.add(demon);
    const torso = mesh(
      demon,
      new T.IcosahedronGeometry(0.46, 0),
      armor,
      0,
      0.77,
      0,
    );
    torso.scale.set(0.87, 1.31, 0.84);
    const skull = mesh(
      demon,
      new T.DodecahedronGeometry(0.275),
      0x242127,
      0,
      1.176,
      0.212,
    );
    skull.scale.y = 1.18;
    for (const s of [-1, 1]) {
      const arm = mesh(
        demon,
        new T.IcosahedronGeometry(0.28),
        tint,
        s * 0.45,
        0.75,
        0.047,
      );
      arm.scale.set(0.76, 1.68, 0.7);
      arm.rotation.z = s * 0.36;
      gem(demon, armor, s * 0.414, 1.035, 0, 0.25).scale.y = 1.3;
      gem(demon, 0x272831, s * 0.175, 0.339, 0, 0.172).scale.y = 1.97;
      cyl(
        demon,
        0xb39672,
        s * 0.278,
        1.426,
        0.112,
        0,
        0.107,
        0.605,
      ).rotation.z = -s * 0.48;
      for (const k of [-1, 1])
        gem(
          demon,
          0x90806a,
          s * 0.56 + k * 0.057,
          0.361,
          0.222,
          0.046,
        ).scale.y = 4.2;
      const eye = gem(demon, 0xff6c37, s * 0.091, 1.216, 0.444, 0.056);
      eye.scale.y = 0.4;
      eye.rotation.z = 0.26 * s;
    }
    const core = gem(demon, b ? 0xffcb75 : 0xff6732, 0, 0.835, 0.384, 0.077);
    core.scale.y = 1.95;
    core.material.emissive.set(0xe2430d);
    g.demon = demon;
    cyl(g, ink, 0, 1.92, 0, 0.024, 0.024, 1.12).rotation.z = 1.57;
    g.bar = cyl(g, 0xbc4631, 0, 1.92, 0.025, 0.027, 0.027, 1.12);
    g.bar.rotation.z = 1.57;
    if (b) g.scale.setScalar(1.85);
  }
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
  $("fetching").hidden = ready.has(i);
  if (!ready.has(i)) {
    call(i).then(() => role === i && !joined && select(i, look));
    return;
  }
  if (!preview[i]) {
    preview[i] = model(i);
    batchParts(preview[i]);
    hall.add(preview[i]);
  }
  preview[i].wear?.(look);
}
Array.from($("roles").children).forEach(
  (el, i) =>
    (el.onclick = () => {
      touched = true;
      select(i);
    }),
);
// ---------- Danh sách nhân vật của tài khoản ----------
let saved = [],
  slot = -1,
  erasing = -1;
// Mã tài khoản nằm trong trình duyệt này, không hiện ra và không gửi đi đâu ngoài máy chủ game
function accountKey() {
  const name = "lac-van-ky-tai-khoan";
  try {
    let key = localStorage.getItem(name);
    if (!key) {
      key = Array.from(crypto.getRandomValues(new Uint8Array(16)), (v) =>
        v.toString(16).padStart(2, "0"),
      ).join("");
      localStorage.setItem(name, key);
    }
    return key;
  } catch {
    return "";
  }
}
// Nghề tạm đóng: không tạo và không vào chơi, nhân vật cũ vẫn nằm trong danh sách
const shut = (i) => !!rules?.roles[i].closed;
// i = -1 là đang tạo nhân vật mới
function choose(i) {
  slot = i;
  erasing = -1;
  const making = i < 0;
  $("nick").hidden = $("roles").hidden = !making;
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
const allyCards = new Map();
function inspectPlayer(target) {
  resetInput();
  send({ inspect: target });
}
$("closeProfile").onclick = () => $("profile").close();
function showProfile(info) {
  const q = state?.ps.find((o) => o.id === info.id);
  if (!q || !joined) return;
  label("profileName", q.name);
  label(
    "profileInfo",
    rules.roles[q.role].name +
      " · Cấp " +
      q.lv +
      (q.trial ? " · Hạng " + roman[q.trial[0] - 1] : "") +
      " · HP " +
      q.hp +
      "/" +
      q.max +
      " · MP " +
      q.mp +
      "/" +
      q.maxmp,
  );
  label(
    "profileStats",
    "Công " +
      info.pa +
      " · Phép " +
      info.ma +
      " · Thủ " +
      info.def +
      " · Kháng phép " +
      info.mdef,
  );
  const grid = $("profileGear");
  grid.replaceChildren();
  for (const [slot, title] of Object.entries(rules.slots)) {
    const row = document.createElement("div"),
      value = document.createElement("strong");
    const item = info.gear[slot];
    if (item) {
      const [key, r, plus, mix] = item;
      value.textContent =
        rules.catalog[key].name +
        (plus ? " +" + plus : "") +
        " · " +
        rules.rarity[r].name +
        (mix ? " · " + rules.mixes[mix - 1].name : "");
      value.style.color = rules.rarity[r].color;
    } else value.textContent = "—";
    row.append(title, value);
    grid.append(row);
  }
  $("profile").showModal();
  $("profile").scrollTop = 0;
}
function drawAllies(f, p) {
  const panel = $("allies");
  if (!p.leader) {
    if (allyCards.size) {
      panel.replaceChildren();
      allyCards.clear();
      panel.hidden = true;
    }
    return;
  }
  const group = f.ps.filter((q) => q.id !== p.id && q.leader === p.leader);
  for (const [who, card] of allyCards)
    if (!group.some((q) => q.id === who)) {
      card.button.remove();
      allyCards.delete(who);
    }
  for (const q of group) {
    let card = allyCards.get(q.id);
    if (!card) {
      const button = document.createElement("button"),
        name = document.createElement("b");
      button.onclick = () => inspectPlayer(q.id);
      button.append(name);
      function bar(label, color) {
        const el = document.createElement("progress");
        el.setAttribute("aria-label", label);
        el.style.setProperty("--fill", color);
        button.append(el);
        return el;
      }
      card = {
        button,
        name,
        hp: bar("HP", "#ef6154"),
        mp: bar("MP", "#53afff"),
      };
      allyCards.set(q.id, card);
      panel.append(button);
    }
    const title = (q.dead ? "✝ " : q.leader === q.id ? "★ " : "") + q.name;
    if (card.name.textContent !== title) card.name.textContent = title;
    for (const [el, value, max] of [
      [card.hp, q.dead ? 0 : q.hp, q.max],
      [card.mp, q.mp, q.maxmp],
    ]) {
      if (el.max !== max) el.max = max;
      if (el.value !== value) el.value = value;
    }
  }
  if (panel.hidden) panel.hidden = false;
}
$("spacing").onchange = () =>
  send({ party: "settings", spacing: Number($("spacing").value) });
$("assist").onchange = () =>
  send({ party: "settings", assist: $("assist").checked });
let lastTeam = "",
  invitation = 0;
function updateTeam(f, p) {
  if (ws.account) return;
  drawAllies(f, p);
  if ($("teamButton").hidden) $("teamButton").hidden = false;
  if (invitation !== f.invited) {
    invitation = f.invited;
    $("teamButton").classList.toggle("pending", !!invitation);
    label("teamButton", invitation ? "Mời!" : "Đội");
    if (invitation) toast("Có lời mời tổ đội · Mở Đội để trả lời");
  }
  if (!$("team").open) return;
  const key = JSON.stringify([
    invitation,
    p.following,
    p.byLeader,
    p.assist,
    p.spacing,
    p.auto,
    f.ps.map((q) => [q.id, q.name, q.lv, q.leader]),
  ]);
  if (lastTeam === key) return;
  lastTeam = key;
  $("spacing").value = String(p.spacing || 2);
  $("assist").checked = p.assist ?? !!p.auto;
  const list = $("teamRows");
  list.replaceChildren();
  function row(text, ...actions) {
    const div = document.createElement("div"),
      name = document.createElement("strong");
    name.textContent = text;
    div.append(name);
    for (const [caption, party, target] of actions) {
      const b = document.createElement("button");
      b.textContent = caption;
      b.dataset.party = party;
      if (target) b.dataset.target = target;
      b.onclick = () => {
        label("teamNote", "");
        if (party === "inspect") return inspectPlayer(target);
        send({ party, target });
      };
      div.append(b);
    }
    list.append(div);
  }
  const person = (q) => q.name + " #" + q.id;
  const inviter = f.ps.find((q) => q.id === invitation);
  if (inviter)
    row(
      person(inviter) + " mời bạn vào đội",
      ["Đồng ý", "accept", invitation],
      ["Từ chối", "decline"],
    );
  const target = f.ps.find((q) => q.id === p.following);
  if (target)
    row("Đang theo " + (p.byLeader ? "đội trưởng · " : "") + person(target), [
      "Dừng theo",
      "stop",
    ]);
  if (p.leader) {
    const actions = [["Rời đội", "leave"]];
    if (p.leader !== p.id && !p.byLeader)
      actions.unshift(["Theo đội trưởng", "leader"]);
    row(p.leader === p.id ? "Bạn là đội trưởng" : "Đội của bạn", ...actions);
  }
  if (f.ps.length === 1) row("Chưa có người chơi khác trong phòng.");
  for (const q of f.ps) {
    if (q.id === p.id) continue;
    const ally = p.leader && q.leader === p.leader;
    const actions = [];
    if (ally || Math.hypot(q.x - p.x, q.z - p.z) <= 12)
      actions.push(["Xem", "inspect", q.id]);
    if (!q.leader && (!p.leader || p.leader === p.id))
      actions.push(["Mời", "invite", q.id]);
    if (p.following !== q.id || p.byLeader)
      actions.push(["Theo sau", "follow", q.id]);
    if (ally && p.leader === p.id) actions.push(["Giao quyền", "lead", q.id]);
    row(
      person(q) +
        " · Cấp " +
        q.lv +
        (ally
          ? q.id === p.leader
            ? " · Đội trưởng"
            : " · Đồng đội"
          : q.leader
            ? " · Đội khác"
            : ""),
      ...actions,
    );
  }
}
$("teamButton").onclick = () => {
  if (!self() || ws.account) return;
  resetInput();
  closeTalk();
  lastTeam = "";
  label("teamNote", "");
  $("team").showModal();
  updateTeam(state, self());
};
$("closeTeam").onclick = () => $("team").close();
const hud = [
  "stats",
  "gold",
  "help",
  "vitals",
  "arts",
  "tuneArts",
  "belt",
  "auto",
  "satchel",
  "rest",
];
// Về màn hình đầu mà không tải lại trang
function toMenu() {
  $("profile").close();
  $("allies").hidden = true;
  $("team").close();
  $("teamButton").hidden = true;
  resetInput();
  joined = false;
  state = null;
  closeTalk();
  $("bag").close();
  $("options").close();
  pack?.forget();
  toggleMap(false);
  for (const el of [
    ...hud,
    "perf",
    "task",
    "mini",
    "controls",
    "fallen",
    "talk",
    "toast",
  ])
    $(el).hidden = true;
  for (const k of [...heroes.keys()]) retire(k);
  drawDrops([]);
  $("numbers").hidden = true;
  lastChapter = undefined;
  journalKey = undefined;
  whereabouts = -1;
  yaw = -0.21;
  $("menu").hidden = false;
}
$("swap").onclick = () => {
  $("options").close();
  send({ leave: 1 });
};
const ws = new WebSocket(globalThis.gameSocket),
  send = (m) => {
    if (ws.readyState === 1) ws.send(JSON.stringify(m));
  };
let registering = false,
  canLink = false,
  legacyKey = "";
function authMode(register) {
  registering = register;
  label("authTitle", register ? "Tạo tài khoản" : "Đăng nhập");
  label("authSubmit", register ? "Đăng ký và vào game" : "Đăng nhập");
  label(
    "switchAuth",
    register ? "Đã có tài khoản? Đăng nhập" : "Chưa có tài khoản? Đăng ký",
  );
  label("authError", "");
  $("password").autocomplete = register ? "new-password" : "current-password";
  $("repeatLabel").hidden = $("repeatPassword").disabled = !register;
  $("repeatPassword").required = register;
  $("repeatPassword").value = "";
  $("legacyLabel").hidden = !register || !canLink;
}
function authBusy(value) {
  $("switchAuth").disabled = $("authSubmit").disabled = value;
}
$("auth").oncancel = (e) => e.preventDefault();
$("switchAuth").onclick = () => authMode(!registering);
const sessionKey = "lvk-login-v1",
  prefix = sessionKey + ":";
let username = "",
  resuming = "";
function accountStorage(fn) {
  try {
    return fn();
  } catch (error) {
    console.warn("Không dùng được bộ nhớ đăng nhập", error.name);
    $("remember").checked = false;
    $("remember").disabled = true;
    label(
      "authHelp",
      "Trình duyệt chặn ghi nhớ đăng nhập. Bạn vẫn có thể đăng nhập thủ công.",
    );
  }
}
function resume(name) {
  const token = accountStorage(() => localStorage.getItem(prefix + name));
  if (!token) return false;
  resuming = name;
  authBusy(true);
  send({ auth: "resume", username: name, token });
  return true;
}
function showLogin() {
  const list = $("savedLogins");
  list.replaceChildren();
  accountStorage(() => {
    for (const k of Object.keys(localStorage)) {
      if (!k.startsWith(prefix)) continue;
      const name = k.slice(prefix.length);
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = "Vào với " + name;
      b.onclick = () => {
        if (!resuming && !$("authSubmit").disabled && !resume(name))
          showLogin();
      };
      list.append(b);
    }
  });
  if (!$("auth").open) $("auth").showModal();
  if (legacyKey) send({ auth: "probe", legacy: legacyKey });
}
function forgetLocal(name) {
  accountStorage(() => {
    localStorage.removeItem(prefix + name);
    if (localStorage.getItem(sessionKey) === name)
      localStorage.removeItem(sessionKey);
    sessionStorage.setItem(sessionKey, "");
  });
}
$("changeUser").onclick = () => {
  accountStorage(() => sessionStorage.setItem(sessionKey, ""));
  location.reload();
};
$("signOut").onclick = () => send({ auth: "logout" });
$("credentials").onsubmit = (e) => {
  e.preventDefault();
  if ($("authSubmit").disabled) return;
  if (ws.readyState !== 1) return location.reload();
  const password = $("password").value;
  if (registering && $("repeatPassword").value !== password)
    return label("authError", "Hai mật khẩu chưa khớp.");
  if (new TextEncoder().encode(password).length > 128)
    return label("authError", "Mật khẩu quá dài, tối đa 128 byte.");
  authBusy(true);
  label("authError", "");
  send({
    auth: registering ? "register" : "login",
    username: $("username").value.trim(),
    password,
    remember: $("remember").checked,
    legacy:
      registering && canLink && $("legacy").checked ? legacyKey : undefined,
  });
};
function enablePlay() {
  $("go").disabled = false;
  $("go").textContent = "Đặt chân lên đảo　→";
}
ws.onclose = () => {
  if ($("auth").open) {
    authBusy(false);
    label("authError", "Mất kết nối. Tải lại trang để thử lại.");
    label("authSubmit", "Tải lại");
    $("authSubmit").onclick = () => location.reload();
  }
  resetInput();
  $("controls").hidden = true;
  $("help").classList.add("notice");
  $("help").hidden = false;
  $("help").textContent = "Mất kết nối · Tải lại trang để vào lại";
};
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
  send(slot < 0 ? { name: $("nick").value.trim(), role } : { play: slot });
  portrait(slot < 0 ? undefined : saved[slot].look);
  joined = true;
  joinedAt = performance.now();
  // Thị trấn chỉ dựng một lần dù vào ra nhiều lượt
  settled ||= loading = loading.then(prepareHarbor);
  prepareLand(lands[0]);
  prepareLand(lands[2]);
  ping();
  $("perf").hidden = false;
  $("task").hidden = false;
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
function harborFooting(x, z) {
  const { pier } = world,
    i = world.islands[3];
  return (
    (Math.abs(x) <= world.halfWidth && z >= 0 && z <= i.z) ||
    (Math.abs(x) <= pier.halfWidth && z >= i.z && z <= pier.end)
  );
}
function validFooting(x, z) {
  return (
    (world.islands.some(
      (i) => opened(i) && Math.hypot(x - i.x, z - i.z) < i.r,
    ) ||
      (Math.abs(x) <= 146 && Math.abs(z - world.bridgeZ) <= world.halfWidth) ||
      (state.open && harborFooting(x, z))) &&
    !world.blocks.some(
      ([bx, bz, radius]) => Math.hypot(x - bx, z - bz) < radius,
    )
  );
}
function predict(pos, p, dt) {
  const age = performance.now() - receivedAt;
  if (!inputMask || age > 155 || pos.distanceToSquared(goalPosition) > 2.25)
    return false;
  if (!motion) return false;
  // Đi bộ bằng nửa tốc độ chạy
  const k = (p.tired ? 0.5 : 1) * (p.swift || 1),
    trip = (roundTrip || 0) * k;
  const x = motion.advance(pos.x, p.x, 0, inputMask, dt * k, age * k, trip),
    z = motion.advance(pos.z, p.z, 1, inputMask, dt * k, age * k, trip);
  if (!validFooting(x, z)) return false;
  pos.set(x, 0, z);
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

let movement = 0;
function dir() {
  const keyboard = ["KeyA", "KeyD", "KeyW", "KeyS"].reduce(
    (d, k, i) => d + (keys.has(k) << i),
    0,
  );
  inputMask = movement || keyboard;
  if (joined) send({ dir: inputMask });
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
const artKeys = ["Space", "KeyQ", "KeyR", "KeyT", "KeyC", "KeyV"],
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
const readied = (p, n) =>
  p.arts[n] > 0 &&
  !p.cds[n] &&
  affords(p, rules.skills[p.role].active[n], p.arts[n]);
const grow = (v, rank) =>
  v.length > 2 ? v[rank - 1] : v[0] + v[1] * (rank - 1);
// Đủ MP và STM cho chiêu ở bậc này
const affords = (p, art, rank) =>
  p.mp >= grow(art.cost, rank) && p.sp >= grow(art.tire || [0, 0], rank);
function fire(slot) {
  const p = self();
  if (!p || !joined) return;
  const pressed = (b, i) =>
    keys.has(artKeys[i]) || b.classList.contains("held");
  if (Number.isInteger(slot)) {
    const skill = p.bar[slot];
    if (readied(p, skill)) return send({ hit: skill + 2 });
    if (slot > 0) {
      if (!p.arts[skill]) return openBag("pageArts");
      return notify(
        p.cds[skill]
          ? "Chiêu đang hồi · " + (p.cds[skill] / 20).toFixed(1) + " giây"
          : "Không đủ MP hoặc STM",
      );
    }
  }
  let n = artButtons.findIndex(
    (b, i) => i > 0 && pressed(b, i) && readied(p, p.bar[i]),
  );
  if (n < 0 && pressed(artButtons[0], 0) && readied(p, p.bar[0])) n = 0;
  if (n < 0 && !pressed(artButtons[0], 0)) return;
  // Chiêu ở nút lớn chưa sẵn sàng thì máy chủ chọn chiêu khác;
  // không còn chiêu nào, thường là cạn MP, mới đánh thường
  send(n < 0 ? { best: "hit" } : { hit: p.bar[n] + 2 });
}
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
      if (n >= 0 && readied(p, p.bar[n])) sparkle(n);
      fire(n);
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
// Trò chuyện với dân thị trấn
let near = null,
  gateway = null,
  talking = null,
  line = 0;
function showLine() {
  const last = line === talking.lines.length - 1;
  label("speaker", talking.name);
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
let rules, pack, settled, lastChapter, toastTimer;
const fx = createEffects(scene, $("numbers")),
  menagerie = createPets(T),
  // Linh thú đang có mặt: "người-chiêu" → vật thể
  pets = new Map();
const flasks = ["hp", "mp", "sp"];
const drinkFrom = (i) => {
  sound.play("drink");
  send({ use: flasks[i] });
};
Array.from($("belt").children).forEach(
  (b, i) => (b.onclick = () => drinkFrom(i)),
);
$("auto").onclick = () => {
  const p = state?.ps.find((a) => a.id === id);
  if (!p || p.dead) return;
  send({ auto: !p.auto });
  notify(
    p.auto
      ? "Đã tắt tự đánh."
      : "Đang tự đánh. Vào Cài đặt, mục Tự đánh để chọn khu vực, trùm, kỹ năng và mức uống thuốc.",
  );
};
$("rise").onclick = () => send({ revive: 1 });
$("satchel").onclick = () => openBag();
let wasTired = false;
$("rest").onclick = () => {
  const p = self();
  if (!p || p.dead) return;
  if (!p.sit) sound.play("rest");
  send({ sit: !p.sit });
};
for (const [key, face] of [
  ["auto", "auto"],
  ["rest", "rest"],
  ["satchel", "satchel"],
  ["setting", "gear"],
  ["tuneArts", "trade"],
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
  const rows = [];
  for (const [k, name] of [
    ["music", "Nhạc nền"],
    ["sfx", "Hiệu ứng"],
  ]) {
    const row = document.createElement("label"),
      title = document.createElement("b"),
      input = document.createElement("input"),
      say = document.createElement("output");
    row.className = "sip loud";
    title.textContent = name;
    Object.assign(input, { type: "range", min: 0, max: 100, step: 5 });
    input.value = settings[k];
    input.id = "volume-" + k;
    const show = () =>
      (say.textContent = +input.value ? input.value + "%" : "Tắt");
    input.oninput = () => {
      settings[k] = +input.value;
      sound.set(k, input.value / 100);
      show();
    };
    input.onchange = () => {
      view.save();
      if (k === "sfx") sound.play("hit");
    };
    show();
    row.append(title, input, say);
    rows.push(row);
  }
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
  $("optionsBody").replaceChildren(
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
  "Gặp Cụ Nghiên ở thị trấn",
  "Đi đến cuối cầu tàu phía Nam",
  "Mang đèn về gặp Cụ Nghiên",
  "Đã tìm thấy Đèn Dẫn Lối",
];
// Đèn là nhiệm vụ cá nhân. Hai nửa mực và các cổng thuộc cả phòng.
function story(flags) {
  const [west, east, forest, altar] = world.lands;
  if (flags & altar.flag)
    return {
      title: "V · Đài Vô Danh",
      note: "Kẻ Xóa Tên đã ngã. Tên quê bạn hiện lại trong sổ của Cụ Nghiên.",
      lands: [],
    };
  if (flags & forest.flag)
    return {
      title: "V · Đài Vô Danh",
      note: "Cổng gió đã mở. Hạ Kẻ Xóa Tên để trả lại tên quê.",
      lands: [3],
    };
  const missing = [west, east]
    .map((land, i) => (flags & land.flag ? -1 : i))
    .filter((i) => i >= 0);
  if (!missing.length)
    return {
      title: "IV · Rừng Ngược",
      note: "Hai nửa Mực Trăng đã hợp lại. Qua ao mực, hạ Mẫu Bướm Tối để mở cổng gió.",
      lands: [2],
    };
  return {
    title: "III · Mực Trăng",
    note:
      missing.length === 2
        ? "Tìm hai nửa mực ở phía Tây và phía Đông."
        : "Đã có nửa " +
          (missing[0] === 0 ? "Đông" : "Tây") +
          ". Tìm nửa còn lại.",
    lands: missing,
  };
}
let journalKey;
function drawJournal(p) {
  const key = [state.flags, p.chapter, p.dead > 0].join("/");
  if (key === journalKey) return;
  journalKey = key;
  const routes = $("storyRoutes");
  routes.replaceChildren();
  if (!state.open)
    return label("journal", "Hạ Kình Đá để mở Thị trấn trung tâm.");
  const lines = ["II · Ngọn đèn dưới nước", steps[p.chapter]];
  if (p.chapter === 3) {
    const stage = story(state.flags);
    lines.push(stage.title, stage.note);
    for (const land of stage.lands) {
      const island = world.islands.findIndex((i) => i.land === land);
      const dest = world.islands[island];
      if (!opened(dest)) continue;
      const button = document.createElement("button"),
        level = document.createElement("small");
      button.textContent = "Đến " + dest.name;
      level.textContent = world.lands[land].level;
      button.append(level);
      button.disabled = !!p.dead;
      button.onclick = () => {
        $("bag").close();
        send({ island });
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
              ? "Đến Bia Thăng Hạng ở thị trấn để nhận nhiệm vụ."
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
                (t.done ? "\nVề Bia Thăng Hạng để lên hạng." : "")),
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
  const cost = rules.forge[p.rank],
    t = trialOf(p);
  $("service").hidden = talking.id === "trial" && !t;
  label(
    "service",
    {
      scribe: [
        "Nhận việc · Tìm đèn",
        "Hỏi đường",
        "Trao đèn · Nhận thưởng",
        "Hỏi về Rừng Ngược",
      ][p.chapter],
      healer:
        "Mua thuốc · " +
        rules.price +
        " gold (" +
        p.potions +
        "/" +
        p.hold +
        ")",
      smith: cost
        ? "Rèn +" + (p.rank + 1) + " · " + cost + " gold"
        : "Đã rèn tối đa",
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
  $("refine").hidden = talking.id !== "smith";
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
$("refine").onclick = () => openBag("pageForge");
$("service").onclick = () => {
  if (!talking) return;
  const trial = trialOf(state.ps.find((a) => a.id === id));
  if (talking.id === "trial" && trial?.done) {
    resetInput();
    $("promote").dataset.tier = String(trial.tier);
    label("promoteTitle", "Lên hạng " + roman[trial.tier]);
    $("pointsChoice").reset();
    updateRefund();
    $("promote").showModal();
    return;
  }
  send({ action: talking.id });
};
function refundChoice() {
  return $("refundAttrs").checked
    ? $("refundArts").checked
      ? "both"
      : "attrs"
    : $("refundArts").checked
      ? "arts"
      : "none";
}
function updateRefund() {
  label(
    "confirmPromotion",
    {
      none: "Lên hạng · Giữ nguyên điểm",
      attrs: "Lên hạng · Hoàn điểm thuộc tính",
      arts: "Lên hạng · Hoàn điểm kỹ năng",
      both: "Lên hạng · Hoàn cả hai",
    }[refundChoice()],
  );
}
$("pointsChoice").onchange = updateRefund;
$("pointsChoice").onsubmit = (e) => {
  e.preventDefault();
  if (!$("promote").open) return;
  $("promote").close();
  send({
    action: "trial",
    tier: Number($("promote").dataset.tier),
    refund: refundChoice(),
  });
};
$("cancelPromotion").onclick = () => $("promote").close();
function notify(text) {
  clearTimeout(toastTimer);
  label("toast", text);
  $("toast").hidden = false;
  toastTimer = setTimeout(() => ($("toast").hidden = true), 4500);
}

function talk() {
  if (!talking) {
    if (!near && gateway) return send({ warp: 1 });
    if (!near) return;
    if (near.id === "vault") return openBag("pageVault");
    if (near.id === "teleport") return toggleMap(true, true);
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
  $("promote").close();
  talking = null;
  $("dialog").hidden = true;
  $("talk").hidden = !near && !gateway;
}
function updateTalk(p) {
  const reach = (f) => Math.hypot(f.x - p.x, f.z - p.z);
  near = p.dead
    ? null
    : world.folk
        .filter((f) => reach(f) < 2.6)
        .sort((a, b) => reach(a) - reach(b))[0] || null;
  if (talking && (p.dead || reach(talking) > 3.6)) closeTalk();
  gateway = p.dead
    ? null
    : world.portals.find((o) => opened(o) && reach(o) < 2.4) || null;
  // Rời kho thì thẻ Kho đóng lại
  pack.atVault(near?.id === "vault");
  pack.atForge(near?.id === "smith");
  if (jumping && near?.id !== "teleport") toggleMap(false);
  if (near?.id === "vault") label("talk", "Mở " + near.name.toLowerCase());
  else if (near?.id === "teleport") label("talk", "Dịch chuyển");
  else if (near) label("talk", "Nói chuyện · " + near.name.split(" · ")[0]);
  else if (gateway) label("talk", gateway.name);
  $("talk").hidden = (!near && !gateway) || !!talking;
}
$("talk").onclick = $("next").onclick = talk;
$("bye").onclick = closeTalk;
onkeydown = (e) => {
  if (
    $("profile").open ||
    $("team").open ||
    $("promote").open ||
    !joined ||
    e.repeat ||
    $("bag").open ||
    $("options").open
  )
    return;
  if (
    e.code === "KeyB" ||
    (e.target === $("stats") && ["Enter", "Space"].includes(e.code))
  ) {
    e.preventDefault();
    openBag(e.target === $("stats") ? "pageStats" : "pageGear");
    return;
  }
  if (e.code === "KeyP") return $("teamButton").click();
  if (e.code === "KeyM") return toggleMap();
  if (e.code === "KeyX") return $("rest").click();
  if (e.code === "KeyG") return openOptions("auto");
  if (e.code === "KeyK") return openBag("pageArts");
  if (e.code === "KeyF") return $("auto").click();
  if (/^Digit[123]$/.test(e.code)) return drinkFrom(+e.code[5] - 1);
  if (e.code === "Enter" && !$("fallen").hidden) return $("rise").click();
  if (e.code === "Escape" && !$("world").hidden) return toggleMap(false);
  if (e.code === "KeyE") return talk();
  if (e.code === "Escape" && talking) return closeTalk();
  keys.add(e.code);
  if (artKeys.includes(e.code)) fire(artKeys.indexOf(e.code));
  else dir();
};
onkeyup = (e) => {
  keys.delete(e.code);
  dir();
};
// ---------- Bản đồ nhỏ và bản đồ thế giới ----------
let roster = [],
  mobState = [];
const chart = [
  [13, 18],
  [50, 18],
  [87, 18],
  [50, 50],
  [13, 50],
  [87, 50],
  [50, 82],
  [13, 82],
  [87, 82],
];
const locks = {
  1: "Hạ Kình Đá để mở",
  7: "Cần hai nửa Mực Trăng",
  8: "Hạ Mẫu Bướm Tối để mở",
};
function buildChart() {
  const svg = $("links");
  for (const [a, b, gate] of [
    [4, 0],
    [0, 1],
    [1, 2],
    [2, 5],
    [1, 3],
    ...world.portals
      .filter((p) => p.from < p.dest)
      .map((p) => [p.from, p.dest, 1]),
  ]) {
    const l = document.createElementNS("http://www.w3.org/2000/svg", "line");
    ["x1", "y1", "x2", "y2"].forEach((k, i) =>
      l.setAttribute(k, chart[i < 2 ? a : b][i % 2]),
    );
    if (gate) l.setAttribute("stroke-dasharray", "1.5 1.5");
    l.dataset.route = a + "-" + b;
    svg.append(l);
  }
  world.islands.forEach((island, i) => {
    const b = document.createElement("button"),
      name = document.createElement("strong"),
      note = document.createElement("span");
    b.style.left = chart[i][0] + "%";
    b.style.top = chart[i][1] + "%";
    b.style.setProperty("--hue", island.color);
    b.classList.toggle("wide", island.land !== undefined);
    b.classList.toggle("solo", i === 3 || i === 6);
    name.textContent = island.name;
    b.append(name, note);
    b.onclick = () => {
      send(jumping ? { teleport: i } : { island: i });
      toggleMap(false);
    };
    $("places").append(b);
  });
}
let jumping = false;
function toggleMap(show = $("world").hidden, jump = false) {
  jumping = jump;
  label("worldTitle", jump ? "Đài dịch chuyển · chọn nơi đến" : "Bản đồ");
  $("mapTabs").hidden = jump;
  turnMap(!jump);
  $("world").hidden = !show;
  if (show) updateChart();
}
$("mini").onclick = () => toggleMap();
$("shut").onclick = () => toggleMap(false);
function updateChart() {
  if ($("world").hidden || !state) return;
  Array.from($("places").children).forEach((b, i) => {
    const island = world.islands[i],
      free = opened(island),
      count = state.ps.filter(
        (p) =>
          Math.hypot(p.x - island.x, p.z - island.z) <
          (island.r || world.radius),
      ).length;
    b.disabled = !free;
    b.classList.toggle("here", i === whereabouts);
    const text = !free
      ? locks[island.need]
      : island.harbor
        ? "Khu an toàn"
        : island.land !== undefined
          ? world.lands[island.land].level
          : "";
    const line = text + (count ? " · " + count + " người" : "");
    if (b.lastChild.textContent !== line) b.lastChild.textContent = line;
  });
}
let whereabouts = -1,
  lastMini = 0,
  // Đường máy chủ đã tính cho chuyến đi hiện tại: [x, z, 1 nếu bước qua cổng]
  trail = [],
  // Bản đồ lớn đang mở trang nào: khu đang đứng hay cả thế giới
  zoomed = true;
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
  const strip = (x, z, w, h) => pen.fillRect(...at(x, z), w * k, h * k);
  const words = [];
  const say = (text, x, z, color = "#fff4d8", drop = 0) =>
    big &&
    Math.hypot(x - cx, z - cz) < big.r &&
    words.push([text, x, z, color, drop]);
  pen.fillStyle = "#1a2c38";
  pen.fillRect(0, 0, w, h);
  pen.fillStyle = "#8a6446";
  strip(-146, 0.75, 292, 4.5);
  if (state.open) {
    strip(-2.25, 0, 4.5, 51);
    strip(
      -world.pier.halfWidth,
      51,
      world.pier.halfWidth * 2,
      world.pier.end - 51,
    );
  }
  for (const i of world.islands) {
    const land = world.lands[i.land],
      radius = i.r || world.radius;
    if (!opened(i) || out(i.x, i.z, radius)) continue;
    if (land?.vault) {
      for (const [x, z, r] of land.rooms)
        disc(i.x + x, i.z + z, r * k, "#3f7f80");
      pen.fillStyle = "#3f7f80";
      for (const [a, b, c, d] of land.halls)
        strip(i.x + a, i.z + c, b - a, d - c);
    } else {
      disc(i.x, i.z, radius * k, i.color + "88");
      disc(i.x, i.z + 3, (land?.plaza || 2) * k, "#d9c9a466");
    }
    if (!land) continue;
    const [u, v, q] = land.arena,
      size = land.vault ? 4 : land.radius;
    if (!land.vault) {
      if (big) {
        pen.strokeStyle = "#e6d3a633";
        pen.lineCap = "round";
        for (const [a, b, wide] of land.lanes) {
          pen.lineWidth = wide * 2 * k;
          pen.beginPath();
          pen.moveTo(...at(i.x + a[0], i.z + a[1]));
          pen.lineTo(...at(i.x + b[0], i.z + b[1]));
          pen.stroke();
        }
      }
      disc(i.x + u, i.z + v, q * k, "#d9c9a466");
    }
    for (const [a, b, kind] of land.camps) {
      disc(i.x + a, i.z + b, size * k, "#6b3a2a66");
      if (!big) continue;
      const lv = roster
        .filter(
          (o) =>
            o.kind === kind &&
            !o.boss &&
            Math.hypot(o.h - i.x - a, o.k - i.z - b) < size + 1,
        )
        .map((o) => o.lv);
      if (!lv.length) continue;
      say(world.names[kind], i.x + a, i.z + b);
      say(
        "Cấp " + Math.min(...lv) + " – " + Math.max(...lv),
        i.x + a,
        i.z + b,
        "#ffd98f",
        1,
      );
    }
  }
  for (const [x, z, radius] of world.blocks)
    if (!out(x, z)) disc(x, z, radius * k, "#22343bbb");
  for (const p of world.portals)
    if (opened(p) && !out(p.x, p.z)) {
      disc(p.x, p.z, 7 * unit, "#8dfbe4");
      say(p.name, p.x, p.z, "#a8ffec", 1);
    }
  if (state.open)
    for (const f of world.folk) {
      disc(f.x, f.z, 5 * unit, "#ffd98f");
      say(f.name.split(" · ")[0], f.x, f.z, "#ffd98f", 1);
    }
  if (big)
    for (const a of roster)
      if (a.boss || (a.b && state.kills >= 3)) {
        disc(a.h, a.k, 8 * unit, "#ff7a2e");
        say(
          "Trùm " + (a.boss ? bossName(a.land) : world.names[a.kind]),
          a.h,
          a.k,
          "#ffb27a",
          1,
        );
      }
  for (const a of state.mobs)
    if (a.hp > 0 && (!a.b || state.kills >= 3) && !out(a.x, a.z))
      disc(
        a.x,
        a.z,
        (a.boss || a.b ? 9 : big ? 3 : 5) * unit,
        a.boss || a.b ? "#ff9a2e" : "#ff4a3d",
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
    if (p.id !== id && !out(p.x, p.z)) disc(p.x, p.z, 6 * unit, "#7fd0ff");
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
        ty = py + (drop ? 17 : 3) * unit;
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
// Khung nhìn của bản đồ khu: đảo đang đứng, trên cầu thì lấy đảo gần nhất
function region(me) {
  const gap = (i) => Math.hypot(i.x - me.x, i.z - me.z) - (i.r || world.radius),
    index = world.islands.reduce(
      (best, i, n) => (gap(i) < gap(world.islands[best]) ? n : best),
      0,
    ),
    island = world.islands[index],
    // Thị trấn kéo dài về phía cầu tàu
    [z, r] = island.harbor
      ? [(38 + world.pier.end) / 2, (world.pier.end - 38) / 2 + 2]
      : [island.z, (island.r || world.radius) + 2],
    k = Math.min($("area").width, $("area").height) / 2 / r;
  return { index, island, x: island.x, z, r, k };
}
// Đổi tọa độ thật sang bản đồ thế giới, vốn chỉ là sơ đồ
function onChart(x, z) {
  const i = world.islands.findIndex(
    (i) => Math.hypot(i.x - x, i.z - z) < (i.r || world.radius),
  );
  if (i >= 0) {
    const { x: u, z: v, r } = world.islands[i],
      wide = r || world.radius;
    return [
      chart[i][0] + ((x - u) / wide) * 5,
      chart[i][1] + ((z - v) / wide) * 5,
    ];
  }
  const row = [4, 0, 1, 2, 5],
    n = row.findIndex((_, n) => x < world.islands[row[n + 1]]?.x),
    [a, b, s] =
      Math.abs(x) < 3 && z > 27
        ? [1, 3, z / 51]
        : [
            row[Math.max(0, n)],
            row[Math.max(0, n) + 1],
            (x - world.islands[row[Math.max(0, n)]].x) /
              (world.islands[row[Math.max(0, n) + 1]].x -
                world.islands[row[Math.max(0, n)]].x),
          ];
  return [0, 1].map((k) => chart[a][k] + (chart[b][k] - chart[a][k]) * s);
}
function drawWorld(me) {
  const [x, y] = onChart(me.x, me.z),
    arrow = $("youAre");
  // Trên sơ đồ, đặt mũi tên trên viền vùng để tên và cấp luôn đọc được.
  const current = $("places").children[whereabouts];
  arrow.style.left = current ? current.style.left : x + "%";
  arrow.style.top = current
    ? "calc(" +
      current.style.top +
      " - " +
      (current.offsetHeight / 2 + 10) +
      "px)"
    : y + "%";
  arrow.style.transform =
    "translate(-50%, -50%) rotate(" + facing().toFixed(2) + "rad)";
  $("way").setAttribute(
    "d",
    // Bước qua cổng thì nhấc bút, không vẽ như đang đi bộ
    trail.length
      ? [[me.x, me.z, 1], ...trail]
          .map(
            ([x, z, warp]) =>
              (warp ? "M" : "L") +
              onChart(x, z)
                .map((v) => v.toFixed(1))
                .join(),
          )
          .join("")
      : "",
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
  const { island, x, z, r, k } = region(me),
    land = world.lands[island.land];
  label(
    "areaName",
    island.name +
      (land ? " · " + land.level : island.harbor ? " · Khu an toàn" : ""),
  );
  plot(sheetPen, w, h, x, z, k, me, t, { unit: ratio, r });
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
    { index, x, z, k } = region(me);
  send({
    island: index,
    to: [
      x + ((px - Math.min(ax, bx)) * ratio - el.width / 2) / k,
      z + ((py - Math.min(ay, by)) * ratio - el.height / 2) / k,
    ],
  });
};
$("mapHere").onclick = () => turnMap(true);
$("mapAll").onclick = () => turnMap(false);
function turnMap(near) {
  zoomed = near;
  $("mapHere").setAttribute("aria-pressed", String(near));
  $("mapAll").setAttribute("aria-pressed", String(!near));
  $("areaBox").hidden = !near;
  $("sheet").hidden = near;
  lastMini = 0;
}
function drawMini(t, me) {
  if (t - lastMini < 120) return;
  lastMini = t;
  plot(pen, 192, 192, me.x, me.z, 192 / 62, me, t);
  if ($("world").hidden) return;
  if (zoomed) drawArea(me, t);
  else drawWorld(me);
}
function objective(f, here) {
  const island = world.islands[here];
  const flag = world.lands[island?.land]?.flag;
  if (flag && !(f.flags & flag)) {
    const boss = f.mobs.find((a) => a.boss && a.land === island.land);
    return (
      "Trùm　" +
      bossName(island.land) +
      (boss.hp > 0 && boss.hp < boss.max
        ? " · " + Math.ceil((boss.hp * 100) / boss.max) + "%"
        : "")
    );
  }
  if (!(f.flags & 1) || here < 3)
    return f.kills >= 3
      ? here === 1
        ? "Hạ Kình Đá ở cổng phía Bắc"
        : "Về Đảo Chuông hạ Kình Đá"
      : "Mảnh âm　" + f.kills + " / 3";
  if (flag === 32) return "Chuông đã đáp lời. Lên lại Đảo Chuông";
  if ((f.flags & 6) !== 6) return "Tìm Mực Trăng ở hai đầu Đông, Tây";
  if (!(f.flags & 8)) return "Xuống Rừng Ngược qua ao mực";
  if (!(f.flags & 16)) return "Theo cổng gió lên Đài Vô Danh";
  return "Mọi cái tên đã được trả lại";
}
// Việc kế tiếp và chỗ phải tới, dùng cho thanh nhiệm vụ
function errand(f, p, here) {
  const folk = (key) => world.folk.find((o) => o.id === key),
    beside = (o, d) => [o.x * 0.72, o.z + d];
  if (!(f.flags & 1)) {
    if (f.kills >= 3) {
      const b = roster.find((a) => a.b);
      return { text: "Hạ Kình Đá", island: 1, to: [b.h, b.k + 6] };
    }
    // Quái thường gần nhất trên đảo đang đứng
    const island = here >= 0 && here < 3 ? here : 1,
      home = world.islands[island],
      gap = (a) => Math.hypot(a.h - p.x, a.k - p.z),
      a = roster
        .filter(
          (a) =>
            !a.boss &&
            !a.b &&
            Math.hypot(a.h - home.x, a.k - home.z) < world.radius,
        )
        .sort((u, v) => gap(u) - gap(v))[0];
    return {
      text: "Gom mảnh âm " + f.kills + " / 3",
      island,
      to: a && [a.h, a.k + 2],
    };
  }
  // Đủ cấp thăng hạng thì việc này đứng trước
  const t = trialOf(p);
  if (t?.ready) {
    const goal = "Thăng hạng " + roman[t.tier] + " · ",
      stone = { island: 3, to: beside(folk("trial"), 1.1) };
    if (!t.taken) return { text: goal + "nhận nhiệm vụ", ...stone };
    if (t.done) return { text: goal + "về Bia Thăng Hạng", ...stone };
    const home = (a) =>
        world.islands.findIndex((i) => Math.hypot(a.h - i.x, a.k - i.z) < i.r),
      gap = (a) => Math.hypot(a.h - p.x, a.k - p.z);
    // Quái vừa cấp gần nhất ở vùng đã mở; quá cao so với mình thì thôi
    const prey =
      t.hunted < t.foes &&
      roster
        .filter(
          (a) =>
            !a.boss &&
            !a.b &&
            a.lv >= t.min &&
            a.lv <= p.lv + 5 &&
            opened(world.islands[home(a)]),
        )
        .sort((u, v) => gap(u) - gap(v))[0];
    if (prey)
      return {
        text: goal + "quái cấp " + t.min + "+ " + t.hunted + "/" + t.foes,
        island: home(prey),
        to: [prey.h, prey.k + 2],
      };
    const boss = roster.find((a) => a.boss && a.land === t.land);
    if (opened(world.islands[home(boss)]))
      return {
        text: goal + "hạ " + bossName(t.land),
        island: home(boss),
        to: [boss.h, boss.k + 7],
      };
  }
  if (p.chapter < 3)
    return {
      text: steps[p.chapter],
      island: 3,
      to: p.chapter === 1 ? [0, 66] : beside(folk("scribe"), 1.1),
    };
  // Trùm các vùng theo thứ tự mở; đang đứng ở vùng nào thì ưu tiên trùm vùng đó
  const left = world.islands
    .map((island, i) => ({ island, i, flag: world.lands[island.land]?.flag }))
    .filter((o) => o.flag && !(f.flags & o.flag) && opened(o.island))
    .sort((u, v) => (v.i === here) - (u.i === here) || u.flag - v.flag)[0];
  if (!left) return { text: "Mọi cái tên đã được trả lại", island: 3 };
  const boss = roster.find((a) => a.boss && a.land === left.island.land);
  return {
    text: "Hạ " + bossName(left.island.land),
    island: left.i,
    to: [boss.h, boss.k + 7],
  };
}
let task = null;
function drawTask(f, p, here) {
  task = errand(f, p, here);
  const island = world.islands[task.island],
    far = task.to && Math.hypot(task.to[0] - p.x, task.to[1] - p.z);
  label("taskName", task.text);
  label(
    "taskWhere",
    far < 4
      ? "Bạn đã tới nơi"
      : island.name + (far ? " · " + Math.round(far) + " m" : ""),
  );
}
$("task").onclick = () => {
  if (!task) return;
  const { island, to } = task;
  send(to ? { island, to } : { island });
};
const news = {
  2: "Chúa Hồ Đèn đã ngã. Bạn có nửa Mực Trăng phía Tây!",
  4: "Tinh Thạch Vương đã vỡ. Bạn có nửa Mực Trăng phía Đông!",
  8: "Mẫu Bướm Tối tan biến. Cổng gió lên Đài Vô Danh đã mở!",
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
  if (!joined || movement) return;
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
    const at = g.position.clone().setY(Math.min(1.6, (g.tall || 1.5) * 0.5)),
      off = ray.ray.distanceToPoint(at) / (a.boss || a.b ? 2 : 1.05);
    if (off < 1 && off < closest) {
      closest = off;
      prey = i;
    }
  });
  let person;
  for (const [who, g] of heroes) {
    if (who === id || !g.visible) continue;
    const off = ray.ray.distanceToPoint(g.position.clone().setY(1)) / 0.82;
    if (off < 1 && off < closest) {
      person = who;
      closest = off;
    }
  }
  if (person) return inspectPlayer(person);
  if (prey >= 0) return send({ target: prey });
  const v = ray.ray.intersectPlane(
    new T.Plane(new T.Vector3(0, 1, 0), 0),
    new T.Vector3(),
  );
  if (v) send({ x: v.x, z: v.z });
};
function label(id, text) {
  const el = $(id);
  if (el.textContent !== text) el.textContent = text;
}
ws.onmessage = async (e) => {
  const f = JSON.parse(e.data);
  if (f.profile) return showProfile(f.profile);
  if (f.inspectError)
    return $("team").open
      ? label("teamNote", f.inspectError)
      : toast(f.inspectError);
  if (f.teamNote)
    return $("team").open ? label("teamNote", f.teamNote) : toast(f.teamNote);
  if (f.canLink !== undefined) {
    canLink = f.canLink;
    $("legacyLabel").hidden = !canLink || !registering;
    if (canLink && !registering)
      label(
        "authHelp",
        "Trình duyệt có nhân vật cũ. Chọn Đăng ký để liên kết. Dùng mật khẩu riêng cho game vì Wi-Fi đang dùng HTTP.",
      );
    return;
  }
  if (f.signedOut) {
    forgetLocal(username);
    return location.reload();
  }
  if (f.authError) {
    if (resuming) {
      forgetLocal(resuming);
      resuming = "";
      showLogin();
    }
    authBusy(false);
    label("authError", f.authError);
    return;
  }
  if (f.signedIn) {
    username = f.signedIn;
    if (!resuming && !f.token) forgetLocal(username);
    else
      accountStorage(() => {
        if (f.token) localStorage.setItem(prefix + username, f.token);
        sessionStorage.setItem(sessionKey, username);
        localStorage.setItem(sessionKey, username);
      });
    resuming = "";
    $("changeUser").hidden = false;
    $("credentials").reset();
    $("auth").close();
    $("signOut").hidden = false;
    label("signOut", "Đăng xuất · " + f.signedIn);
    enablePlay();
  }
  if (f.sheet) {
    pack.update(f.sheet);
    return;
  }
  if (f.trail) {
    trail = f.trail;
    return;
  }
  if (f.preview) {
    pack.foresee(f.preview);
    return;
  }
  if (f.heroes) {
    lobby(f.heroes, f.notice);
    return;
  }
  if (f.notice) {
    if ($("bag").open) label("bagNote", f.notice);
    else if (talking) label("receipt", f.notice);
    else notify(f.notice);
    return;
  }
  if (f.id) {
    rules = f.rules;
    if (rules) pack = createPack(send, rules, () => sound.play("learn"));
    id = f.id;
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
    $("go").textContent = "Đang chuẩn bị Đảo Chuông…";
    loading = loadBestiary();
    await prepareLand(lands[1]);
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
      if (f.loginRequired) {
        if (f.remote) {
          $("switchAuth").hidden = true;
          label(
            "authHelp",
            "Dùng tài khoản đã tạo trên máy chủ tại nhà. Chỉ ghi nhớ trên thiết bị cá nhân.",
          );
        }
        try {
          legacyKey = localStorage.getItem("lac-van-ky-tai-khoan") || "";
        } catch {
          legacyKey = "";
        }
        const previous = accountStorage(
          () =>
            sessionStorage.getItem(sessionKey) ??
            localStorage.getItem(sessionKey),
        );
        if (!previous || !resume(previous)) showLogin();
        return;
      }
      send({ account: ws.account || accountKey() });
      enablePlay();
    }
    return;
  }
  if (!joined || !f.ps) return;
  // Máy chủ chỉ gửi quái ở gần; con không có trong khung coi như ngoài tầm nhìn.
  for (const a of mobState) a.hp = a.sleep = a.cd = a.warn = 0;
  for (const [i, x, z, hp, cd, warn, sleep, ail = 0] of f.mobs)
    Object.assign(mobState[i], { x, z, hp, cd, warn, sleep, ail });
  f.mobs = mobState;
  const playing = !!state?.ps.some((a) => a.id === id);
  if (f.open && !state?.open) openHarbor(playing);
  if (playing)
    for (const bit in news)
      if (f.flags & ~state.flags & bit) {
        toast(news[bit]);
        if (bit === "4" || bit === "2")
          if ((f.flags & 6) === 6)
            toast("Hai nửa Mực Trăng đã hợp lại. Ao mực ở thị trấn mở lối!");
      }
  state = f;
  receivedAt = performance.now();
  const p = f.ps.find((a) => a.id === id);
  if (!p) return;
  updateTeam(f, p);
  label("who", p.name);
  label(
    "rank",
    "Cấp " + p.lv + (p.trial ? " · Hạng " + roman[p.trial[0] - 1] : ""),
  );
  label(
    "purse",
    p.tro < 1e5 ? p.tro.toLocaleString("vi") : Math.floor(p.tro / 1e3) + "k",
  );
  $("levelBar").style.transform = "scaleX(" + p.xp / p.need + ")";
  label("levelText", ((p.xp * 100) / p.need).toFixed(1) + "%");
  // Còn điểm thuộc tính hay kỹ năng thì khung nhân vật sáng lên
  $("stats").classList.toggle("spare", p.points > 0 || p.spareArts > 0);
  if (p.look.join() !== pictured && !pose.from) portrait();
  for (const [key, now, max] of [
    ["hp", p.hp, p.max],
    ["mp", p.mp, p.maxmp],
    ["sp", p.sp, p.maxsp],
    ["xp", p.xp, p.need],
  ]) {
    $(key + "Bar").style.transform =
      "scaleX(" + Math.max(0, Math.min(1, now / max)) + ")";
    label(
      key + "Text",
      key === "xp" ? ((now * 100) / max).toFixed(1) + "%" : now + " / " + max,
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
    }
    b.classList.toggle("unlearned", !p.arts[n]);
    b.classList.toggle("dry", !!p.arts[n] && !affords(p, art, p.arts[n]));
    b.classList.toggle("cooling", !!left);
    b.classList.toggle("lit", p.aura.includes(n));
    b.style.setProperty(
      "--left",
      left / (art.cd * (1 - rules.quick * Math.max(0, p.arts[n] - 1))),
    );
    const text = left ? (left / 20).toFixed(left < 200 ? 1 : 0) : "";
    const tag = b.querySelector("span");
    if (tag.textContent !== text) tag.textContent = text;
  });
  if (p.dead && $("fallen").hidden) sound.play("fall");
  $("fallen").hidden = !p.dead;
  if (p.dead) {
    const wait = Math.max(0, Math.ceil((p.dead - 160) / 20));
    label(
      "fallenText",
      "Bạn sẽ trở về điểm hồi sinh ở Đảo Chuông sau " +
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
  const here = world.islands.findIndex(
    (i) => Math.hypot(i.x - p.x, i.z - p.z) < (i.r || world.radius),
  );
  whereabouts = here;
  updateChart();
  updateTalk(p);
  service(p);
  if ($("bag").open) refreshPack(p);
  pack.draw(p);
  if (lastChapter === 1 && p.chapter === 2)
    notify(
      "Chiếc đèn nổi lên. Trên quai có nét chữ quen… Mang về cho Cụ Nghiên.",
    );
  lastChapter = p.chapter;
  const calm = world.islands[here]?.harbor;
  label(
    "quest",
    (here === -1 ? "CẦU MÂY" : world.islands[here].name.toUpperCase()) +
      (here === 1 ? " · " + f.wins + " lần rung\n" : "\n") +
      (calm
        ? "Khu an toàn\n" +
          (p.chapter < 3 ? steps[p.chapter] : objective(f, here))
        : (here < 0 ? "" : world.lands[world.islands[here].land].level + "\n") +
          objective(f, here)) +
      "\n" +
      f.ps.length +
      " người trong phòng",
  );
  drawTask(f, p, here);
  sound.mood(
    calm
      ? "town"
      : [2, 3, 6, 7].includes(world.islands[here]?.land)
        ? "dark"
        : "wild",
  );
  $("help").hidden = performance.now() - joinedAt > 25000 || !!p.dead;
  label(
    "help",
    "WASD / Click · Đi　 Space Q R T C V · Kỹ năng　 K · Bảng kỹ năng　 F · Tự đánh　 G · Cài đặt　 X · Ngồi nghỉ　 1 2 3 · Thuốc　 B · Túi đồ　 E · Trò chuyện　 M · Bản đồ",
  );
  for (const [k, g] of heroes)
    if (
      !f.ps.some((a) => a.id === k) ||
      g.role !== f.ps.find((a) => a.id === k).role
    )
      retire(k);
};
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
  if (a.hp > 0 && a.ail & 26 && g.visible && t > (g.drip || 0)) {
    g.drip = t + 130;
    fx.seep(
      g.position.clone().setY((g.tall || 1.5) * 0.6),
      a.ail & 16 ? 2 : a.ail & 8 ? 1 : 0,
    );
  }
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
function drawPets(t, dt) {
  const seen = new Set();
  for (const p of state.ps) {
    const g = heroes.get(p.id);
    if (!g?.visible || p.dead) continue;
    (p.pets || []).forEach(([n, x, z], i) => {
      const { form } = rules.skills[p.role].active[n].pet,
        key = p.id + "-" + n;
      seen.add(key);
      let o = pets.get(key);
      if (!o) {
        pets.set(key, (o = menagerie.make(form)));
        o.position.set(x, menagerie.walks.has(form) ? 0 : 5, z);
        o.born = t;
        scene.add(o);
        fx.flash(new T.Vector3(x, 1, z), hues[p.role], 3, 0.4);
        fx.ring({ x, z }, hues[p.role], 0.3, 2, 0.5);
      }
      const s = t / 1000,
        old = spot.copy(o.position).clone();
      let far = 1 - Math.exp(-dt * 0.012);
      if (menagerie.walks.has(form)) goalPosition.set(x, 0, z);
      else {
        const a = s * 1.5 + i * 2.6 + n,
          dive = o.prey ? (t - o.prey.from) / 420 : 9;
        goalPosition.set(
          g.position.x + Math.cos(a) * 1.5,
          2.5 + i * 0.35 + Math.sin(s * 2 + i) * 0.18,
          g.position.z + Math.sin(a) * 1.5,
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
    });
  }
  for (const [key, o] of pets)
    if (!seen.has(key)) {
      pets.delete(key);
      scene.remove(o);
      o.traverse((m) => {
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
  "crash drill plant swell charge cleave upper roar rush thrust glide pray".split(
    " ",
  ),
);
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
        length: art.length,
        rank: p.arts[n] || 1,
        radius: Array.isArray(art.radius)
          ? grow(art.radius, p.arts[n] || 1)
          : art.radius,
        blade: hero.blade && (() => hero.blade()),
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
      if (art.act) {
        const air = early.has(art.act) ? life : Math.max(long, 0.3);
        hero.vault = {
          act: art.act,
          from: performance.now(),
          air: air * 1000,
          rest: Math.max(420, (long - air) * 1000 + 260),
          turns:
            { flip: Math.max(1, Math.round(long / 0.42)), drill: 3 }[art.act] ||
            (/whirl|slide|shadow|cyclone|reaper/.test(art.act)
              ? Math.max(1, Math.round(long / 0.36))
              : 1),
          big: art.swell ? grow(art.swell, p.arts[n] || 1) : 1,
        };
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
    } else if (melee(p.role)) sound.play("swing");
    else {
      const release = 0.28;
      fx.later(release, () => {
        const from = handOf(hero, p.role),
          flight = Math.max(0.08, life - release);
        const shot = [1, 6].includes(p.role);
        fx.flash(from, hues[p.role], shot ? 0.5 : 1.4);
        sound.play(shot ? "arrow" : "orb");
        if (p.role === 1) fx.arrow(from, () => mobPoint(mob), flight);
        else if (p.role === 6) fx.javelin(from, () => mobPoint(mob), flight);
        else if (p.role === 3)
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
  } else if (kind === "q" && e[0] === id) {
    sound.play("level");
    notify(
      "Xong nhiệm vụ thăng hạng! Về Bia Thăng Hạng ở thị trấn để lên hạng.",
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
            ? " Đã đủ cấp nhận nhiệm vụ thăng hạng ở Bia Thăng Hạng."
            : ""),
      );
  } else if (kind === "t") {
    const hero = heroes.get(e[0]);
    if (!hero) return;
    fx.warp(hero.position.clone());
    if (e[0] === id) sound.play("warp");
  } else if (kind === "f") {
    // Lò rèn: thành thì tóe sáng vàng, hỏng thì khói xám
    const at = heroes.get(e[0])?.position.clone().setY(1.2);
    if (!at) return;
    fx.flash(at, e[1] ? 0xffd872 : 0x8a8f9c, e[1] ? 4 : 2, 0.3);
    if (e[0] === id) sound.play(e[1] ? "gem" : "loot");
  } else if (kind === "g" && e[0] === id) {
    sound.play(e[2] > 1 || rules.stones[e[1]] ? "gem" : "loot");
    const [, key, rare, gold] = e,
      item = rules.potions[key] || rules.stones[key] || rules.catalog[key];
    fx.number(
      heroes.get(id)?.position.clone().setY(2.1) || spot.set(0, 2, 0),
      gold < 0
        ? "Mặc " + item.name
        : gold
          ? "Tách " + item.name + " +" + gold + " gold"
          : "+ " + item.name,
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
  for (const [n, x, z, key, rare] of list) {
    seen.add(n);
    if (ground.has(n)) continue;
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
    g.position.set(x, 0.08, z);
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
cyl(hall, 0x112132, 0, 0.013, 0, 1.33, 1.4, 0.13, 80);
for (const radius of [0.83, 1.19, 1.28]) {
  mesh(
    hall,
    new T.RingGeometry(radius, radius + 0.009, 100),
    gold,
    0,
    0.082,
    0,
  ).rotation.x = -Math.PI / 2;
}
const halo = new T.Group();
hall.add(halo);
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
hall.add(sparks);
let yaw = -0.21,
  drag = null;
r.domElement.onpointerdown = (e) => {
  if (!joined) {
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
function showHero(t) {
  const portrait = view.w <= 760 && view.h >= view.w,
    // Bảng chọn cao thấp tùy số nghề và số nhân vật, nhân vật đứng gọn phía trên
    low = portrait
      ? view.h -
        Math.min(
          ...["roster", "nick", "go"]
            .filter((k) => $(k).offsetHeight)
            .map((k) => drop($(k))),
        )
      : 0;
  if (low !== menuTop) {
    menuTop = low;
    $("hint").style.bottom = low ? low + 2 + "px" : "";
  }
  const distance = portrait
    ? Math.max(
        3.85 / camera.aspect,
        (3.5 * view.h) / Math.max(180, view.h - low - 90),
      )
    : Math.max(4.08, 6.8 / camera.aspect);
  camera.position.set(0, 1.15 + distance * 0.11, distance);
  camera.lookAt(0, 1.15, 0);
  camera.setViewOffset(
    view.w,
    view.h,
    portrait ? 0 : -view.w * 0.177,
    portrait ? (low - 40) / 2 : 0,
    view.w,
    view.h,
  );
  preview[role]?.animate?.(t, false, 0);
  if (preview[role])
    preview[role].rotation.y = yaw + 0.065 * Math.sin(t * 0.001);
  halo.rotation.z = t * 0.000032;
  sparks.rotation.y = t * 0.00009;
  r.render(hall, camera);
  camera.clearViewOffset();
}

// Chụp nhân vật đang chọn vào ô trang bị
let pictured = "";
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
  look = state?.ps.find((a) => a.id === id)?.look || Array(8).fill(0),
) {
  pictured = look.join();
  const pen = $("figure").getContext("2d"),
    { width, height } = $("figure"),
    canvas = r.domElement;
  const mine = state?.ps.find((a) => a.id === id);
  if (mine) role = mine.role;
  if (!preview[role]) return;
  preview.forEach((g, i) => g && (g.visible = i === role));
  preview[role].rotation.y = 0.3 + pose.turn;
  preview[role].wear?.(look);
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
let previousFrame = 0;
const goalPosition = new T.Vector3();
function draw(t) {
  shimmer(t);
  const dt = Math.min(100, t - previousFrame);
  previousFrame = t;
  const mix = 1 - Math.exp(-dt / 55);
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
        h.position.set(p.x, 0, p.z);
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
      g.visible = Math.abs(me.x - p.x) < camera.aspect * 22 + 3;
      g.ring.visible = !p.dead;
      g.wear?.(p.look);
      g.tired = p.tired;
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
        g.position.set(p.x, 0, p.z);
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
      goalPosition.set(p.x, 0, p.z);
      if (g.position.distanceToSquared(goalPosition) > 9)
        g.position.copy(goalPosition);
      else if (p.id !== id || !predict(g.position, p, dt))
        g.position.lerp(goalPosition, mix);
      if (p.dead) continue;
      {
        const steering = p.id === id && inputMask;
        const dx = steering
            ? ((inputMask >> 1) & 1) - (inputMask & 1)
            : p.x - g.position.x,
          dz = steering
            ? ((inputMask >> 3) & 1) - ((inputMask >> 2) & 1)
            : p.z - g.position.z;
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
    for (const group of districts)
      group.visible =
        Math.abs(group.position.x - me.x) < camera.aspect * 21 + 30 &&
        Math.abs(me.z) < 48;
    for (const o of floating) {
      o.rotation.y = t * (o.isPoints ? 0.00011 : 0.001);
      o.position.y = (o.isPoints ? 0 : 2.65) + Math.sin(t * 0.0016) * 0.21;
    }

    const warmth = T.MathUtils.smoothstep(18 - Math.abs(me.x), 0, 6);
    sun.color.setRGB(
      1,
      0.723 + 0.05 * (1 - warmth),
      0.446 + 0.094 * (1 - warmth),
    );
    sun.intensity = 2.15 + warmth * 0.69;
    gate.visible = me.z < 14 && me.z > -44 && Math.abs(me.x) < 40;
    if (harbor) {
      harbor.visible = me.z > 18 && me.z < 90;
      if (me.z > 30 && me.z < 90) harbor.animate(t, dt, me);
    }
    let mood = null;
    for (const entry of lands) {
      const { x, z, r: size, need, land } = entry.island,
        dx = Math.abs(x - me.x),
        dz = Math.abs(z - me.z),
        gap = Math.hypot(dx, dz) - size;
      entry.base.visible =
        dx < size + 12 + camera.aspect * 21 && dz < size + 34;
      // Tải trước khi tới gần; Rừng Ngược tải khi đứng ở thị trấn, Đài khi ở Rừng
      const gateway = world.portals.some(
        (o) =>
          world.islands[o.dest] === entry.island &&
          opened(o) &&
          Math.hypot(o.x - me.x, o.z - me.z) < 45,
      );
      if (gap < 55 || (need && gateway)) prepareLand(entry);
      if (entry.base.visible) entry.group?.animate(t, me);
      if (gap < 4 && land !== undefined) mood = moods[land];
    }
    world.portals.forEach((p, i) => {
      const g = portals[i];
      if (!g) return;
      g.visible = opened(p) && Math.hypot(p.x - me.x, p.z - me.z) < 42;
      if (g.visible) g.animate(t);
    });
    blend(mood, dt);
    drawPets(t, dt);
    drawMini(t, me);
    beacon.visible = me.chapter === 1 && me.z > 45;
    if (beacon.visible)
      beacon.position.set(0, 1.2 + 0.18 * Math.sin(t * 3), 66);
    const focus = heroes.get(id).position;
    hero.value.set(focus.x, 1, focus.z);
    camera.position.set(focus.x, 23, focus.z + 20);
    if (fx.shaken && !still.matches) {
      const far = fx.shaken ** 2 * 0.22;
      camera.position.x += Math.sin(t * 0.071) * far;
      camera.position.y += Math.sin(t * 0.093) * far;
    }
    camera.lookAt(focus.x, 0, focus.z - 1);
  } else {
    return showHero(t);
  }
  state.mobs.forEach((a, i) => {
    let g = enemies[i];
    if (g) ail(g, a, t);
    const near =
      Math.abs(a.x - me.x) < camera.aspect * 21 + 4 &&
      Math.abs(a.z - me.z) < 36;
    // Quái chỉ dựng khi người chơi tới gần
    if (!g) {
      if (!near || a.hp <= 0) return;
      if (a.kind === "wolf") {
        g = model(null, false, 0);
        batchParts(g);
        const mark = levelMark(a.lv);
        mark.position.y = 2.1;
        g.add(mark);
      } else {
        const title = a.b
          ? "Kình Đá"
          : a.boss
            ? bossName(a.land)
            : "Thủ lĩnh " + world.names[a.kind];
        g = foe(a, title + " · Lv " + a.lv);
        scene.add(g);
      }
      enemies[i] = g;
      g.position.set(a.x, 0, a.z);
    }
    // Xác nằm lại khoảng ba giây rồi chìm xuống đất
    const dead = a.hp <= 0 && a.sleep > 0;
    if (!dead) g.fellAt = 0;
    else g.fellAt ||= g.visible ? t : -1;
    const lying = dead && g.fellAt > 0 ? (t - g.fellAt) / 1000 : Infinity;
    if (g.foe) {
      g.visible = near && (a.hp > 0 || lying < 3.3);
      if (!g.visible) {
        g.position.set(a.x, 0, a.z);
        return;
      }
      if (dead) return g.fall(lying);
      goalPosition.set(a.x, 0, a.z);
      const dx = a.x - g.position.x,
        dz = a.z - g.position.z,
        moving = Math.hypot(dx, dz) > 0.02;
      if (Math.hypot(me.x - a.x, me.z - a.z) < 8)
        g.face(Math.atan2(me.x - a.x, me.z - a.z));
      else if (moving) g.face(Math.atan2(dx, dz));
      if (g.position.distanceToSquared(goalPosition) > 9)
        g.position.copy(goalPosition);
      else g.position.lerp(goalPosition, mix);
      // Đông cứng thì giữ nguyên giờ của động tác
      g.late = (g.late || 0) + (a.ail & 1 ? dt : 0);
      g.update(t - g.late, a, a.max, moving, i);
      return;
    }
    g.visible =
      (a.hp > 0 || (g.userData.asset && lying < 3.3)) &&
      Math.abs(a.x - me.x) < camera.aspect * 21 + 4 &&
      Math.abs(a.z - me.z) < 36;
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
    if (g.position.distanceToSquared(goalPosition) > 4)
      g.position.copy(goalPosition);
    else g.position.lerp(goalPosition, mix);
    if (g.userData.asset) {
      const moving = g.position.distanceToSquared(goalPosition) > 0.0002;
      g.late = (g.late || 0) + (a.ail & 1 ? dt : 0);
      g.animate(t - g.late, moving, a.cd || 0, a.hp <= 0);
      g.bar.scale.x = Math.max(0, a.hp / a.max);
      g.bar.position.x = (g.bar.scale.x - 1) * 0.565;
      if (a.hp > 0) g.demon.rotation.y = Math.atan2(me.x - a.x, me.z - a.z);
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
    aimRing.position.set(body.position.x, 0.14, body.position.z);
    aimRing.scale.setScalar(
      (prey.boss || prey.b ? 2.4 : 1) * (1 + 0.06 * Math.sin(t * 0.008)),
    );
    aimRing.rotation.y = t * 0.002;
  }
  for (const g of ground.values()) {
    const age = (t - g.born) / 1000;
    g.rotation.y = 0;
    g.position.y =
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
