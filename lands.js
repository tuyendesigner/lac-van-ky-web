import * as T from "three";
import { GLTFLoader } from "./loaders/GLTFLoader.js";
import { shadowMap } from "./classic.js";
import { nameTag } from "./harbor.js";

const loader = new GLTFLoader();
async function load(file, timeout = 90000) {
  const res = await fetch("./assets/" + file + ".glb", {
    signal: AbortSignal.timeout(timeout),
  });
  if (!res.ok) throw Error("HTTP " + res.status);
  return loader.parseAsync(await res.arrayBuffer(), "./assets/");
}
// Không khí từng vùng: nền trời, sương, màu nắng cho nhân vật
export const moods = [
  { sky: 0x9c7a78, fog: 0xb8928a, sun: 0xffb27a, power: 2.9 },
  { sky: 0x2b3b63, fog: 0x50658f, sun: 0xb9d2ff, power: 2.3 },
  { sky: 0x0f2226, fog: 0x1f4345, sun: 0x9ff5df, power: 1.9 },
  { sky: 0xb9b3a4, fog: 0xcfc8b6, sun: 0xffe2b0, power: 2.8 },
  { sky: 0x9a8488, fog: 0xb79c9c, sun: 0xffc496, power: 2.8 },
  { sky: 0x71818b, fog: 0x88969f, sun: 0xffcf96, power: 2.8 },
  { sky: 0x566c8c, fog: 0x7c92ae, sun: 0xe6ecff, power: 2.6 },
  { sky: 0x050f16, fog: 0x0a2029, sun: 0xb8fff0, power: 2 },
];
const tint = [
  {
    grass: [0x5f7a34, 0x86913f, 0x46602f],
    flowers: [0xd0404f, 0xf7b7c8, 0x6a63c9, 0xffd76a],
  },
  {
    grass: [0x3d6f86, 0x6fa7b0, 0x31506f],
    flowers: [0x9ce9ff, 0xb7a4ff, 0xf6f1cf],
  },
  {
    grass: [0x2f6b5a, 0x24504a, 0x4f7a4a],
    flowers: [0x7dffe0, 0xb58cff],
  },
  {
    grass: [0x8a8f5a, 0xa39b66, 0x6f7a52],
    flowers: [0xf2efe2, 0xd9a64e, 0xb8473c],
  },
  {
    grass: [0x65803a, 0x8c9642, 0x4d6a33],
    flowers: [0xf7b7c8, 0xfff0f0, 0xe0506a, 0xffd76a],
  },
  {
    grass: [0x55742f, 0x7d8a38, 0x46602f],
    flowers: [0x4f62d0, 0xd0404f, 0xf4ecd0, 0xffc94a],
  },
  {
    grass: [0x3f7a62, 0x67a088, 0x35605e],
    flowers: [0x9ce9ff, 0xf6f1cf, 0xb7a4ff],
  },
];
// Vị trí nhân vật, dùng để khoét chấm phần cảnh che giữa máy quay và nhân vật.
export const hero = { value: new T.Vector3() };
export function seeThrough(material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.hero = hero;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSpot;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 spot = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          spot = instanceMatrix * spot;
        #endif
        vSpot = (modelMatrix * spot).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vSpot;\nuniform vec3 hero;",
      )
      .replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
        vec3 toHero = hero - cameraPosition;
        float along = dot(vSpot - cameraPosition, toHero) / dot(toHero, toHero);
        if (along < 0.985 && vSpot.y > 0.35) {
          float gap = length(vSpot - cameraPosition - toHero * along);
          float keep = smoothstep(1.2, 2.5, gap) * 0.86 + 0.14;
          vec2 cell = mod(floor(gl_FragCoord.xy), 4.0);
          float dither = fract((cell.x + cell.y * 4.0) * 0.4375 + 0.03125);
          if (dither > keep) discard;
        }`,
      );
  };
  return material;
}
function baked(source) {
  const m = new T.MeshBasicMaterial({ map: source.map });
  m.map.anisotropy = 4;
  source.dispose();
  return m;
}
// Nền rộng: ảnh nướng giữ màu và nắng, vân cỏ và vân đá lặp theo mặt nạ nên nhìn gần vẫn nét.
const tiles = {};
function tile(file) {
  if (tiles[file]) return tiles[file];
  const map = new T.TextureLoader().load("./assets/" + file + ".jpg");
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return (tiles[file] = map);
}
function bakedGround(source) {
  const mask = source.emissiveMap,
    m = baked(source);
  if (!mask) return m;
  mask.colorSpace = T.NoColorSpace;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      mask: { value: mask },
      soil: { value: tile("nen-dat") },
      slab: { value: tile("nen-da") },
    });
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vPlan;")
      .replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nvPlan = (modelMatrix * vec4(transformed, 1.0)).xz;",
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec2 vPlan;\nuniform sampler2D mask, soil, slab;",
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        float stone = texture2D(slab, vPlan * 0.152).r;
        float earth = texture2D(soil, vPlan * 0.24).r;
        float paved = smoothstep(0.36, 0.6, texture2D(mask, vMapUv).r + (stone - 0.62) * 0.3);
        diffuseColor.rgb *= mix(earth * 2.15, stone * 1.6, paved);`,
      );
  };
  return m;
}

// Chia vật nhân bản thành ô 18 m để chỉ vẽ phần quanh người chơi.
const CELL = 18;
function scatter(geometry, material, list) {
  const cells = new Map(),
    dummy = new T.Object3D();
  for (const o of list) {
    const key = Math.floor(o.x / CELL) * 1000 + Math.floor(o.z / CELL);
    if (!cells.has(key)) cells.set(key, []);
    cells.get(key).push(o);
  }
  return [...cells.values()].map((items) => {
    const batch = new T.InstancedMesh(geometry, material, items.length);
    let cx = 0,
      cz = 0;
    items.forEach((o, i) => {
      dummy.position.set(o.x, o.y || 0, o.z);
      dummy.rotation.set(0, o.turn || 0, 0);
      if (o.scale) dummy.scale.set(...o.scale);
      else dummy.scale.setScalar(o.s);
      dummy.updateMatrix();
      batch.setMatrixAt(i, dummy.matrix);
      if (o.color) batch.setColorAt(i, o.color);
      cx += o.x / items.length;
      cz += o.z / items.length;
    });
    batch.computeBoundingSphere();
    batch.userData.at = [cx, cz];
    return batch;
  });
}
function laneGap(x, z, [[ax, az], [bx, bz], w]) {
  const dx = bx - ax,
    dz = bz - az,
    t = Math.max(
      0,
      Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)),
    );
  return Math.hypot(x - ax - t * dx, z - az - t * dz) - w;
}

// Cỏ rậm và hoa dại, chừa lối đi, sân, bãi quái và vật cản.
function meadow(island, land, world, thin) {
  let seed = 313 + island.land * 91;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const blade = new T.BufferGeometry(),
    v = [];
  for (const [x, lean, h] of [
    [-0.24, -0.2, 0.75],
    [-0.14, 0.07, 0.95],
    [-0.04, -0.09, 1.05],
    [0.05, 0.1, 0.9],
    [0.15, -0.04, 1],
    [0.24, 0.2, 0.72],
  ])
    v.push(x - 0.035, 0, 0, x + 0.035, 0, 0, x + lean, h, lean * 0.5);
  blade.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  const shade = Array.from({ length: v.length / 3 }, (_, i) =>
    i % 3 === 2 ? [1.15, 1.15, 1.05] : [0.42, 0.45, 0.5],
  ).flat();
  blade.setAttribute("color", new T.Float32BufferAttribute(shade, 3));
  const solid = new Map();
  for (const [x, z, r] of world.blocks) {
    if (Math.hypot(x - island.x, z - island.z) > island.r + 2) continue;
    const u = x - island.x,
      w = z - island.z;
    for (let i = Math.floor(u - r); i <= u + r; i++)
      for (let j = Math.floor(w - r); j <= w + r; j++) {
        const key = i * 1000 + j;
        if (!solid.has(key)) solid.set(key, []);
        solid.get(key).push([u, w, r * 0.85]);
      }
  }
  const count = Math.floor(island.r ** 2 * Math.PI * (thin ? 3.3 : 6.5)),
    [ax, az, ar] = land.arena,
    { grass: greens, flowers } = tint[island.land],
    blades = [],
    petals = [];
  for (let tries = 0; blades.length < count && tries < count * 3; tries++) {
    const a = rand() * Math.PI * 2,
      d = (island.r + 0.4) * Math.sqrt(rand()),
      x = Math.cos(a) * d,
      z = Math.sin(a) * d;
    if (
      Math.hypot(x, z - 3) < land.plaza + 0.2 ||
      Math.hypot(x - ax, z - az) < ar + 0.2 ||
      land.lanes.some((l) => laneGap(x, z, l) < -0.3) ||
      land.camps.some(
        ([u, w]) =>
          Math.hypot(x - u, z - w) < land.radius * (0.7 + rand() * 0.3),
      )
    )
      continue;
    // Mọc thành khóm để có chỗ rậm chỗ thưa
    const clump = Math.sin(x * 0.9 + 2) * Math.cos(z * 0.8) + rand() * 1.1;
    if (clump < 0.05) continue;
    if (
      solid
        .get(Math.floor(x) * 1000 + Math.floor(z))
        ?.some(([u, w, r]) => Math.hypot(x - u, z - w) < r)
    )
      continue;
    const h = 0.28 + rand() * 0.34 + Math.max(0, clump - 0.8) * 0.22;
    blades.push({
      x,
      z,
      turn: rand() * Math.PI,
      scale: [1.25, h, 1],
      color: new T.Color(greens[blades.length % 3]).multiplyScalar(
        0.85 + rand() * 0.4,
      ),
    });
    if (blades.length % 5 === 0) {
      const patch = Math.floor(
        (Math.sin(x * 0.4) + Math.cos(z * 0.37) + 2) * 1.7,
      );
      petals.push({
        x: x + rand() * 0.2,
        y: h * 0.95,
        z: z + rand() * 0.2,
        s: 1,
        color: new T.Color(flowers[patch % flowers.length]),
      });
    }
  }
  return [
    ...scatter(
      blade,
      new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }),
      blades,
    ),
    ...scatter(
      new T.OctahedronGeometry(0.075),
      new T.MeshBasicMaterial(),
      petals,
    ),
  ];
}

// Vật trang trí thay thế khi thiếu tệp
function stand(kind) {
  const geo = [
    new T.ConeGeometry(0.9, 2.4, 6).translate(0, 1.2, 0),
    new T.CylinderGeometry(0.35, 0.45, 1.6, 6).translate(0, 0.8, 0),
    new T.ConeGeometry(0.3, 1.2, 5).translate(0, 0.6, 0),
    new T.DodecahedronGeometry(0.7).translate(0, 0.3, 0),
  ][kind];
  return new T.Mesh(
    geo,
    new T.MeshLambertMaterial({
      color: [0xb06a7a, 0x8a8174, 0x6f8f6a, 0x6a6e72][kind],
    }),
  );
}
// Hầm Chuông Chìm: ánh sáng và bóng nướng sẵn, vật trang trí đặt đúng sơ đồ
async function loadVault(island, world) {
  const land = world.lands[island.land],
    group = new T.Group(),
    chunks = [],
    items = world.items.filter((i) => i[0] === island.land);
  let asset = true;
  const spread = (kind, geometry, material) =>
    chunks.push(
      ...scatter(
        geometry,
        material,
        items
          .filter((i) => i[1] === kind)
          .map(([, , x, z, s, turn]) => ({ x, z, s, turn })),
      ),
    );
  try {
    const gltf = await load(land.file),
      parts = {};
    for (const o of [...gltf.scene.children]) {
      o.material = baked(o.material);
      if (o.name !== "ground") seeThrough(o.material);
      parts[o.name] = o;
    }
    for (const name of ["ground", "walls", "landmark"]) group.add(parts[name]);
    for (let k = 0; k < 4; k++)
      spread(k, parts["p" + k].geometry, parts["p" + k].material);
  } catch (error) {
    console.warn("Dùng cảnh dự phòng " + island.name, error);
    asset = false;
    group.clear();
    chunks.length = 0;
    const stone = new T.MeshLambertMaterial({ color: 0x4c6b70 });
    for (const [x, z, r] of land.rooms) {
      const o = new T.Mesh(new T.CircleGeometry(r, 28), stone);
      o.rotation.x = -Math.PI / 2;
      o.position.set(x, 0.01, z);
      group.add(o);
    }
    for (const [a, b, c, d] of land.halls) {
      const o = new T.Mesh(new T.PlaneGeometry(b - a, d - c), stone);
      o.rotation.x = -Math.PI / 2;
      o.position.set((a + b) / 2, 0, (c + d) / 2);
      group.add(o);
    }
    for (let k = 0; k < 4; k++) {
      const o = stand(k);
      spread(k, o.geometry, o.material);
    }
  }
  group.add(...chunks);
  // Đốm lân tinh bay trên mặt nước, chỉ trong phòng
  let seed = 77;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const dots = land.rooms.flatMap(([x, z, r]) =>
    Array.from({ length: r * 9 }, () => {
      const a = rand() * 6.28,
        d = r * 0.9 * Math.sqrt(rand());
      return [x + Math.cos(a) * d, 0.3 + rand() * 2.6, z + Math.sin(a) * d];
    }).flat(),
  );
  const motes = new T.Points(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.Float32BufferAttribute(dots, 3),
    ),
    new T.PointsMaterial({
      color: 0x7dffe8,
      size: 0.09,
      transparent: true,
      opacity: 0.8,
    }),
  );
  group.add(motes);
  group.animate = (t) => {
    motes.position.y = Math.sin(t * 0.0008) * 0.35;
    motes.material.opacity = 0.6 + 0.25 * Math.sin(t * 0.0021);
  };
  group.userData.asset = asset;
  return group;
}
export async function loadLand(island, world, thin) {
  if (world.lands[island.land].vault) return loadVault(island, world);
  const land = world.lands[island.land],
    group = new T.Group(),
    parts = {};
  let asset = true;
  try {
    const gltf = await load(land.file);
    for (const o of [...gltf.scene.children]) {
      o.material =
        o.name === "ground" ? bakedGround(o.material) : baked(o.material);
      if (o.name === "landmark" || /^p\d/.test(o.name)) seeThrough(o.material);
      parts[o.name] = o;
    }
    if (!parts.ground || !parts.p3) throw Error("Thiếu phần cảnh");
  } catch (error) {
    console.warn("Dùng cảnh dự phòng " + island.name, error);
    asset = false;
    parts.ground = new T.Mesh(
      new T.CylinderGeometry(island.r + 1, island.r / 2, 12, 64).translate(
        0,
        -6,
        0,
      ),
      new T.MeshLambertMaterial({ color: tint[island.land].grass[0] }),
    );
    for (let k = 0; k < 4; k++) parts["p" + k] = stand(k);
    parts.landmark = new T.Group();
    for (const [x, z, r] of land.solid) {
      const o = stand(3);
      o.position.set(x, 0.6, z);
      o.scale.setScalar(r * 1.3);
      parts.landmark.add(o);
    }
  }
  for (const name of ["ground", "cliff", "plaza", "arena", "landmark"])
    if (parts[name]) group.add(parts[name]);
  const items = world.items.filter((i) => i[0] === island.land);
  let seed = 5;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rocks = [],
    rim = Math.round(island.r * 3.7);
  // Đá viền quanh mép, trừ các lối vào
  for (let i = 0; i < rim; i++) {
    const a = (i / rim) * Math.PI * 2,
      x = Math.cos(a) * (island.r + 0.7),
      z = Math.sin(a) * (island.r + 0.7);
    if (land.entries.some(([u, w]) => Math.hypot(x - u, z - w) < 3.7)) continue;
    rocks.push([0, 3, x, z, 0.95 + rand() * 0.6, rand() * 6.28]);
  }
  const chunks = [];
  for (let kind = 0; kind < 4; kind++) {
    const source = parts["p" + kind],
      list = items.filter((i) => i[1] === kind);
    if (kind === 3) list.push(...rocks);
    chunks.push(
      ...scatter(
        source.geometry,
        source.material,
        list.map(([, , x, z, s, turn]) => ({
          x,
          z,
          s,
          turn,
          color: new T.Color().setScalar(0.86 + rand() * 0.24),
        })),
      ),
    );
  }
  // Bóng tròn dưới chân vật trang trí
  chunks.push(
    ...scatter(
      new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({
        map: shadowMap,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      }),
      items.map(([, kind, x, z, s]) => ({
        x: x + 0.15,
        y: 0.03,
        z: z - 0.1,
        s: s * [4, 2, 2.2, 2.6][kind],
      })),
    ),
    ...meadow(island, land, world, thin),
  );
  // Lửa trại và cờ ở rìa mỗi bãi quái
  const fire = bestiary?.camp?.[0];
  if (fire)
    for (const [x, z] of land.camps) {
      const o = fire.clone(),
        d = Math.hypot(x, z - 3);
      o.position.set(
        x + (x / d) * land.radius * 0.72,
        0,
        z + ((z - 3) / d) * land.radius * 0.72,
      );
      group.add(o);
    }
  group.add(...chunks);
  // Đốm sáng bay lơ lửng
  const dots = [];
  for (let i = 0; i < island.r * 9; i++) {
    const a = rand() * 6.28,
      d = island.r * Math.sqrt(rand());
    dots.push(Math.cos(a) * d, 0.5 + rand() * 4, Math.sin(a) * d);
  }
  const motes = new T.Points(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.Float32BufferAttribute(dots, 3),
    ),
    new T.PointsMaterial({
      color: [
        0xffc9d6, 0xa9dcff, 0x7dffe0, 0xffe7ad, 0xffc9d6, 0xffe0a0, 0xa9f0ff,
      ][island.land],
      size: 0.1,
      transparent: true,
      opacity: 0.85,
    }),
  );
  group.add(motes);
  group.animate = (t, me) => {
    motes.rotation.y = t * 0.00002;
    motes.position.y = Math.sin(t * 0.0009) * 0.3;
    const x = me.x - island.x,
      z = me.z - island.z;
    for (const c of chunks) {
      const [u, w] = c.userData.at;
      c.visible = Math.abs(u - x) < 42 && Math.abs(w - z) < 36;
    }
  };
  group.userData.asset = asset;
  return group;
}

// Cổng dịch chuyển: vòng sáng trên mặt đất và cột sáng mờ
export function buildPortal(portal) {
  const g = new T.Group();
  g.position.set(portal.x, 0, portal.z);
  const glow = (geo, opacity) => {
    const o = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({
        color: portal.need < 8 ? 0x7df5da : 0xffe3a0,
        transparent: true,
        opacity,
        side: T.DoubleSide,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    g.add(o);
    return o;
  };
  const rings = [1.15, 0.8].map((r, i) => {
    const o = glow(new T.RingGeometry(r, r + 0.13, 6 + i * 2), 0.9);
    o.rotation.x = -Math.PI / 2;
    o.position.y = 0.06 + i * 0.02;
    return o;
  });
  const beam = glow(new T.CylinderGeometry(1.05, 0.9, 3.4, 20, 1, true), 0.16);
  beam.position.y = 1.7;
  g.animate = (t) => {
    rings[0].rotation.z = t * 0.0006;
    rings[1].rotation.z = -t * 0.001;
    beam.material.opacity = 0.13 + 0.06 * Math.sin(t * 0.003);
  };
  return g;
}

// ---------- Quái ----------
let bestiary = null;
export async function loadBestiary() {
  const found = {};
  await Promise.all(
    ["quai", "quai-moi"].map(async (file) => {
      try {
        const gltf = await load(file);
        // Các phần của một loài dùng chung một vật liệu
        const flats = new Map();
        for (const o of gltf.scene.children) {
          if (!flats.has(o.material)) flats.set(o.material, baked(o.material));
          o.material = flats.get(o.material);
          (found[o.name.split("_")[0]] ||= []).push(o);
        }
      } catch (error) {
        console.warn("Dùng quái dự phòng cho " + file, error);
      }
    }),
  );
  bestiary = found;
}
const names = ["Chúa Hồ Đèn", "Tinh Thạch Vương", "Mẫu Bướm Tối", "Kẻ Xóa Tên"];
names[4] = "Nấm Chúa Đào Hoa";
names[6] = "Ong Chúa Tinh Vân";
names[7] = "Người Giữ Chuông Chìm";
export const bossName = (land) => names[land];
// Kiểu cử động, cỡ, chiều cao thanh máu, màu dự phòng
const looks = {
  fox: ["run", 1.15, 2, 0xd87a3c],
  golem: ["walk", 1.05, 2.35, 0x5a78b0],
  moth: ["fly", 1.1, 2.05, 0x6a55a0],
  monk: ["walk", 1.1, 2.3, 0x5d6070],
  sprout: ["hop", 1.05, 1.95, 0xb25c86],
  goblin: ["walk", 1.15, 1.7, 0x8e9a4c],
  shroom: ["hop", 1.15, 1.5, 0xa83a32],
  wasp: ["fly", 1.2, 1.8, 0xe8a53a],
  skeleton: ["walk", 1.1, 2.2, 0xddd2b4],
  minotaur: ["walk", 1.15, 2.7, 0x6e4230],
  cyclops: ["walk", 1.25, 2.6, 0x7f95a0],
};
// Số cấp trên đầu quái, mỗi cấp vẽ một lần rồi dùng chung
const marks = new Map();
function levelMark(lv) {
  if (!marks.has(lv)) {
    const canvas = document.createElement("canvas");
    canvas.width = 96;
    canvas.height = 40;
    const c = canvas.getContext("2d");
    c.font = "700 27px system-ui";
    c.textAlign = "center";
    c.lineWidth = 6;
    c.strokeStyle = "#0b1118";
    c.strokeText("Lv " + lv, 48, 29);
    c.fillStyle = "#f3e6c8";
    c.fillText("Lv " + lv, 48, 29);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    marks.set(
      lv,
      new T.SpriteMaterial({ map, transparent: true, depthTest: false }),
    );
  }
  const mark = new T.Sprite(marks.get(lv));
  mark.scale.set(1.08, 0.45, 1);
  mark.renderOrder = 5;
  mark.userData.shared = true;
  return mark;
}
// spec: { kind, land, boss, lead, b } từ danh sách quái của máy chủ
export { levelMark };
export function foe(spec, title) {
  const { kind, land } = spec,
    [style, base, tall, plain] = looks[kind],
    boss = !!(spec.boss || spec.b),
    crowned = boss || spec.lead;
  const g = new T.Group(),
    body = new T.Group(),
    bones = {};
  g.add(body);
  const source = bestiary?.[kind];
  if (source)
    for (const o of source) {
      const part = o.name.slice(kind.length + 1);
      if (part === "crown" && !crowned) continue;
      const copy = o.clone();
      if (boss) {
        copy.material = o.material.clone();
        copy.material.color.set(
          spec.b
            ? 0xffd2a0
            : ([0xffd0b0, 0xd8d0ff, 0xc8ffee, 0xffd9d0][land] ?? 0x9ff0dc),
        );
      }
      copy.userData.shared = true;
      bones[part] = copy;
      body.add(copy);
    }
  else {
    const o = new T.Mesh(
      new T.IcosahedronGeometry(0.6),
      new T.MeshLambertMaterial({ color: plain }),
    );
    o.position.y = 0.9;
    body.add(o);
  }
  const size = spec.b ? 1.9 : boss ? 2.6 : base * (spec.lead ? 1.38 : 1);
  body.scale.setScalar(size);
  // Nghiêng theo hướng mặt đang quay
  body.rotation.order = "YXZ";
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.7 * size, 1.7 * size),
    new T.MeshBasicMaterial({
      map: shadowMap,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.05;
  g.add(shadow);
  const health = new T.Group(),
    wide = boss ? 2.6 : spec.lead ? 1.6 : 1.1;
  health.position.y = tall * size + 0.12;
  health.rotation.x = -0.63;
  const bar = (color, w, h, z) => {
    const o = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ color }),
    );
    o.position.z = z;
    health.add(o);
    return o;
  };
  bar(0x1a1416, wide + 0.06, boss ? 0.2 : 0.125, 0);
  const life = bar(
    crowned ? 0xffa53a : 0xd34c2c,
    wide,
    boss ? 0.14 : 0.08,
    0.01,
  );
  g.add(health);
  let tag = null;
  if (crowned && title) {
    tag = nameTag(title);
    tag.position.y = tall * size + 0.6;
    tag.scale.multiplyScalar(boss ? 1.15 : 0.85);
    g.add(tag);
  }
  if (spec.lv && !tag) {
    const mark = levelMark(spec.lv);
    mark.position.y = tall * size + 0.36;
    g.add(mark);
    tag = mark;
  }
  // Vòng báo đòn dậm đất của trùm
  let slam = null;
  if (spec.boss) {
    slam = new T.Group();
    for (const [a, b, o] of [
      [0, 5, 0.22],
      [4.86, 5, 0.9],
    ]) {
      const m = new T.Mesh(
        new T.RingGeometry(a, b, 48),
        new T.MeshBasicMaterial({
          color: 0xff3a26,
          transparent: true,
          opacity: o,
          depthWrite: false,
        }),
      );
      m.rotation.x = -Math.PI / 2;
      m.position.y = 0.09;
      slam.add(m);
    }
    slam.visible = false;
    g.add(slam);
  }
  g.foe = true;
  g.tall = tall * size;
  g.struck = -1e9;
  // Đổ gục theo từng dáng, nằm lại rồi chìm xuống đất
  g.fall = (since) => {
    const drop = Math.min(1, since / 0.55),
      bounce = since > 0.55 ? Math.exp(-(since - 0.55) * 9) : 0,
      k = drop * drop - Math.abs(Math.sin((since - 0.55) * 14)) * 0.09 * bounce,
      sink = Math.max(0, since - 2.3) * 0.9;
    let y = 0.2 * k;
    health.visible = false;
    if (tag) tag.visible = false;
    if (slam) slam.visible = false;
    const limb = (name, x, z = 0) => {
      const b = bones[name];
      if (b) b.rotation.set(x * k, 0, z * k);
    };
    body.scale.setScalar(size);
    body.rotation.x = body.rotation.z = 0;
    if (style === "run") {
      body.rotation.z = 1.5 * k;
      y = 0.22 * k;
      for (let i = 0; i < 4; i++) limb("leg" + i, i % 2 ? 0.55 : -0.35);
      limb("tail", 0, -0.5);
      limb("head", 0.5);
    } else if (style === "fly") {
      body.rotation.set(-0.5 * k, body.rotation.y, 0.85 * k);
      y = -0.82 * k;
      limb("wingL", 0.2, 0.9);
      limb("wingR", -0.2, -0.5);
    } else if (style === "hop") {
      body.rotation.z = 1.5 * k;
      y = 0.32 * k;
      body.scale.set(size * (1 - 0.18 * k), size, size * (1 + 0.1 * k));
      limb("earL", 0.3, 0.7);
      limb("earR", 0.3, -0.7);
      limb("armL", -0.6, -0.8);
      limb("armR", -0.6, 0.8);
    } else {
      body.rotation.x = -1.5 * k;
      limb("legL", -0.35, 0.18);
      limb("legR", 0.12, -0.12);
      limb("armL", -0.7, 1.1);
      limb("armR", -0.35, -1.25);
    }
    body.position.y = y * size - sink;
    shadow.scale.setScalar(1 + 0.4 * k);
    shadow.material.opacity = Math.max(0, 1 - sink);
  };
  const upright = () => {
    health.visible = true;
    if (tag) tag.visible = true;
    body.rotation.x = body.rotation.z = 0;
    for (const n in bones) bones[n].rotation.set(0, 0, 0);
    shadow.scale.setScalar(1);
    shadow.material.opacity = 1;
  };
  g.update = (t, a, max, moving, phase) => {
    if (!health.visible) upright();
    const k = t * 0.001 + phase * 1.7,
      run = moving ? Math.sin(k * 11) * 0.6 : 0;
    // Nhịp đòn đánh: hồi chiêu bắt đầu từ 22
    const hit = a.cd > 14 ? Math.sin(((22 - a.cd) / 8) * Math.PI) : 0;
    const raise = a.warn ? 1 - a.warn / 26 : 0;
    let lift = Math.abs(run) * 0.06 + raise * 0.7,
      squash = 1;
    if (style === "run") {
      for (let i = 0; i < 4; i++)
        if (bones["leg" + i])
          bones["leg" + i].rotation.x = i % 3 === 0 ? run : -run;
      if (bones.tail) bones.tail.rotation.z = Math.sin(k * 2.6) * 0.22;
      if (bones.head)
        bones.head.rotation.x = hit * 0.7 + Math.sin(k * 1.7) * 0.05;
      body.rotation.x = hit * 0.28 - raise * 0.4;
    } else if (style === "fly") {
      const flap =
        Math.sin(k * (kind === "wasp" ? 42 : moving ? 17 : 10)) *
        (kind === "wasp" ? 0.4 : 0.62);
      if (bones.wingL) bones.wingL.rotation.z = -flap;
      if (bones.wingR) bones.wingR.rotation.z = flap;
      lift += Math.sin(k * 2.4) * 0.12;
      body.rotation.x = hit * 0.5;
    } else if (style === "hop") {
      const beat = moving ? Math.abs(Math.sin(k * 7)) : 0;
      lift = beat * 0.42 + hit * 0.3;
      squash = 1 + (moving ? (beat - 0.5) * 0.18 : Math.sin(k * 2.6) * 0.035);
      for (const [name, s] of [
        ["earL", -1],
        ["earR", 1],
      ])
        if (bones[name])
          bones[name].rotation.z = s * (Math.sin(k * 3) * 0.09 - beat * 0.3);
      if (bones.armL) bones.armL.rotation.x = -hit * 1.2;
      if (bones.armR) bones.armR.rotation.x = -hit * 1.4;
      body.rotation.x = hit * 0.35;
    } else {
      if (bones.legL) bones.legL.rotation.x = run;
      if (bones.legR) bones.legR.rotation.x = -run;
      if (bones.armL) bones.armL.rotation.x = -run * 0.6 - raise * 2.4;
      if (bones.armR)
        bones.armR.rotation.x = run * 0.6 - hit * 1.7 - raise * 2.4;
      body.rotation.x = hit * 0.18;
    }
    body.position.y = lift * size * 0.8;
    body.scale.set(
      size / Math.sqrt(squash),
      size * squash,
      size / Math.sqrt(squash),
    );
    if (bones.crown && kind === "golem") bones.crown.rotation.y = k * 0.8;
    // Giật lùi khi vừa trúng đòn
    const jolt = Math.max(0, 1 - (t - g.struck) / 190);
    body.rotation.x -= 0.34 * jolt * jolt * (boss ? 0.3 : 1);
    life.scale.x = Math.max(0, a.hp / max);
    life.position.x = ((life.scale.x - 1) * wide) / 2;
    if (slam) {
      slam.visible = !!a.warn;
      if (a.warn) slam.children[0].scale.setScalar(0.15 + 0.85 * raise);
    }
  };
  g.face = (angle) => (body.rotation.y = angle);
  g.userData.asset = source ? kind : null;
  return g;
}
