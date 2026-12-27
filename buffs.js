// Hiệu ứng trên người trong lúc phép bổ trợ còn hiệu lực. Mỗi phép một dấu hiệu riêng, bảng ở WEAR.
// 10 giây cuối nhấp nháy và mờ dần tới khi mất. Máy chủ gửi glow: [[nghề * 100 + số chiêu, giây còn lại]],
// 11 nghĩa là còn hơn 10 giây.
import * as T from "three";
import { bubble, hot, maps } from "./glow.js";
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
// Hai mươi hình, chỉ dựng khi cần tới lần đầu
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
  crown: () =>
    path(
      mirror([
        [0, 0.55],
        [0.2, 0.05],
        [0.44, 0.36],
        [0.56, -0.3],
        [0, -0.38],
      ]),
      0.2,
    ),
  leaf: () =>
    shape((s) => {
      s.moveTo(0, 0.55);
      s.quadraticCurveTo(0.42, 0.08, 0, -0.55);
      s.quadraticCurveTo(-0.42, 0.08, 0, 0.55);
    }, 0.04),
  plume: () =>
    shape((s) => {
      s.moveTo(0, -0.7);
      s.quadraticCurveTo(0.3, -0.1, 0.12, 0.6);
      s.quadraticCurveTo(-0.24, 0.3, -0.13, -0.2);
      s.lineTo(0, -0.7);
    }, 0.03),
  flame: () =>
    shape((s) => {
      s.moveTo(0, -0.55);
      s.bezierCurveTo(0.56, -0.5, 0.44, 0.1, 0.24, 0.26);
      s.quadraticCurveTo(0.2, 0.06, 0.1, 0.02);
      s.quadraticCurveTo(0.2, 0.44, -0.08, 0.78);
      s.quadraticCurveTo(-0.06, 0.36, -0.28, 0.14);
      s.bezierCurveTo(-0.54, -0.16, -0.38, -0.54, 0, -0.55);
    }, 0.14),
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
  snow: () =>
    path(
      Array.from({ length: 36 }, (_, i) => {
        const r = [0.7, 0.28, 0.5, 0.16, 0.5, 0.28][i % 6];
        return [Math.sin((i * TAU) / 36) * r, Math.cos((i * TAU) / 36) * r];
      }),
      0.06,
    ),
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
// Vầng hào quang trên đầu, vòng năng lượng, cánh, thân rồng
const halo = new T.TorusGeometry(0.42, 0.045, 8, 40).rotateX(Math.PI / 2),
  band = new T.CylinderGeometry(1, 1, 0.34, 40, 1, true),
  plane = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
// Ba tầng lông vũ xòe từ vai; màu đỉnh sáng dần ra đầu lông
const wing = (() => {
  const at = [],
    tone = [],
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
      for (const [d, w, glow] of [
        [0.1, 0.05, 0.12],
        [0.55, 0.12, 0.5],
        [0.88, 0.09, 0.85],
        [1, 0, 1],
      ])
        for (const s of [-1, 1]) {
          at.push(
            root[0] + dir[0] * far * d + side[0] * w * s,
            root[1] + dir[1] * far * d + side[1] * w * s - d * d * 0.12,
            layer * 0.03 - d * 0.18,
          );
          tone.push(1, 1, 1, s < 0 ? glow : glow * 0.45);
        }
      for (let j = 0; j < 3; j++) {
        const a = from + j * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(tone, 4));
  return g.setIndex(idx);
})();
// Rồng cuộn quanh người: thân thuôn hai đầu theo đường xoắn, đầu có sừng
export const dragon = (() => {
  let made;
  return () => {
    if (made) return made;
    const N = 72,
      SIDES = 7,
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
          fin = j === 0 ? 1.5 + 0.7 * (i % 3 === 0) : 1;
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
// shell: vỏ cầu ("vay" là vảy rồng), halo, wings, bands, gust: gió, blaze: lửa, dragon, paint: hình dưới chân, mote: hạt bay lên
const WEAR = {
  // Hiệp Sỹ
  1: { hue: 0xffd75a, halo: 1, mote: 1 },
  3: { hue: 0xffc23c, over: "sword" },
  6: { hue: 0x5a9cff, ring: ["hex", 3, 1.1] },
  7: { hue: 0xffd060, ring: ["shield", 4, 1] },
  11: { hue: 0x4a96ff, shell: 1 },
  12: { hue: 0xffe28a, wings: 1 },
  17: { hue: 0xfff0a8, over: "cross", mote: 1 },
  // Cung Thủ
  100: { hue: 0x7ce85a, over: "eye" },
  103: { hue: 0xd89a50, ring: ["plume", 3, 1.5] },
  107: { hue: 0xffc93c, ring: ["plume", 5, 1.2], mote: 1 },
  110: { hue: 0x9ab8f0, paint: 1 },
  112: { hue: 0x5fdc6a, ring: ["leaf", 7, 1], mote: 1 },
  // Pháp Sư
  202: { hue: 0xff8a2a, over: "crown" },
  205: { hue: 0xff6a24, ring: ["flame", 3, 1.2] },
  207: { hue: 0x4ab4ff, shell: 1 },
  209: { hue: 0xb070ff, over: "gemstone" },
  210: { hue: 0x8ad0ff, paint: 1 },
  211: { hue: 0xff7a2c, blaze: 0.7, paint: 1 },
  218: { hue: 0x9a7cff, ring: ["orb", 3, 1.3], trail: 1 },
  // Thánh Nữ
  305: { hue: 0xd870ff, ring: ["gemstone", 4, 1.1] },
  310: { hue: 0xff2f5c, over: "heart", tall: 1, mote: 1 },
  312: { hue: 0x4ae89a, paint: 1, ring: ["leaf", 4, 0.5], mote: 1 },
  314: { hue: 0x6ab8ff, halo: 1 },
  317: { hue: 0x5af0c0, ring: ["bolt", 3, 1.2] },
  318: { hue: 0xffe08a, wings: 1, halo: 1 },
  // Chiến Binh
  406: { hue: 0xffc84a, over: "aim" },
  408: { hue: 0x8ad8ff, gust: 1 },
  411: { hue: 0xff7a1c, over: "axe", pair: 1, blaze: 0.6 },
  416: { hue: 0xff2430, over: "skull", blaze: 1 },
  // Kỵ Sỹ
  507: { hue: 0x7a6cff, ring: ["orb", 4, 0.9], trail: 1, small: 1 },
  509: { hue: 0xff9a2c, over: "eye" },
  511: { hue: 0x3fe08a, shell: "vay" },
  515: { hue: 0xff4a24, dragon: 1 },
  // Phi Lao
  603: { hue: 0x5fe8d8, gust: 1 },
  608: { hue: 0xffcf4a, over: "star" },
  611: { hue: 0xb8fff0, wings: 1 },
  613: { hue: 0x8fdcff, ring: ["snow", 4, 1.2] },
  615: { hue: 0x9affea, heels: 1 },
  617: { hue: 0xd89a58, paint: 1 },
  // Kỹ Sư Cơ Khí
  700: { hue: 0xffc070, ring: ["shield", 3, 0.9] },
  702: { hue: 0xffd070, bands: 2 },
  704: { hue: 0xff9a2c, over: "rise" },
  705: { hue: 0xffc84a, over: "gear" },
  707: { hue: 0xc0d0e0, ring: ["hex", 5, 1] },
  709: { hue: 0x4aa8ff, shell: 1, ring: ["bolt", 2, 1.3] },
  711: { hue: 0x7ac0ff, bands: 3 },
  712: { hue: 0x50b0ff, paint: 1 },
  713: { hue: 0xffb060, paint: 1 },
  715: { hue: 0xffe04a, gust: 1 },
  717: { hue: 0x5ab0ff, over: "bolt", mote: 1 },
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
      { hue } = def,
      light = new T.Color(hue).lerp(new T.Color(0xffffff), 0.45);
    // Vật liệu riêng từng phép để mờ dần độc lập; full là độ đậm lúc đầy
    const look = (m, full = 1) => {
      m.userData.full = full;
      looks.push(m);
      return m;
    };
    const solid = () =>
      look(
        new T.MeshStandardMaterial({
          color: hue,
          emissive: hue,
          emissiveIntensity: 0.55,
          roughness: 0.22,
          metalness: 0.25,
          transparent: true,
          fog: false,
        }),
      );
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
      const g = new T.Group(),
        m = solid(),
        big = def.tall ? 0.525 : 0.62;
      if (def.pair)
        for (const s of [-1, 1]) {
          const o = new T.Mesh(form(def.over), m);
          o.scale.set(s, 1, 1);
          o.rotation.z = s * -0.62;
          o.position.z = s * 0.06;
          g.add(o);
        }
      else g.add(new T.Mesh(form(def.over), m));
      if (def.over === "eye") {
        const o = new T.Mesh(form("orb"), solid());
        o.scale.setScalar(0.42);
        g.add(o);
      }
      glow(3, 0.55, g);
      // Hai vòng sáng loang ra theo nhịp đập
      const waves =
        def.over === "heart"
          ? [0, 0.5].map((lag) => {
              const o = new T.Mesh(
                form("heart"),
                look(glowing({ color: hue }), 0),
              );
              g.add(o);
              return [o, lag];
            })
          : [];
      root.add(g);
      g.userData.over = true;
      steps.push((t, pop, at) => {
        const beat =
          def.over === "heart"
            ? 1 +
              0.16 * Math.max(0, Math.sin(t * 5.2)) ** 6 +
              0.1 * Math.max(0, Math.sin(t * 5.2 - 0.9)) ** 8
            : 1;
        g.position.set(
          at.x,
          (def.tall ? 4.7 : 3.1 + at.lift) + Math.sin(t * 1.8 + key) * 0.08,
          0,
        );
        g.scale.setScalar(big * pop * beat);
        if (def.over === "gear") g.rotation.z = t * 1.3;
        // Lắc qua lại chứ không quay hẳn, để lúc nào cũng nhận ra hình
        else g.rotation.y = Math.sin(t * 1.4 + key) * 0.55;
        for (const [o, lag] of waves) {
          const k = (t * 0.83 + lag) % 1;
          o.scale.set(1 + k * 0.9, 1 + k * 0.9, 0.2);
          o.material.userData.full = 0.5 * (1 - k) ** 2;
        }
      });
    }
    if (def.ring) {
      const [name, n, y] = def.ring,
        g = new T.Group(),
        m = solid(),
        small =
          {
            orb: def.small ? 0.28 : 0.4,
            plume: 0.5,
            leaf: 0.34,
            bolt: 0.45,
            gemstone: 0.5,
          }[name] || 0.55;
      for (let i = 0; i < n; i++) {
        const o = new T.Mesh(form(name), m);
        if (i < 4) glow(1.7, 0.4, o);
        g.add(o);
      }
      root.add(g);
      const p = new T.Vector3();
      steps.push((t, pop, at, dt, where) => {
        g.children.forEach((o, i) => {
          const a = (i / n) * TAU + t * 1.5,
            r = 1.05 + 0.08 * Math.sin(t * 2 + i);
          o.position.set(
            Math.sin(a) * r,
            y + Math.sin(t * 2.2 + i * 2) * 0.16,
            Math.cos(a) * r,
          );
          o.rotation.y = a;
          if (name === "plume" || name === "leaf")
            o.rotation.z = 0.5 + Math.sin(t * 3 + i) * 0.4;
          if (name === "snow") o.rotation.z = t + i;
          o.scale.setScalar(small * pop);
          if (def.trail && where && Math.random() < dt * 26) {
            p.copy(o.position).add(where);
            grain(p.x, p.y, p.z, 0, 0.2, 0, hue, 0.34, 0.6, 0, 0, 0);
          }
        });
      });
    }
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
      const o = new T.Mesh(
        halo,
        look(glowing({ color: light.getHex(), side: T.FrontSide })),
      );
      const shine = glow(1.9, 0.6, o);
      shine.scale.y = 0.8;
      root.add(o);
      steps.push((t, pop) => {
        o.position.y = 2.42 + Math.sin(t * 2) * 0.05;
        o.rotation.set(Math.sin(t * 1.1) * 0.12, 0, Math.cos(t * 1.3) * 0.12);
        o.scale.setScalar(pop);
      });
    }
    if (def.wings) {
      const m = look(hot(glowing({ color: hue, vertexColors: true })), 0.92);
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
    if (def.gust)
      for (let i = 0; i < 3; i++) {
        const m = look(hot(glowing({ map: maps.wave, color: hue })), 0.75),
          o = new T.Mesh(plane, m);
        root.add(o);
        steps.push((t, pop) => {
          o.position.y = 0.45 + i * 0.55;
          o.rotation.set(
            Math.sin(t * 1.3 + i * 2) * 0.32,
            -t * (5 + i),
            Math.cos(t * 1.1 + i * 2) * 0.32,
          );
          o.scale.setScalar((1.15 - i * 0.14) * pop);
        });
      }
    if (def.blaze) {
      // Lửa bốc quanh người: các tấm ảnh tia đứng, quay chậm
      const m = look(
        hot(glowing({ map: maps.shaft, color: hue })),
        0.62 * def.blaze,
      );
      for (const [r, spin, tall] of [
        [0.85, 1.4, 2.3],
        [0.62, -2, 2.9],
      ]) {
        const o = new T.Mesh(sleeve, m);
        root.add(o);
        steps.push((t, pop) => {
          o.rotation.y = t * spin;
          o.scale.set(
            r * pop,
            tall * (0.85 + 0.15 * Math.sin(t * 9 + spin)) * def.blaze ** 0.5,
            r * pop,
          );
        });
      }
    }
    if (def.dragon) {
      const { body, head, end, gaze } = dragon(),
        m = solid(),
        g = new T.Group(),
        face = new T.Group();
      m.emissiveIntensity = 0.8;
      m.side = T.DoubleSide;
      g.add(new T.Mesh(body, m), face);
      for (const h of head) face.add(new T.Mesh(h, m));
      face.position.copy(end);
      face.lookAt(gaze);
      glow(1.6, 0.6, face);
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
      const m = look(hot(glowing({ color: hue, vertexColors: true })));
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
    if (def.paint || def.gust || def.heels) {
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
      own = new Map();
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
      if (!own.size) return;
      // Hướng theo màn hình, không xoay theo nhân vật
      still.rotation.y = -hero.rotation.y;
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
const sleeve = new T.CylinderGeometry(1.05, 0.8, 1, 24, 1, true).translate(
  0,
  0.5,
  0,
);
