import * as T from "three";
import { GLTFLoader } from "./loaders/GLTFLoader.js";
import { MeshoptDecoder } from "./libs/meshopt_decoder.module.js";
import { shadowMap } from "./classic.js";
import { nameTag } from "./bang-ten.js";
import { callGiant, enlistGiants, giant, isGiant } from "./trum-ve.js";

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
async function load(file, timeout = 90000) {
  const res = await fetch("./assets/" + file + ".glb", {
    signal: AbortSignal.timeout(timeout),
  });
  if (!res.ok) throw Error("HTTP " + res.status);
  return loader.parseAsync(await res.arrayBuffer(), "./assets/");
}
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
        if (along < 0.985 && vSpot.y > hero.y - 0.65) {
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
// Quái có bộ khớp và năm hoạt ảnh riêng (assets/monster), mỗi loài tải một lần khi cần tới
const herds = new Map(),
  callers = new Map();
export function callHerd(kind) {
  if (isGiant(kind)) return callGiant(kind);
  if (looks[kind]?.[0] !== "rig") return null;
  if (!callers.has(kind))
    callers.set(
      kind,
      load("quai/" + kind)
        .then((gltf) => {
          for (const n of ["Idle", "Run", "Attack", "Hit", "Death"])
            if (!gltf.animations.some((c) => c.name === n))
              throw Error("Thiếu hoạt ảnh " + n);
          gltf.scene.traverse((o) => {
            if (o.isMesh) o.userData.shared = true;
          });
          herds.set(kind, gltf);
        })
        .catch((error) =>
          console.warn("Dùng quái dự phòng cho " + kind, error),
        ),
    );
  return callers.get(kind);
}
// Linh thú: tải một lần khi có người gọi
export const summonPet = (form) =>
  load("linh-thu/" + form)
    .then((gltf) => {
      for (const n of ["Idle", "Run", "Attack", "Summon"])
        if (!gltf.animations.some((c) => c.name === n))
          throw Error("Thiếu hoạt ảnh " + n);
      gltf.scene.traverse((o) => {
        if (o.isMesh) o.userData.shared = true;
      });
      return gltf;
    })
    .catch((error) => {
      console.warn("Dùng linh thú dự phòng cho " + form, error);
      return null;
    });
function puppet({ scene, animations }) {
  const root = scene.clone(true),
    mixer = new T.AnimationMixer(root),
    acts = Object.fromEntries(
      animations.map((c) => [c.name, mixer.clipAction(c)]),
    );
  for (const n of ["Attack", "Hit", "Death"]) {
    acts[n].setLoop(T.LoopOnce, 1);
    acts[n].clampWhenFinished = true;
  }
  let current = null,
    last = null,
    cooled = 0,
    flinched = -1e9,
    ran = -1e9;
  const turn = (name, fade = 0.14) => {
    if (current === acts[name]) return;
    const next = acts[name].reset().play();
    if (current && fade) next.crossFadeFrom(current, fade, false);
    else current?.stop();
    current = next;
  };
  return {
    root,
    // struck: lúc vừa trúng đòn. Đang ra đòn thì không ngắt
    play(t, moving, cd, struck) {
      const dt =
        last === null ? 0 : Math.min(0.1, Math.max(0, t - last) / 1000);
      last = t;
      // Vị trí từ máy chủ tới theo nhịp nên giữ dáng chạy thêm một chút cho khỏi giật
      if (moving) ran = t;
      if (cd > cooled) {
        if (current === acts.Attack) acts.Attack.reset().play();
        else turn("Attack", 0.06);
      } else if (
        struck > flinched + 250 &&
        t - struck < 300 &&
        !(current === acts.Attack && acts.Attack.isRunning())
      ) {
        flinched = struck;
        if (current === acts.Hit) acts.Hit.reset().play();
        else turn("Hit", 0.05);
      } else if (
        (current !== acts.Attack && current !== acts.Hit) ||
        !current.isRunning()
      )
        turn(t - ran < 160 ? "Run" : "Idle");
      cooled = cd;
      mixer.update(dt);
    },
    // since: số giây từ lúc gục
    fall(since) {
      if (current !== acts.Death) {
        mixer.stopAllAction();
        current = null;
        turn("Death", 0);
      }
      acts.Death.paused = false;
      acts.Death.time = Math.min(since, acts.Death.getClip().duration - 0.001);
      mixer.update(0);
    },
    rise() {
      mixer.stopAllAction();
      current = last = null;
      cooled = 0;
    },
  };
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
// Bộ quái trong quai.js: máy chủ gửi cỡ và chiều cao qua world.herd
export function enlist(herd, giants) {
  enlistGiants(giants);
  for (const [kind, [grow, tall, chief]] of Object.entries(herd))
    looks[kind] = ["rig", grow, tall, 0x8f8a7c, chief];
}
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
  if (isGiant(spec.kind)) return giant(spec, title);
  const { kind, land } = spec,
    [style, base, tall, plain, chief] = looks[kind],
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
  // Mẫu có khớp thay khối dự phòng ngay khi tải xong
  let rig = null,
    rest = null;
  const adopt = () => {
    rig = puppet(herds.get(kind));
    body.children[0].geometry.dispose();
    body.children[0].material.dispose();
    body.clear();
    body.add(rig.root);
    g.userData.asset = kind;
  };
  const size = spec.b
    ? 1.9
    : boss
      ? 2.6
      : base *
        (spec.lead && !chief ? Math.max(1, Math.min(1.38, 3.4 / tall)) : 1);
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
  g.add((g.health = health));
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
    if (rig) {
      rig.fall(since);
      y = 0;
      // Bóng theo chỗ xác nằm, vì có loài ngã ngửa ra sau
      if (!rest) {
        rig.fall(9);
        g.updateWorldMatrix(true, true);
        rest = g.worldToLocal(
          new T.Box3().setFromObject(rig.root).getCenter(new T.Vector3()),
        );
        rig.fall(since);
      }
      shadow.position.x = rest.x * k;
      shadow.position.z = rest.z * k;
    } else if (style === "run") {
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
    rig?.rise();
    rest = null;
    shadow.position.x = shadow.position.z = 0;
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
    if (rig) {
      rig.play(t, moving, a.cd || 0, g.struck);
      lift = body.rotation.x = 0;
    } else if (style === "run") {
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
    const jolt = rig ? 0 : Math.max(0, 1 - (t - g.struck) / 190);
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
  if (herds.has(kind)) adopt();
  else callHerd(kind)?.then(() => herds.has(kind) && adopt());
  return g;
}
