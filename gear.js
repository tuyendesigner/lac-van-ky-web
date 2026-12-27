// Trang bị hiện lên người. Mỗi mẫu có lưới gốc chia theo ô (thân, áo, mũ, vũ khí);
// bậc đồ đổi tông vải và kim loại rồi gắn thêm mảnh giáp, mũ, vũ khí dựng tại đây vào xương.
// Mã của máy chủ: 0 là chưa mặc, còn lại là 1 + bậc * 6 + độ quý.
import * as T from "three";
import { mergeGeometries } from "./utils/BufferGeometryUtils.js";
const V = (x, y, z) => new T.Vector3(x, y, z);
// Tông theo bậc: [vải, kim loại và da, mức phủ]. Thứ tự: chưa mặc, rồi bậc 1 tới 4. null là màu gốc.
const suits = {
  knight: [
    [0x6b5a48, 0x8a867e, 0.85],
    [0x9a8156, 0x857b6b, 0.8],
    [0x3e5a34, 0x8a5a34, 0.85],
    [0xa32a30, 0xd3dbe4, 0.75],
    [0x2456a8, 0x3c62a6, 0.8],
  ],
  "tho-san": [
    [0x8c8169, 0x6f604b, 0.9],
    null,
    [0x7a5230, 0x9a6a3c, 0.85],
    [0x34537c, 0xc6d0da, 0.85],
    [0x2a8f9c, 0xbfeaf2, 0.85],
  ],
  "dan-tinh": [
    [0x857a6c, 0x6f604b, 0.9],
    null,
    [0x7c3430, 0x9a6a3c, 0.85],
    [0x2f4f8f, 0xc6d0da, 0.85],
    [0xb9c8ea, 0x7fd8ff, 0.8],
  ],
};
// Theo độ quý: trắng, xanh lục, xanh lam, tím, đỏ, vàng
const trims = [0xb58b4e, 0x6fd66a, 0x6fc3ff, 0xb77bff, 0xff4a36, 0xffc64a];
const glows = [0, 0x4ecb52, 0x5fb8ff, 0xa05cff, 0xff3a24, 0xffb52e];
const RARES = trims.length;
// Bậc 5 đến 10 dùng lại dáng Thép và Tinh Thạch với màu riêng: [dáng, kim loại, vải, độ đậm]
const upper = [
  [2, 0xb8653a, 0x7a2418, 0.85],
  [3, 0x6a5ab8, 0x3a2f7a, 0.85],
  [2, 0x4a9a6c, 0x1f5a44, 0.85],
  [3, 0xd8e6ee, 0x5a86a8, 0.8],
  [2, 0x3a3640, 0x17151c, 0.9],
  [3, 0xe2b04a, 0xe8dcc0, 0.8],
];
const CRYSTAL = 0x7defff;
// Mẫu có trang phục hoàn chỉnh: giữ nguyên thiết kế, chỉ đổi màu vải chủ đạo theo bậc áo
// và viền sáng theo độ quý. Ô trang bị suy từ tên lưới; hue là màu vải gốc.
const suit = (hue) => ({
  hue,
  slots: {
    VuKhi: "weapon",
    Mu: "helm",
    AoLot: "armor",
    Giap_Tay: "gloves",
    Giap_Chan: "boots",
    Giap: "armor",
    Vay: "armor",
  },
});
const outfits = {
  // apart: mặc giáp rời theo từng ô, xem armor.js
  "hiep-sy": { ...suit(0.63), apart: true },
  "phap-su": suit(0.035),
  "chien-binh": suit(0.97),
  "ky-sy": suit(0.41),
  javeliner: suit(0.48),
  "ky-su": suit(0.49),
  "cung-thu": {
    hue: 0.99,
    slots: {
      VuKhi_Cung: "weapon",
      Mu: "helm",
      AoLot: "armor",
      Giap_Tay: "gloves",
      Giap_Chan: "boots",
      Giap: "armor",
      Vay: "armor",
    },
  },
  "thanh-nu": {
    hue: 0.73,
    slots: {
      GayPhep: "weapon",
      PhaLe: "weapon",
      DaiLua: "weapon",
      Giap: "armor",
      Vay: "armor",
    },
  },
};
// Mười bậc; null là màu gốc
const dyes = [
  null,
  0xb8622a,
  0x2c62b4,
  0x1c98a4,
  0xb03a1c,
  0x6a3cc0,
  0x23884e,
  0x5c9cc8,
  0x34303e,
  0xd8a02c,
];
const dyed = new Map(),
  // Nhịp ánh vàng, dùng chung cho mọi món
  beat = { value: 0 };
export function dye(source, hue, cloth, rare) {
  if (!cloth && !rare) return source;
  const key = [source.uuid, cloth, rare].join();
  if (dyed.has(key)) return dyed.get(key);
  const m = source.clone();
  m.name = `${source.name}:${cloth}:${rare}`;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.dyeTone = { value: new T.Color(cloth ?? 0) };
    shader.uniforms.dyeKeep = { value: V(hue, cloth ? 1 : 0, 0) };
    shader.uniforms.dyeTime = beat;
    shader.uniforms.dyeGold = { value: rare === RARES - 1 ? 1 : 0 };
    shader.uniforms.dyeRim = { value: new T.Color(glows[rare]) };
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform vec3 dyeTone, dyeKeep, dyeRim;\nuniform float dyeTime, dyeGold;",
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        float dyeMask = 0.0;
        {
          // Chỉ vải mang màu chủ đạo đổi màu; vàng, da, vải trắng giữ nguyên
          vec3 c = sqrt(max(diffuseColor.rgb, 0.0));
          float top = max(c.r, max(c.g, c.b)), span = top - min(c.r, min(c.g, c.b));
          float h = span < 0.001 ? 0.0 : top == c.r ? (c.g - c.b) / span : top == c.g ? 2.0 + (c.b - c.r) / span : 4.0 + (c.r - c.g) / span;
          float off = abs(fract(h / 6.0 - dyeKeep.x + 0.5) - 0.5);
          dyeMask = (1.0 - smoothstep(0.035, 0.06, off)) * smoothstep(0.18, 0.42, span / max(top, 0.001)) * dyeKeep.y;
          diffuseColor.rgb = mix(diffuseColor.rgb, dyeTone * (0.12 + 1.5 * top * top), dyeMask);
        }`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        totalEmissiveRadiance = mix(totalEmissiveRadiance, diffuseColor.rgb * 0.2, dyeMask);
        totalEmissiveRadiance += dyeRim * 0.55 * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0);
        if (dyeGold > 0.5) {
          // Đồ vàng: ánh vàng ấm phập phồng, thỉnh thoảng một vệt sáng lướt qua
          float facing = abs(dot(normal, normalize(vViewPosition)));
          float lit = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
          float sweep = fract(dyeTime * 0.32 - vViewPosition.x * 0.12 + vViewPosition.y * 0.42);
          float band = smoothstep(0.0, 0.05, sweep) * (1.0 - smoothstep(0.05, 0.16, sweep));
          float breath = 0.8 + 0.2 * sin(dyeTime * 2.4);
          totalEmissiveRadiance += vec3(1.0, 0.66, 0.16) * (breath * (0.05 + 0.3 * lit + 0.5 * pow(1.0 - facing, 2.0)) + band * (0.25 + 0.9 * lit));
        }`,
      );
  };
  m.customProgramCacheKey = () => "dye";
  dyed.set(key, m);
  return m;
}
function attire(meshes, { hue }) {
  const now = [];
  return (look) =>
    ["weapon", "armor", "helm", "gloves", "boots"].forEach((slot, i) => {
      const code = look ? look[i] : 0;
      if (now[i] === code) return;
      now[i] = code;
      const rank = code ? ((code - 1) / RARES) | 0 : 0,
        rare = code ? (code - 1) % RARES : 0;
      for (const o of meshes)
        if (o.userData.slot === slot)
          o.material = dye(o.userData.fabric, hue, dyes[rank], rare);
    });
}

// ---------- Tông màu trên lưới gốc ----------
// Phần vàng và nâu ấm giữ nguyên để nét viền gốc còn rõ; vải đỏ thì đổi theo bậc.
const toned = new Map();
function tone(source, color, amount, warm) {
  if (color === null) return source;
  const key = [source.uuid, color, amount].join();
  if (toned.has(key)) return toned.get(key);
  const m = source.clone();
  m.onBeforeCompile = (shader) => {
    shader.uniforms.tone = { value: new T.Color(color) };
    shader.uniforms.keep = { value: V(amount, warm ? 1 : 0, 0) };
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform vec3 tone, keep;",
      )
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        {
          vec3 c = diffuseColor.rgb;
          float light = dot(c, vec3(0.3, 0.59, 0.11));
          float gold = smoothstep(0.45, 0.8, (c.r - c.b) / max(c.r, 0.001)) * smoothstep(0.12, 0.3, c.r) * smoothstep(0.12, 0.3, c.g / max(c.r, 0.001)) * keep.y;
          diffuseColor.rgb = mix(c, tone * (0.16 + 2.1 * pow(light, 0.72)), keep.x * (1.0 - gold));
        }`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        "totalEmissiveRadiance *= diffuseColor.rgb;",
      );
  };
  m.customProgramCacheKey = () => "tone";
  toned.set(key, m);
  return m;
}

// ---------- Bộ dựng khối ----------
const flat = () =>
  new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.32,
    roughness: 0.42,
    side: T.DoubleSide,
    emissive: 0xffffff,
    emissiveIntensity: 0.0,
  });
let solidMat, lightMat;
function materials() {
  if (!solidMat) {
    solidMat = flat();
    // Tự sáng nhẹ theo màu đỉnh, cùng cách với lưới gốc
    // và vân xước, chỗ sẫm bám kẽ để mảnh giáp không trơn như nhựa
    solidMat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vGrain;")
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvGrain = position;",
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
          varying vec3 vGrain;
          float seed(vec3 p) { return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.55); }
          float grain(vec3 p) {
            vec3 i = floor(p), f = fract(p);
            f = f * f * (3.0 - 2.0 * f);
            return mix(
              mix(mix(seed(i), seed(i + vec3(1, 0, 0)), f.x), mix(seed(i + vec3(0, 1, 0)), seed(i + vec3(1, 1, 0)), f.x), f.y),
              mix(mix(seed(i + vec3(0, 0, 1)), seed(i + vec3(1, 0, 1)), f.x), mix(seed(i + vec3(0, 1, 1)), seed(i + vec3(1, 1, 1)), f.x), f.y),
              f.z);
          }`,
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          float worn = grain(vGrain * 16.0) * 0.6 + grain(vGrain * vec3(150.0, 26.0, 60.0)) * 0.4;
          diffuseColor.rgb *= 0.42 + 0.95 * worn;`,
        )
        .replace(
          "#include <emissivemap_fragment>",
          "totalEmissiveRadiance = diffuseColor.rgb * 0.22;",
        );
    };
    lightMat = new T.MeshBasicMaterial({ vertexColors: true, fog: false });
  }
  return [solidMat, lightMat];
}
class Kit {
  constructor() {
    this.parts = new Map();
  }
  // Thêm khối vào một xương; màu sẫm dần ở mặt quay xuống
  add(bone, geo, color, { glow = false, at, facet = false } = {}) {
    if (at) geo.applyMatrix4(at);
    let g = geo.index ? geo.toNonIndexed() : geo;
    for (const n of Object.keys(g.attributes))
      if (n !== "position" && n !== "normal") g.deleteAttribute(n);
    if (facet || !g.attributes.normal) g.computeVertexNormals();
    const c = new T.Color(color),
      { normal, position } = g.attributes,
      out = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      const k = glow
        ? 0.82 + 0.2 * normal.getY(i) + 0.22 * normal.getX(i)
        : 0.86 + 0.24 * normal.getY(i);
      out[i * 3] = c.r * k;
      out[i * 3 + 1] = c.g * k;
      out[i * 3 + 2] = c.b * k;
    }
    g.setAttribute("color", new T.BufferAttribute(out, 3));
    const key = bone + (glow ? "*" : "");
    if (!this.parts.has(key)) this.parts.set(key, []);
    this.parts.get(key).push(g);
  }
  // Đưa về hệ của xương để gắn làm con
  finish(inverse) {
    const mats = materials();
    return [...this.parts].map(([key, list]) => {
      const glow = key.endsWith("*"),
        bone = glow ? key.slice(0, -1) : key,
        geo = mergeGeometries(list);
      geo.applyMatrix4(inverse(bone));
      const mesh = new T.Mesh(geo, mats[+glow]);
      mesh.userData.shared = true;
      mesh.userData.gear = true;
      return [bone, mesh];
    });
  }
}
const frame = (at, y, x = V(1, 0, 0)) => {
  const Y = y.clone().normalize(),
    X = x.clone().addScaledVector(Y, -x.dot(Y));
  if (X.lengthSq() < 1e-5) X.set(0, 0, 1).addScaledVector(Y, -Y.z);
  X.normalize();
  return new T.Matrix4()
    .makeBasis(X, Y, X.clone().cross(Y))
    .setPosition(at.x, at.y, at.z);
};
const wire = (points, r, closed = false) =>
  new T.TubeGeometry(
    new T.CatmullRomCurve3(points, closed),
    points.length * 2,
    r,
    5,
    closed,
  );
const shard = (r, h) => {
  const g = new T.ConeGeometry(r, h, 5).translate(0, h / 2, 0),
    d = new T.ConeGeometry(r, h * 0.28, 5)
      .rotateX(Math.PI)
      .translate(0, -h * 0.14, 0);
  return mergeGeometries([g.toNonIndexed(), d.toNonIndexed()]);
};
const lathe = (rows, n = 14) =>
  new T.LatheGeometry(
    rows.map(([r, y]) => new T.Vector2(r, y)),
    n,
  );
// Lưỡi mỏng tiết diện hình thoi: [y, nửa rộng, lệch ngang, nửa dày]
function blade(rows) {
  const v = [];
  const ring = ([y, w, x = 0, t = 0.018]) => [
    V(x - w, y, 0),
    V(x, y, t),
    V(x + w, y, 0),
    V(x, y, -t),
  ];
  for (let i = 1; i < rows.length; i++) {
    const a = ring(rows[i - 1]),
      b = ring(rows[i]);
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4;
      for (const p of [a[j], a[k], b[j], a[k], b[k], b[j]]) v.push(...p);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}
// Tấm cong theo lưới tham số, kèm viền
function sheet(kit, bone, fn, nu, nv, color, trim, edges = "tb") {
  const p = [],
    idx = [];
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) p.push(fn(i / nu, j / nv));
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = j * (nu + 1) + i;
      idx.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1);
    }
  const g = new T.BufferGeometry();
  g.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      p.flatMap((q) => [q.x, q.y, q.z]),
      3,
    ),
  );
  g.setIndex(idx);
  g.computeVertexNormals();
  kit.add(bone, g, color);
  if (!trim) return;
  const row = (j) => p.slice(j * (nu + 1), (j + 1) * (nu + 1)),
    col = (i) => Array.from({ length: nv + 1 }, (_, j) => p[j * (nu + 1) + i]);
  if (edges.includes("t")) kit.add(bone, wire(row(nv), 0.007), trim);
  if (edges.includes("b")) kit.add(bone, wire(row(0), 0.008), trim);
  if (edges.includes("s"))
    for (const i of [0, nu]) kit.add(bone, wire(col(i), 0.007), trim);
}

// ---------- Số đo từng nghề, ở thế gốc của bộ xương ----------
const fits = {
  knight: {
    shoulder: V(0.33, 1.63, 0),
    arm: V(0.22, -0.97, 0),
    out: V(0.62, 0.78, 0),
    size: 0.205,
    limb: 0.115,
    chest: "Chest",
    arms: ["UpperL", "UpperR"],
    hips: "Pelvis",
    head: V(0, 1.93, 0.01),
    skull: [0.16, 0.19, 0.2],
    torso: [1.16, 1.62],
  },
  "tho-san": {
    shoulder: V(0.183, 1.435, 0.02),
    arm: V(0.64, -0.76, 0),
    out: V(0.6, 0.8, 0),
    size: 0.115,
    limb: 0.078,
    chest: "Chest",
    arms: ["ArmL", "ArmR"],
    hips: "Hips",
    head: V(0, 1.694, 0.04),
    skull: [0.106, 0.118, 0.14],
    torso: [1.11, 1.45],
  },
};
fits["dan-tinh"] = {
  ...fits["tho-san"],
  shoulder: V(0.195, 1.455, -0.012),
  head: V(0, 1.695, -0.012),
  size: 0.125,
  limb: 0.092,
};
const flip = (v, s) => V(v.x * s, v.y, v.z);

// ---------- Áo giáp ----------
function pauldrons(kit, f, tier, color, trim) {
  [1, -1].forEach((s, side) => {
    const bone = f.arms[side],
      at = flip(f.shoulder, s),
      arm = flip(f.arm, s).normalize(),
      out = flip(f.out, s).normalize(),
      n = out.clone().addScaledVector(arm, -out.dot(arm)).normalize(),
      across = V(0, 0, 1),
      grow = [0.9, 0.98, 1.08, 1.12][tier];
    // Các lá giáp xếp lớp dọc bắp tay
    const lames = tier === 0 ? 0 : tier === 1 ? 2 : 3;
    for (let k = lames; k >= 1; k--) {
      const r0 = f.limb * grow * (1.36 - k * 0.07),
        start = f.size * (0.12 + k * 0.3),
        tall = f.size * 0.42;
      sheet(
        kit,
        bone,
        (u, v) => {
          const a = (u - 0.5) * 3.3,
            r = r0 * (1.12 - v * 0.16);
          return at
            .clone()
            .addScaledVector(arm, start + tall * (1 - v))
            .addScaledVector(n, Math.cos(a) * r)
            .addScaledVector(across, Math.sin(a) * r);
        },
        10,
        2,
        color,
        trim,
        "b",
      );
    }
    // Chỏm vai
    const dome = new T.SphereGeometry(f.size * grow, 14, 7, 0, 6.29, 0, 1.35),
      m = frame(at.clone().addScaledVector(out, -f.size * 0.2), out, across);
    m.scale(V(1.08, 0.92, 1));
    kit.add(bone, dome, color, { at: m });
    const rim = [];
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2,
        r = f.size * grow * 0.985;
      rim.push(V(Math.cos(a) * r, f.size * grow * 0.21, Math.sin(a) * r));
    }
    kit.add(bone, wire(rim, 0.008 + f.size * 0.02, true), trim, { at: m });
    if (tier === 1)
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * 6.28,
          q = f.size * grow;
        kit.add(
          bone,
          new T.SphereGeometry(0.012, 6, 5).translate(
            Math.cos(a) * q * 0.75,
            q * 0.68,
            Math.sin(a) * q * 0.75,
          ),
          trim,
          { at: m },
        );
      }
    if (tier === 2) {
      // Gờ giữa và mấu nhọn
      const ridge = [];
      for (let i = 0; i <= 8; i++) {
        const a = -1.15 + (i / 8) * 2.3,
          q = f.size * grow * 1.02;
        ridge.push(V(Math.sin(a) * q, Math.cos(a) * q, 0));
      }
      kit.add(bone, wire(ridge, 0.013), trim, { at: m });
      kit.add(
        bone,
        shard(0.03, f.size * 0.7).translate(0, f.size * grow * 0.95, 0),
        trim,
        { at: m, facet: true },
      );
    }
    if (tier === 3)
      for (const [z, h, lean] of [
        [0, 1.55, 0.05],
        [0.45, 1.05, 0.5],
        [-0.45, 1.05, -0.5],
      ]) {
        const g = shard(f.size * 0.2, f.size * h)
          .rotateZ(lean * -0.9)
          .translate(z * f.size, f.size * 0.86, 0);
        kit.add(bone, g, z ? 0x4fc9ee : CRYSTAL, {
          at: m,
          facet: true,
          glow: true,
        });
      }
  });
}
// Bán kính thân áo theo độ cao và góc, để giáp ngực ôm đúng dáng
function hull(meshes, bones) {
  const pos = [];
  for (const o of meshes) {
    const { position, skinIndex, skinWeight } = o.geometry.attributes,
      names = o.skeleton.bones.map((b) => b.name),
      main = (i) => {
        let m = 0;
        for (let q = 1; q < 4; q++)
          if (skinWeight.getComponent(i, q) > skinWeight.getComponent(i, m))
            m = q;
        return names[skinIndex.getComponent(i, m)];
      };
    const { index } = o.geometry;
    for (let i = 0; i < index.count; i += 3) {
      const t = [0, 1, 2].map((q) => index.getX(i + q));
      if (t.every((k) => bones.includes(main(k))))
        for (const k of t)
          pos.push(position.getX(k), position.getY(k), position.getZ(k));
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  const target = new T.Mesh(g, new T.MeshBasicMaterial({ side: T.DoubleSide })),
    ray = new T.Raycaster(),
    memo = new Map();
  const probe = (i, j) => {
    const key = i * 1000 + j;
    if (!memo.has(key)) {
      const a = i * 0.2,
        dir = V(-Math.sin(a), 0, -Math.cos(a)),
        from = V(0, j * 0.04, 0).addScaledVector(dir, -1);
      ray.set(from, dir);
      const hit = ray.intersectObject(target)[0];
      memo.set(key, hit && hit.distance < 1 ? 1 - hit.distance : 0.1);
    }
    return memo.get(key);
  };
  return (a, y) => {
    const u = a / 0.2,
      w = y / 0.04,
      i = Math.floor(u),
      j = Math.floor(w),
      p = u - i,
      q = w - j;
    return (
      (probe(i, j) * (1 - p) + probe(i + 1, j) * p) * (1 - q) +
      (probe(i, j + 1) * (1 - p) + probe(i + 1, j + 1) * p) * q
    );
  };
}
function cuirass(kit, f, tier, color, trim, radius) {
  const [low, high] = f.torso,
    tall = high - low,
    off = 0.012 + tier * 0.004;
  const wrap = (a, y, more = 0) => {
    const r = radius(a, y) + off + more;
    return V(Math.sin(a) * r, y, Math.cos(a) * r);
  };
  // Tấm trước cổ khoét, vạt nhọn; tấm sau thấp hơn
  const half = [0, 1.02, 1.12, 1.12][tier];
  for (const back of [0, Math.PI])
    sheet(
      kit,
      f.chest,
      (u, v) => {
        const a = (u - 0.5) * 2,
          top = high - 0.06 * tall - (back ? 0 : 0.2 * tall * (1 - a * a)),
          bottom =
            low + 0.05 * tall + (tier === 1 ? 0.12 : 0.06) * tall * a * a;
        return wrap(back + a * half, bottom + (top - bottom) * v);
      },
      14,
      7,
      color,
      trim,
      "tbs",
    );
  if (tier === 1)
    for (const s of [-1, 1]) {
      // Dây da bắt chéo và khuy
      const strap = [];
      for (let i = 0; i <= 8; i++)
        strap.push(
          wrap(
            (i / 8 - 0.5) * 1.7 * s,
            low + tall * (0.12 + 0.66 * (i / 8)),
            0.012,
          ),
        );
      kit.add(f.chest, wire(strap, 0.012), 0x3b2415);
    }
  else {
    // Gờ ngực và ngọc giữa
    for (const s of [-1, 1]) {
      const rib = [];
      for (let i = 0; i <= 6; i++)
        rib.push(
          wrap(
            s * (0.08 + i * 0.14),
            low + tall * (0.66 - 0.055 * i + 0.012 * i * i),
            0.008,
          ),
        );
      kit.add(f.chest, wire(rib, 0.009), trim);
    }
    const at = wrap(0, low + tall * 0.6, 0.012);
    kit.add(
      f.chest,
      new T.OctahedronGeometry(f.size * 0.26).scale(0.8, 1.35, 0.5),
      tier === 3 ? CRYSTAL : 0xd2372f,
      { at: new T.Matrix4().setPosition(at), glow: true, facet: true },
    );
  }
  // Cổ giáp
  if (tier >= 2)
    sheet(
      kit,
      f.chest,
      (u, v) => {
        const a = (u - 0.5) * 4.4 + Math.PI,
          k = f.size / 0.115,
          r = (0.082 + 0.03 * v) * (k > 1.4 ? 1.75 : 1.12);
        return V(
          Math.sin(a) * r,
          high + 0.005 + v * 0.06 * k * (1 + 0.5 * Math.cos(a - Math.PI)),
          Math.cos(a) * r - 0.01,
        );
      },
      14,
      2,
      color,
      trim,
      "ts",
    );
  if (tier === 3)
    for (const s of [-1, 1])
      for (const [h, lean] of [
        [2.3, 0.62],
        [1.6, 1.05],
      ])
        kit.add(
          f.chest,
          shard(f.size * 0.17, f.size * h)
            .rotateZ(-s * lean)
            .rotateX(-0.45)
            .translate(
              s * f.size * 0.75,
              high - 0.05 * tall,
              -radius(Math.PI, high - 0.12) - 0.03,
            ),
          0x62d8f5,
          { glow: true, facet: true },
        );
}

// ---------- Mũ ----------
function cap(kit, f, color, trim, { drop = 1.5, wide = 1.05 } = {}) {
  const [a, b, c] = f.skull;
  const dome = new T.SphereGeometry(1, 18, 9, 0, 6.29, 0, drop);
  dome.scale(a * wide, b * wide, c * wide).translate(...f.head);
  kit.add("Head", dome, color);
  const rim = [],
    y = Math.cos(drop) * b * wide,
    r = Math.sin(drop) * wide * 1.02;
  for (let i = 0; i < 18; i++) {
    const t = (i / 18) * Math.PI * 2;
    rim.push(V(Math.sin(t) * a * r, y, Math.cos(t) * c * r).add(f.head));
  }
  kit.add("Head", wire(rim, 0.009, true), trim);
}
function plume(kit, points, color, r = 0.02) {
  const g = wire(points, r);
  kit.add("Head", g, color);
}
// Cánh ba lông ở hai bên thái dương
function wings(kit, f, color, size, glow = false) {
  const [a, b] = f.skull;
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const long = size * (1 - i * 0.17);
      const g = blade([
        [0, 0.012, 0, 0.006],
        [long * 0.35, 0.026, 0.004, 0.008],
        [long * 0.8, 0.02, -0.006, 0.006],
        [long, 0.001, -0.016, 0.001],
      ]);
      kit.add("Head", g, color, {
        glow,
        at: frame(
          V(
            s * a * 1.08,
            f.head.y - b * 0.05 - i * 0.012,
            f.head.z - i * 0.022,
          ),
          V(s * (0.32 + i * 0.13), 1 - i * 0.2, -0.45 - i * 0.22),
          V(0, 0.3, 1),
        ),
      });
    }
}
function helm(kit, name, f, tier, color, trim) {
  const [a, b, c] = f.skull,
    top = f.head.y + b;
  if (name === "knight") {
    if (tier === 0) {
      // Khăn vải quấn quanh mũ, hai dải bay sau gáy
      const band = [];
      for (let i = 0; i < 16; i++) {
        const t = (i / 16) * 6.283;
        band.push(
          V(Math.sin(t) * a * 1.06, f.head.y + 0.075, Math.cos(t) * c * 1.02),
        );
      }
      kit.add("Head", wire(band, 0.026, true), 0xb8432f);
      for (const s of [-1, 1])
        sheet(
          kit,
          "Head",
          (u, v) =>
            V(
              s * (0.03 + 0.05 * (1 - v)) + (u - 0.5) * 0.055,
              f.head.y + 0.08 - (1 - v) * 0.27,
              -c * 1.05 - 0.1 * Math.sin((1 - v) * 2),
            ),
          2,
          5,
          0xb8432f,
        );
    } else if (tier === 1) {
      // Mào lông ngựa
      for (let i = 0; i <= 12; i++) {
        const t = -0.75 + (i / 12) * 2.5;
        kit.add(
          "Head",
          new T.ConeGeometry(0.03, 0.17, 5).translate(0, 0.07, 0),
          i % 2 ? 0x7a3a1c : 0x94502a,
          {
            at: frame(
              V(0, f.head.y + Math.cos(t) * b, f.head.z - Math.sin(t) * c),
              V(0, Math.cos(t), -Math.sin(t) - 0.35),
            ),
          },
        );
      }
    } else if (tier === 2) {
      wings(kit, f, 0xf0f3f6, 0.36);
      const ridge = [];
      for (let i = 0; i <= 8; i++) {
        const t = -1 + (i / 8) * 2.5;
        ridge.push(
          V(0, f.head.y + Math.cos(t) * b * 1.06, -Math.sin(t) * c * 1.04),
        );
      }
      kit.add("Head", wire(ridge, 0.02), trim);
    } else {
      for (const s of [-1, 1]) {
        const horn = [];
        for (let i = 0; i <= 5; i++)
          horn.push(
            V(
              s * (a + 0.12 * Math.sin(i * 0.42)),
              f.head.y + 0.05 + i * 0.062,
              -0.02 - i * 0.012,
            ),
          );
        horn.forEach((p, i) => {
          if (!i) return;
          kit.add(
            "Head",
            new T.CylinderGeometry(
              0.034 - i * 0.0062,
              0.041 - i * 0.0062,
              0.078,
              6,
            ),
            i > 3 ? CRYSTAL : 0x3b6fc0,
            {
              glow: i > 3,
              at: frame(
                p.clone().lerp(horn[i - 1], 0.5),
                p.clone().sub(horn[i - 1]),
              ),
            },
          );
        });
      }
      for (let i = -1; i <= 1; i++)
        kit.add(
          "Head",
          shard(0.03, 0.2 - Math.abs(i) * 0.06)
            .rotateX(-0.25 - i * 0.55)
            .translate(0, top - 0.02, -i * -0.09),
          CRYSTAL,
          { glow: true, facet: true },
        );
    }
    return;
  }
  if (tier === 0) return;
  if (name === "tho-san") {
    if (tier === 1) {
      // Mũ thợ săn vành nhọn, gắn lông chim
      cap(kit, f, color, 0x3b2415, { drop: 1.38, wide: 1.1 });
      const brim = new T.SphereGeometry(1, 20, 2, 0, 6.29, 1.38, 0.22);
      const p = brim.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const z = p.getZ(i),
          inner = p.getY(i) > 0.15,
          edge = inner ? 1.06 : 1.32;
        // Mép trong nằm dưới viền mũ, mép ngoài vươn ra trước
        p.setXYZ(
          i,
          p.getX(i) * a * edge,
          inner ? 0.024 : 0.012 - z * z * 0.02,
          z * c * (z > 0 && !inner ? edge * 1.14 : edge),
        );
      }
      brim.computeVertexNormals();
      kit.add("Head", brim.translate(...f.head), color);
      kit.add(
        "Head",
        blade([
          [0, 0.006, 0, 0.004],
          [0.09, 0.024, 0, 0.005],
          [0.2, 0.02, -0.01, 0.004],
          [0.27, 0.001, -0.03, 0.001],
        ]),
        0xc8402f,
        {
          at: frame(
            V(a, f.head.y + 0.045, f.head.z),
            V(0.35, 0.8, -0.75),
            V(0, 0.6, 1),
          ),
        },
      );
    } else if (tier === 2) {
      cap(kit, f, color, trim, { drop: 1.42, wide: 1.09 });
      wings(kit, f, 0xf3f5f7, 0.24);
      kit.add(
        "Head",
        shard(0.022, 0.075).translate(0, f.head.y + 0.03, f.head.z + c * 1.1),
        trim,
        { facet: true },
      );
    } else {
      cap(kit, f, 0x2f6f9e, trim, { drop: 1.35, wide: 1.08 });
      // Gạc pha lê
      for (const s of [-1, 1])
        for (const [x, y, z, h, r] of [
          [0.7, 0.55, 0, 0.2, 0.018],
          [1.0, 0.35, -0.35, 0.15, 0.015],
          [0.35, 0.8, 0.15, 0.13, 0.013],
        ])
          kit.add("Head", shard(r, h), CRYSTAL, {
            glow: true,
            facet: true,
            at: frame(
              V(s * x * a, f.head.y + y * b, f.head.z + z * c),
              V(s * x * 0.9, 1, z - 0.15),
            ),
          });
      kit.add(
        "Head",
        new T.OctahedronGeometry(0.022).translate(
          0,
          f.head.y + 0.035,
          f.head.z + c * 1.09,
        ),
        CRYSTAL,
        { glow: true, facet: true },
      );
    }
    return;
  }
  // Dẫn Tinh: nón da, mũ cao thép, vương miện sao
  if (tier === 1) {
    const y = f.head.y + 0.035;
    const hat = lathe(
        [
          [0.001, 0.36],
          [0.03, 0.3],
          [0.062, 0.2],
          [0.092, 0.1],
          [0.116, 0.02],
          [0.17, -0.004],
          [0.235, -0.012],
          [0.237, -0.022],
          [0.12, 0.0],
        ],
        20,
      ),
      p = hat.attributes.position;
    // Chóp ngả ra sau
    for (let i = 0; i < p.count; i++) {
      const h = Math.max(0, p.getY(i) - 0.08);
      p.setZ(i, p.getZ(i) * 1.12 - h * h * 1.9);
      p.setX(i, p.getX(i) + h * h * 0.5);
    }
    hat.computeVertexNormals();
    kit.add("Head", hat.translate(0, y, f.head.z), color);
    const band = [];
    for (let i = 0; i < 16; i++) {
      const t = (i / 16) * 6.283;
      band.push(
        V(Math.sin(t) * 0.116, y + 0.035, Math.cos(t) * 0.13 + f.head.z),
      );
    }
    kit.add("Head", wire(band, 0.012, true), trim);
  } else if (tier === 2) {
    cap(kit, f, 0x35548f, trim, { drop: 1.35, wide: 1.09 });
    for (let i = 0; i < 9; i++) {
      const t = (i / 9) * 6.283,
        front = Math.cos(t),
        h = 0.11 + 0.06 * Math.max(0, front);
      kit.add(
        "Head",
        blade([
          [0, 0.032, 0, 0.008],
          [h * 0.55, 0.022, 0, 0.008],
          [h, 0.001, 0, 0.001],
        ]),
        i % 2 ? 0xb8c0c8 : trim,
        {
          at: frame(
            V(
              Math.sin(t) * a * 1.12,
              f.head.y + 0.03,
              Math.cos(t) * c * 1.12 + f.head.z,
            ),
            V(Math.sin(t) * 0.35, 1, Math.cos(t) * 0.35),
            V(Math.cos(t), 0, -Math.sin(t)),
          ),
        },
      );
    }
    kit.add(
      "Head",
      new T.OctahedronGeometry(0.026).translate(0, f.head.y + 0.07, c * 1.2),
      0x6db8ff,
      { glow: true, facet: true },
    );
  } else {
    // Quầng sao sau đầu và gai pha lê
    const ring = (r, w, col, glow) =>
      kit.add(
        "Head",
        new T.TorusGeometry(r, w, 5, 28)
          .rotateX(-0.35)
          .translate(0, f.head.y + 0.1, -c * 1.25),
        col,
        { glow },
      );
    ring(0.19, 0.009, trim, false);
    ring(0.155, 0.005, CRYSTAL, true);
    for (let i = 0; i < 9; i++) {
      const t = -1.9 + (i / 8) * 3.8;
      kit.add(
        "Head",
        shard(0.014, i % 2 ? 0.07 : 0.12)
          .translate(0, 0.19, 0)
          .rotateZ(-t)
          .rotateX(-0.35)
          .translate(0, f.head.y + 0.1, -c * 1.25),
        CRYSTAL,
        { glow: true, facet: true },
      );
    }
    cap(kit, f, 0x5a6fb8, trim, { drop: 1.2, wide: 1.07 });
  }
}

// ---------- Vũ khí ----------
// Kiếm trong hệ của xương Sword: lưỡi hơi nghiêng so với trục y
const swordFrame = frame(
  V(-0.005, 0, 0.022),
  V(-0.09, 1, 0.22),
  V(0.8, 0, 0.58),
);
function sword(kit, tier, rare, trim) {
  const add = (geo, color, more) =>
    kit.add("Sword", geo, color, { at: swordFrame, ...more });
  const aura = glows[rare];
  const grip = (top, color = 0x4a2e1c) => {
    add(
      new T.CylinderGeometry(0.024, 0.027, 0.4, 8).translate(0, top - 0.24, 0),
      color,
    );
    for (let i = 0; i < 5; i++)
      add(
        new T.TorusGeometry(0.027, 0.005, 4, 9)
          .rotateX(1.57)
          .translate(0, top - 0.09 - i * 0.075, 0),
        0x2b1a10,
      );
  };
  if (tier < 0) {
    // Kiếm tập
    grip(0.16);
    add(new T.BoxGeometry(0.24, 0.035, 0.045).translate(0, 0.19, 0), 0x6a6458);
    add(new T.SphereGeometry(0.034, 8, 6).translate(0, -0.3, 0), 0x6a6458);
    add(
      blade([
        [0.2, 0.036],
        [1.15, 0.032],
        [1.3, 0.001, 0, 0.001],
      ]),
      0x9aa0a4,
    );
  } else if (tier === 0) {
    grip(0.16, 0x5a4a34);
    add(new T.BoxGeometry(0.3, 0.05, 0.055).translate(0, 0.2, 0), 0x6e4c30);
    add(new T.SphereGeometry(0.042, 8, 6).translate(0, -0.3, 0), 0x6e4c30);
    // Lưỡi mẻ, loang gỉ
    add(
      blade([
        [0.22, 0.055],
        [0.5, 0.053],
        [0.56, 0.044, -0.008],
        [0.63, 0.052],
        [0.9, 0.05],
        [0.95, 0.041, 0.007],
        [1.02, 0.047],
        [1.22, 0.042],
        [1.38, 0.001, 0.02, 0.001],
      ]),
      0x9a7458,
    );
    add(
      blade([
        [0.24, 0.02, 0, 0.022],
        [1.1, 0.012, 0, 0.022],
      ]),
      0x6d3f26,
    );
  } else if (tier === 2) {
    grip(0.16, 0x6e1f22);
    // Đốc kiếm hình cánh
    for (const s of [-1, 1])
      add(
        wire(
          [
            V(0, 0.2, 0),
            V(s * 0.13, 0.19, 0),
            V(s * 0.22, 0.25, 0),
            V(s * 0.24, 0.34, 0),
          ],
          0.022,
        ),
        trim,
      );
    add(
      new T.OctahedronGeometry(0.055).scale(1, 1.2, 0.8).translate(0, 0.22, 0),
      0xd2372f,
      { glow: true, facet: true },
    );
    add(new T.OctahedronGeometry(0.05).translate(0, -0.32, 0), trim, {
      facet: true,
    });
    add(
      blade([
        [0.24, 0.075, 0, 0.024],
        [0.36, 0.09, 0, 0.024],
        [0.48, 0.07, 0, 0.022],
        [1.16, 0.085, 0, 0.02],
        [1.46, 0.001, 0, 0.001],
      ]),
      0xdfe7ee,
    );
    add(
      blade([
        [0.3, 0.022, 0, 0.03],
        [1.12, 0.014, 0, 0.026],
      ]),
      trim,
    );
  } else if (tier === 3) {
    grip(0.16, 0x1e2c55);
    // Lưỡi trăng khuyết
    const curve = (y) => 0.34 * (y - 0.75) ** 2 - 0.1;
    const rows = [];
    for (let i = 0; i <= 12; i++) {
      const y = 0.24 + i * 0.102;
      rows.push([
        y,
        i === 12 ? 0.002 : 0.05 + 0.075 * Math.sin((i / 12) * 3.1),
        curve(y),
        0.022,
      ]);
    }
    add(blade(rows), 0xaed4ff);
    add(
      blade(rows.map(([y, w, x]) => [y, 0.013, x + w * 0.93, 0.013])),
      CRYSTAL,
      { glow: true },
    );
    add(
      wire(
        [
          V(-0.2, 0.36, 0),
          V(-0.17, 0.22, 0),
          V(0, 0.17, 0),
          V(0.17, 0.22, 0),
          V(0.2, 0.36, 0),
        ],
        0.022,
      ),
      trim,
    );
    add(new T.OctahedronGeometry(0.06).translate(0, 0.2, 0), CRYSTAL, {
      glow: true,
      facet: true,
    });
    add(shard(0.03, 0.12).rotateX(Math.PI).translate(0, -0.27, 0), CRYSTAL, {
      glow: true,
      facet: true,
    });
  }
  if (aura)
    for (const s of [-1, 1])
      add(
        blade([
          [0.42, 0.006, s * (tier === 3 ? 0.0 : 0.012), 0.029],
          [1.12, 0.004, s * 0.006, 0.027],
        ]),
        aura,
        { glow: true },
      );
}
// Trượng dọc trục z của xương Staff, đầu trượng ở +z
const staffFrame = frame(V(-0.553, 0.937, 0), V(0, 0, 1), V(1, 0, 0));
function staff(kit, tier, rare, trim) {
  const add = (geo, color, more) =>
    kit.add("Staff", geo, color, { at: staffFrame, ...more });
  const shaft = (color, top = 0.62) =>
    add(
      new T.CylinderGeometry(0.017, 0.013, top + 1.07, 7).translate(
        0,
        (top - 1.07) / 2,
        0,
      ),
      color,
    );
  const collar = (y, r = 0.026) =>
    add(
      new T.TorusGeometry(r, 0.009, 5, 10).rotateX(1.57).translate(0, y, 0),
      trim,
    );
  if (tier < 0) {
    shaft(0x6d5136, 0.72);
    add(new T.SphereGeometry(0.032, 8, 6).translate(0, 0.73, 0), 0x7d6044);
  } else if (tier === 0) {
    // Rễ cây xoắn ôm viên đá
    shaft(0x6b4a2c);
    for (let k = 0; k < 3; k++) {
      const pts = [];
      for (let i = 0; i <= 6; i++) {
        const t = k * 2.09 + i * 0.42,
          r = 0.018 + 0.062 * Math.sin((i / 6) * 2.7);
        pts.push(V(Math.cos(t) * r, 0.56 + i * 0.045, Math.sin(t) * r));
      }
      add(wire(pts, 0.012), 0x7d5a36);
    }
    add(new T.IcosahedronGeometry(0.036).translate(0, 0.7, 0), 0x9fd67a, {
      glow: true,
      facet: true,
    });
  } else if (tier === 1) {
    shaft(0x4d3a55);
    collar(0.6);
    collar(0.52, 0.022);
    add(shard(0.062, 0.24).translate(0, 0.7, 0), 0xc79bff, {
      glow: true,
      facet: true,
    });
    for (let k = 0; k < 4; k++) {
      const t = (k / 4) * 6.283;
      add(
        wire(
          [
            V(0, 0.6, 0),
            V(Math.cos(t) * 0.085, 0.66, Math.sin(t) * 0.085),
            V(Math.cos(t) * 0.07, 0.79, Math.sin(t) * 0.07),
          ],
          0.01,
        ),
        trim,
      );
    }
  } else if (tier === 2) {
    // Vòng tinh tú lồng nhau
    shaft(0x2f4270);
    collar(0.58);
    collar(0.4, 0.022);
    for (const [r, x, y] of [
      [0.135, 0, 0],
      [0.115, 1.57, 0.5],
      [0.095, 0.7, 1.2],
    ])
      add(
        new T.TorusGeometry(r, 0.009, 5, 26)
          .rotateX(x)
          .rotateY(y)
          .translate(0, 0.74, 0),
        trim,
      );
    add(new T.OctahedronGeometry(0.055).translate(0, 0.74, 0), 0x8fd0ff, {
      glow: true,
      facet: true,
    });
    for (let k = 0; k < 6; k++) {
      const t = (k / 6) * 6.283;
      add(
        shard(0.012, 0.05)
          .rotateZ(-t)
          .translate(Math.sin(t) * 0.14, 0.74 + Math.cos(t) * 0.14, 0),
        0xe8f3ff,
        { facet: true },
      );
    }
  } else {
    // Trăng khuyết ôm lỗ trống
    shaft(0x1e2140);
    collar(0.57);
    collar(0.35, 0.022);
    collar(0.31, 0.022);
    const moon = [];
    for (let i = 0; i <= 14; i++) {
      const t = -2.5 + (i / 14) * 5,
        w = 0.004 + 0.036 * Math.cos(t * 0.6);
      moon.push([t, w]);
    }
    const v = [];
    const p = (t, r, z) => V(Math.sin(t) * r, 0.75 - Math.cos(t) * r, z);
    for (let i = 1; i < moon.length; i++) {
      const [a, w] = moon[i - 1],
        [b, q] = moon[i];
      for (const z of [0.016, -0.016]) {
        const tri = [
            p(a, 0.15 - w, 0),
            p(a, 0.15, z),
            p(b, 0.15, z),
            p(a, 0.15 - w, 0),
            p(b, 0.15, z),
            p(b, 0.15 - q, 0),
          ],
          rim = [
            p(a, 0.15 + w, 0),
            p(a, 0.15, z),
            p(b, 0.15, z),
            p(a, 0.15 + w, 0),
            p(b, 0.15, z),
            p(b, 0.15 + q, 0),
          ];
        for (const o of [...tri, ...rim]) v.push(...o);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    add(g, 0x9fb6ff);
    add(new T.IcosahedronGeometry(0.058, 1).translate(0, 0.76, 0), 0x140a2c, {
      glow: true,
    });
    add(
      new T.TorusGeometry(0.078, 0.008, 5, 24)
        .rotateX(1.2)
        .translate(0, 0.76, 0),
      CRYSTAL,
      { glow: true },
    );
    for (const s of [-1, 1])
      add(
        shard(0.022, 0.14)
          .rotateZ(-s * 0.7)
          .translate(s * 0.06, 0.58, 0),
        CRYSTAL,
        { glow: true, facet: true },
      );
  }
  if (glows[rare] && tier >= 0)
    for (let i = 0; i < 3; i++)
      add(
        new T.TorusGeometry(0.021, 0.006, 4, 10)
          .rotateX(1.57)
          .translate(0, 0.44 - i * 0.05, 0),
        glows[rare],
        { glow: true },
      );
}
// Cung giữ lưới gốc vì dây và cánh có hoạt ảnh; bậc cao gắn thêm sừng, cánh, ngọc
// Tâm cánh cung của assets/tho-san.glb ở thế gốc: [z, x, y]
const limbs = [
  [-0.68, 0.482, 1.112],
  [-0.56, 0.477, 1.101],
  [-0.46, 0.51, 1.042],
  [-0.32, 0.539, 0.986],
  [-0.16, 0.541, 0.963],
  [0, 0.519, 0.968],
  [0.16, 0.513, 0.943],
  [0.32, 0.497, 0.944],
  [0.48, 0.442, 0.981],
  [0.57, 0.392, 1.026],
  [0.7, 0.386, 1.013],
];
function bow(kit, tier, rare, trim) {
  const limb = (z) => {
    const i = limbs.findIndex((p) => p[0] > z),
      [z0, x0, y0] = limbs[i - 1],
      [z1, x1, y1] = limbs[i],
      t = (z - z0) / (z1 - z0);
    return V(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z);
  };
  for (const s of [-1, 1]) {
    if (tier === 2) {
      const tip = limb(s * 0.62);
      for (const [z, h] of [
        [0.66, 0.17],
        [0.5, 0.12],
      ])
        kit.add(
          "Bow",
          new T.ConeGeometry(0.021, h, 7).translate(0, h / 2, 0),
          0xe9dcc0,
          {
            at: frame(limb(s * z), V(0.75, -0.55, s * 0.7)),
          },
        );
      kit.add("Bow", new T.TorusGeometry(0.03, 0.01, 5, 10), trim, {
        at: new T.Matrix4().setPosition(limb(s * 0.18)),
      });
      kit.add("Bow", new T.OctahedronGeometry(0.03).translate(...tip), trim, {
        facet: true,
      });
    }
    if (tier === 3)
      for (let i = 0; i < 4; i++) {
        const long = 0.26 - i * 0.045;
        kit.add(
          "Bow",
          blade([
            [0, 0.012, 0, 0.007],
            [long * 0.4, 0.03, 0, 0.008],
            [long, 0.001, 0, 0.001],
          ]),
          i % 2 ? 0x57c7ee : CRYSTAL,
          {
            glow: true,
            at: frame(
              limb(s * (0.2 + i * 0.14)),
              V(0.75, -0.6, s * (0.75 + i * 0.1)),
              V(0, 0, 1),
            ),
          },
        );
      }
    if (glows[rare])
      kit.add("Bow", new T.OctahedronGeometry(0.026), glows[rare], {
        glow: true,
        facet: true,
        at: new T.Matrix4().setPosition(limb(s * 0.1)),
      });
  }
}
const bows = [0x8b8068, 0xb79a55, null, 0x7a4a2a, 0x2f5fae];

// ---------- Chia lưới và mặc đồ ----------
// Tách mũi tên khỏi cây cung để đổi cung mà vẫn còn tên trên dây
function quiver(o) {
  if (!o) return;
  const held = weigh(o, "TenCung");
  carve(o, "MuiTen", "arrow", (v) => held(v) > 0.5);
}
// Viền tà giáp hông nằm chung lưới với giáp chân: chuyển cả dải bám xương chậu sang giáp thân
function tassets(o) {
  const { index, attributes } = o.geometry,
    { position } = attributes,
    held = weigh(o, "pelvis"),
    link = Array.from({ length: position.count }, (_, i) => i),
    root = (i) => {
      while (link[i] !== i) i = link[i] = link[link[i]];
      return i;
    },
    seen = new Map(),
    hips = new Set();
  for (let i = 0; i < position.count; i++) {
    const at = [position.getX(i), position.getY(i), position.getZ(i)].join();
    if (seen.has(at)) link[root(i)] = root(seen.get(at));
    else seen.set(at, i);
  }
  for (let i = 0; i < index.count; i += 3)
    for (const q of [1, 2]) link[root(index.getX(i + q))] = root(index.getX(i));
  for (let i = 0; i < position.count; i++) if (held(i) > 0.5) hips.add(root(i));
  carve(o, "Vien_Hong", "armor", (v) => hips.has(root(v)));
}
function weigh(o, name) {
  const { skinIndex, skinWeight } = o.geometry.attributes,
    bone = o.skeleton.bones.findIndex((b) => b.name === name);
  return (v) => {
    let w = 0;
    for (let q = 0; q < 4; q++)
      if (skinIndex.getComponent(v, q) === bone)
        w += skinWeight.getComponent(v, q);
    return w;
  };
}
// Tách các tam giác thỏa điều kiện thành lưới riêng, dùng chung đỉnh và bộ xương
function carve(o, name, slot, test) {
  const { index, attributes } = o.geometry,
    taken = [],
    rest = [];
  for (let i = 0; i < index.count; i += 3)
    for (let q = 0, to = test(index.getX(i)) ? taken : rest; q < 3; q++)
      to.push(index.getX(i + q));
  const part = (list) => {
    const g = new T.BufferGeometry();
    for (const n in attributes) g.setAttribute(n, attributes[n]);
    g.setIndex(list);
    return g;
  };
  const piece = new T.SkinnedMesh(part(taken), o.material);
  piece.name = name;
  piece.position.copy(o.position);
  piece.quaternion.copy(o.quaternion);
  piece.scale.copy(o.scale);
  piece.bind(o.skeleton, o.bindMatrix);
  piece.userData.slot = slot;
  o.parent.add(piece);
  o.geometry = part(rest);
}
// Hiệp Sĩ là một lưới tám vật liệu; tách phần gắn với kiếm và đầu để thay riêng.
export function tailor(scene, name) {
  const list = [];
  scene.traverse((o) => o.isSkinnedMesh && list.push(o));
  if (outfits[name]) {
    const { slots, apart } = outfits[name];
    for (const o of list)
      o.userData.slot =
        slots[
          Object.keys(slots).find(
            (k) => o.name === k || o.name.startsWith(k + "_"),
          )
        ] || "body";
    if (apart) tassets(list.find((o) => o.name === "Giap_Chan"));
    if (name === "cung-thu") quiver(list.find((o) => o.name === "VuKhi_Cung"));
    return;
  }
  if (name !== "knight") {
    for (const o of list) {
      const part = /^(Armor|Helm|Weapon)/.exec(o.name + " ")?.[1];
      o.userData.slot =
        { Armor: "armor", Helm: "helm", Weapon: "weapon" }[part] || "body";
      // Ảnh "do" của Thợ Săn gồm cả vạt váy và dải lụa nên nhuộm theo màu vải
      o.userData.metal = name === "dan-tinh" && o.material.name.endsWith("-do");
    }
    return;
  }
  for (const o of list) {
    const { index, attributes } = o.geometry,
      { skinIndex, skinWeight } = attributes,
      bones = o.skeleton.bones.map((b) => b.name),
      sets = { armor: [], helm: [], weapon: [] };
    const main = (i) => {
      let m = 0;
      for (let q = 1; q < 4; q++)
        if (skinWeight.getComponent(i, q) > skinWeight.getComponent(i, m))
          m = q;
      return bones[skinIndex.getComponent(i, m)];
    };
    for (let i = 0; i < index.count; i += 3) {
      const bone = main(index.getX(i)),
        slot = bone === "Sword" ? "weapon" : bone === "Head" ? "helm" : "armor";
      for (let q = 0; q < 3; q++) sets[slot].push(index.getX(i + q));
    }
    const metal = !/velvet|embroidery/i.test(o.material.name),
      plain = /brass|leather|Garnet/i.test(o.material.name);
    let first = true;
    for (const slot in sets) {
      if (!sets[slot].length) continue;
      let piece = o;
      if (!first) {
        piece = new T.SkinnedMesh(new T.BufferGeometry(), o.material);
        piece.name = o.name + "_" + slot;
        piece.bind(o.skeleton, o.bindMatrix);
        o.parent.add(piece);
      }
      const geo = new T.BufferGeometry();
      for (const n in attributes) geo.setAttribute(n, attributes[n]);
      geo.setIndex(sets[slot]);
      piece.geometry = geo;
      Object.assign(piece.userData, { slot, metal, plain });
      first = false;
    }
  }
}
// Mảnh đã dựng được dùng chung cho mọi người chơi cùng nghề, cùng món
const built = new Map(),
  hulls = new Map();
// Bậc và độ quý của một món dựng bằng Blender, đủ mười bậc
export const rankOf = (code) => ({
  tier: ((code - 1) / RARES) | 0,
  rare: (code - 1) % RARES,
});
function read(code) {
  if (!code) return { tier: -1, rare: 0 };
  const rank = ((code - 1) / RARES) | 0,
    high = upper[rank - 4];
  return { tier: high ? high[0] : rank, rare: (code - 1) % RARES, high };
}
function pieces(name, slot, code, meshes) {
  const key = [name, slot, code].join();
  if (built.has(key)) return built.get(key);
  const kit = new Kit(),
    { tier, rare, high } = read(code),
    f = fits[name],
    trim = trims[rare],
    metal =
      high?.[1] ?? [0x8a7355, 0x8a5430, 0xa9b4bf, 0x33609f][Math.max(0, tier)];
  if (slot === "weapon")
    [sword, bow, staff][Object.keys(suits).indexOf(name)](
      kit,
      tier,
      rare,
      trim,
    );
  else if (slot === "helm" && tier >= 0) helm(kit, name, f, tier, metal, trim);
  else if (slot === "armor" && tier >= 1) {
    if (!hulls.has(name))
      hulls.set(
        name,
        hull(
          meshes.filter((o) => o.userData.slot === "armor"),
          [f.chest, f.hips],
        ),
      );
    pauldrons(kit, f, tier, metal, trim);
    cuirass(kit, f, tier, metal, trim, hulls.get(name));
  }
  const { bones, boneInverses } = meshes[0].skeleton;
  // Kiếm đã dựng sẵn trong hệ của xương
  const list = kit.finish((bone) =>
    bone === "Sword"
      ? new T.Matrix4()
      : boneInverses[bones.findIndex((b) => b.name === bone)],
  );
  built.set(key, list);
  return list;
}
// ---------- Đồ vàng lấp lánh ----------
// Các đốm sao gắn vào xương, chớp lệch pha nhau. Chỗ rải tính trong hệ của xương.
const spots = {
  weapon: {
    Cung: (a) => [-0.277 + 0.2 * (1 - a * a), a * 0.75, -0.248 * a * a],
    Gay: (a) => [0, a * 0.89 - 0.13, 0],
    Vuot2_3: (a) => [-0.074 - a * 0.1, 0.12 + a * 0.18, -0.068 - a * 0.09],
    Bay: (a) => [0, 0.17 + a, 0],
    VuKhi: (a) => [0, 0.5 + a * 0.8, 0],
    Sword: (a) => [0, 0.55 + a * 0.45, 0],
    Bow: (a) => [0, a * 0.6, 0],
    Staff: (a) => [0, a * 0.7, 0],
  },
  armor: { spine_02: 0.3, Chest: 0.32 },
  helm: { head: 0.17, Head: 0.19 },
  gloves: { lowerarm_l: 0.13, lowerarm_r: 0.13 },
  boots: { calf_l: 0.16, calf_r: 0.16 },
};
let starMat;
export function stars(slot, place) {
  starMat ||= new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, zoom: { value: 500 } },
    vertexShader: `
      attribute float phase;
      uniform float time, zoom;
      varying float shine;
      void main() {
        shine = pow(max(0.0, sin(time * (1.7 + fract(phase * 7.3)) + phase * 6.283)), 6.0);
        vec4 at = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = max(4.0, 0.17 * shine * zoom / -at.z);
        // Kéo về phía máy quay để không chìm trong vải
        at.z += 0.16;
        gl_Position = projectionMatrix * at;
      }`,
    fragmentShader: `
      varying float shine;
      void main() {
        vec2 p = abs(gl_PointCoord - 0.5) * 2.0;
        float ray = max(0.0, 1.0 - p.x * p.y * 34.0) * max(0.0, 1.0 - length(p));
        float core = max(0.0, 1.0 - length(p) * 2.6);
        gl_FragColor = vec4(mix(vec3(1.0, 0.78, 0.25), vec3(1.0, 0.98, 0.85), core), (ray + core) * shine);
      }`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const many = { weapon: 20, armor: 18, helm: 9, gloves: 6, boots: 7 }[slot],
    at = [],
    phase = [];
  for (let i = 0; i < many; i++) {
    const u = i / (many - 1);
    if (typeof place === "function") {
      const j = (n) => Math.sin(i * n) * 0.04;
      const [x, y, z] = place(u * 2 - 1);
      at.push(x + j(12.9), y + j(4.1), z + j(7.7));
    } else {
      // Rải đều trên mặt cầu
      const h = 1 - 2 * ((i + 0.5) / many),
        r = Math.sqrt(1 - h * h) * place,
        a = i * 2.4;
      at.push(Math.cos(a) * r, h * place, Math.sin(a) * r);
    }
    phase.push((i * 0.618) % 1);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  g.setAttribute("phase", new T.Float32BufferAttribute(phase, 1));
  const o = new T.Points(g, starMat),
    size = new T.Vector2();
  o.frustumCulled = false;
  o.userData.shared = o.userData.stars = true;
  o.onBeforeRender = (r, _, camera) => {
    starMat.uniforms.time.value = (performance.now() / 1000) % 600;
    starMat.uniforms.zoom.value =
      (r.getDrawingBufferSize(size).y * camera.projectionMatrix.elements[5]) /
      2;
    starMat.uniformsNeedUpdate = true;
  };
  return o;
}
// Gọi mỗi khung hình để ánh vàng chuyển động
export function shimmer(t) {
  beat.value = (t / 1000) % 600;
}
export function wardrobe(body, name) {
  const dress = clothes(body, name),
    on = {};
  return (look) => {
    dress(look);
    Object.keys(spots).forEach((slot, i) => {
      const code = look ? look[i] : 0,
        gold = !!code && (code - 1) % RARES === RARES - 1;
      if (gold && !on[slot]) {
        on[slot] = [];
        for (const [bone, place] of Object.entries(spots[slot])) {
          const b = body.getObjectByName(bone);
          if (!b) continue;
          const o = stars(slot, place);
          on[slot].push(o);
          b.add(o);
          // Găng và ủng có hai bên, các ô khác chỉ một chỗ
          if (i < 3) break;
        }
      }
      // Vũ khí dựng riêng có đốm sao của nó, xem arms.js
      for (const o of on[slot] || [])
        o.visible = gold && !(slot === "weapon" && body.userData.armed);
    });
  };
}
// Trả về hàm mặc đồ: look = [vũ khí, áo, mũ]; bỏ trống là bộ trưng bày ở màn hình chọn
function clothes(body, name) {
  const meshes = [],
    slots = ["weapon", "armor", "helm"],
    now = {},
    worn = { weapon: [], armor: [], helm: [] };
  body.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    o.userData.fabric = o.material;
    meshes.push(o);
  });
  if (outfits[name]) return attire(meshes, outfits[name]);
  const bones = Object.fromEntries(
    meshes[0].skeleton.bones.map((b) => [b.name, b]),
  );
  return (look) => {
    slots.forEach((slot, i) => {
      const code = look ? look[i] : null;
      if (now[slot] === code) return;
      now[slot] = code;
      for (const o of worn[slot]) o.removeFromParent();
      worn[slot] = [];
      const { tier, high } = read(code),
        suit = high ? [high[2], high[1], high[3]] : suits[name][tier + 1];
      for (const o of meshes) {
        const { slot: own, metal, plain, fabric } = o.userData;
        if (own !== slot) continue;
        o.visible = true;
        o.material = fabric;
        if (code === null) continue;
        if (slot === "weapon") {
          if (name === "tho-san") {
            const c = high ? high[1] : bows[tier + 1];
            if (c !== null) o.material = tone(fabric, c, 0.8, tier > 0);
          } else o.visible = name === "knight" && tier === 1;
        } else if (slot === "helm" && name !== "knight") o.visible = tier === 0;
        else if (suit && !(plain && tier >= 0))
          o.material = tone(fabric, suit[metal ? 1 : 0], suit[2], tier >= 0);
      }
      if (code === null) return;
      // Trượng và kiếm gốc chỉ dùng ở bậc 2 của Hiệp Sĩ
      if (slot === "weapon" && name === "knight" && tier === 1) return;
      worn[slot] = pieces(name, slot, code, meshes).map(([bone, mesh]) => {
        const o = mesh.clone();
        bones[bone].add(o);
        return o;
      });
    });
  };
}
