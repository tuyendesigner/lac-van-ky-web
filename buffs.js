// Hiệu ứng trên người trong lúc phép bổ trợ còn hiệu lực. Mỗi phép một dấu hiệu riêng, bảng ở WEAR.
// 10 giây cuối nhấp nháy và mờ dần tới khi mất. Máy chủ gửi glow: [[nghề * 100 + số chiêu, giây còn lại]],
// 11 nghĩa là còn hơn 10 giây.
import * as T from "three";
import { eye } from "./goc-nhin.js";
import { bubble, hot, maps } from "./glow.js";
import {
  aura,
  clock,
  gem,
  nimbus,
  orbiters,
  plumage,
  sigil,
  silhouette,
  veil,
  wyrm,
} from "./nguyen-to.js";
const TAU = Math.PI * 2,
  FADE = 10;
// ---------- Hình khối ----------
const shape = (draw, solid = 0.16) => {
  const s = new T.Shape();
  draw(s);
  const g = new T.ExtrudeGeometry(s, {
    depth: solid,
    bevelEnabled: true,
    bevelThickness: solid * 0.45,
    bevelSize: solid * 0.35,
    bevelSegments: 3,
    curveSegments: 10,
  });
  return g.translate(0, 0, -solid / 2);
};
const path = (points, solid) =>
  shape((s) => {
    points.forEach(([x, y], i) => s[i ? "lineTo" : "moveTo"](x, y));
    s.closePath();
  }, solid);
const mirror = (half) => [
  ...half,
  ...half
    .slice()
    .reverse()
    .filter(([x]) => x)
    .map(([x, y]) => [-x, y]),
];
// Các hình, chỉ dựng khi cần tới lần đầu
const makers = {
  heart: () =>
    shape((s) => {
      s.moveTo(0, -0.62);
      s.bezierCurveTo(-0.3, -0.34, -0.72, -0.06, -0.7, 0.26);
      s.bezierCurveTo(-0.68, 0.66, -0.16, 0.7, 0, 0.32);
      s.bezierCurveTo(0.16, 0.7, 0.68, 0.66, 0.7, 0.26);
      s.bezierCurveTo(0.72, -0.06, 0.3, -0.34, 0, -0.62);
    }, 0.26),
  sword: () =>
    path(
      mirror([
        [0, 0.95],
        [0.13, 0.72],
        [0.11, -0.3],
        [0.36, -0.3],
        [0.36, -0.42],
        [0.07, -0.42],
        [0.07, -0.72],
        [0.12, -0.8],
        [0, -0.9],
      ]),
      0.1,
    ),
  shield: () =>
    shape((s) => {
      s.moveTo(0, 0.62);
      s.quadraticCurveTo(0.24, 0.46, 0.46, 0.46);
      s.quadraticCurveTo(0.48, -0.24, 0, -0.66);
      s.quadraticCurveTo(-0.48, -0.24, -0.46, 0.46);
      s.quadraticCurveTo(-0.24, 0.46, 0, 0.62);
    }, 0.1),
  cross: () =>
    path(
      mirror([
        [0, 0.8],
        [0.14, 0.76],
        [0.11, 0.3],
        [0.5, 0.36],
        [0.5, 0.08],
        [0.11, 0.12],
        [0.15, -0.76],
        [0, -0.8],
      ]),
      0.12,
    ),
  star: () =>
    path(
      Array.from({ length: 10 }, (_, i) => {
        const r = i % 2 ? 0.28 : 0.68;
        return [Math.sin((i * TAU) / 10) * r, Math.cos((i * TAU) / 10) * r];
      }),
    ),
  eye: () => {
    const s = new T.Shape();
    s.moveTo(-0.8, 0);
    s.quadraticCurveTo(0, 0.78, 0.8, 0);
    s.quadraticCurveTo(0, -0.78, -0.8, 0);
    const hole = new T.Path();
    hole.absellipse(0, 0, 0.25, 0.27, 0, TAU, true);
    s.holes.push(hole);
    return new T.ExtrudeGeometry(s, {
      depth: 0.08,
      bevelSize: 0.03,
      bevelThickness: 0.04,
    });
  },
  plume: () =>
    shape((s) => {
      s.moveTo(0, -0.7);
      s.quadraticCurveTo(0.3, -0.1, 0.12, 0.6);
      s.quadraticCurveTo(-0.24, 0.3, -0.13, -0.2);
      s.lineTo(0, -0.7);
    }, 0.03),
  bolt: () =>
    path(
      [
        [0.16, 0.8],
        [-0.36, -0.06],
        [-0.04, -0.02],
        [-0.2, -0.8],
        [0.38, 0.12],
        [0.06, 0.08],
      ],
      0.1,
    ),
  gear: () => {
    const s = new T.Shape(),
      hole = new T.Path();
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU,
        r = i % 4 < 2 ? 0.66 : 0.5;
      s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
    }
    hole.absarc(0, 0, 0.24, 0, TAU, true);
    s.holes.push(hole);
    return new T.ExtrudeGeometry(s, {
      depth: 0.14,
      bevelSize: 0.03,
      bevelThickness: 0.03,
    }).translate(0, 0, -0.07);
  },
  skull: () => {
    const s = new T.Shape();
    s.moveTo(-0.24, -0.56);
    s.lineTo(-0.27, -0.28);
    s.bezierCurveTo(-0.72, -0.12, -0.62, 0.62, 0, 0.62);
    s.bezierCurveTo(0.62, 0.62, 0.72, -0.12, 0.27, -0.28);
    s.lineTo(0.24, -0.56);
    for (const x of [0.12, 0, -0.12]) {
      s.lineTo(x + 0.03, -0.56);
      s.lineTo(x, -0.42);
      s.lineTo(x - 0.03, -0.56);
    }
    for (const x of [-0.22, 0.22]) {
      const hole = new T.Path();
      hole.absellipse(x, 0.06, 0.14, 0.17, 0, TAU, true);
      s.holes.push(hole);
    }
    return new T.ExtrudeGeometry(s, {
      depth: 0.16,
      bevelSize: 0.03,
      bevelThickness: 0.05,
    });
  },
  axe: () =>
    path(
      [
        [-0.05, 0.8],
        [0.05, 0.8],
        [0.05, 0.62],
        [0.42, 0.76],
        [0.5, 0.4],
        [0.42, 0.06],
        [0.05, 0.24],
        [0.05, -0.8],
        [-0.05, -0.8],
        [-0.05, 0.24],
        [-0.24, 0.3],
        [-0.24, 0.56],
        [-0.05, 0.62],
      ],
      0.08,
    ),
  rise: () =>
    path(
      mirror([
        [0, 0.75],
        [0.5, 0.25],
        [0.5, 0],
        [0.18, 0.28],
        [0.18, -0.15],
        [0.5, -0.4],
        [0.5, -0.65],
        [0, -0.2],
      ]),
      0.12,
    ),
  aim: () => {
    const s = new T.Shape(),
      hole = new T.Path();
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * TAU,
        r = i % 16 === 0 ? 0.86 : 0.56;
      s[i ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r);
    }
    hole.absarc(0, 0, 0.44, 0, TAU, true);
    s.holes.push(hole);
    return new T.ExtrudeGeometry(s, {
      depth: 0.08,
      bevelSize: 0.02,
      bevelThickness: 0.03,
    });
  },
  hex: () =>
    path(
      Array.from({ length: 6 }, (_, i) => [
        Math.sin((i * TAU) / 6) * 0.55,
        Math.cos((i * TAU) / 6) * 0.55,
      ]),
      0.1,
    ),
  gemstone: () => new T.OctahedronGeometry(0.5).scale(0.7, 1.25, 0.7),
  shard: () => new T.OctahedronGeometry(0.4).scale(0.45, 1.6, 0.45),
  orb: () => new T.SphereGeometry(0.4, 14, 10),
};
const forms = {};
const form = (name) => (forms[name] ||= makers[name]());
// Bóng của hình cho dấu hiệu trên đầu; con mắt có thêm con ngươi
const outlines = {};
const outline = (name) =>
  (outlines[name] ||= silhouette([
    [form(name), 1],
    ...(name === "eye" ? [[form("orb"), 0.3]] : []),
  ]));
// Vòng năng lượng, cánh, thân rồng
const band = new T.CylinderGeometry(1, 1, 0.34, 40, 1, true),
  plane = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
// Ba tầng lông vũ xòe từ vai; uv là chỗ trên từng lông, plumage() vẽ mép mềm
const wing = (() => {
  const at = [],
    across = [],
    idx = [];
  for (let layer = 0; layer < 3; layer++)
    for (let i = 0; i < 9 - layer * 2; i++) {
      const k = i / (8 - layer * 2),
        turn = 1.25 - k * 2.1,
        far = (1.75 - layer * 0.45) * (0.62 + 0.38 * Math.sin(k * 2.4 + 0.5)),
        dir = [Math.cos(turn), Math.sin(turn)],
        side = [-dir[1], dir[0]],
        root = [0.08 + k * 0.05, 0.1 - k * 0.28],
        from = at.length / 3;
      // Lông rộng gấp đôi hình thấy được vì mép tan dần trong shader
      for (const [d, w] of [
        [0.1, 0.08],
        [0.45, 0.19],
        [0.78, 0.2],
        [1, 0.11],
      ])
        for (const s of [-1, 1]) {
          at.push(
            root[0] + dir[0] * far * d + side[0] * w * s,
            root[1] + dir[1] * far * d + side[1] * w * s - d * d * 0.12,
            layer * 0.03 - d * 0.18,
          );
          across.push(s, d);
        }
      for (let j = 0; j < 3; j++) {
        const a = from + j * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(across, 2));
  return g.setIndex(idx);
})();
// Rồng cuộn quanh người: thân thuôn hai đầu theo đường xoắn, đầu có sừng
export const dragon = (() => {
  let made;
  return () => {
    if (made) return made;
    const N = 72,
      SIDES = 12,
      at = [],
      idx = [],
      spot = (k) =>
        new T.Vector3(
          Math.cos(k * 8.6) * (1.12 - k * 0.32),
          0.25 + k * 2.15,
          Math.sin(k * 8.6) * (1.12 - k * 0.32),
        ),
      up = new T.Vector3(0, 1, 0);
    for (let i = 0; i <= N; i++) {
      const k = i / N,
        p = spot(k),
        ahead = spot(k + 0.01)
          .sub(p)
          .normalize(),
        side = new T.Vector3().crossVectors(up, ahead).normalize(),
        over = new T.Vector3().crossVectors(ahead, side),
        r = 0.13 * Math.min(1, k * 4) ** 0.8 * (1 - 0.25 * k);
      for (let j = 0; j < SIDES; j++) {
        const a = (j / SIDES) * TAU,
          // Vây lưng nhô lên từng nhịp
          fin = j === 0 ? 1.5 + 0.35 * Math.sin(i * 1.05) : 1;
        at.push(
          ...p
            .clone()
            .addScaledVector(over, Math.cos(a) * r * fin)
            .addScaledVector(side, Math.sin(a) * r)
            .toArray(),
        );
      }
      if (i < N)
        for (let j = 0; j < SIDES; j++) {
          const a = i * SIDES + j,
            b = i * SIDES + ((j + 1) % SIDES);
          idx.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
        }
    }
    const body = new T.BufferGeometry();
    body.setAttribute("position", new T.Float32BufferAttribute(at, 3));
    body.setIndex(idx);
    body.computeVertexNormals();
    // Đầu: mõm, hai sừng, hai râu
    const cone = (r, h, x, y, z, tilt) =>
      new T.ConeGeometry(r, h, 6)
        .rotateX(Math.PI / 2 + tilt)
        .translate(x, y, z);
    const head = [
      cone(0.17, 0.52, 0, 0, 0.2, 0),
      cone(0.12, 0.34, 0, -0.1, 0.16, 0.35),
      ...[-1, 1].flatMap((s) => [
        cone(0.045, 0.42, s * 0.1, 0.18, -0.2, Math.PI + 0.55),
        cone(0.03, 0.3, s * 0.17, 0.02, -0.1, Math.PI + 0.1),
      ]),
    ];
    const end = spot(1),
      gaze = spot(1.01);
    return (made = { body, head, end, gaze });
  };
})();
// ---------- Mỗi phép một dấu hiệu ----------
// Khóa là nghề * 100 + số chiêu. over: hình trên đầu (tall: cao hẳn lên), ring: hình xoay quanh người [hình, số, cao],
// shell: vỏ cầu ("vay" là vảy rồng), halo, wings, bands, blaze: vòng lửa thấp quanh chân, dragon, paint: hình dưới chân, mote: hạt bay lên.
// Nguyên tố trong nguyen-to.js: orbit [nguyên tố, số tâm xoay, màu riêng], đặt ở y, radius, cỡ big;
// aura: nguyên tố bao quanh người, much là độ dày
const WEAR = {
  // Hiệp Sỹ
  1: { hue: 0xffd75a, halo: 1, aura: "sang" },
  3: { hue: 0xffc23c, over: "sword" },
  6: { hue: 0x5a9cff, ring: ["hex", 3, 1.1] },
  7: { hue: 0xffd060, ring: ["shield", 4, 1] },
  11: { hue: 0x4a96ff, shell: 1 },
  12: { hue: 0xffe28a, wings: 1 },
  17: { hue: 0xfff0a8, over: "cross", aura: "sang" },
  // Cung Thủ
  100: { hue: 0x7ce85a, over: "eye" },
  103: { hue: 0xd89a50, ring: ["plume", 3, 1.5] },
  107: { hue: 0xffc93c, ring: ["plume", 5, 1.2] },
  110: { hue: 0x9ab8f0, paint: 1 },
  112: { hue: 0x5fdc6a, aura: "la" },
  // Pháp Sư
  // Thiên Đỉnh: vương miện lửa
  202: { hue: 0xff5a10, orbit: [["lua", 5]], y: 2.5, radius: 0.3, big: 0.32 },
  // Phú Linh ban ba nguyên tố nên quanh người có cả lửa, băng và sét
  205: {
    hue: 0xff5a10,
    orbit: [
      ["lua", 1, 0xff5a10],
      ["bang", 1, 0x5cb8ff],
      ["set", 1, 0x8a9cff],
    ],
    big: 0.55,
  },
  207: { hue: 0x4ab4ff, shell: 1 },
  209: { hue: 0xb070ff, over: "gemstone", aura: "sang" },
  210: { hue: 0x8ad0ff, paint: 1, aura: "sang", much: 0.6 },
  211: { hue: 0xff5a10, blaze: 0.8, paint: 1 },
  // Tam Hồn: ba ngọn hồn hỏa ba màu
  218: {
    hue: 0x8a4cff,
    orbit: [
      ["hon", 1, 0x8a3cff],
      ["hon", 1, 0x18c8ff],
      ["hon", 1, 0x38e070],
    ],
    y: 1.3,
    big: 0.55,
  },
  // Thánh Nữ
  305: { hue: 0xd870ff, ring: ["gemstone", 4, 1.1] },
  310: { hue: 0xff2f5c, over: "heart", tall: 1, aura: "sang", much: 0.6 },
  312: { hue: 0x4ae89a, paint: 1, aura: "la" },
  314: { hue: 0x6ab8ff, halo: 1, aura: "sang" },
  317: { hue: 0x4ad8ff, orbit: [["set", 3]], aura: "set", much: 0.6 },
  318: { hue: 0xffe08a, wings: 1, halo: 1 },
  // Chiến Binh
  406: { hue: 0xffc84a, over: "aim" },
  408: { hue: 0x8ad8ff, aura: "gio", paint: 1 },
  411: { hue: 0xff5a10, over: "axe", pair: 1, blaze: 0.7 },
  416: { hue: 0xe01018, over: "skull", blaze: 0.8, aura: "huyet" },
  // Kỵ Sỹ
  507: { hue: 0x5a3cff, orbit: [["hon", 4]], y: 0.9, big: 0.75 },
  509: { hue: 0xff9a2c, over: "eye" },
  511: { hue: 0x3fe08a, shell: "vay" },
  515: { hue: 0xff4a14, dragon: 1, blaze: 0.8 },
  // Phi Lao
  603: { hue: 0x5fe8d8, aura: "gio", paint: 1 },
  608: { hue: 0xffcf4a, over: "star" },
  611: { hue: 0xb8fff0, wings: 1 },
  613: { hue: 0x5cb8ff, orbit: [["bang", 4]], aura: "tuyet" },
  615: { hue: 0x9affea, heels: 1, aura: "gio", much: 0.6 },
  617: { hue: 0xd89a58, paint: 1 },
  // Kỹ Sư Cơ Khí
  700: { hue: 0xffc070, ring: ["shield", 3, 0.9] },
  702: { hue: 0xffd070, bands: 2 },
  704: { hue: 0xff9a2c, over: "rise" },
  705: { hue: 0xffc84a, over: "gear", aura: "set", much: 0.5 },
  707: { hue: 0xc0d0e0, ring: ["hex", 5, 1] },
  709: { hue: 0x4aa8ff, shell: 1, orbit: [["set", 3]], y: 1.3 },
  711: { hue: 0x7ac0ff, bands: 3, aura: "gio", much: 0.5 },
  712: { hue: 0x50b0ff, paint: 1, aura: "set", much: 0.7 },
  713: { hue: 0xffb060, paint: 1 },
  715: { hue: 0xffd83a, aura: ["gio", "set"], paint: 1, much: 0.8 },
  717: { hue: 0x5ab0ff, over: "bolt", aura: "set" },
};
export const worn = Object.keys(WEAR).map(Number);
const glowing = (extra) =>
  new T.MeshBasicMaterial({
    transparent: true,
    blending: T.CustomBlending,
    blendSrc: T.OneFactor,
    blendDst: T.OneMinusSrcAlphaFactor,
    premultipliedAlpha: true,
    depthWrite: false,
    side: T.DoubleSide,
    fog: false,
    ...extra,
  });
export function createBuffs({ grain, glowMap, runeMap, flash }) {
  // Dựng một phép: root theo hướng màn hình, turned theo hướng nhân vật
  function build(key) {
    const def = WEAR[key],
      root = new T.Group(),
      turned = new T.Group(),
      looks = [],
      steps = [],
      { hue } = def;
    // Vật liệu riêng từng phép để mờ dần độc lập; full là độ đậm lúc đầy
    const look = (m, full = 1) => {
      m.userData.full = full;
      looks.push(m);
      return m;
    };
    // Vật liệu nguyên tố có độ hiện riêng (show); drift kéo hạt lại phía sau khi người chạy
    const lit = [],
      element = (o) => {
        const { uniforms } = o.material;
        lit.push(uniforms);
        looks.push({
          dispose() {
            o.material.dispose();
            if (o.count) o.geometry.dispose();
          },
          userData: {},
        });
        return o;
      },
      gather = (list) => {
        for (const o of list) {
          root.add(element(o));
          if (o.count)
            steps.push((t, pop, at, dt, where) => {
              // Máy yếu vẽ nửa số hạt
              o.geometry.instanceCount = where
                ? o.count
                : Math.ceil(o.count / 2);
            });
        }
      };
    steps.push((t, pop, at, dt, where, show) => {
      for (const u of lit) {
        u.show.value = show;
        u.drift?.value.copy(at.drift);
      }
    });
    const glow = (size, full, parent, y = 0) => {
      const o = new T.Sprite(
        look(
          new T.SpriteMaterial({
            map: glowMap,
            color: hue,
            blending: T.AdditiveBlending,
            depthWrite: false,
            fog: false,
          }),
          full,
        ),
      );
      o.scale.setScalar(size);
      o.position.y = y;
      parent.add(o);
      return o;
    };
    if (def.over) {
      // Hình bằng ánh sáng mềm: gợn theo gió, thở nhẹ, ngọn tan thành khói
      const g = new T.Group(),
        heart = def.over === "heart",
        big = def.tall ? 0.6 : 0.66,
        kind = def.blaze ? "lua" : "sang",
        marks = (def.pair ? [-1, 1] : [1]).map((flip) => {
          const o = element(sigil(outline(def.over), hue, { flip, kind }));
          g.add(o);
          return [o.material.uniforms, def.pair ? flip * -0.62 : 0];
        });
      glow(2.2, 0.12, g);
      root.add(g);
      steps.push((t, pop, at) => {
        const beat = heart
          ? 1 +
            0.16 * Math.max(0, Math.sin(t * 5.2)) ** 6 +
            0.1 * Math.max(0, Math.sin(t * 5.2 - 0.9)) ** 8
          : 1 + 0.035 * Math.sin(t * 2.3 + key);
        g.position.set(
          at.x + Math.sin(t * 0.9 + key) * 0.04,
          (def.tall ? 4.7 : 3.1 + at.lift) + Math.sin(t * 1.8 + key) * 0.08,
          0,
        );
        g.scale.setScalar(big * pop * beat);
        for (const [u, lean] of marks) {
          u.turn.value =
            def.over === "gear"
              ? t * 0.9
              : lean + Math.sin(t * 1.3 + key) * 0.07;
          // Vòng sáng loang ra theo nhịp đập
          if (heart) u.wave.value = (t * 0.83) % 1;
        }
      });
    }
    if (def.ring) {
      const [name, n, y] = def.ring,
        small = { plume: 0.62, gemstone: 0.55 }[name] || 0.55,
        hollow = name === "hex" ? 0.6 : name === "shield" ? 0.35 : 0;
      // Vệt sáng kéo sau mỗi hình
      gather(orbiters("sang", { hue, lanes: n, y, big: 0.45 }));
      const marks = Array.from({ length: n }, () => {
        const o = element(sigil(outline(name), hue, { hollow }));
        root.add(o);
        return o;
      });
      steps.push((now, pop) => {
        // Cùng đồng hồ với hạt để vệt sáng dính đúng sau hình
        const t = clock.value;
        marks.forEach((o, i) => {
          const a = (i / n) * TAU + t * 1.5,
            r = 1.05 + 0.08 * Math.sin(t * 2 + i),
            { turn, thin } = o.material.uniforms;
          o.position.set(
            Math.sin(a) * r,
            y + Math.sin(t * 2.2 + i * 2) * 0.16,
            Math.cos(a) * r,
          );
          // Tới hai bên thì hẹp lại như đang xoay, nhưng không mỏng thành vạch
          thin.value = 0.5 + 0.5 * Math.abs(Math.cos(a));
          turn.value =
            name === "plume"
              ? 0.5 + Math.sin(t * 3 + i) * 0.4
              : Math.sin(t * 1.6 + i * 2) * 0.12;
          o.scale.setScalar(small * pop * (1 + 0.04 * Math.sin(t * 2.6 + i)));
        });
      });
    }
    if (def.orbit) {
      const total = def.orbit.reduce((sum, [, n]) => sum + n, 0),
        { y = 1.2, radius = 1.05, big = 1 } = def;
      let first = 0;
      for (const [kind, lanes, own = hue] of def.orbit) {
        const from = first;
        first += lanes;
        gather(
          orbiters(kind, {
            hue: own,
            lanes,
            first: from,
            of: total,
            radius,
            y,
            big,
          }),
        );
        if (kind !== "bang") continue;
        // Mỗi tâm băng là một cụm ba tinh thể
        const m = element({ material: gem(own) }).material,
          g = new T.Group();
        for (let i = 0; i < lanes; i++) {
          const o = new T.Group();
          for (const [x, z, tilt, tall] of [
            [0, 0, 0.1, 1],
            [0.1, 0.05, -0.5, 0.62],
            [-0.09, -0.06, 0.6, 0.55],
          ]) {
            const c = new T.Mesh(form("shard"), m);
            c.position.set(x, 0, z);
            c.rotation.z = tilt;
            c.scale.setScalar(0.62 * tall * big);
            o.add(c);
          }
          g.add(o);
        }
        root.add(g);
        steps.push((now, pop) => {
          const t = clock.value;
          g.children.forEach((o, i) => {
            const lane = from + i,
              a = (lane / total) * TAU + t * 1.5,
              r = radius + 0.08 * Math.sin(t * 2 + lane);
            o.position.set(
              Math.sin(a) * r,
              y + Math.sin(t * 2.2 + lane * 2) * 0.16,
              Math.cos(a) * r,
            );
            o.rotation.set(0.25, t * 1.7 + lane, 0.2);
            o.scale.setScalar(pop);
          });
        });
      }
    }
    if (def.aura)
      for (const kind of [].concat(def.aura))
        gather(aura(kind, hue, def.much || 1));
    if (def.shell) {
      const o = bubble(def.shell === "vay");
      o.position.y = 1.05;
      root.add(o);
      steps.push((t, pop, at, dt, where, show) => {
        o.scale.set(1.02 * pop, 1.3 * pop, 1.02 * pop);
        o.rotation.y = t * 0.35;
        o.tint(hue, 0.8 * show);
      });
      looks.push({ dispose: () => o.material.dispose(), userData: {} });
    }
    if (def.halo) {
      const o = element(nimbus(hue));
      root.add(o);
      // Ba đốm sáng kéo đuôi chạy theo vòng
      gather(
        orbiters("sang", { hue, lanes: 3, radius: 0.44, y: 2.5, big: 0.42 }),
      );
      steps.push((t, pop) => {
        o.position.y = 2.5 + Math.sin(t * 2) * 0.04;
        o.rotation.set(Math.sin(t * 1.1) * 0.1, 0, Math.cos(t * 1.3) * 0.1);
        o.scale.setScalar(pop);
      });
    }
    if (def.wings) {
      const m = element({ material: plumage(hue) }).material;
      const pair = [-1, 1].map((s) => {
        const o = new T.Group(),
          leaf = new T.Mesh(wing, m);
        leaf.scale.x = s;
        o.add(leaf);
        o.position.set(s * 0.1, 1.35, -0.24);
        turned.add(o);
        return [o, s];
      });
      steps.push((t, pop) => {
        const flap = 0.28 + 0.2 * Math.sin(t * 2.4);
        for (const [o, s] of pair) {
          o.rotation.y = s * flap;
          o.scale.setScalar(pop);
        }
      });
    }
    if (def.bands)
      for (let i = 0; i < def.bands; i++) {
        const m = look(hot(glowing({ map: maps.wire, color: hue })), 0);
        // Lõi sáng của ảnh nằm ngang theo vòng: xoay tọa độ ảnh
        const o = new T.Mesh(bandGeo(), m);
        root.add(o);
        steps.push((t, pop) => {
          const k = (t * 0.55 + i / def.bands) % 1;
          o.position.y = 0.15 + k * 2.1;
          const r = (0.95 - 0.25 * k) * pop;
          o.scale.set(r, 1, r);
          m.userData.full = Math.sin(k * Math.PI);
        });
      }
    if (def.blaze) {
      // Vòng lửa thấp dưới chân: một màn lửa liền ngang mắt cá, lưỡi lửa nhỏ liếm quanh
      gather(aura("lua", hue, def.blaze));
      const m = veil("lua"),
        o = new T.Mesh(sleeve, m);
      m.color.set(hue);
      looks.push({ dispose: () => m.dispose(), userData: {} });
      root.add(o);
      steps.push((t, pop, at, dt, where, show) => {
        m.fade(0.7 * show);
        o.rotation.y = t * 0.4;
        o.scale.set(pop, 0.55, pop);
      });
    }
    if (def.dragon) {
      // Rồng lửa: thân cháy sáng, thêm một lớp lửa mỏng bao ngoài
      const { body, head, end, gaze } = dragon(),
        skin = (o) => element({ material: wyrm(hue, o) }).material,
        flesh = skin({ sway: 0 }),
        g = new T.Group(),
        face = new T.Group();
      g.add(
        new T.Mesh(body, skin()),
        new T.Mesh(body, skin({ swell: 0.09 })),
        face,
      );
      for (const h of head) face.add(new T.Mesh(h, flesh));
      face.position.copy(end);
      face.lookAt(gaze);
      face.scale.setScalar(1.3);
      glow(1.1, 0.25, face);
      root.add(g);
      steps.push((t, pop, at, dt, where) => {
        g.rotation.y = -t * 1.25;
        g.position.y = Math.sin(t * 1.7) * 0.1;
        g.scale.setScalar(pop);
        if (where && Math.random() < dt * 14)
          grain(
            where.x + (Math.random() - 0.5) * 1.6,
            0.3 + Math.random() * 1.8,
            where.z + (Math.random() - 0.5) * 1.6,
            0,
            1.2,
            0,
            hue,
            0.28,
            0.6,
            0,
            0,
            1,
          );
      });
    }
    if (def.heels) {
      // Đôi cánh nhỏ ở gót chân
      const m = element({ material: plumage(hue) }).material;
      const pair = [-1, 1].map((s) => {
        const o = new T.Group(),
          leaf = new T.Mesh(wing, m);
        leaf.scale.x = s;
        o.add(leaf);
        o.position.set(s * 0.18, 0.3, -0.16);
        turned.add(o);
        return [o, s];
      });
      steps.push((t, pop) => {
        for (const [o, s] of pair) {
          o.rotation.y = s * (0.4 + 0.45 * Math.sin(t * 9));
          o.scale.setScalar(0.42 * pop);
        }
      });
    }
    if (def.paint || def.heels) {
      const m = look(glowing({ map: runeMap, color: hue }), 0.75),
        o = new T.Mesh(plane, m);
      o.position.y = 0.13;
      root.add(o);
      steps.push((t, pop) => {
        o.rotation.y = t * 0.8;
        o.scale.setScalar(1.25 * pop);
      });
    }
    if (def.mote)
      steps.push((t, pop, at, dt, where, show) => {
        if (!where || Math.random() > dt * 7 * show) return;
        const a = Math.random() * TAU,
          r = 0.3 + Math.random() * 0.8;
        grain(
          where.x + Math.cos(a) * r,
          0.2 + Math.random() * 0.6,
          where.z + Math.sin(a) * r,
          0,
          1.2 + Math.random() * 0.7,
          0,
          hue,
          0.3,
          1.3,
          0,
          0,
          1,
        );
      });
    return { key, def, root, turned, looks, steps, age: 0, show: 0 };
  }
  // Gắn vào một nhân vật; trả hàm cập nhật mỗi khung hình
  function attach(hero) {
    const still = new T.Group(),
      own = new Map(),
      drift = new T.Vector3(),
      was = hero.position.clone();
    hero.add(still);
    const drop = (b) => {
      still.remove(b.root);
      hero.remove(b.turned);
      for (const m of b.looks) m.dispose();
      own.delete(b.key);
    };
    // list: glow của người chơi; plain: máy yếu thì bớt hạt
    return (list, now, dt, plain) => {
      const t = now * 0.001,
        step = dt * 0.001;
      for (const b of own.values()) b.alive = false;
      for (const [key, left] of list) {
        if (!WEAR[key]) continue;
        let b = own.get(key);
        if (!b) {
          own.set(key, (b = build(key)));
          still.add(b.root);
          hero.add(b.turned);
          if (left > FADE)
            flash(
              hero.position.clone().setY(b.def.tall ? 4.1 : 1.6),
              b.def.hue,
              2.6,
              0.4,
            );
        }
        b.alive = true;
        // Máy chủ báo số giây chẵn; ở giữa thì tự đếm
        if (left > FADE) b.end = Infinity;
        else if (left !== b.left) b.end = t + left;
        b.left = left;
      }
      if (!own.size) return void was.copy(hero.position);
      // Vận tốc của người, làm mượt; nhảy xa là dịch chuyển nên bỏ qua
      const pace = was.sub(hero.position).negate();
      if (step > 0 && pace.length() < 2)
        drift.lerp(pace.multiplyScalar(0.4 / step), Math.min(1, step * 8));
      was.copy(hero.position);
      // Hướng theo màn hình, không xoay theo nhân vật
      still.rotation.y = eye.turn - hero.rotation.y;
      const overs = [...own.values()].filter((b) => b.def.over && !b.def.tall),
        where = plain ? null : hero.position;
      for (const b of own.values()) {
        b.age += step;
        const left = Math.max(0, b.end - t);
        let want = b.alive ? 1 : 0;
        if (b.alive && left < FADE) {
          // Càng gần hết càng mờ và nháy càng nhanh
          const spent = FADE - left;
          want =
            (0.12 + 0.88 * (left / FADE)) *
            (0.58 + 0.42 * Math.cos(spent * (3.6 + spent * 0.62)));
        }
        b.show += (want - b.show) * Math.min(1, step * 14);
        if (!b.alive && b.show < 0.03) {
          drop(b);
          continue;
        }
        for (const m of b.looks)
          if (m.userData.full !== undefined)
            m.opacity = m.userData.full * b.show;
        // Hiện ra thì nảy nhẹ
        const k = Math.min(1, b.age * 2.6) - 1,
          pop = 1 + 2.4 * k ** 3 + 1.4 * k ** 2,
          i = overs.indexOf(b),
          at = {
            x: i < 0 ? 0 : (i - (overs.length - 1) / 2) * 0.95,
            lift: 0,
            drift,
          };
        for (const s of b.steps)
          s(t, Math.max(0.01, pop), at, step, where, b.show);
      }
    };
  }
  return attach;
}
// Ống ngắn cho vòng năng lượng: ảnh chạy theo chiều cao để lõi sáng nằm ngang
let belt;
function bandGeo() {
  if (belt) return belt;
  belt = band.clone();
  const { uv } = belt.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), 0.5);
  return belt;
}
const sleeve = new T.CylinderGeometry(1.02, 0.94, 1, 32, 1, true).translate(
  0,
  0.5,
  0,
);
