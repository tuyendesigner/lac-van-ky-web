// Chất liệu phát sáng dùng chung cho effects.js, spells.js và buffs.js.
// Ảnh tính bằng mã: kênh đỏ là độ nóng (kéo màu về trắng), kênh trong suốt là độ sáng.
import * as T from "three";
import { clock } from "./nguyen-to.js";
const TAU = Math.PI * 2;
// Nhiễu một chiều lặp lại sau n nút, mượt giữa các nút
function noise(n, seed) {
  const at = Array.from({ length: n }, (_, i) => {
    const v = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
    return v - Math.floor(v);
  });
  return (t) => {
    const x = (((t % 1) + 1) % 1) * n,
      i = Math.floor(x),
      f = x - i,
      s = f * f * (3 - 2 * f);
    return at[i % n] * (1 - s) + at[(i + 1) % n] * s;
  };
}
// paint(x, y trong -1..1) trả [độ sáng, độ nóng]
function chart(w, h, paint, wrap) {
  const data = new Uint8Array(w * h * 4);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const [glow, heat] = paint(
          ((i + 0.5) / w) * 2 - 1,
          ((j + 0.5) / h) * 2 - 1,
        ),
        at = (j * w + i) * 4,
        hot = Math.max(0, Math.min(1, heat)) * 255;
      data[at] = data[at + 1] = data[at + 2] = hot;
      data[at + 3] = Math.max(0, Math.min(1, glow)) * 255;
    }
  const map = new T.DataTexture(data, w, h);
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  if (wrap) map.wrapS = T.RepeatWrapping;
  map.needsUpdate = true;
  return map;
}
const bump = (x, w) => Math.exp(-((x / w) ** 2));
// Sóng tròn: mép ngoài sắc và nóng, phía trong là những vệt lửa tan dần
const wave = (() => {
  const a = noise(46, 1),
    b = noise(17, 2),
    c = noise(9, 3);
  return chart(256, 256, (x, y) => {
    const r = Math.hypot(x, y),
      t = Math.atan2(y, x) / TAU + 0.5,
      rim = 0.9 + 0.025 * c(t),
      inside = rim - r;
    if (inside < 0) return [bump(inside, 0.03), bump(inside, 0.018)];
    const reach = 0.08 + 0.42 * a(t) * b(t);
    return [
      bump(inside, 0.028) + 0.62 * Math.exp(-inside / reach) * (0.35 + a(t)),
      bump(inside, 0.02) * 0.95,
    ];
  });
})();
// Cột sáng: tia dọc cao thấp khác nhau, chân nóng
const shaft = (() => {
  const a = noise(23, 4),
    b = noise(9, 5);
  return chart(
    128,
    64,
    (x, y) => {
      const u = (x + 1) / 2,
        v = (y + 1) / 2,
        tall = 0.35 + 0.65 * a(u) * (0.5 + b(u)),
        body = Math.max(0, 1 - v / tall);
      return [
        body ** 1.2 * (0.25 + 0.85 * a(u)) + bump(v, 0.05) * 0.5,
        bump(v, 0.1) * 0.7 + body * a(u) ** 4 * 0.8,
      ];
    },
    true,
  );
})();
// Chớp: lõi nóng, quầng và các tia không đều
const flare = (() => {
  const a = noise(19, 6),
    b = noise(41, 7);
  return chart(128, 128, (x, y) => {
    const r = Math.hypot(x, y),
      t = Math.atan2(y, x) / TAU + 0.5,
      far = Math.max(0, 1 - r),
      ray = (a(t) * b(t)) ** 1.5 * far ** 1.5;
    return [
      bump(r, 0.17) + 0.42 * bump(r, 0.42) * far + ray * 1.1,
      bump(r, 0.16) + ray * 0.4,
    ];
  });
})();
// Tiết diện của tia sét và tia sáng: lõi trắng, viền màu
const wire = chart(64, 4, (x) => [
  bump(x, 0.13) + 0.42 * bump(x, 0.48) * (1 - x * x),
  bump(x, 0.12),
]);
// Vết nứt rực dưới đất
const crack = (() => {
  const arms = Array.from({ length: 9 }, (_, i) => ({
    turn: (i / 9) * TAU + Math.sin(i * 5.1) * 0.25,
    far: 0.6 + 0.38 * Math.abs(Math.sin(i * 2.7)),
    sway: noise(9, 20 + i),
  }));
  return chart(256, 256, (x, y) => {
    const r = Math.hypot(x, y),
      t = Math.atan2(y, x);
    let glow = 0.35 * bump(r, 0.3),
      heat = 0;
    for (const { turn, far, sway } of arms) {
      if (r > far) continue;
      const lean = turn + (sway(r * 0.9) - 0.5) * 0.9 * r;
      let off = Math.abs(t - lean) % TAU;
      if (off > Math.PI) off = TAU - off;
      const w = 0.034 * (1 - r / far) + 0.004,
        d = off * r;
      glow = Math.max(glow, bump(d, w), 0.4 * bump(d, w * 4));
      heat = Math.max(heat, bump(d, w * 0.6) * (1 - r));
    }
    return [glow * (1 - r ** 3), heat];
  });
})();
// ---------- Hào quang đồ cường hóa ----------
// +8 hồng nhạt, chuyển dần sang đỏ, cam, xanh lá rồi tím ở +20
const ladder = [
  [8, 0xffa3c8],
  [10, 0xff5c86],
  [12, 0xff2020],
  [14, 0xff8212],
  [17, 0x2cf04c],
  [20, 0x8a1cff],
].map(([n, c]) => [n, new T.Color(c)]);
const halos = new Map();
// Trả null khi chưa tới +8; power từ 0,24 tới 1
export function auraOf(plus) {
  if (!(plus >= 8)) return null;
  const n = Math.min(20, plus);
  if (!halos.has(n)) {
    const i = Math.max(
        1,
        ladder.findIndex(([at]) => at >= n),
      ),
      [a, from] = ladder[i - 1],
      [b, to] = ladder[i],
      color = from.clone().lerp(to, (n - a) / (b - a));
    halos.set(n, {
      color,
      css: "#" + color.getHexString(),
      power: 0.24 + (0.76 * (n - 8)) / 12,
    });
  }
  return halos.get(n);
}
// Vỏ sáng bọc quanh vũ khí và khiên, dày và rực dần theo cấp
const sheaths = new Map();
export function sheath(plus) {
  if (sheaths.has(plus)) return sheaths.get(plus);
  const { color, power } = auraOf(plus),
    m = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      uniforms: { hue: { value: color }, power: { value: power }, time: clock },
      vertexShader: `uniform float power, time; varying vec3 vN, vV, vP;
        void main() {
          vP = position;
          float lick = sin(position.y * 17.0 - time * 5.0) * sin(position.x * 23.0 + time * 3.0);
          vec3 p = position + normal * (0.007 + power * (0.016 + 0.012 * lick));
          vN = normalMatrix * normal;
          vec4 at = modelViewMatrix * vec4(p, 1.0); vV = -at.xyz;
          // Mặt lưỡi mỏng có thể lật pháp tuyến: kéo vỏ về phía máy quay để không chìm vào trong
          at.z += 0.03;
          gl_Position = projectionMatrix * at; }`,
      fragmentShader: `uniform vec3 hue; uniform float power, time; varying vec3 vN, vV, vP;
        void main() {
          float rim = 1.0 - abs(dot(normalize(vN), normalize(vV)));
          float flow = pow(0.5 + 0.5 * sin(vP.y * 9.0 - time * 4.2 + vP.x * 5.0), 5.0);
          float a = power * (0.24 + 0.45 * rim * rim + 0.7 * flow);
          gl_FragColor = vec4(mix(hue, vec3(1.0), flow * power * 0.15), a);
          #include <colorspace_fragment>
        }`,
    });
  sheaths.set(plus, m);
  return m;
}
export const maps = { wave, shaft, flare, wire, crack };
// Kéo màu về trắng ở chỗ nóng: theo ảnh, hoặc theo màu đỉnh khi lưới tô bằng màu đỉnh
export function hot(material) {
  const mapped = !!material.map;
  material.onBeforeCompile = mapped
    ? (s) => {
        s.fragmentShader = s.fragmentShader.replace(
          "#include <map_fragment>",
          `vec4 glowTexel = texture2D(map, vMapUv);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), glowTexel.r);
          diffuseColor.a *= glowTexel.a;`,
        );
      }
    : (s) => {
        s.fragmentShader = s.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          #if defined(USE_COLOR_ALPHA)
            float glowHeat = vColor.a;
          #else
            float glowHeat = vColor.r;
          #endif
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0), smoothstep(0.7, 1.0, glowHeat) * 0.85);`,
        );
      };
  material.customProgramCacheKey = () => (mapped ? "nong-anh" : "nong-dinh");
  return material;
}
// Thân bằng ánh sáng: lòng trong suốt, mép rực, những dải sáng chạy dọc thân.
// Màu đỉnh của mẫu chỉ còn dùng làm độ đậm nhạt
export function lumen(hue, tip = 0xffffff) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexColors: true,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    uniforms: {
      hue: { value: new T.Color(hue) },
      tip: { value: new T.Color(tip) },
      time: clock,
    },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec3 vP; varying float vK;
      #include <skinning_pars_vertex>
      void main() {
        vec3 transformed = position, objectNormal = normal;
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <skinning_vertex>
        vP = position; vN = normalMatrix * objectNormal;
        #ifdef USE_COLOR
          vK = dot(color.rgb, vec3(0.3, 0.5, 0.2));
        #else
          vK = 0.5;
        #endif
        vec4 p = modelViewMatrix * vec4(transformed, 1.0); vV = -p.xyz;
        gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform vec3 hue; uniform vec3 tip; uniform float time;
      varying vec3 vN; varying vec3 vV; varying vec3 vP; varying float vK;
      void main() {
        float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 1.7);
        float flow = pow(0.5 + 0.5 * sin((vP.x * 5.0 + vP.y * 7.0 - vP.z * 6.0) - time * 5.0), 6.0);
        float a = clamp(0.2 + 0.18 * vK + rim * 0.75 + flow * 0.3, 0.0, 0.95);
        vec3 c = mix(hue, tip, clamp(rim * 0.7 + flow * 0.45 + vK * 0.15, 0.0, 1.0));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * a, a);
      }`,
  });
}
// Ba lớp sáng cho mẫu có xương: tinh thể nhiều mặt, lửa cháy, tia sét.
// Thuộc tính vị trí là của tư thế gốc nên hoa văn dính theo thân khi con vật cử động.
const riggedVertex = (move = "") => `
  uniform float time;
  varying vec3 vP; varying vec3 vV; varying vec3 vN; varying vec3 vK; varying vec2 vT;
  #include <common>
  #include <skinning_pars_vertex>
  float wave(vec3 p) { return sin(p.x * 1.7 + p.y) * sin(p.y * 1.3 - p.z * 1.9) + 0.5 * sin(p.z * 2.7 + p.x * 2.1); }
  void main() {
    vec3 transformed = position, objectNormal = normal;
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <skinning_vertex>
    vP = position; vT = uv;
    #ifdef USE_COLOR
      vK = color.rgb;
    #else
      vK = vec3(1.0);
    #endif
    ${move}
    vN = normalMatrix * objectNormal;
    vec4 p = modelViewMatrix * vec4(transformed, 1.0); vV = p.xyz;
    gl_Position = projectionMatrix * p;
  }`;
const riggedHead = `
  uniform float time; uniform sampler2D skin; uniform float mapped;
  varying vec3 vP; varying vec3 vV; varying vec3 vN; varying vec3 vK; varying vec2 vT;
  float dice(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float mist(vec3 p) {
    vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(dice(i), dice(i + vec3(1, 0, 0)), f.x), mix(dice(i + vec3(0, 1, 0)), dice(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(dice(i + vec3(0, 0, 1)), dice(i + vec3(1, 0, 1)), f.x), mix(dice(i + vec3(0, 1, 1)), dice(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  vec3 heat(float h) {
    vec3 c = mix(vec3(0.42, 0.01, 0.0), vec3(1.0, 0.16, 0.01), smoothstep(0.0, 0.38, h));
    c = mix(c, vec3(1.0, 0.56, 0.06), smoothstep(0.34, 0.68, h));
    return mix(c, vec3(1.0, 0.93, 0.55), smoothstep(0.66, 1.0, h));
  }`;
const blank = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
blank.needsUpdate = true;
const rigged = (source, colored, uniforms, extra) =>
  new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexColors: colored,
    transparent: true,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    uniforms: {
      time: clock,
      skin: { value: source?.map || blank },
      mapped: { value: source?.map ? 1 : 0 },
      ...uniforms,
    },
    ...extra,
  });
// Phòng chụp dựng bằng mã để kim loại và tinh thể có thứ phản chiếu: trời lạnh, đất ấm, bốn tấm đèn
let room = null;
export function studio() {
  if (room) return room;
  const w = 256,
    h = 128,
    data = new Uint16Array(w * h * 4),
    half = T.DataUtils.toHalfFloat,
    ease = T.MathUtils.smoothstep,
    // tâm ngang, tâm dọc, nửa rộng, nửa cao, độ sáng, đỏ, lục, lam
    panels = [
      [0.12, 0.72, 0.06, 0.14, 7, 1, 0.95, 0.88],
      [0.42, 0.78, 0.035, 0.1, 9, 0.85, 0.94, 1],
      [0.63, 0.62, 0.012, 0.24, 6, 0.8, 0.92, 1],
      [0.85, 0.7, 0.07, 0.07, 6, 1, 0.9, 0.78],
    ];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const u = x / w,
        v = (y + 0.5) / h,
        sky = ease(v, 0.46, 1),
        c =
          v > 0.5
            ? [0.32 - 0.2 * sky, 0.4 - 0.18 * sky, 0.54 - 0.12 * sky]
            : [0.05 + 0.34 * v, 0.045 + 0.28 * v, 0.04 + 0.2 * v];
      for (const [cu, cv, a, b, k, ...rgb] of panels) {
        const d = Math.abs(((u - cu + 1.5) % 1) - 0.5),
          on =
            (1 - ease(d, a * 0.8, a * 1.15)) *
            (1 - ease(Math.abs(v - cv), b * 0.85, b * 1.1));
        rgb.forEach((q, n) => (c[n] += q * k * on));
      }
      c.forEach((q, n) => (data[(y * w + x) * 4 + n] = half(q)));
      data[(y * w + x) * 4 + 3] = half(1);
    }
  room = new T.DataTexture(data, w, h, T.RGBAFormat, T.HalfFloatType);
  room.mapping = T.EquirectangularReflectionMapping;
  room.wrapS = T.RepeatWrapping;
  room.magFilter = room.minFilter = T.LinearFilter;
  room.needsUpdate = true;
  return room;
}
// Map tinh thể lát kín: đỏ là vân nứt, lục là mây mờ trong đá, lam là bụi sáng
let ore = null;
function veins() {
  if (ore) return ore;
  const n = 192,
    data = new Uint8Array(n * n * 4),
    spread = (count) =>
      Array.from({ length: count }, () => [Math.random(), Math.random()]),
    // khoảng cách tới hai điểm gần nhất, tính vòng qua mép
    near = (points, x, y) => {
      let a = 9,
        b = 9;
      for (const p of points) {
        const dx = Math.abs(x - p[0]),
          dy = Math.abs(y - p[1]),
          d = Math.hypot(Math.min(dx, 1 - dx), Math.min(dy, 1 - dy));
        if (d < a) ((b = a), (a = d));
        else if (d < b) b = d;
      }
      return [a, b];
    },
    big = spread(9),
    small = spread(34),
    dots = spread(46);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = x / n,
        v = y / n,
        bend =
          0.02 *
          Math.sin(2 * Math.PI * (2 * v + Math.sin(2 * Math.PI * u) * 0.3)),
        [a, b] = near(big, (u + bend + 1) % 1, v),
        [c, d] = near(small, u, (v + bend + 1) % 1),
        [e] = near(dots, u, v),
        i = (y * n + x) * 4,
        crack = Math.max(0, 1 - (b - a) / 0.014),
        hair = Math.max(0, 1 - (d - c) / 0.008) * 0.45;
      data[i] = 255 * Math.min(1, crack + hair);
      data[i + 1] = 255 * Math.min(1, a / 0.24);
      data[i + 2] = 255 * Math.max(0, 1 - e / 0.012);
      data[i + 3] = 255;
    }
  ore = new T.DataTexture(data, n, n);
  ore.wrapS = ore.wrapT = T.RepeatWrapping;
  ore.magFilter = T.LinearFilter;
  ore.minFilter = T.LinearMipmapLinearFilter;
  ore.generateMipmaps = true;
  ore.needsUpdate = true;
  return ore;
}
// Tinh thể trong suốt vẽ hai lượt: inside là mặt trong nhìn xuyên qua, rồi tới mặt ngoài phản chiếu.
// facet: 1 là mặt phẳng sắc như đá mài, 0 là mặt mịn; keep: phần màu gốc của mẫu; core: độ sáng trong lõi; body: độ đục
export function crystal(
  source,
  colored,
  { hue, tip, facet = 1, keep = 0.3, core = 0.12, body = 0.3, solid = true },
  inside = false,
) {
  return rigged(
    source,
    colored,
    {
      hue: { value: new T.Color(hue) },
      tip: { value: new T.Color(tip) },
      facet: { value: facet },
      keep: { value: keep },
      core: { value: core },
      body: { value: body },
      room: { value: studio() },
      ore: { value: veins() },
    },
    {
      side: inside ? T.BackSide : T.FrontSide,
      // solid: mặt ngoài che nhau cho rõ từng phiến; mặt trong thì luôn nhìn thấy
      depthWrite: solid && !inside,
      vertexShader: riggedVertex(),
      fragmentShader: `uniform vec3 hue; uniform vec3 tip; uniform float facet; uniform float keep; uniform float core; uniform float body;
        uniform sampler2D room; uniform sampler2D ore;
        ${riggedHead}
        vec3 seen(vec3 d) {
          d = normalize((vec4(d, 0.0) * viewMatrix).xyz);
          return texture2D(room, vec2(atan(d.z, d.x) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5)).rgb;
        }
        vec3 grain(vec3 p, vec3 w) { return texture2D(ore, p.zy).rgb * w.x + texture2D(ore, p.xz).rgb * w.y + texture2D(ore, p.xy).rgb * w.z; }
        void main() {
          vec4 t = texture2D(skin, vT);
          if (mapped > 0.5 && t.a < 0.4) discard;
          vec3 own = t.rgb * vK, eye = normalize(-vV),
            flatN = normalize(cross(dFdx(vV), dFdy(vV))), soft = normalize(vN);
          if (dot(soft, eye) < 0.0) soft = -soft;
          if (dot(flatN, eye) < 0.0) flatN = -flatN;
          vec3 n = normalize(mix(soft, flatN, facet)),
            w = abs(normalize(cross(dFdx(vP), dFdy(vP)))); w /= w.x + w.y + w.z;
          float lum = dot(own, vec3(0.3, 0.5, 0.2)), face = clamp(dot(n, eye), 0.0, 1.0),
            bend = refract(-eye, n, 0.62).x;
          // Vân trên mặt và vân nằm sâu, lệch theo góc nhìn nên thấy có chiều dày
          vec3 top = grain(vP * 1.9, w), low = grain(vP * 1.3 + vec3(n.x, n.y, bend) * 0.12 + 0.37, w);
          n = normalize(n + (vec3(top.g, low.g, top.g) - 0.5) * 0.12);
          float f = 0.05 + 0.95 * pow(1.0 - face, 4.0), thick = ${inside ? "1.5" : "0.35 + face * 0.9"};
          // Khúc xạ tách màu: mỗi kênh một chiết suất
          vec3 through = vec3(seen(refract(-eye, n, 0.70)).r, seen(refract(-eye, n, 0.66)).g, seen(refract(-eye, n, 0.62)).b),
            mirror = seen(reflect(-eye, n)),
            stain = pow(max(mix(hue, own, keep), 0.02), vec3(thick));
          vec3 c = through * stain * (0.55 + 0.6 * lum) + stain * 0.16;
          // Mỗi mặt đá một độ sáng, cạnh nghiêng bắt sáng
          vec3 back = reflect(-eye, flatN), world = normalize((vec4(flatN, 0.0) * viewMatrix).xyz);
          float cut = 0.5 + 0.5 * sin(dot(refract(-eye, flatN, 0.62), vec3(7.0, 9.0, 5.0)) + vP.y * 3.0 + time * 0.7),
            shine = smoothstep(0.62, 0.97, sin(back.x * 4.2 + back.y * 5.1 + 0.6) * 0.5 + 0.5);
          c = c * (0.45 + 0.95 * cut) + stain * (0.1 + 0.4 * max(0.0, world.y));
          c += mix(hue, tip, 0.55) * shine * 0.42 + mix(hue, tip, 0.7) * pow(1.0 - face, 2.2) * 0.4;
          c += mirror * mix(stain, vec3(1.0), 0.6) * f * 0.9;
          c += mix(hue, tip, 0.5) * (top.r * 0.14 + low.r * 0.22) + tip * low.b * (0.5 + 0.5 * sin(time * 3.0 + vP.y * 20.0));
          c += mix(hue, tip, 0.5) * pow(max(0.0, dot(soft, eye)), 4.0) * core * (0.8 + 0.2 * sin(time * 2.1));
          // Hạt lấp lánh nằm trong khối, mỗi hạt nháy một nhịp
          vec3 cell = vP * 21.0, home = floor(cell);
          float seed = dice(home), blink = pow(0.5 + 0.5 * sin(time * (1.5 + seed * 4.0) + seed * 60.0), 14.0),
            spot = smoothstep(0.4, 0.05, length(fract(cell) - 0.5)) * step(0.8, dice(home + 7.0)) * blink;
          c += tip * spot * 1.4;
          c = pow(max(c, 0.0), vec3(1.3)) * 1.12;
          float bright = max(c.r, max(c.g, c.b)),
            a = ${inside ? "body * 0.75" : "body"} + f * 0.5 + shine * 0.3 + (cut - 0.4) * 0.22 + (top.r + low.r) * 0.12 + spot * 0.5 + smoothstep(0.7, 2.2, bright) * 0.5;
          a = clamp(a, 0.0, 0.96);
          gl_FragColor = vec4(min(c, 1.6), 1.0);
          #include <colorspace_fragment>
          gl_FragColor = vec4(min(gl_FragColor.rgb, 1.0) * a, a);
        }`,
    },
  );
}
// Thân cháy: dòng lửa chảy ngược lên trên mặt da, chỗ tối trong ảnh màu là than
export function burning(source, colored) {
  return rigged(
    source,
    colored,
    {},
    {
      // Vẽ trước, để lưỡi lửa phía trước ngực không bị thân che
      transparent: false,
      blending: T.NormalBlending,
      vertexShader: riggedVertex(),
      fragmentShader: `${riggedHead}
      void main() {
        vec3 own = texture2D(skin, vT).rgb * vK, q = vP * vec3(8.0, 4.5, 8.0) - vec3(0.0, time * 2.6, 0.0);
        float lum = dot(own, vec3(0.5, 0.4, 0.1)),
          flow = mist(q) * 0.65 + mist(q * 2.3 + 4.0) * 0.35,
          rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0),
          h = clamp(lum * 0.75 + (flow - 0.5) * 2.1 + 0.2, 0.0, 1.0);
        vec3 c = heat(h * smoothstep(0.0, 0.14, lum)) + vec3(1.0, 0.34, 0.04) * rim * 0.55;
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
    },
  );
}
// Lưỡi lửa trên dải: gốc ở v = 1, ngọn uốn mạnh hơn và bị ăn mòn dần
export function flame(source) {
  return rigged(
    source,
    false,
    {},
    {
      depthWrite: false,
      vertexShader:
        riggedVertex(`float up = 1.0 - uv.y; vec3 q = position * 5.0 + vec3(0.0, -time * 7.0, time * 2.0);
      transformed += vec3(wave(q), 0.6 * wave(q + 3.0) + 0.5, wave(q.zxy + 5.0)) * up * up * 0.06;`),
      fragmentShader: `${riggedHead}
      void main() {
        float up = 1.0 - vT.y;
        vec2 at = vec2(vT.x + (mist(vec3(vP.xz * 9.0, up * 5.0 - time * 5.0)) - 0.5) * 0.05 * up, vT.y);
        vec4 t = texture2D(skin, at);
        float eat = mist(vec3(vP.x * 9.0, up * 6.0 - time * 5.5, vP.z * 9.0)),
          a = t.a * smoothstep(up * 0.85 - 0.12, up * 0.85 + 0.2, eat + 0.22) * smoothstep(0.0, 0.1, up),
          h = clamp(dot(t.rgb, vec3(0.35, 0.45, 0.2)) + (eat - 0.45) * 0.55 - up * 0.12, 0.0, 1.0);
        if (a < 0.03) discard;
        gl_FragColor = vec4(heat(h), 1.0);
        #include <colorspace_fragment>
        // Cộng sáng một phần để chỗ lửa dày nóng trắng
        gl_FragColor = vec4(gl_FragColor.rgb * a, a * 0.55);
      }`,
    },
  );
}
// Tia sét: đường gãy đổi mười sáu lần mỗi giây, nhấp nháy theo từng đoạn
export function bolt(hue, tip) {
  return rigged(
    null,
    false,
    { hue: { value: new T.Color(hue) }, tip: { value: new T.Color(tip) } },
    {
      depthWrite: false,
      vertexShader:
        riggedVertex(`float beat = floor(time * 16.0); vec3 q = position * 11.0 + beat * 17.3;
      transformed += vec3(wave(q), wave(q.yzx + 9.0), wave(q.zxy + 4.0)) * 0.034;`),
      fragmentShader: `uniform vec3 hue; uniform vec3 tip;
      ${riggedHead}
      void main() {
        float beat = floor(time * 16.0), on = smoothstep(0.36, 0.6, mist(vP * 3.2 + beat * 3.7)),
          core = abs(dot(normalize(vN), normalize(vV)));
        gl_FragColor = vec4(mix(hue, tip, smoothstep(0.15, 0.7, core)), 1.0);
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * on, on * 0.3);
      }`,
    },
  );
}
// Hạt sáng bay quanh: [số hạt, bán kính ngang, thấp nhất, cao nhất, bay lên, cỡ, màu đầu, màu sau]
export function sparks(
  [count, wide, low, high, rise, size, from, to],
  split = false,
  ember = false,
) {
  const g = new T.BufferGeometry(),
    seeds = new Float32Array(count * 4);
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  g.setAttribute(
    "position",
    new T.BufferAttribute(new Float32Array(count * 3), 3),
  );
  g.setAttribute("seed", new T.BufferAttribute(seeds, 4));
  const material = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: {
        time: clock,
        tall: { value: 700 },
        from: { value: new T.Color(from) },
        to: { value: new T.Color(to) },
      },
      vertexShader: `attribute vec4 seed; uniform float time; uniform float tall; uniform vec3 from; uniform vec3 to; varying vec4 vC;
        void main() {
          float life = fract(seed.x + time * (0.35 + seed.y * 0.5)), a = seed.z * 6.2832 + time * (0.4 + seed.y) * ${split ? "0.0" : "1.0"};
          vec3 p = vec3(cos(a), 0.0, sin(a)) * ${wide.toFixed(2)} * (0.35 + 0.65 * seed.w);
          p.y = mix(${low.toFixed(2)}, ${high.toFixed(2)}, seed.y) + life * ${rise.toFixed(2)};
          float side = ${split ? "smoothstep(-0.02, 0.02, p.x)" : "life"}, twinkle = pow(0.5 + 0.5 * sin(time * 9.0 + seed.w * 50.0), 3.0);
          vC = vec4(mix(from, to, side), sin(life * 3.1416) * (0.35 + 0.65 * twinkle));
          vec4 v = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * v;
          gl_PointSize = ${size.toFixed(3)} * (0.5 + seed.w) * length(modelMatrix[1].xyz) * tall * projectionMatrix[1][1] / -v.z;
        }`,
      fragmentShader: `varying vec4 vC;
        void main() {
          vec2 d = abs(gl_PointCoord - 0.5) * 2.0; float r = length(d),
            star = ${ember ? "smoothstep(1.0, 0.1, r)" : "max(0.0, 1.0 - r) * 0.6"} + ${ember ? "0.0" : "1.0"} * (max(0.0, 1.0 - d.x * 7.0) * max(0.0, 1.0 - d.y) + max(0.0, 1.0 - d.y * 7.0) * max(0.0, 1.0 - d.x));
          gl_FragColor = vec4(mix(vC.rgb, vec3(1.0), max(0.0, ${ember ? "0.3" : "0.8"} - r * 1.6)) * star, vC.a * star);
          #include <colorspace_fragment>
        }`,
    }),
    points = new T.Points(g, material),
    at = new T.Vector4();
  points.frustumCulled = false;
  points.onBeforeRender = (r) =>
    (material.uniforms.tall.value = r.getCurrentViewport(at).w / 2);
  return points;
}
// Vỏ cầu năng lượng: viền sáng theo góc nhìn, lưới tổ ong hoặc vảy, và một vệt quét
const ball = new T.SphereGeometry(1, 28, 18);
export function bubble(scales = false) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    uniforms: {
      hue: { value: new T.Color() },
      opacity: { value: 1 },
      time: clock,
    },
    vertexShader: `varying vec3 vN; varying vec3 vV; varying vec2 vU; varying float vY;
      void main() { vU = uv; vY = position.y; vN = normalMatrix * normal;
      vec4 p = modelViewMatrix * vec4(position, 1.0); vV = -p.xyz; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform vec3 hue; uniform float opacity; uniform float time;
      varying vec3 vN; varying vec3 vV; varying vec2 vU; varying float vY;
      float cell(vec2 p) { vec2 s = vec2(1.0, 1.732); vec2 a = mod(p, s) - s * 0.5, b = mod(p + s * 0.5, s) - s * 0.5;
        vec2 g = abs(dot(a, a) < dot(b, b) ? a : b); return max(g.x, dot(g, s * 0.5)); }
      float scale(vec2 p) { p.x += 0.5 * step(1.0, mod(p.y, 2.0)); vec2 f = fract(p) - vec2(0.5, 0.0); return length(f * vec2(1.0, 0.8)); }
      void main() {
        float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.4);
        float line = ${scales ? "smoothstep(0.42, 0.56, scale(vU * vec2(18.0, 14.0)))" : "smoothstep(0.4, 0.5, cell(vU * vec2(20.0, 12.0)))"};
        float sweep = smoothstep(0.75, 1.0, sin(vY * 2.6 - time * 2.4));
        float a = (rim * 0.95 + line * (0.1 + 0.55 * sweep + 0.35 * rim) + 0.05) * opacity;
        vec3 c = mix(hue, vec3(1.0), clamp(rim * rim + line * sweep * 0.5, 0.0, 0.85));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
        a = min(a, 1.0);
        gl_FragColor = vec4(gl_FragColor.rgb * a, a);
      }`,
  });
  const o = new T.Mesh(ball, material);
  o.tint = (hue, opacity) => {
    material.uniforms.hue.value.set(hue);
    material.uniforms.opacity.value = opacity;
  };
  return o;
}
