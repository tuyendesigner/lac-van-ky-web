// Chất liệu phát sáng dùng chung cho effects.js, spells.js và buffs.js.
// Ảnh tính bằng mã: kênh đỏ là độ nóng (kéo màu về trắng), kênh trong suốt là độ sáng.
import * as T from "three";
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
// Vỏ cầu năng lượng: viền sáng theo góc nhìn, lưới tổ ong hoặc vảy, và một vệt quét
const ball = new T.SphereGeometry(1, 28, 18);
const clock = { value: 0 };
export const tick = (seconds) => (clock.value = seconds % 600);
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
