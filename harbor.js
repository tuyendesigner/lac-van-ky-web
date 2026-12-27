import * as T from "three";
import { GLTFLoader } from "./loaders/GLTFLoader.js";
import { shadowMap } from "./classic.js";

export function nameTag(text) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 72;
  const c = canvas.getContext("2d");
  c.font = "600 34px system-ui";
  c.textAlign = "center";
  c.lineWidth = 7;
  c.strokeStyle = "#0b1118";
  c.strokeText(text, 256, 47);
  c.fillStyle = "#ffdc92";
  c.fillText(text, 256, 47);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const tag = new T.Sprite(
    new T.SpriteMaterial({ map, transparent: true, depthTest: false }),
  );
  tag.scale.set(4.1, 0.576, 1);
  tag.renderOrder = 5;
  return tag;
}

// Ánh sáng đã nướng vào họa tiết nên dùng vật liệu không tính đèn.
function baked(material) {
  const flat = new T.MeshBasicMaterial({ map: material.map });
  flat.map.anisotropy = 4;
  material.dispose();
  return flat;
}

// Rương kho dựng bằng khối: thùng gỗ, nắp vòm, đai và khóa đồng
function chest() {
  const g = new T.Group(),
    wood = 0x7a4a2a,
    brass = 0xd9a24a;
  const add = (geo, color, x, y, z) => {
    const o = new T.Mesh(geo, new T.MeshLambertMaterial({ color }));
    o.position.set(x, y, z);
    g.add(o);
    return o;
  };
  add(new T.BoxGeometry(1.7, 0.12, 1.1), 0x4a4e55, 0, 0.06, 0);
  add(new T.BoxGeometry(1.5, 0.62, 0.9), wood, 0, 0.43, 0);
  add(
    new T.CylinderGeometry(0.45, 0.45, 1.5, 16, 1, false, 0, Math.PI),
    0x8d5833,
    0,
    0.74,
    0,
  ).rotation.set(0, 0, Math.PI / 2);
  for (const x of [-0.52, 0, 0.52]) {
    add(new T.BoxGeometry(0.1, 0.64, 0.94), brass, x, 0.43, 0);
    add(
      new T.CylinderGeometry(0.47, 0.47, 0.1, 16, 1, false, 0, Math.PI),
      brass,
      x,
      0.74,
      0,
    ).rotation.set(0, 0, Math.PI / 2);
  }
  add(new T.BoxGeometry(1.54, 0.07, 0.94), brass, 0, 0.74, 0);
  add(new T.BoxGeometry(0.24, 0.28, 0.08), 0xffd98a, 0, 0.68, 0.49);
  add(new T.BoxGeometry(0.06, 0.12, 0.1), 0x2a1c12, 0, 0.66, 0.5);
  return g;
}

// Đài dịch chuyển: bệ đá thấp hai bậc, bốn trụ đèn, vòng chữ sáng và lõi tinh thể lơ lửng
function teleport() {
  const g = new T.Group();
  const add = (geo, material, x, y, z) => {
    const o = new T.Mesh(geo, material);
    o.position.set(x, y, z);
    g.add(o);
    return o;
  };
  const stone = new T.MeshLambertMaterial({ color: 0x8c8a86 }),
    dark = new T.MeshLambertMaterial({ color: 0x4a5560 }),
    brass = new T.MeshLambertMaterial({ color: 0xd9a24a }),
    glow = new T.MeshBasicMaterial({ color: 0x8ff2ff }),
    light = (opacity) =>
      new T.MeshBasicMaterial({
        color: 0x7fe8ff,
        transparent: true,
        opacity,
        blending: T.AdditiveBlending,
        depthWrite: false,
        side: T.DoubleSide,
      });
  add(new T.CylinderGeometry(2.1, 2.25, 0.08, 40), dark, 0, 0.04, 0);
  add(new T.CylinderGeometry(1.75, 1.85, 0.08, 40), stone, 0, 0.11, 0);
  for (const r of [1.68, 1.12])
    add(new T.TorusGeometry(r, 0.03, 6, 56), glow, 0, 0.16, 0).rotation.x =
      Math.PI / 2;
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2,
      x = Math.sin(a) * 1.95,
      z = Math.cos(a) * 1.95;
    add(new T.CylinderGeometry(0.12, 0.17, 1.1, 6), dark, x, 0.6, z);
    add(new T.CylinderGeometry(0.19, 0.19, 0.08, 6), brass, x, 1.16, z);
    add(new T.OctahedronGeometry(0.17), glow, x, 1.42, z).scale.y = 1.5;
  }
  const column = add(
      new T.CylinderGeometry(1.05, 1.25, 3.2, 32, 1, true),
      light(0.13),
      0,
      1.7,
      0,
    ),
    rings = [0.95, 1.25].map((r, i) =>
      add(new T.TorusGeometry(r, 0.035, 6, 48), brass, 0, 1.9 + i * 0.1, 0),
    ),
    core = add(new T.OctahedronGeometry(0.36), glow, 0, 1.95, 0);
  core.scale.y = 1.6;
  g.animate = (t) => {
    core.rotation.y = t * 0.0011;
    core.position.y = 1.95 + 0.1 * Math.sin(t * 0.0018);
    rings[0].rotation.set(t * 0.0007, t * 0.0011, 0);
    rings[1].rotation.set(1.1 - t * 0.0006, 0, t * 0.0009);
    column.material.opacity = 0.12 + 0.05 * Math.sin(t * 0.0025);
  };
  return g;
}
// Bia Thăng Hạng: phiến đá cao trên bệ tròn, năm viên ngọc sáng dần theo hạng của người chơi
function stele() {
  const g = new T.Group();
  const add = (geo, material, x, y, z) => {
    const o = new T.Mesh(geo, material);
    o.position.set(x, y, z);
    g.add(o);
    return o;
  };
  const stone = new T.MeshLambertMaterial({ color: 0x5d6a72 }),
    dark = new T.MeshLambertMaterial({ color: 0x35424b }),
    brass = new T.MeshLambertMaterial({ color: 0xd9a24a });
  add(new T.CylinderGeometry(0.95, 1.05, 0.14, 8), dark, 0, 0.07, 0);
  add(new T.CylinderGeometry(0.72, 0.8, 0.14, 8), stone, 0, 0.2, 0);
  const shape = new T.Shape();
  shape.moveTo(-0.46, 0);
  shape.lineTo(-0.54, 1.75);
  shape.lineTo(-0.3, 2.15);
  shape.lineTo(0, 2.42);
  shape.lineTo(0.3, 2.15);
  shape.lineTo(0.54, 1.75);
  shape.lineTo(0.46, 0);
  add(
    new T.ExtrudeGeometry(shape, {
      depth: 0.2,
      bevelSize: 0.04,
      bevelThickness: 0.04,
      bevelSegments: 1,
    }),
    stone,
    0,
    0.27,
    -0.1,
  );
  // Hai lưỡi hái đồng bắt chéo phía trên
  for (const side of [-1, 1]) {
    const pole = add(
      new T.CylinderGeometry(0.025, 0.025, 1.5, 6),
      brass,
      side * 0.02,
      1.9,
      0.17,
    );
    pole.rotation.z = side * 0.62;
    const edge = add(
      new T.TorusGeometry(0.34, 0.04, 5, 16, 1.7),
      brass,
      side * -0.28,
      2.2,
      0.17,
    );
    edge.rotation.set(0, side < 0 ? Math.PI : 0, 1.2);
  }
  const gems = [0, 1, 2, 3, 4].map((i) =>
    add(
      new T.OctahedronGeometry(0.1),
      new T.MeshBasicMaterial({ color: 0x223038 }),
      0,
      0.55 + i * 0.24,
      0.18,
    ),
  );
  const halo = add(
    new T.TorusGeometry(0.86, 0.025, 6, 48),
    new T.MeshBasicMaterial({ color: 0x7fe8a8 }),
    0,
    0.3,
    0,
  );
  halo.rotation.x = Math.PI / 2;
  g.animate = (t, me) => {
    const tier = me?.trial?.[0] || 0;
    gems.forEach((o, i) => {
      o.rotation.y = t * 0.001;
      o.material.color.setHex(i < tier ? 0x8affc0 : 0x223038);
    });
    halo.position.y = 0.3 + 0.05 * Math.sin(t * 0.002);
  };
  return g;
}
const props = { vault: chest, teleport, trial: stele };

// Khi thiếu GLB vẫn có nền, nhà và người để chơi tiếp.
function fallback(folk) {
  const root = new T.Group();
  const add = (parent, geo, color, x, y, z) => {
    const o = new T.Mesh(geo, new T.MeshLambertMaterial({ color }));
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  add(root, new T.CylinderGeometry(13, 6, 8, 40), 0x77736a, 0, -4, 0);
  for (const [x, z, c] of [
    [-6.4, -6.1, 0x3f6470],
    [6.5, -5.9, 0x6b4a42],
    [-8, 3.6, 0x2f7a70],
  ]) {
    add(root, new T.BoxGeometry(4.6, 2.6, 3.4), 0x8c6a4b, x, 1.3, z);
    add(root, new T.ConeGeometry(3.9, 1.7, 4), c, x, 3.4, z).rotation.y =
      Math.PI / 4;
  }
  add(root, new T.BoxGeometry(3.4, 0.12, 7), 0x7a5a3e, 0, 0.02, 13.2);
  const people = Object.fromEntries(
    folk.map((f, i) => {
      if (f.id in props) return [f.id, props[f.id]()];
      const g = new T.Group();
      add(
        g,
        new T.CylinderGeometry(0.18, 0.34, 1.45, 10),
        [0x33507e, 0x2f7a70, 0x6a4027][i % 3],
        0,
        0.72,
        0,
      );
      add(g, new T.SphereGeometry(0.15, 12, 9), 0xd79e77, 0, 1.62, 0);
      return [f.id, g];
    }),
  );
  return { root, people };
}

export async function loadHarbor(island, folk) {
  let root,
    people,
    asset = true;
  try {
    const res = await fetch("./assets/ben-muc.glb", {
      signal: AbortSignal.timeout(90000),
    });
    if (!res.ok) throw Error("HTTP " + res.status);
    const gltf = await new GLTFLoader().parseAsync(
      await res.arrayBuffer(),
      "./assets/",
    );
    root = gltf.scene;
    root.traverse((o) => {
      if (o.isMesh) o.material = baked(o.material);
    });
    people = Object.fromEntries(
      folk.map(({ id }) => {
        if (id in props) return [id, props[id]()];
        const body = root.getObjectByName(id);
        if (!body) throw Error("Thiếu nhân vật " + id);
        return [id, body];
      }),
    );
  } catch (error) {
    console.warn("Dùng thị trấn dự phòng", error);
    asset = false;
    ({ root, people } = fallback(folk));
  }
  const group = new T.Group();
  group.position.set(island.x, 0, island.z);
  group.add(root);
  const actors = folk.map((f) => {
    const g = new T.Group(),
      body = people[f.id];
    body.removeFromParent();
    body.position.set(0, 0, 0);
    g.add(body);
    const shadow = new T.Mesh(
      new T.PlaneGeometry(1.5, 1.5),
      new T.MeshBasicMaterial({
        map: shadowMap,
        transparent: true,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    const tag = nameTag(f.name);
    tag.position.y = f.id === "teleport" ? 3.6 : f.id === "trial" ? 3.1 : 2.35;
    g.add(shadow, tag);
    g.position.set(f.x - island.x, 0, f.z - island.z);
    body.rotation.y = f.turn;
    group.add(g);
    return { body, folk: f };
  });
  group.userData.asset = asset;
  // Dân làng thở nhẹ và quay mặt về người chơi khi lại gần.
  group.animate = (t, dt, me) => {
    const k = 1 - Math.exp(-dt / 180);
    actors.forEach(({ body, folk: f }, i) => {
      const dx = me.x - f.x,
        dz = me.z - f.z;
      if (f.id === "teleport") return body.animate(t);
      if (f.id === "trial") return body.animate(t, me);
      if (f.id === "vault") return;
      const goal = Math.hypot(dx, dz) < 4.5 ? Math.atan2(dx, dz) : f.turn;
      const diff = Math.atan2(
        Math.sin(goal - body.rotation.y),
        Math.cos(goal - body.rotation.y),
      );
      body.rotation.y += diff * k;
      body.scale.y = 1 + 0.009 * Math.sin(t * 0.0021 + i * 2);
      body.rotation.z = 0.012 * Math.sin(t * 0.0013 + i);
    });
  };
  return group;
}
