// Cảnh của 49 vùng (assets/dia-do), Vân Môn, cửa và người đứng ở đó. Chỗ đặt và lời thoại: thanh.js.
// Cảnh tô bằng màu đỉnh, không có ảnh: lưới "mau" nhận nắng và tô phẳng từng mặt, lưới "sang" tự phát sáng.
import * as T from "three";
import { GLTFLoader } from "./loaders/GLTFLoader.js";
import { MeshoptDecoder } from "./libs/meshopt_decoder.module.js";
import { clone } from "./utils/SkeletonUtils.js";
import { seeThrough } from "./lands.js";

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
// Mọi vùng dùng chung hai vật liệu
const dull = seeThrough(
    new T.MeshLambertMaterial({
      vertexColors: true,
      flatShading: true,
      side: T.DoubleSide,
    }),
  ),
  bright = seeThrough(
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
export async function loadCity(url) {
  const { scene } = await loader.loadAsync(url);
  scene.traverse((o) => {
    if (!o.isMesh) return;
    o.material.dispose();
    o.material = o.name.startsWith("sang") ? bright : dull;
    o.updateMatrix();
    o.matrixAutoUpdate = false;
  });
  return scene;
}
let arch = null;
const loadGate = () => (arch ||= loadCity("./assets/dia-do/VanMon.glb"));

// ---------- Cửa hang, ngục, tháp ----------
// Vòng sáng và bảng chữ ở mỗi cánh cửa, chỉ hiện khi tới gần
export function markDoors(doors) {
  const group = new T.Group(),
    ring = new T.RingGeometry(1, 1.25, 40).rotateX(-Math.PI / 2),
    veil = new T.CylinderGeometry(1, 1.12, 2.1, 32, 1, true).translate(
      0,
      1.05,
      0,
    ),
    glow = (opacity) =>
      new T.MeshBasicMaterial({
        color: 0x9a6bff,
        transparent: true,
        opacity,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    line = glow(0.9),
    mist = glow(0.2),
    made = new Map();
  group.animate = (t, me) => {
    line.opacity = 0.7 + 0.25 * Math.sin(t * 0.004);
    mist.opacity = 0.17 + 0.07 * Math.sin(t * 0.003);
    doors.forEach((d, n) => {
      const far = Math.hypot(d.x - me.x, d.z - me.z),
        one = made.get(n);
      if (one) one.visible = far < 45;
      if (one || far > 45) return;
      const o = new T.Group(),
        sign = bang(d.name.split(" · ")[1], d.name.split(" · ")[0]);
      sign.position.y = 3;
      o.add(new T.Mesh(ring, line), new T.Mesh(veil, mist), sign);
      o.position.set(d.x, 0.1, d.z);
      group.add(o);
      made.set(n, o);
    });
  };
  return group;
}
function bang(ten, viec) {
  const c = document.createElement("canvas"),
    g = c.getContext("2d"),
    A = "700 52px 'Segoe UI',Arial,sans-serif",
    B = "600 38px 'Segoe UI',Arial,sans-serif";
  g.font = A;
  let w = g.measureText(ten).width;
  g.font = B;
  w = Math.ceil(Math.max(w, g.measureText(viec).width)) + 36;
  c.width = w;
  c.height = 124;
  g.textAlign = "center";
  g.lineJoin = "round";
  const chu = (s, f, y, m) => {
    g.font = f;
    g.lineWidth = 9;
    g.strokeStyle = "rgba(18,14,10,.9)";
    g.strokeText(s, w / 2, y);
    g.fillStyle = m;
    g.fillText(s, w / 2, y);
  };
  chu(ten, A, viec ? 54 : 76, "#fff6dc");
  if (viec) chu(viec, B, 102, "#ffcf5a");
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  const s = new T.Sprite(
      new T.SpriteMaterial({
        map: t,
        transparent: true,
        depthWrite: false,
        fog: false,
      }),
    ),
    h = 0.82;
  s.scale.set((h * w) / c.height, h, 1);
  s.position.y = 2.5;
  return s;
}
function bong() {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d"),
    q = g.createRadialGradient(32, 32, 4, 32, 32, 31);
  q.addColorStop(0, "rgba(0,0,0,.55)");
  q.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = q;
  g.fillRect(0, 0, 64, 64);
  return new T.Mesh(
    new T.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2).translate(0, 0.03, 0),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(c),
      transparent: true,
      depthWrite: false,
    }),
  );
}
export function loadCrew(
  ds,
  goc = "./assets/npc/nhe/",
  { xaNhat = 42, xaTen = 26 } = {},
) {
  const nhom = new T.Group(),
    tai = loader,
    kho = new Map(),
    L = [],
    b0 = bong();
  nhom.name = "npc";
  const xong = Promise.all(
    ds
      .filter((d) => d.tep)
      .map(async (d) => {
        if (!kho.has(d.tep))
          kho.set(d.tep, tai.loadAsync(goc + d.tep + ".glb"));
        const m = await kho.get(d.tep),
          o = new T.Group(),
          th = clone(m.scene);
        th.rotation.y = d.huong || 0;
        const chu = bang(d.ten, d.nhan || "");
        o.add(th, chu, b0.clone());
        o.position.set(d.x, d.y || 0, d.z);
        o.userData.npc = d;
        nhom.add(o);
        const mx = new T.AnimationMixer(th),
          cl = Object.fromEntries(
            m.animations.map((a) => [a.name, mx.clipAction(a)]),
          );
        cl.Idle.play();
        mx.setTime(Math.random() * 3);
        L.push({ d, o, chu, mx, cl, dang: "Idle", cho: 3 + Math.random() * 7 });
      }),
  );
  const doi = (n, k) => {
    if (n.dang === k) return;
    const a = n.cl[n.dang],
      c = n.cl[k];
    c.reset().play();
    a.crossFadeTo(c, 0.25, false);
    n.dang = k;
  };
  return {
    nhom,
    xong,
    capNhat(dt, x, z) {
      for (const n of L) {
        const k = Math.hypot(n.d.x - x, n.d.z - z);
        n.o.visible = k < xaNhat;
        if (!n.o.visible) continue;
        n.chu.visible = k < xaTen;
        if (k < 3) doi(n, "Talk");
        else {
          n.cho -= dt;
          if (n.dang === "Talk") doi(n, "Idle");
          if (n.cho < 0) {
            const w = n.dang === "Idle";
            doi(n, w ? "Work" : "Idle");
            n.cho = w
              ? n.cl.Work.getClip().duration * 2
              : 6 + Math.random() * 8;
          }
        }
        n.mx.update(dt);
      }
    },
  };
}

// Cảnh của một nơi cùng Vân Môn và người đứng ở đó, để game.js gắn vào.
// Mẫu người tải sau khi cảnh đã hiện. Tải cảnh lỗi thì vẫn còn nền tạm và người.
export async function loadTown(island, folk, heightAt) {
  const group = new T.Group(),
    cities = (
      await Promise.all(
        island.parts.map((url) =>
          loadCity(url).catch((error) => {
            console.warn("Thiếu cảnh " + url, error);
            group.userData.bare = true;
          }),
        ),
      )
    ).filter(Boolean);
  group.add(...cities);
  if (island.gate) {
    const [x, z, turn, y] = island.gate;
    try {
      const gate = (await loadGate()).clone();
      gate.position.set(x, y, z);
      gate.rotation.y = turn;
      group.add(gate);
      const sign = bang("Vân Môn", "");
      sign.position.set(x, y + 3.6, z);
      group.add(sign);
    } catch (error) {
      console.warn("Thiếu Vân Môn", error);
    }
  }
  let crew = null;
  // Vật liệu và Vân Môn dùng chung nên chỉ trả lại lưới của vùng và đồ của người
  group.userData.dispose = () => {
    for (const city of cities)
      city.traverse((o) => o.isMesh && o.geometry.dispose());
    const done = new Set();
    crew?.nhom.traverse((o) => {
      for (const v of [
        o.geometry,
        o.skeleton,
        ...(o.material ? [o.material].flat() : []).flatMap((m) => [
          m,
          ...Object.values(m).filter((v) => v?.isTexture),
        ]),
      ])
        if (v && !done.has(v)) {
          done.add(v);
          v.dispose();
        }
    });
  };
  const here = folk.filter((f) => f.city === island.code && f.file);
  group.animate = (t, me, dt) => {
    if (!here.length) return;
    if (!crew) {
      crew = loadCrew(
        here.map((f) => ({
          ten: f.name,
          tep: f.file,
          huong: f.turn,
          x: f.x - island.x,
          y: heightAt(f.x, f.z + 0.9),
          z: f.z - island.z,
        })),
      );
      crew.xong.then(
        () => (group.userData.staffed = crew.nhom.children.length),
        (error) => console.warn("Thiếu người ở " + island.name, error),
      );
      group.add(crew.nhom);
    }
    crew.capNhat(dt / 1000, me.x - island.x, me.z - island.z);
  };
  return group;
}
