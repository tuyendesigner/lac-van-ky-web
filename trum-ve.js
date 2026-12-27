// Vẽ năm trùm lớn trong trum.js: mẫu da mềm, hoạt ảnh theo chiêu máy chủ gửi, hiệu ứng riêng, vùng đỏ báo đòn.
import * as T from "three";
import { GLTFLoader } from "./loaders/GLTFLoader.js";
import { MeshoptDecoder } from "./libs/meshopt_decoder.module.js";
import { shadowMap } from "./classic.js";
import { nameTag } from "./bang-ten.js";

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),
  ready = new Map(),
  callers = new Map();
let table = {};
export const enlistGiants = (list) => (table = list);
export const isGiant = (kind) => Object.hasOwn(table, kind);
export function callGiant(kind) {
  if (!callers.has(kind))
    callers.set(
      kind,
      (async () => {
        try {
          const res = await fetch("./assets/quai/" + kind + ".glb", {
            signal: AbortSignal.timeout(90000),
          });
          if (!res.ok) throw Error("HTTP " + res.status);
          const [gltf, code] = await Promise.all([
            loader.parseAsync(await res.arrayBuffer(), "./assets/"),
            import("./assets/trum/" + kind + "/hieu-ung.js"),
          ]);
          const make = Object.values(code).find((f) => /FX$/.test(f.name));
          ready.set(kind, { gltf, make });
        } catch (error) {
          console.warn("Dùng khối dự phòng cho " + kind, error);
        }
      })(),
    );
  return callers.get(kind);
}
const disc = new T.CircleGeometry(1, 40).rotateX(-Math.PI / 2),
  hoop = new T.RingGeometry(0.955, 1, 48).rotateX(-Math.PI / 2);
const paint = (color, opacity) =>
  new T.MeshBasicMaterial({
    color,
    opacity,
    transparent: true,
    depthWrite: false,
  });
export function giant(spec, title) {
  const { kind } = spec,
    { tall, moves, size } = table[kind],
    g = new T.Group(),
    body = new T.Group();
  const stand = new T.Mesh(
    new T.IcosahedronGeometry(1.4 * size),
    new T.MeshLambertMaterial({ color: 0x8f8a7c }),
  );
  stand.position.y = 1.8 * size;
  body.add(stand);
  g.add(body);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(5 * size, 5 * size).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      map: shadowMap,
      transparent: true,
      depthWrite: false,
    }),
  );
  shadow.position.y = 0.05;
  g.add(shadow);
  const health = new T.Group();
  health.position.y = tall + 0.2;
  health.rotation.x = -0.63;
  health.scale.setScalar(1.5);
  const bar = (color, w, h, z) => {
    const o = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ color }),
    );
    o.position.z = z;
    health.add(o);
    return o;
  };
  bar(0x1a1416, 3.28, 0.26, 0);
  const life = bar(0xff7a2e, 3.2, 0.18, 0.01),
    tag = nameTag(title);
  tag.position.y = tall + 1.1;
  tag.scale.multiplyScalar(1.7);
  g.add((g.health = health), tag);
  // Vùng đỏ: vành cố định, mặt trong lớn dần tới lúc trúng
  const zones = Array.from(
    { length: Math.max(...moves.map((m) => m.hits.length)) },
    () => {
      const z = new T.Group();
      z.add(
        new T.Mesh(disc, paint(0xff3a26, 0.2)),
        new T.Mesh(hoop, paint(0xff5a36, 0.85)),
      );
      z.position.y = 0.08;
      z.visible = false;
      z.traverse((o) => (o.renderOrder = 1));
      body.add(z);
      return z;
    },
  );
  let rig = null,
    want = 0,
    last = null,
    ran = -1e9,
    flinched = -1e9,
    acted = 0,
    age = 0,
    rose = false,
    anger = 0;
  function adopt() {
    const { gltf, make } = ready.get(kind),
      root = gltf.scene,
      mixer = new T.AnimationMixer(root),
      acts = Object.fromEntries(
        gltf.animations.map((c) => [c.name, mixer.clipAction(c)]),
      );
    for (const n in acts)
      if (n !== "Idle" && n !== "Run") {
        acts[n].setLoop(T.LoopOnce, 1);
        acts[n].clampWhenFinished = true;
      }
    root.scale.multiplyScalar(size);
    root.traverse((o) => {
      if (o.isMesh) o.frustumCulled = false;
    });
    body.remove(stand);
    stand.geometry.dispose();
    stand.material.dispose();
    body.add(root);
    rig = { mixer, acts, now: "", fx: make(T, root) };
    turn("Idle", 0);
    g.userData.asset = kind;
  }
  const turn = (name, fade = 0.16, from = 0) => {
    const next = rig.acts[name].reset().play();
    next.time = from;
    const old = rig.acts[rig.now];
    if (old && old !== next && fade) next.crossFadeFrom(old, fade, false);
    else if (old !== next) old?.stop();
    rig.now = name;
  };
  const draw = (dt) => {
    rig.mixer.update(dt);
    rig.fx.update(dt, rig.now, rig.acts[rig.now].time, anger);
  };
  const clock = (t) => {
    const dt = last === null ? 0 : Math.min(0.1, Math.max(0, t - last) / 1000);
    last = t;
    return dt;
  };
  g.foe = g.giant = true;
  g.linger = 4.6;
  g.tall = tall;
  g.struck = -1e9;
  g.face = (angle) => (want = angle);
  g.fall = (since) => {
    const dt = clock(performance.now()),
      sink = Math.max(0, since - 3.1) * 2;
    health.visible = tag.visible = false;
    for (const z of zones) z.visible = false;
    body.position.y = -sink * size;
    shadow.material.opacity = Math.max(0, 1 - sink);
    rose = true;
    if (!rig) return;
    if (rig.now !== "Death") {
      rig.mixer.stopAllAction();
      rig.now = "";
      turn("Death", 0, since);
    }
    draw(dt);
  };
  g.update = (t, a, max, moving) => {
    const dt = clock(t);
    if (!health.visible) {
      health.visible = tag.visible = true;
      body.position.y = 0;
      shadow.material.opacity = 1;
      acted = 0;
    }
    life.scale.x = Math.max(0, a.hp / max);
    life.position.x = (life.scale.x - 1) * 1.6;
    anger += ((a.mad ? 1 : 0) - anger) * Math.min(1, dt * 2.5);
    // Đang ra chiêu thì giữ hướng máy chủ đã chốt, vì vùng đỏ tính theo hướng đó
    const to = a.act ? a.aim : want,
      off = Math.atan2(
        Math.sin(to - body.rotation.y),
        Math.cos(to - body.rotation.y),
      );
    body.rotation.y += off * Math.min(1, dt * (a.act ? 16 : 7));
    const move = a.act ? moves[a.act - 1] : null,
      fresh = a.act !== acted || (move && a.age < age - 4);
    if (a.act) {
      if (fresh) g.beat = t - a.age * 50;
      // Đồng hồ chạy mượt giữa hai khung mạng, lệch xa thì theo máy chủ
      else if (Math.abs((t - g.beat) / 50 - a.age) > 5) g.beat = t - a.age * 50;
    }
    const at = move ? (t - g.beat) / 1000 : 0;
    zones.forEach((z, i) => {
      const hit = move?.hits[i],
        left = hit ? hit[0] - at : -1;
      z.visible = left > 0 && at >= 0;
      if (!z.visible) return;
      z.position.set(hit[1], 0.08 + i * 0.004, hit[2]);
      z.scale.set(hit[3], 1, hit[3]);
      z.children[0].scale.setScalar(0.12 + 0.88 * Math.min(1, at / hit[0]));
    });
    if (rig) {
      const { now, acts } = rig,
        busy = acts[now].isRunning() && now !== "Idle" && now !== "Run";
      if (moving) ran = t;
      if (move && fresh) turn(move.clip, 0.08, Math.max(0, at));
      else if (!move && rose && acts.Summon) turn("Summon", 0);
      else if (!move && !busy) {
        const next = t - ran < 160 ? "Run" : "Idle";
        if (g.struck > flinched + 1500 && t - g.struck < 300) {
          flinched = g.struck;
          turn("Hit", 0.05);
        } else if (now !== next) turn(next);
      }
      draw(dt);
    }
    rose = false;
    acted = a.act;
    age = a.age;
  };
  if (ready.has(kind)) adopt();
  else callGiant(kind).then(() => ready.has(kind) && adopt());
  return g;
}
