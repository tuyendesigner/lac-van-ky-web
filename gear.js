// Trang bị hiện lên người. Mỗi mẫu có lưới gốc chia theo ô (thân, áo, mũ, vũ khí);
// bậc đồ đổi tông vải và kim loại rồi gắn thêm mảnh giáp, mũ, vũ khí dựng tại đây vào xương.
// Mã của máy chủ: 0 là chưa mặc, còn lại là 1 + bậc * 6 + độ quý.
import * as T from "three";
import { auraOf } from "./glow.js";
const V = (x, y, z) => new T.Vector3(x, y, z);
// Theo độ quý: trắng, xanh lục, xanh lam, tím, đỏ, vàng
const trims = [0xb58b4e, 0x6fd66a, 0x6fc3ff, 0xb77bff, 0xff4a36, 0xffc64a];
const glows = [0, 0x4ecb52, 0x5fb8ff, 0xa05cff, 0xff3a24, 0xffb52e];
const RARES = trims.length,
  // Mã món cộng thêm CODES cho mỗi cấp cường hóa từ +8, xem look trong items.js
  CODES = RARES * 10;
const plusOf = (code) => (code > CODES ? 7 + (((code - 1) / CODES) | 0) : 0);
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
  "phap-su": { ...suit(0.035), apart: true },
  "chien-binh": { ...suit(0.97), apart: true },
  "ky-sy": { ...suit(0.41), apart: true },
  javeliner: { ...suit(0.48), apart: true },
  "ky-su": { ...suit(0.49), apart: true },
  "cung-thu": {
    apart: true,
    hue: 0.99,
    slots: {
      // Lông vũ của kiểu tóc cũ, luôn ẩn như mũ gốc của các nghề khác
      Mu: "helm",
      VuKhi_Cung: "weapon",
      AoLot: "armor",
      Giap_Tay: "gloves",
      Giap_Chan: "boots",
      Giap: "armor",
      Vay: "armor",
    },
  },
  "thanh-nu": {
    apart: true,
    hue: 0.73,
    slots: {
      AoLot: "armor",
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
export function dye(source, hue, cloth, rare, plus = 0) {
  const aura = auraOf(plus);
  if (!cloth && !rare && !aura) return source;
  const key = [source.uuid, cloth, rare, aura ? plus : 0].join();
  if (dyed.has(key)) return dyed.get(key);
  const m = source.clone();
  m.name = `${source.name}:${cloth}:${rare}:${plus}`;
  m.onBeforeCompile = (shader) => {
    shader.uniforms.dyeTone = { value: new T.Color(cloth ?? 0) };
    shader.uniforms.dyeKeep = { value: V(hue, cloth ? 1 : 0, 0) };
    shader.uniforms.dyeTime = beat;
    shader.uniforms.dyeGold = { value: rare === RARES - 1 ? 1 : 0 };
    shader.uniforms.dyeAura = {
      value: aura?.color || new T.Color(0),
    };
    shader.uniforms.dyePower = { value: aura?.power || 0 };
    shader.uniforms.dyeRim = { value: new T.Color(glows[rare]) };
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform vec3 dyeTone, dyeKeep, dyeRim, dyeAura;\nuniform float dyeTime, dyeGold, dyePower;",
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
        }
        if (dyePower > 0.0) {
          // Cường hóa từ +8: viền sáng, sóng màu chạy dọc món đồ, cấp cao thì dồn dập và rực hơn
          float edge = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0);
          float lit = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
          float wave = 0.5 + 0.5 * sin(vViewPosition.y * 7.0 + vViewPosition.x * 3.0 - dyeTime * (2.0 + 2.5 * dyePower));
          float beat = 0.82 + 0.18 * sin(dyeTime * 3.1);
          totalEmissiveRadiance += dyeAura * beat * dyePower * (0.12 + 0.35 * lit + 1.1 * edge + 0.5 * pow(wave, 4.0));
          totalEmissiveRadiance += vec3(1.0) * dyePower * dyePower * pow(wave, 24.0) * (0.05 + 0.25 * lit);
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
      const { tier, rare, plus } = code
        ? rankOf(code)
        : { tier: 0, rare: 0, plus: 0 };
      for (const o of meshes)
        if (o.userData.slot === slot)
          o.material = dye(o.userData.fabric, hue, dyes[tier], rare, plus);
    });
}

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
// Gắn ô trang bị cho từng lưới của mẫu, tách phần cần thay riêng
export function tailor(scene, name) {
  const list = [],
    { slots, apart } = outfits[name];
  scene.traverse((o) => o.isSkinnedMesh && list.push(o));
  for (const o of list)
    o.userData.slot =
      slots[
        Object.keys(slots).find(
          (k) => o.name === k || o.name.startsWith(k + "_"),
        )
      ] || "body";
  // Trang phục gốc của Thánh Nữ liền một mảnh, không có giáp chân riêng
  const legs = list.find((o) => o.name === "Giap_Chan");
  if (apart && legs) tassets(legs);
  if (name === "cung-thu") quiver(list.find((o) => o.name === "VuKhi_Cung"));
}
// Bậc và độ quý của một món dựng bằng Blender, đủ mười bậc
export const rankOf = (code) => ({
  tier: (((code - 1) % CODES) / RARES) | 0,
  rare: (code - 1) % RARES,
  plus: plusOf(code),
});
// ---------- Đồ vàng lấp lánh ----------
// Các đốm sao gắn vào xương, chớp lệch pha nhau. Chỗ rải tính trong hệ của xương.
const spots = {
  weapon: {
    Cung: (a) => [-0.277 + 0.2 * (1 - a * a), a * 0.75, -0.248 * a * a],
    Gay: (a) => [0, a * 0.89 - 0.13, 0],
    Vuot2_3: (a) => [-0.074 - a * 0.1, 0.12 + a * 0.18, -0.068 - a * 0.09],
    Bay: (a) => [0, 0.17 + a, 0],
    VuKhi: (a) => [0, 0.5 + a * 0.8, 0],
  },
  armor: { spine_02: 0.3 },
  helm: { head: 0.17 },
  gloves: { lowerarm_l: 0.13, lowerarm_r: 0.13 },
  boots: { calf_l: 0.16, calf_r: 0.16 },
};
let starMat;
// tone: màu đốm sao, null là vàng; plus: cấp cường hóa, càng cao càng nhiều và to
export function stars(slot, place, gold = true, plus = 0) {
  const aura = auraOf(plus);
  starMat ||= new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, zoom: { value: 500 } },
    vertexShader: `
      attribute float phase;
      attribute vec4 tint;
      uniform float time, zoom;
      varying float shine;
      varying vec3 hue;
      void main() {
        shine = pow(max(0.0, sin(time * (1.7 + fract(phase * 7.3)) + phase * 6.283)), 6.0);
        vec4 at = modelViewMatrix * vec4(position, 1.0);
        hue = tint.rgb;
        gl_PointSize = max(4.0, tint.a * shine * zoom / -at.z);
        // Kéo về phía máy quay để không chìm trong vải
        at.z += 0.16;
        gl_Position = projectionMatrix * at;
      }`,
    fragmentShader: `
      varying float shine;
      varying vec3 hue;
      void main() {
        vec2 p = abs(gl_PointCoord - 0.5) * 2.0;
        float ray = max(0.0, 1.0 - p.x * p.y * 34.0) * max(0.0, 1.0 - length(p));
        float core = max(0.0, 1.0 - length(p) * 2.6);
        gl_FragColor = vec4(mix(hue, vec3(1.0, 0.98, 0.94), core), (ray + core) * shine);
      }`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const base = { weapon: 20, armor: 18, helm: 9, gloves: 6, boots: 7 }[slot],
    extra = aura ? Math.ceil(base * (0.35 + 1.9 * aura.power)) : 0,
    many = (gold ? base : 0) + extra,
    tint = [],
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
    // Đồ vàng đã cường hóa có cả sao vàng lẫn sao màu hào quang
    if (gold && (!aura || (i * base) % many < base))
      tint.push(1, 0.78, 0.25, 0.17);
    else tint.push(...aura.color.toArray(), 0.15 + 0.12 * aura.power);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  g.setAttribute("tint", new T.Float32BufferAttribute(tint, 4));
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
    now = {},
    on = {};
  return (look) => {
    dress(look);
    Object.keys(spots).forEach((slot, i) => {
      const code = look ? look[i] : 0,
        gold = !!code && (code - 1) % RARES === RARES - 1,
        plus = code ? plusOf(code) : 0,
        key = gold || plus ? gold + "," + plus : "";
      if (key && now[slot] !== key) {
        now[slot] = key;
        for (const o of on[slot] || []) {
          o.removeFromParent();
          o.geometry.dispose();
        }
        on[slot] = [];
        for (const [bone, place] of Object.entries(spots[slot])) {
          const b = body.getObjectByName(bone);
          if (!b) continue;
          const o = stars(slot, place, gold, plus);
          on[slot].push(o);
          b.add(o);
          // Găng và ủng có hai bên, các ô khác chỉ một chỗ
          if (i < 3) break;
        }
      }
      // Vũ khí dựng riêng có đốm sao của nó, xem arms.js
      for (const o of on[slot] || [])
        o.visible = !!key && !(slot === "weapon" && body.userData.armed);
    });
  };
}
// Trả về hàm mặc đồ: look = [vũ khí, áo, mũ]; bỏ trống là bộ trưng bày ở màn hình chọn
function clothes(body, name) {
  const meshes = [];
  body.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    o.userData.fabric = o.material;
    meshes.push(o);
  });
  return attire(meshes, outfits[name]);
}
