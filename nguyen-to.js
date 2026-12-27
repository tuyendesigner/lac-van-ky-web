// Chất liệu nguyên tố: lửa, sét, băng, tuyết, độc, ánh sáng, gió, nước, hồn, máu, đất, lá.
// Mọi hình đều tính bằng mã trong shader, dùng chung cho hạt của effects.js và hào quang của buffs.js.
import * as T from "three";
const TAU = Math.PI * 2;
export const clock = { value: 0 };
export const tick = (seconds) => (clock.value = seconds % 600);
// ---------- Nhiễu lát kín ----------
// Bốn kênh là bốn đám mây khác nhau, cùng ghép từ nhiều tầng nhiễu
const mist = (() => {
  const N = 128,
    data = new Uint8Array(N * N * 4),
    dice = (x, y, s) => {
      const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
      return v - Math.floor(v);
    },
    ease = (f) => f * f * (3 - 2 * f),
    layer = (x, y, n, s) => {
      const i = Math.floor(x * n),
        j = Math.floor(y * n),
        f = ease(x * n - i),
        g = ease(y * n - j),
        at = (a, b) => dice((i + a) % n, (j + b) % n, s);
      return (
        (at(0, 0) * (1 - f) + at(1, 0) * f) * (1 - g) +
        (at(0, 1) * (1 - f) + at(1, 1) * f) * g
      );
    };
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++)
      for (let c = 0; c < 4; c++) {
        let sum = 0;
        for (const [n, w] of [
          [4, 0.5],
          [8, 0.27],
          [16, 0.15],
          [32, 0.08],
        ])
          sum += w * layer(x / N, y / N, n, n + c * 9);
        // Giãn độ tương phản để lửa có chỗ rách, chỗ dày
        data[(y * N + x) * 4 + c] =
          255 * Math.max(0, Math.min(1, (sum - 0.5) * 1.7 + 0.5));
      }
  const map = new T.DataTexture(data, N, N);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
})();
// ---------- Dáng hạt ----------
export const FORM = {
  soft: 0,
  star: 1,
  streak: 2,
  fire: 3,
  mist: 4,
  flake: 5,
  bubble: 6,
  splinter: 7,
  zap: 8,
  leaf: 9,
  drop: 10,
  gust: 11,
};
// Phóng cỡ theo dáng, vì mỗi dáng chiếm một phần khác nhau của ô ảnh
export const SPAN = [
  1, 1.35, 1.7, 2.3, 3.4, 0.95, 0.8, 1.1, 1.8, 0.95, 0.9, 2.2,
];
// Thang nhiệt: mép màu đậm, giữa ngả vàng (với lửa thật), lõi gần trắng
const heat = `
  vec3 heatOf(vec3 hue, float h) {
    float warm = smoothstep(0.15, 0.6, hue.r - hue.b);
    vec3 deep = hue * mix(vec3(0.5), vec3(0.62, 0.22, 0.12), warm),
      mid = mix(hue, vec3(1.0, clamp(hue.g, 0.02, 0.26) * 1.7, 0.015), warm),
      core = mix(mix(hue, vec3(1.0), 0.6), mix(vec3(1.0, 0.3, 0.16), vec3(1.0, 0.72, 0.2), smoothstep(0.01, 0.09, hue.g)), warm);
    return mix(mix(deep, mid, smoothstep(0.02, 0.3, h)), core, smoothstep(0.34, 0.92, h));
  }`;
// paint(): q từ -0,5 tới 0,5, d là hướng bay trên màn hình, k là tuổi 0 tới 1.
// Trả màu và độ đậm; cover là phần che nền (0 chỉ cộng sáng, 1 che hẳn)
export const paint = `
  uniform sampler2D mist; uniform float time;
  ${heat}
  vec2 spun(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(p.x * c - p.y * s, p.x * s + p.y * c); }
  vec4 paint(float form, vec2 q, vec2 d, float k, float seed, vec3 hue, out float cover) {
    vec2 u = q * 2.0; float r = length(u); cover = 0.0;
    if (form < 0.5) { float a = exp(-r * r * 5.0) * smoothstep(1.0, 0.7, r); return vec4(mix(hue, vec3(1.0), a * a * 0.5), a); }
    if (form < 1.5) { float far = max(0.0, 1.0 - r);
      return vec4(mix(hue, vec3(1.0), far * far * 0.9), min(1.0, far * far * 0.5 + far * (exp(-abs(q.x) * 60.0) + exp(-abs(q.y) * 60.0)))); }
    if (form < 2.5) { float along = dot(q, d), side = q.x * d.y - q.y * d.x,
        a = exp(-side * side * 1100.0) * smoothstep(0.5, 0.1, abs(along));
      return vec4(mix(hue, vec3(1.0), a * smoothstep(-0.1, 0.4, along)), a); }
    if (form < 3.5) {
      // Lưỡi lửa: giọt nhọn ngả theo hướng bay, bị nhiễu cuốn lên và ăn mòn dần
      vec2 lean = normalize(d * 0.32 + vec2(0.0, 0.8));
      u = vec2(u.x * lean.y - u.y * lean.x, dot(u, lean));
      float up = u.y * 0.5 + 0.5;
      vec4 n = texture2D(mist, u * vec2(0.24, 0.14) + vec2(seed * 7.3, seed * 3.1 - time * 0.6)),
        m = texture2D(mist, u * vec2(0.52, 0.24) + vec2(seed * 2.7, seed * 5.9 - time * 0.85));
      u.x += (n.r - 0.5) * 1.1 * up;
      float far = length(vec2(u.x * (1.5 + 2.0 * up * up), (u.y + 0.35) * (u.y > -0.35 ? 0.76 : 1.6))),
        h = 1.0 - far * 1.15 + (m.g - 0.5) * 1.45 - k * 0.45;
      cover = 0.74;
      float edge = smoothstep(1.0, 0.75, length(q * 2.0));
      return vec4(heatOf(hue, h * (1.15 - k * 0.5)), smoothstep(0.02, 0.3, h) * edge * smoothstep(1.0, 0.7, k));
    }
    if (form < 4.5) {
      vec4 n = texture2D(mist, spun(u, seed * 6.28 + k * 0.7) * 0.2 + vec2(seed * 5.1, seed * 8.7 - time * 0.05));
      float a = smoothstep(1.0, 0.0, r + (n.b - 0.5) * 1.3 + 0.15) * smoothstep(1.0, 0.8, r);
      cover = 0.72;
      return vec4(hue * (0.65 + 0.7 * n.r), a * 0.42 * smoothstep(0.0, 0.18, k) * (1.0 - k));
    }
    if (form < 5.5) {
      // Bông tuyết sáu cánh, mỗi cánh hai cặp nhánh
      u = spun(u, seed * 6.28 + time * (seed - 0.5) * 2.4);
      float turn = mod(atan(u.y, u.x) + 0.5236, 1.0472) - 0.5236;
      vec2 p = r * vec2(cos(turn), abs(sin(turn)));
      float line = p.y;
      line = min(line, abs(p.y - (p.x - 0.38) * 0.9) + step(p.x, 0.38) + step(0.66, p.x));
      line = min(line, abs(p.y - (p.x - 0.62) * 0.9) + step(p.x, 0.62) + step(0.82, p.x));
      float a = smoothstep(0.1, 0.02, line) * smoothstep(0.95, 0.88, p.x);
      cover = 0.55;
      return vec4(mix(hue, vec3(1.0), 0.65), max(a, 0.28 * exp(-r * r * 4.0)) * smoothstep(0.0, 0.12, k) * smoothstep(1.0, 0.75, k));
    }
    if (form < 6.5) {
      // Bọt độc: màng mỏng, viền sáng, đốm phản chiếu; cuối đời thì vỡ
      float pop = smoothstep(0.86, 1.0, k), size = 0.74 + 0.22 * pop,
        rim = exp(-pow((r - size) / 0.09, 2.0)),
        torn = mix(1.0, step(0.5, texture2D(mist, u * 0.6 + seed).g), pop),
        shine = exp(-dot(u - vec2(-0.28, 0.32), u - vec2(-0.28, 0.32)) * 38.0) * (1.0 - pop),
        fill = smoothstep(size, size - 0.1, r) * 0.3 * (1.0 - pop);
      cover = 0.8;
      return vec4(mix(hue * 0.75, vec3(1.0), clamp(shine + rim * 0.35, 0.0, 1.0)), clamp(rim * 0.9 * torn + shine + fill, 0.0, 1.0) * (1.0 - pop * 0.6));
    }
    if (form < 7.5) {
      // Mảnh băng hai mặt cắt, xoay theo hướng bay
      vec2 p = vec2(dot(u, d), u.x * d.y - u.y * d.x);
      float in_ = 1.0 - abs(p.x) - abs(p.y) * 3.6, a = smoothstep(0.0, 0.07, in_),
        face = step(0.0, p.y), glint = pow(0.5 + 0.5 * sin(time * 9.0 + seed * 40.0), 8.0);
      cover = 0.75;
      return vec4(mix(hue * 0.8, vec3(1.0), 0.2 + face * 0.45 + glint * 0.35 + smoothstep(0.12, 0.0, in_) * 0.3), a * smoothstep(1.0, 0.7, k));
    }
    if (form < 8.5) {
      // Tia điện nhỏ gãy khúc, đổi dáng hai mươi lần mỗi giây
      float beat = floor(time * 20.0 + seed * 9.0), a0 = fract(sin(beat * 12.98 + seed * 78.2) * 43758.5);
      u = spun(u, a0 * 6.28);
      float bend = (texture2D(mist, vec2(floor(u.x * 4.0) / 4.0 * 0.37 + a0, seed + beat * 0.13)).r - 0.5) * 1.1,
        next = (texture2D(mist, vec2((floor(u.x * 4.0) + 1.0) / 4.0 * 0.37 + a0, seed + beat * 0.13)).r - 0.5) * 1.1,
        off = abs(u.y - mix(bend, next, fract(u.x * 4.0))),
        ends = smoothstep(0.95, 0.45, abs(u.x)), core = exp(-off * off * 380.0);
      cover = 0.25;
      return vec4(mix(hue, vec3(1.0), core * 0.9), (core + 0.35 * exp(-off * off * 60.0)) * ends * step(0.25, a0));
    }
    if (form < 9.5) {
      // Lá: xoay lật trong gió, có gân giữa
      u = spun(u, seed * 6.28 + time * (1.5 + seed * 2.0));
      u.y /= 0.35 + 0.65 * abs(cos(time * (2.0 + seed * 3.0) + seed * 20.0));
      float w = 0.42 * (1.0 - u.x * u.x) * (1.0 - 0.3 * u.x), in_ = w - abs(u.y);
      cover = 0.92;
      return vec4(mix(hue * (0.55 + 0.35 * step(0.0, u.y)), vec3(0.95, 1.0, 0.8), smoothstep(0.05, 0.01, abs(u.y)) * 0.5),
        smoothstep(0.0, 0.05, in_) * step(abs(u.x), 1.0) * smoothstep(0.0, 0.1, k) * smoothstep(1.0, 0.75, k));
    }
    if (form > 10.5) {
      // Vệt gió: sợi mảnh, hai đầu tan, hơi cong
      float along = dot(u, d), side = u.x * d.y - u.y * d.x + 0.12 * along * along;
      cover = 0.3;
      return vec4(mix(hue, vec3(1.0), 0.35), (exp(-side * side * 2600.0) + 0.3 * exp(-side * side * 260.0)) * smoothstep(1.0, 0.1, abs(along)) * sin(k * 3.1416));
    }
    // Giọt nước hoặc máu: đầu tròn, đuôi nhọn theo hướng bay
    vec2 p = vec2(dot(u, d), u.x * d.y - u.y * d.x);
    float w = 0.34 * sqrt(max(0.0, 1.0 - p.x * p.x)) * smoothstep(-1.0, 0.5, p.x), in_ = w - abs(p.y),
      shine = exp(-dot(p - vec2(0.42, 0.1), p - vec2(0.42, 0.1)) * 70.0);
    cover = 0.85;
    return vec4(mix(hue * (0.7 + 0.5 * smoothstep(0.12, 0.0, in_)), vec3(1.0), shine * 0.85), smoothstep(0.0, 0.05, in_) * smoothstep(1.0, 0.8, k));
  }`;
// Đổi màu tuyến tính sang màu màn hình rồi nhân độ đậm; cover là phần che nền
export const pour = `
  gl_FragColor = vec4(c.rgb, 1.0);
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * c.a, c.a * cover);`;
export const veiled = {
  transparent: true,
  depthWrite: false,
  blending: T.CustomBlending,
  blendSrc: T.OneFactor,
  blendDst: T.OneMinusSrcAlphaFactor,
};
export const shared = { mist: { value: mist }, time: clock };
const tinge = (hue) => ({ value: new T.Color(hue) });
// ---------- Mỗi chiêu một nguyên tố ----------
// Theo thứ tự chiêu chủ động trong skills.js. "mau": nhìn màu mà đoán, cho chiêu trộn nhiều nguyên tố;
// null: đòn vũ khí thường, giữ tia lửa thép
export const natures = [
  // Hiệp Sỹ: thép và thánh quang
  "sang sang null sang null null sang sang sang sang sang sang sang sang hon sang sang sang",
  // Cung Thủ: gió, lửa, sét, cây lá
  "gio gio sang gio lua gio mau sang lua gio la lua la gio set la la",
  // Pháp Sư: lửa, nước, đất, độc, hồn
  "nuoc lua mau lua nuoc mau doc sang dat hon sang lua lua hon lua sang doc lua hon",
  // Thánh Nữ: ánh sáng, sét, băng
  "sang sang sang sang set sang sang sang sang hon sang bang la set sang hon bang set sang",
  // Chiến Binh: lửa, đất, máu
  "huyet lua null null dat lua sang lua gio dat dat lua lua lua lua huyet huyet",
  // Kỵ Sỹ: gió, băng, độc, bóng tối, máu
  "gio null gio bang gio gio doc hon gio sang gio gio hon gio gio lua huyet",
  // Phi Lao: ánh sáng, gió, lửa, sét, băng
  "null sang sang gio gio hon lua sang sang set gio sang sang bang huyet gio sang dat gio",
  // Kỹ Sư Cơ Khí: thép, điện, thuốc nổ
  "null lua null null set set set null null set set gio set set lua set null set",
].map((row) => row.split(" ").map((n) => (n === "null" ? null : n)));
const probe = new T.Color(),
  hsl = {};
// Đoán nguyên tố theo màu
export function guess(hue) {
  const { h, s, l } = probe.set(hue).getHSL(hsl);
  if (s < 0.25 || l > 0.9) return "sang";
  if (h < 0.12 || h > 0.96) return "lua";
  if (h < 0.2) return "set";
  if (h < 0.45) return "la";
  if (h < 0.56) return "bang";
  if (h < 0.68) return "set";
  return "hon";
}
// Lửa thật chỉ có đỏ tới cam: màu nhạt hoặc màu lạ trong bảng màu của chiêu đổi thành cam.
// Hồn hỏa giữ màu riêng, chỉ bỏ màu trắng
export function scald(hue, soul) {
  const { h, l } = probe.set(hue).getHSL(hsl);
  if (soul) return l > 0.82 ? 0xa884ff : hue;
  return l > 0.66 ? 0xff8420 : h > 0.045 && h < 0.94 ? 0xff6210 : hue;
}
// Mỗi nguyên tố trộn các dáng hạt theo tỷ lệ: [dáng, phần, rơi, cản, cỡ, đời, màu riêng]
// rơi null là giữ như nơi gọi
const { soft, star, streak, fire, flake, bubble, splinter, zap, leaf, drop } =
  FORM;
const mixes = {
  lua: [
    [fire, 0.62, -3.2, 3.4, 1.5, 1.05],
    [streak, 0.26, null, 2, 0.8, 1],
    [FORM.mist, 0.12, -1.6, 2.2, 1, 1.7, 0x2b201c],
  ],
  set: [
    [zap, 0.55, 0, 3, 1, 0.6],
    [streak, 0.35, null, 2, 0.8, 0.8],
    [soft, 0.1, 0, 3, 1, 0.6],
  ],
  bang: [
    [splinter, 0.42, null, 1.6, 1, 1],
    [flake, 0.34, 1.1, 2.6, 0.8, 1.7],
    [FORM.mist, 0.24, -0.1, 2.6, 0.9, 1.6, 0xd4efff],
  ],
  doc: [
    [bubble, 0.42, -1.3, 2.4, 0.9, 1.6],
    [FORM.mist, 0.42, -0.5, 2.4, 1, 1.7],
    [drop, 0.16, null, 1, 0.7, 1],
  ],
  sang: [
    [star, 0.5, -0.6, 2.2, 1, 1.15],
    [soft, 0.3, -0.8, 2.4, 0.7, 1.1],
    [streak, 0.2, null, 2, 0.8, 0.9],
  ],
  nuoc: [
    [drop, 0.72, null, 0.6, 0.8, 1.1],
    [FORM.mist, 0.18, 0.4, 2.6, 0.8, 1.3, 0xcfeaff],
    [star, 0.1, 1, 2, 0.6, 1],
  ],
  gio: [
    [FORM.gust, 0.72, null, 1.4, 1.3, 1.1],
    [FORM.mist, 0.16, -0.4, 2.4, 0.8, 1.3, 0xe6f6f0],
    [soft, 0.12, 0, 2, 0.6, 1],
  ],
  hon: [
    [fire, 0.5, -2.2, 3, 0.95, 1.2],
    [FORM.mist, 0.28, -0.8, 2.4, 1, 1.6],
    [soft, 0.22, -0.6, 2.4, 0.6, 1.2],
  ],
  huyet: [
    [drop, 0.62, 9, 0.8, 0.75, 1],
    [FORM.mist, 0.22, 0, 2.6, 0.9, 1.3],
    [streak, 0.16, null, 2, 0.8, 0.8],
  ],
  dat: [
    [FORM.mist, 0.42, 0.2, 3, 1.1, 1.8, 0xb29468],
    [splinter, 0.3, 13, 0.5, 0.7, 1.2, 0x8a6a48],
    [streak, 0.28, null, 2, 0.8, 1],
  ],
  la: [
    [leaf, 0.55, 1.4, 2, 0.95, 1.9],
    [star, 0.3, -0.6, 2, 0.8, 1.2],
    [soft, 0.15, -0.6, 2, 0.6, 1],
  ],
};
export function sift(nature, hue) {
  const mix = mixes[nature === "mau" ? guess(hue) : nature];
  if (!mix) return null;
  let roll = Math.random();
  return mix.find(([, part]) => (roll -= part) < 0) || mix[0];
}
// ---------- Dòng hạt bám quanh người ----------
// Không giữ trạng thái: mỗi hạt tự tính tuổi và chỗ từ đồng hồ, nên không tốn máy tính của trò chơi.
// lanes > 0: hạt sinh ra ở những tâm đang xoay quanh người rồi rớt lại thành đuôi;
// lanes = 0: hạt rải trong vành từ near tới far, đi từ độ cao low tới high.
const corners = new Float32Array([
  -0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0,
]);
export function stream({
  form,
  hue,
  count,
  life = 0.8,
  size = [0.5, 0.2],
  lanes = 0,
  first = 0,
  of = lanes,
  radius = 1.05,
  y = 1.2,
  spin = 1.5,
  scatter = 0.08,
  rise = 0.6,
  near = 0.3,
  far = 0.9,
  low = 0,
  high = 2,
  power = 1,
}) {
  const g = new T.InstancedBufferGeometry(),
    seeds = new Float32Array(count * 4),
    lane = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    // Tuổi rải đều để dòng hạt liền mạch, còn lại ngẫu nhiên
    seeds.set(
      [
        ((i / count) * (lanes || 1)) % 1,
        Math.random(),
        Math.random(),
        Math.random(),
      ],
      i * 4,
    );
    lane[i] = lanes
      ? first + Math.floor((i / count) * lanes)
      : Math.random() * 9;
  }
  g.setAttribute("position", new T.BufferAttribute(corners, 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute("seed", new T.InstancedBufferAttribute(seeds, 4));
  g.setAttribute("lane", new T.InstancedBufferAttribute(lane, 1));
  g.instanceCount = count;
  const m = new T.ShaderMaterial({
      ...veiled,
      uniforms: {
        ...shared,
        hue: tinge(hue),
        show: { value: 1 },
        // Người chạy tới đâu, hạt rớt lại phía sau tới đó
        drift: { value: new T.Vector3() },
      },
      vertexShader: `attribute vec4 seed; attribute float lane; uniform float time; uniform vec3 drift;
        varying vec2 vQ; varying vec2 vD; varying vec2 vK;
        void main() {
          float k = fract(seed.x + time / ${life.toFixed(3)}), age = k * ${life.toFixed(3)};
          vec3 p, go; vec3 loose = (seed.yzw - 0.5) * 2.0;
          ${
            lanes
              ? `float a = lane * ${(TAU / of).toFixed(5)} + (time - age) * ${spin.toFixed(3)}, r = ${radius.toFixed(3)} + 0.08 * sin((time - age) * 2.0 + lane);
          p = vec3(sin(a) * r, ${y.toFixed(3)} + sin((time - age) * 2.2 + lane * 2.0) * 0.16, cos(a) * r);
          go = vec3(cos(a), 0.0, -sin(a)) * r * ${spin.toFixed(3)} * 0.25 + vec3(0.0, ${rise.toFixed(3)}, 0.0);
          p += loose * ${scatter.toFixed(3)} * (0.5 + k * 1.6) + vec3(0.0, ${rise.toFixed(3)} * age, 0.0);`
              : `float a = seed.y * 6.2832 + (time - age) * 0.7 + k * ${spin.toFixed(3)}, r = mix(${near.toFixed(3)}, ${far.toFixed(3)}, sqrt(seed.z));
          p = vec3(sin(a) * r, mix(${low.toFixed(3)}, ${high.toFixed(3)}, k) + loose.z * ${scatter.toFixed(3)}, cos(a) * r);
          go = vec3(cos(a) * r * ${spin.toFixed(3)}, ${(high - low).toFixed(3)}, -sin(a) * r * ${spin.toFixed(3)});`
          }
          p -= drift * age;
          vec4 v = modelViewMatrix * vec4(p, 1.0);
          vec2 d = (modelViewMatrix * vec4(go - drift, 0.0)).xy; float l = length(d);
          vD = l > 0.01 ? d / l : vec2(0.0, 1.0);
          float big = mix(${size[0].toFixed(3)}, ${size[1].toFixed(3)}, k) * (0.7 + 0.6 * seed.w);
          v.xy += position.xy * big * length(modelMatrix[1].xyz);
          vQ = position.xy; vK = vec2(k, seed.y);
          gl_Position = projectionMatrix * v; }`,
      fragmentShader: `varying vec2 vQ; varying vec2 vD; varying vec2 vK; uniform vec3 hue; uniform float show;
        ${paint}
        void main() { float cover; vec4 c = paint(${form.toFixed(1)}, vQ, vD, vK.x, vK.y, hue, cover);
          ${form < 2.5 ? "c.a *= smoothstep(0.0, 0.1, vK.x) * (1.0 - vK.x);" : ""}
          c.a *= show * ${power.toFixed(3)}; if (c.a < 0.004) discard;
          ${pour} }`,
    }),
    o = new T.Mesh(g, m);
  o.frustumCulled = false;
  o.count = count;
  return o;
}
// ---------- Tia điện ----------
// around "body": hồ quang chạy ôm thân người; "orbs": tia tua quanh quả cầu đang xoay;
// "link": hồ quang nối các quả cầu với nhau
const JOINTS = 15;
export function arcs({
  hue,
  count = 6,
  around = "body",
  lanes = 1,
  first = 0,
  of = lanes,
  radius = 1.05,
  y = 1.2,
  spin = 1.5,
  wide = 0.05,
  rate = 13,
}) {
  const g = new T.BufferGeometry(),
    at = [],
    idx = [];
  for (let i = 0; i < count; i++)
    for (let j = 0; j < JOINTS; j++) {
      const n = (i * JOINTS + j) * 2;
      for (const s of [-1, 1]) at.push(j, s, i);
      if (j < JOINTS - 1) idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
    }
  g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  g.setIndex(idx);
  const orbit = `float a = lane * ${(TAU / of).toFixed(5)} + time * ${spin.toFixed(3)}, r = ${radius.toFixed(3)} + 0.08 * sin(time * 2.0 + lane);
      vec3 mid = vec3(sin(a) * r, ${y.toFixed(3)} + sin(time * 2.2 + lane * 2.0) * 0.16, cos(a) * r);`,
    way = {
      body: `float a = 6.2832 * R.x + s * ((R.y - 0.5) * 3.4), h = mix(0.15, 1.95, R.z) + s * (R.w - 0.5) * 1.7, r = 0.5 + 0.2 * R.y;
        p = vec3(sin(a) * r, clamp(h, 0.06, 2.2), cos(a) * r);`,
      orbs: `float lane = ${first.toFixed(1)} + mod(arc, ${lanes.toFixed(1)}); ${orbit}
        vec3 to = normalize(R.xyz - 0.5) * (0.24 + 0.3 * R.w), from = normalize(R.wzx - 0.5) * 0.1;
        p = mid + mix(from, to, s);`,
      link: `float lane = ${first.toFixed(1)} + mod(arc, ${lanes.toFixed(1)}) + s; ${orbit} p = mid;`,
    }[around];
  const m = new T.ShaderMaterial({
      ...veiled,
      side: T.DoubleSide,
      uniforms: { ...shared, hue: tinge(hue), show: { value: 1 } },
      vertexShader: `uniform float time; varying float vS; varying float vA;
        vec4 dice(vec2 p) { return fract(sin(vec4(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)), dot(p, vec2(419.2, 371.9)), dot(p, vec2(97.3, 157.1)))) * 43758.5453); }
        vec3 spot(float joint, float arc, float beat) {
          vec4 R = dice(vec2(arc + 1.0, beat)); float s = joint / ${(JOINTS - 1).toFixed(1)}; vec3 p;
          ${way}
          vec3 jag = dice(vec2(joint + arc * 17.0, beat + 3.0)).xyz - 0.5;
          return p + jag * sin(3.1416 * clamp(s, 0.0, 1.0)) * ${around === "orbs" ? "0.13" : "0.24"}; }
        void main() {
          float arc = position.z, beat = floor(time * ${rate.toFixed(1)} + arc * 0.37), part = fract(time * ${rate.toFixed(1)} + arc * 0.37),
            s = position.x / ${(JOINTS - 1).toFixed(1)};
          beat = mod(beat, 997.0);
          vec4 here = modelViewMatrix * vec4(spot(position.x, arc, beat), 1.0),
            next = modelViewMatrix * vec4(spot(position.x + 1.0, arc, beat), 1.0);
          vec2 d = next.xy - here.xy; d /= max(length(d), 0.0001);
          float w = ${(wide * 2.6).toFixed(4)} * (1.0 - s * 0.55) * length(modelMatrix[1].xyz);
          here.xy += vec2(-d.y, d.x) * position.y * w; here.z += 0.02;
          vS = position.y;
          vA = step(${around === "link" ? "0.45" : "0.3"}, dice(vec2(arc * 3.1, beat + 8.0)).x) * (1.0 - part * 0.55) * smoothstep(0.0, 0.08, s) * smoothstep(1.0, 0.85, s);
          gl_Position = projectionMatrix * here; }`,
      fragmentShader: `uniform vec3 hue; uniform float show; varying float vS; varying float vA;
        void main() { float core = exp(-vS * vS * 60.0), cover = 0.35;
          vec4 c = vec4(mix(hue, vec3(1.0), core), (core + 0.42 * exp(-vS * vS * 5.0) * (1.0 - vS * vS)) * vA * show);
          c.a = min(1.0, c.a);
          ${pour} }`,
    }),
    o = new T.Mesh(g, m);
  o.frustumCulled = false;
  return o;
}
// ---------- Màn lửa, khói độc, sương lạnh ----------
// Dùng cho ống dựng đứng (uv.y từ chân lên) hoặc vòng tròn nằm đất (flat: tọa độ cực)
const skins = {
  // tầng nhiễu ngang, tốc độ cuộn, độ rách, che nền
  lua: [2, 1.5, 1.7, 0.86],
  hon: [2, 1.0, 1.6, 0.8],
  doc: [2, 0.42, 1.2, 0.75],
  bang: [2, 0.3, 1.1, 0.55],
};
export const veils = Object.keys(skins);
export function veil(kind, flat = false) {
  const [tile, speed, torn, cover] = skins[kind],
    burn = kind === "lua" || kind === "hon",
    m = new T.ShaderMaterial({
      ...veiled,
      side: T.DoubleSide,
      uniforms: { ...shared, hue: tinge(0xffffff), opacity: { value: 1 } },
      vertexShader: `varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform sampler2D mist; uniform float time; uniform vec3 hue; uniform float opacity; varying vec2 vU;
        ${heat}
        void main() {
          ${
            flat
              ? `vec2 q = vU * 2.0 - 1.0; float r = length(q), u = atan(q.y, q.x) / 6.2832 + 0.5, v = (0.94 - r) / 0.42;
          if (r > 1.0 || v > 1.0) discard; v = max(v, 0.0) + smoothstep(0.86, 1.0, r) * 1.2;`
              : "float u = vU.x, v = vU.y;"
          }
          vec4 n = texture2D(mist, vec2(u * ${tile.toFixed(1)}, v * 0.8 - time * ${(speed * 0.6).toFixed(3)})),
            m = texture2D(mist, vec2(u * ${(tile * 2).toFixed(1)} + n.g * 0.12, v * 1.5 - time * ${speed.toFixed(3)}));
          float h = (n.r * 0.6 + m.b * 0.6 - 0.6) * ${torn.toFixed(2)} + 0.72 - v * 1.15,
            a = smoothstep(0.0, ${burn ? "0.28" : "0.7"}, h) * smoothstep(0.0, 0.14, v) * opacity;
          vec4 c = vec4(${burn ? "heatOf(hue, h * (0.55 + v * 0.7))" : "mix(hue * (0.55 + 0.6 * m.g), vec3(1.0), smoothstep(0.5, 1.0, h) * 0.35)"}, a * ${burn ? "0.95" : "0.6"});
          float cover = ${cover.toFixed(2)};
          ${pour} }`,
    });
  // Cùng cách gọi với vật liệu thường
  Object.defineProperties(m, {
    color: { get: () => m.uniforms.hue.value },
  });
  m.fade = (v) => (m.uniforms.opacity.value = v);
  return m;
}
// ---------- Băng và khối sáng ----------
// ice: khối băng nhiều mặt, lõi xanh sâu, cạnh bắt sáng, vân nứt bên trong.
// Không có ice thì là khối ánh sáng: lòng trong, mép rực, một vệt sáng quét qua
export function gem(hue, ice = true, opacity = 1) {
  const m = new T.ShaderMaterial({
    ...veiled,
    side: ice ? T.FrontSide : T.DoubleSide,
    uniforms: { ...shared, hue: tinge(hue), show: { value: opacity } },
    vertexShader: `varying vec3 vP; varying vec3 vV; varying vec3 vN;
      void main() { vP = position; vN = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.0); vV = p.xyz; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform sampler2D mist; uniform float time; uniform vec3 hue; uniform float show; varying vec3 vP; varying vec3 vV; varying vec3 vN;
      void main() {
        vec3 eye = normalize(-vV), n = normalize(cross(dFdx(vV), dFdy(vV)));
        if (dot(n, eye) < 0.0) n = -n;
        ${
          ice
            ? `float rim = pow(1.0 - clamp(dot(n, eye), 0.0, 1.0), 2.2),
          light = 0.5 + 0.5 * dot(n, normalize(vec3(-0.4, 0.8, 0.45))),
          spec = pow(clamp(dot(reflect(-eye, n), normalize(vec3(-0.3, 0.75, 0.6))), 0.0, 1.0), 14.0);
        vec4 t = texture2D(mist, vP.xy * 1.7 + n.xy * 0.3 + vP.z);
        float vein = smoothstep(0.07, 0.0, abs(t.g - 0.5)), glint = pow(0.5 + 0.5 * sin(time * 2.6 + n.x * 9.0 + n.y * 7.0), 10.0);
        vec4 c = vec4(mix(hue * 0.42, mix(hue, vec3(1.0), 0.55), light * light) + rim * 0.55 * mix(hue, vec3(1.0), 0.5) + spec * 0.9 + vein * 0.28 + glint * spec * 0.8,
          clamp(0.62 + rim * 0.3 + spec * 0.5 + vein * 0.15, 0.0, 0.96) * show);
        float cover = 0.92;`
            : `float rim = pow(1.0 - abs(dot(normalize(vN), eye)), 1.6), sweep = smoothstep(0.86, 1.0, sin(vP.y * 3.4 + vP.x * 1.6 - time * 2.8));
        vec4 c = vec4(mix(hue * 0.85, vec3(1.0), clamp(rim * 0.5 + sweep * 0.55, 0.0, 0.85)), clamp(0.42 + rim * 0.5 + sweep * 0.3, 0.0, 1.0) * show);
        float cover = 0.8;`
        }
        ${pour} }`,
  });
  return m;
}
// ---------- Nguyên tố xoay quanh người ----------
// Trả danh sách vật thể cho một chùm tâm xoay; first và of để nhiều nguyên tố chia nhau một vòng
export function orbiters(
  kind,
  { hue, lanes, first = 0, of = lanes, radius = 1.05, y = 1.2, big = 1 },
) {
  const at = { hue, lanes, first, of, radius, y },
    beads = (form, n, life, size, extra) =>
      stream({
        ...at,
        form,
        count: n * lanes,
        life,
        size: size.map((s) => s * big),
        ...extra,
      });
  switch (kind) {
    // Cầu lửa: thân cháy dày, đuôi lửa kéo dài, tàn lửa bay lên
    case "lua":
    case "hon":
      return [
        beads(FORM.mist, 5, 1.3, [0.3, 0.75], {
          hue: kind === "lua" ? 0x33261f : hue,
          rise: 0.9,
          power: 0.8,
        }),
        beads(fire, 20, 0.62, [0.62, 0.3], { rise: 0.75, scatter: 0.05 }),
        beads(fire, 6, 0.3, [0.68, 0.5], { rise: 0.3, scatter: 0.02 }),
        beads(star, 5, 1, [0.13, 0.05], { rise: 1.1, scatter: 0.2 }),
      ];
    // Cầu sét: lõi sáng, tia tua quanh cầu, hồ quang nối các cầu
    case "set":
      return [
        beads(soft, 5, 0.24, [0.66, 0.4], {
          rise: 0,
          scatter: 0.02,
          power: 0.55,
        }),
        beads(zap, 5, 0.4, [0.5, 0.35], { rise: 0, scatter: 0.12 }),
        arcs({ ...at, around: "orbs", count: lanes * 5, wide: 0.026 }),
        ...(lanes > 1 && of === lanes
          ? [arcs({ ...at, around: "link", count: lanes, wide: 0.036 })]
          : []),
      ];
    // Sương lạnh rơi khỏi tinh thể băng, kèm bông tuyết; tinh thể dựng ở buffs.js
    case "bang":
      return [
        beads(FORM.mist, 7, 1.1, [0.35, 0.8], {
          hue: 0xd8f0ff,
          rise: -0.35,
        }),
        beads(flake, 5, 1.5, [0.15, 0.1], { rise: -0.5, scatter: 0.2 }),
      ];
    case "doc":
      return [
        beads(FORM.mist, 9, 1.2, [0.35, 0.8], { rise: 0.35 }),
        beads(bubble, 6, 1.2, [0.12, 0.2], { rise: 0.7, scatter: 0.14 }),
      ];
    // Đốm sáng kéo vệt dài
    default:
      return [
        beads(soft, 26, 0.75, [0.36, 0.08], { rise: 0.02, scatter: 0.008 }),
        beads(star, 4, 0.9, [0.24, 0.06], { rise: 0.25, scatter: 0.1 }),
      ];
  }
}
// ---------- Hào quang bao quanh người ----------
export function aura(kind, hue, much = 1) {
  const n = (x) => Math.max(1, Math.round(x * much)),
    fog = (from, extra) =>
      stream({
        form: FORM.mist,
        hue: from,
        count: n(12),
        life: 2,
        size: [0.6, 1.1],
        ...extra,
      });
  switch (kind) {
    // Lửa thấp cháy thành vòng quanh chân, chừa trống thân người; vài tàn lửa bay lên
    case "lua":
    case "hon":
      return [
        stream({
          form: fire,
          hue,
          count: n(56),
          life: 0.75,
          size: [0.46, 0.16],
          near: 0.82,
          far: 1.04,
          low: 0.08,
          high: 0.42,
          spin: 0.5,
        }),
        stream({
          form: star,
          hue,
          count: n(9),
          life: 1.5,
          size: [0.11, 0.04],
          near: 0.7,
          far: 1.05,
          low: 0.2,
          high: 1.5,
        }),
      ];
    case "set":
      return [
        arcs({ hue, count: n(8), wide: 0.03 }),
        stream({
          form: zap,
          hue,
          count: n(9),
          life: 0.5,
          size: [0.5, 0.35],
          near: 0.45,
          far: 0.8,
          low: 0.2,
          high: 1.9,
        }),
      ];
    // Tuyết rơi quanh người, sương lạnh là là dưới chân
    case "tuyet":
      return [
        fog(0xd8f0ff, { near: 0.4, far: 1.2, low: 0.1, high: 0.35 }),
        stream({
          form: flake,
          hue,
          count: n(26),
          life: 2.6,
          size: [0.17, 0.14],
          near: 0.45,
          far: 1.35,
          low: 2.6,
          high: 0.05,
          spin: 1.1,
        }),
      ];
    case "doc":
      return [
        fog(hue, { near: 0.3, far: 1, low: 0.1, high: 1 }),
        stream({
          form: bubble,
          hue,
          count: n(14),
          life: 1.8,
          size: [0.1, 0.22],
          far: 0.95,
          low: 0.1,
          high: 2,
        }),
      ];
    // Gió: vệt dài cuốn quanh người, bụi mỏng ở chân
    case "gio":
      return [
        fog(0xe8f8f4, {
          near: 0.6,
          far: 1.1,
          low: 0.1,
          high: 0.4,
          spin: 5,
          power: 0.6,
        }),
        stream({
          form: FORM.gust,
          hue,
          count: n(44),
          life: 0.8,
          size: [1.3, 0.9],
          near: 0.75,
          far: 1.1,
          low: 0.15,
          high: 1.9,
          spin: 6,
        }),
      ];
    case "la":
      return [
        stream({
          form: leaf,
          hue,
          count: n(16),
          life: 2.6,
          size: [0.24, 0.2],
          near: 0.7,
          far: 1.15,
          low: 0.15,
          high: 2.1,
          spin: 5,
        }),
        stream({
          form: star,
          hue,
          count: n(12),
          life: 1.8,
          size: [0.2, 0.06],
          low: 0.2,
          high: 2.2,
          spin: 2,
        }),
      ];
    case "huyet":
      return [
        fog(hue, { near: 0.3, far: 0.9, low: 0.1, high: 1.3, power: 1.2 }),
        stream({
          form: drop,
          hue,
          count: n(16),
          life: 1.3,
          size: [0.18, 0.1],
          near: 0.5,
          far: 1,
          low: 0.1,
          high: 2.1,
          spin: 2.4,
        }),
      ];
    // Ánh sáng: đốm sao và quầng nhỏ bay lên chậm
    default:
      return [
        stream({
          form: star,
          hue,
          count: n(18),
          life: 1.9,
          size: [0.3, 0.08],
          near: 0.4,
          far: 1,
          low: 0.1,
          high: 2.4,
          spin: 0.8,
        }),
        stream({
          form: soft,
          hue,
          count: n(12),
          life: 1.6,
          size: [0.16, 0.05],
          near: 0.35,
          far: 0.95,
          low: 0.1,
          high: 2.2,
          spin: 1.2,
        }),
      ];
  }
}
// ---------- Hình ánh sáng trên đầu ----------
// Tấm luôn quay về máy quay. Hình là trường khoảng cách (dương ở trong, đơn vị mét), nên mép mềm,
// gợn theo gió và tan thành khói sáng ở ngọn; kind: "lua", "hon" thì mép rách như lửa
const REACH = 1.5,
  DEEP = 0.375,
  CELLS = 128;
export function silhouette(forms) {
  const pad = document.createElement("canvas");
  pad.width = pad.height = CELLS;
  const pen = pad.getContext("2d", { willReadFrequently: true }),
    to = (v) => ((v / REACH) * 0.5 + 0.5) * CELLS;
  pen.fillStyle = pen.strokeStyle = "#fff";
  pen.lineWidth = 0.6;
  for (const [shape, size] of forms) {
    const { index } = shape,
      { position } = shape.attributes,
      n = index ? index.count : position.count,
      at = (i) => (index ? index.getX(i) : i);
    for (let i = 0; i < n; i += 3) {
      pen.beginPath();
      for (let j = 0; j < 3; j++) {
        const v = at(i + j);
        pen[j ? "lineTo" : "moveTo"](
          to(position.getX(v) * size),
          to(position.getY(v) * size),
        );
      }
      pen.closePath();
      pen.fill();
      pen.stroke();
    }
  }
  const { data } = pen.getImageData(0, 0, CELLS, CELLS),
    cell = (2 * REACH) / CELLS,
    span = Math.ceil(DEEP / cell),
    full = (x, y) => data[(y * CELLS + x) * 4 + 3] > 127;
  // Khoảng cách tới ô trái dấu gần nhất: dọc trước, ngang sau
  const apart = (inside) => {
    const tall = new Float32Array(CELLS * CELLS).fill(span + 1),
      out = new Float32Array(CELLS * CELLS);
    for (let x = 0; x < CELLS; x++)
      for (const [from, end, step] of [
        [0, CELLS, 1],
        [CELLS - 1, -1, -1],
      ])
        for (let y = from, run = span + 1; y !== end; y += step) {
          run = full(x, y) !== inside ? 0 : run + 1;
          const i = y * CELLS + x;
          tall[i] = Math.min(tall[i], run);
        }
    for (let y = 0; y < CELLS; y++)
      for (let x = 0; x < CELLS; x++) {
        let best = (span + 1) ** 2;
        for (let d = -span; d <= span; d++)
          if (x + d >= 0 && x + d < CELLS)
            best = Math.min(best, d * d + tall[y * CELLS + x + d] ** 2);
        out[y * CELLS + x] = Math.sqrt(best);
      }
    return out;
  };
  const inner = apart(true),
    outer = apart(false),
    map = new Uint8Array(CELLS * CELLS * 4);
  // Lấy trung bình chín ô quanh để mép không gãy bậc
  for (let i = 0; i < CELLS * CELLS; i++) {
    let sum = 0;
    for (const row of [-CELLS, 0, CELLS])
      for (const j of [i + row - 1, i + row, i + row + 1])
        sum += j in inner ? inner[j] - outer[j] : -span;
    const far = (sum / 9) * cell;
    map[i * 4] = 127.5 * (1 + Math.max(-1, Math.min(1, far / DEEP)));
    map[i * 4 + 3] = 255;
  }
  const image = new T.DataTexture(map, CELLS, CELLS);
  image.magFilter = image.minFilter = T.LinearFilter;
  image.needsUpdate = true;
  return image;
}
const pane = new T.PlaneGeometry(2 * REACH, 2 * REACH);
export function sigil(
  map,
  hue,
  { flip = 1, kind = "sang", wave = 0, hollow = 0 } = {},
) {
  const wild = kind === "lua" || kind === "hon";
  const m = new T.ShaderMaterial({
    ...veiled,
    uniforms: {
      ...shared,
      map: { value: map },
      hue: tinge(kind === "lua" ? scald(hue) : hue),
      show: { value: 1 },
      turn: { value: 0 },
      thin: { value: 1 },
      flip: { value: flip },
      wave: { value: wave },
    },
    vertexShader: `uniform float turn, thin; varying vec2 vP;
      void main() {
        vP = position.xy;
        float c = cos(turn), s = sin(turn), size = length(modelMatrix[1].xyz);
        vec4 p = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        p.xy += vec2((vP.x * c - vP.y * s) * thin, vP.x * s + vP.y * c) * size;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `uniform sampler2D map; uniform float show, flip, wave, turn; uniform vec3 hue; varying vec2 vP;
      uniform sampler2D mist; uniform float time;
      ${heat}
      float deep(vec2 p) { return (texture2D(map, vec2(p.x * flip, p.y) / ${(2 * REACH).toFixed(1)} + 0.5).r * 2.0 - 1.0) * ${DEEP}; }
      void main() {
        // Gió thổi lên theo hướng đứng của màn hình, dù hình đang nghiêng
        vec2 up = vec2(sin(turn), cos(turn)), w = vec2(dot(vP, vec2(up.y, -up.x)), dot(vP, up));
        vec4 n = texture2D(mist, w * 0.16 + vec2(0.0, -time * 0.16)), k = texture2D(mist, w * 0.34 + vec2(0.37, -time * 0.32));
        vec2 sway = vec2(n.r - 0.5, n.g - 0.5) * ${wild ? "0.26" : "0.15"} * (0.6 + 0.4 * smoothstep(-0.8, 0.8, w.y));
        float d = deep(vP + sway),
          body = smoothstep(-0.03, 0.08, d + (k.g - 0.5) * ${wild ? "0.16" : "0.07"}),
          rim = exp(-abs(d - 0.02) * 22.0),
          // Khói sáng bốc lên từ thân hình
          trail = 0.0;
        for (int i = 1; i < 5; i++) {
          float f = float(i);
          trail += smoothstep(-0.1, 0.1, deep(vP + sway * (1.0 + f * 0.9) - up * f * 0.11)) * (1.0 - f * 0.19);
        }
        trail *= 0.3 * smoothstep(0.32, 0.72, k.r);
        float haze = exp(min(d, 0.0) * 11.0) * smoothstep(-${DEEP}, -0.2, d),
          flow = smoothstep(0.4, 0.8, k.b),
          core = smoothstep(0.02, 0.2, d),
          pulse = wave > 0.0 ? exp(-pow((d + wave * 0.32) / 0.035, 2.0)) * (1.0 - wave) * (1.0 - wave) : 0.0,
          // hollow: lòng trong mờ như màng sáng, chỉ viền là đậm
          a = clamp(body * (0.7 + 0.25 * flow) * (1.0 - ${hollow.toFixed(2)} * core) + rim * 0.25 + trail * (1.0 - body) + haze * 0.3 + pulse * 0.6, 0.0, 1.0);
        a *= smoothstep(${REACH.toFixed(1)}, 1.15, max(abs(vP.x), abs(vP.y)));
        // Mép giữ màu đậm, lõi sáng dần và có luồng sáng chảy lên
        vec4 c = vec4(${
          wild
            ? "heatOf(hue, body * (0.16 + 0.3 * flow + 0.3 * core))"
            : "mix(hue * mix(hue, vec3(1.0), 0.35 + 0.65 * body), vec3(1.0), clamp(body * (core * 0.14 + flow * 0.3), 0.0, 0.75))"
        }, a * show);
        float cover = 0.45 + 0.45 * body;
        ${pour} }`,
  });
  return new T.Mesh(pane, m);
}
// Vầng sáng nằm ngang trên đầu: vòng khói sáng chảy quanh, không có mép cứng
export function nimbus(hue) {
  const m = new T.ShaderMaterial({
    ...veiled,
    side: T.DoubleSide,
    uniforms: { ...shared, hue: tinge(hue), show: { value: 1 } },
    vertexShader: `varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D mist; uniform float time, show; uniform vec3 hue; varying vec2 vP;
      void main() {
        float r = length(vP), a = atan(vP.y, vP.x) / 6.28318;
        vec4 n = texture2D(mist, vec2(a * 2.0 - time * 0.12, r * 0.5)), k = texture2D(mist, vec2(a * 3.0 + time * 0.2, r - time * 0.1));
        float off = r - 0.44 - (n.r - 0.5) * 0.12,
          core = exp(-off * off * 900.0) * (0.45 + 0.75 * k.g), veil = exp(-off * off * 45.0) * (0.35 + 0.65 * n.b);
        vec4 c = vec4(mix(hue, vec3(1.0), clamp(core * 0.75, 0.0, 0.8)), clamp(core + veil * 0.7, 0.0, 1.0) * smoothstep(1.0, 0.8, r) * show);
        float cover = 0.5;
        ${pour} }`,
  });
  return new T.Mesh(floor, m);
}
const floor = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
// Đá nung: vỏ đen nứt nẻ, dung nham chảy trong khe
export const molten = () =>
  new T.ShaderMaterial({
    transparent: true,
    side: T.DoubleSide,
    uniforms: { ...shared, show: { value: 1 } },
    vertexShader: `varying vec3 vP; varying vec3 vV; void main() { vP = position; vec4 p = modelViewMatrix * vec4(position, 1.0); vV = p.xyz; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform sampler2D mist; uniform float time, show; varying vec3 vP; varying vec3 vV;
      ${heat}
      void main() {
        vec3 n = normalize(cross(dFdx(vV), dFdy(vV)));
        if (n.z < 0.0) n = -n;
        vec4 t = texture2D(mist, vP.xy * 0.55 + vP.z * 0.4 + vec2(0.0, time * 0.06));
        float seam = smoothstep(0.17, 0.0, abs(t.r - 0.5)), glow = clamp(seam * 1.1 + (t.b - 0.62) * 1.6, 0.0, 1.0),
          lit = 0.35 + 0.65 * max(0.0, n.y * 0.7 + 0.3);
        gl_FragColor = vec4(mix(vec3(0.09, 0.045, 0.03) * lit * 2.0, heatOf(vec3(1.0, 0.18, 0.01), glow), smoothstep(0.08, 0.5, glow)), show);
        #include <colorspace_fragment>
      }`,
  });
// Cánh ánh sáng: uv.x là bề ngang lông (-1 tới 1), uv.y là chiều dài (0 ở gốc, 1 ở ngọn)
export const plumage = (hue) =>
  new T.ShaderMaterial({
    ...veiled,
    side: T.DoubleSide,
    uniforms: { ...shared, hue: tinge(hue), show: { value: 1 } },
    vertexShader: `uniform float time; varying vec2 vU; varying vec3 vP;
      void main() {
        vU = uv; vP = position;
        // Ngọn lông đung đưa trễ hơn gốc
        vec3 p = position;
        p.z += sin(time * 2.4 - uv.y * 2.2 + position.y * 1.3) * 0.1 * uv.y * uv.y;
        p.y += sin(time * 1.9 + position.x * 2.0) * 0.05 * uv.y * uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `uniform sampler2D mist; uniform float time, show; uniform vec3 hue; varying vec2 vU; varying vec3 vP;
      void main() {
        vec4 n = texture2D(mist, vP.xy * 0.3 - vec2(time * 0.05, time * 0.09));
        float side = vU.x + (n.r - 0.5) * 0.35 * vU.y, soft = exp(-side * side * 3.2) * smoothstep(1.0, 0.6, abs(vU.x)),
          vein = exp(-side * side * 60.0) * smoothstep(0.95, 0.3, vU.y),
          tip = smoothstep(1.02, 0.8, vU.y + (n.g - 0.5) * 0.22), root = smoothstep(0.05, 0.6, vU.y),
          flow = smoothstep(0.45, 0.8, n.b);
        float a = (soft * (0.5 + 0.18 * flow + 0.3 * vU.y) + vein * 0.25) * tip * root;
        vec4 c = vec4(mix(hue, vec3(1.0), clamp(vein * 0.4 + flow * soft * 0.2, 0.0, 0.6)), clamp(a, 0.0, 1.0) * show);
        float cover = 0.8;
        ${pour} }`,
  });
// Thân rồng bằng lửa: mép tan vào không khí, vảy lửa chảy dọc thân. swell nới ra ngoài làm lớp lửa bao,
// sway 1 cho thân uốn lượn, 0 cho đầu
export const wyrm = (hue, { swell = 0, sway = 1 } = {}) =>
  new T.ShaderMaterial({
    ...veiled,
    uniforms: { ...shared, hue: tinge(scald(hue)), show: { value: 1 } },
    vertexShader: `uniform float time; varying vec3 vP; varying vec3 vN; varying vec3 vV;
      void main() {
        vP = position; vN = normalMatrix * normal;
        vec3 p = position + normal * ${swell.toFixed(3)};
        ${sway ? "p *= 1.0 + vec3(1.0, 0.0, 1.0) * sin(position.y * 5.0 - time * 3.0) * 0.07 * smoothstep(2.3, 1.5, position.y);" : ""}
        vec4 q = modelViewMatrix * vec4(p, 1.0); vV = q.xyz; gl_Position = projectionMatrix * q;
      }`,
    fragmentShader: `uniform sampler2D mist; uniform float time, show; uniform vec3 hue; varying vec3 vP; varying vec3 vN; varying vec3 vV;
      ${heat}
      void main() {
        float a = atan(vP.z, vP.x), facing = clamp(dot(normalize(vN), normalize(-vV)), 0.0, 1.0);
        vec2 w = vec2(vP.x + vP.z, vP.y) * 0.55;
        vec4 n = texture2D(mist, w + vec2(0.0, -time * 0.45)), k = texture2D(mist, w * 2.1 + vec2(a * 0.1, -time * 0.8));
        float edge = smoothstep(${swell ? "0.15, 0.95" : sway ? "0.05, 0.6" : "-0.35, 0.25"}, facing + (k.g - 0.5) * 0.7),
          h = ${swell ? "0.12 + 0.35 * k.r * edge" : "0.04 + edge * (0.2 + 0.75 * smoothstep(0.42, 0.78, n.r * 0.55 + k.b * 0.5))"};
        vec4 c = vec4(heatOf(hue, h), edge * ${swell ? "0.42 * smoothstep(0.3, 0.7, n.g)" : "0.92"} * show);
        float cover = ${swell ? "0.45" : "0.85"};
        ${pour} }`,
  });
