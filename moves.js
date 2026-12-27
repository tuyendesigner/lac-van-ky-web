// Động tác ra đòn theo quỹ đạo vũ khí: mỗi mốc ghi chỗ tay nắm và hướng vũ khí, bước chân, hông và vai.
// stances.js bẻ khớp cho tay, chân, thân bám theo; classic.js lo phần bay, xoay, lộn của cả người.
// Thời gian: 0 bắt đầu, 1 trúng đòn (chiêu nhiều nhát: nhát cuối), 2 về thế thủ.
// Tọa độ theo thân, mét: +x bên trái, +y lên, +z phía trước.
// Thế vũ khí: [x, y, z của tay nắm, hướng mũi]
const blades = {
  // Vung ngược qua vai phải, qua đầu
  shoulder: [-0.3, 1.5, -0.04, -0.3, 0.55, -0.78],
  over: [-0.24, 1.7, -0.04, 0.05, 0.45, -0.9],
  above: [-0.2, 1.7, 0.2, -0.02, 0.95, 0.3],
  // Trúng đòn ngay trước mặt
  hit: [-0.06, 1.24, 0.46, 0.12, 0.04, 1],
  left: [0.16, 0.92, 0.34, 0.72, -0.42, 0.5],
  low: [-0.04, 0.84, 0.42, 0, -0.42, 0.9],
  // Lấy đà bên trái rồi quét ngược sang phải
  coil: [0.14, 1.3, 0.22, 0.85, 0.35, -0.35],
  right: [-0.46, 1.06, 0.18, -0.92, -0.18, 0.3],
  // Kéo lê phía sau, hất lên trời
  drag: [-0.42, 0.88, -0.1, -0.5, -0.35, -0.78],
  scoop: [-0.16, 0.95, 0.4, -0.05, -0.2, 1],
  rise: [0.06, 1.6, 0.3, 0.3, 0.9, 0.2],
  // Duỗi ngang bên phải để xoay người
  wide: [-0.5, 1.16, 0.12, -1, 0.02, 0.22],
  // Thu về hông rồi đâm
  chamber: [-0.36, 1.12, -0.16, 0.12, 0.04, 1],
  stab: [-0.08, 1.26, 0.54, 0.02, 0, 1],
  sky: [-0.16, 1.76, 0.16, 0.02, 1, 0.04],
  plunge: [-0.06, 1.42, 0.34, 0, -1, 0.12],
  ground: [-0.06, 1.02, 0.42, 0, -1, 0.1],
  // Gầm: dang tay, vũ khí chếch ra ngoài
  flare: [-0.52, 1.2, 0.02, -0.75, 0.6, 0.1],
  // Trượng: dựng, chỉ tới mục tiêu
  staff: [-0.34, 1.16, 0.2, -0.05, 1, 0.05],
  cocked: [-0.34, 1.36, -0.02, -0.15, 0.85, -0.5],
  point: [-0.14, 1.3, 0.48, 0.05, 0.3, 0.95],
};
// Hai bàn chân: [trái x, y, z, phải x, y, z]
const feet = {
  guard: [0.14, 0, 0.16, -0.15, 0, -0.16],
  right: [0.17, 0, -0.4, -0.13, 0, 0.4],
  left: [0.15, 0, 0.42, -0.18, 0, -0.38],
  wide: [0.36, 0, 0.1, -0.36, 0, -0.06],
  tuck: [0.14, 0.46, 0.2, -0.14, 0.26, -0.2],
  stride: [0.16, 0.12, -0.46, -0.13, 0.3, 0.36],
};
// Tay trái khi không cầm cán
const palms = {
  back: [0.46, 1.14, -0.16],
  front: [0.26, 1.26, 0.42],
  up: [0.34, 1.62, 0.2],
  out: [0.56, 1.24, 0.06],
};
const START = { f: "guard", h: [0, 0.02, 0], s: [0.05, -0.1], o: "back" };
// frames: [thời điểm, thế vũ khí, { f: chân, h: hông [x, hạ, z], s: thân [gập, vặn], o: tay trái }]
function plan(frames, body = {}) {
  const channel = (pick, names) =>
    frames.flatMap(([t, blade, more = {}]) => {
      const v = pick(blade, more);
      return v ? [[t, names?.[v] || v]] : [];
    });
  return {
    ...body,
    blade: tangents(channel((b) => b, blades)),
    feet: tangents(channel((_, m) => m.f, feet)),
    hips: tangents(channel((_, m) => m.h)),
    torso: tangents(channel((_, m) => m.s)),
    palm: tangents(channel((_, m) => m.o, palms)),
  };
}
// Độ dốc ở mỗi mốc: qua mốc giữa không khựng lại, tới mốc đổi chiều thì dừng êm, không vọt quá
function tangents(keys) {
  const n = keys.length,
    wide = keys[0][1].length,
    slope = Array.from({ length: n }, () => Array(wide).fill(0));
  for (let i = 1; i < n - 1; i++)
    for (let k = 0; k < wide; k++) {
      const h0 = keys[i][0] - keys[i - 1][0],
        h1 = keys[i + 1][0] - keys[i][0],
        d0 = (keys[i][1][k] - keys[i - 1][1][k]) / h0,
        d1 = (keys[i + 1][1][k] - keys[i][1][k]) / h1;
      if (d0 * d1 > 0)
        slope[i][k] =
          (3 * (h0 + h1)) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1);
    }
  return { keys, slope };
}
export function read({ keys, slope }, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t > keys[i][0]) continue;
    const [a, v] = keys[i - 1],
      [b, w] = keys[i],
      h = b - a,
      k = (t - a) / h,
      k2 = k * k,
      k3 = k2 * k;
    return v.map(
      (x, j) =>
        x * (2 * k3 - 3 * k2 + 1) +
        slope[i - 1][j] * h * (k3 - 2 * k2 + k) +
        w[j] * (3 * k2 - 2 * k3) +
        slope[i][j] * h * (k3 - k2),
    );
  }
  return keys.at(-1)[1];
}
// Thế thủ đầu và cuối động tác, khớp với idle trong stances.js: rìu và liềm hai tay chếch sang trái
const guards = {
  sword: [-0.26, 1.04, 0.28, -0.1, 0.72, 0.68],
  pole: [-0.24, 1, 0.24, 0.72, 0.56, 0.4],
};
// Một nhát: [lấy đà, giữa đường, chỗ trúng, hết đà] cùng độ vặn thân
const cuts = [
  // Chém chéo từ vai phải xuống trái
  {
    from: "shoulder",
    via: [-0.24, 1.6, 0.26, -0.12, 0.75, 0.65],
    hit: "hit",
    to: "left",
    turn: [-0.55, 0.2, 0.55],
    f: "right",
  },
  // Quét ngược từ trái sang phải
  {
    from: "coil",
    via: [0.04, 1.3, 0.42, 0.7, 0.2, 0.7],
    hit: [-0.1, 1.22, 0.48, -0.1, 0, 1],
    to: "right",
    turn: [0.6, 0, -0.45],
    f: "left",
  },
  // Bổ thẳng từ trên đầu
  {
    from: "over",
    via: "above",
    hit: "hit",
    to: "low",
    turn: [-0.15, 0, 0.05],
    f: "right",
  },
];
// Chuỗi nhát theo đúng lúc trúng đòn; hết đà nhát trước là lấy đà nhát sau
function flurry(guard, times, first = 0) {
  const frames = [[0, guard, START]],
    last = times.length - 1;
  let before = 0;
  times.forEach((t, i) => {
    const cut =
        cuts[i === last && last > 1 ? 2 : last ? (first + i) % 2 : first % 3],
      gap = t - before,
      deep = i === last ? 0.17 : 0.1,
      // Nhát nối theo thì tay đã ở sẵn thế lấy đà
      wind = before + gap * (i ? 0.45 : 0.5);
    frames.push([
      wind,
      cut.from,
      {
        f: i ? undefined : "guard",
        h: [0, 0.05, -0.05],
        s: [-0.12, cut.turn[0]],
        o: "out",
      },
    ]);
    frames.push([before + gap * 0.82, cut.via]);
    frames.push([
      t,
      cut.hit,
      { f: cut.f, h: [0, deep, 0.12], s: [0.2, cut.turn[1]], o: "back" },
    ]);
    const next = times[i + 1],
      out = next === undefined ? 1.2 : t + (next - t) * 0.22;
    frames.push([out, cut.to, { s: [0.28, cut.turn[2]] }]);
    if (next === undefined)
      frames.push([
        1.5,
        cut.to,
        { f: cut.f, h: [0, deep * 0.9, 0.1], s: [0.24, cut.turn[2]] },
      ]);
    before = next === undefined ? t : out;
  });
  frames.push([2, guard, START]);
  return plan(frames);
}
// Xoay người với vũ khí duỗi ngang; high: độ bật khỏi đất
const spin = (guard, high, last = "right") =>
  plan(
    [
      [0, guard, START],
      [0.12, "wide", { f: "wide", h: [0, 0.14, 0], s: [0.1, -0.5], o: "out" }],
      [0.3, "wide", { s: [0.16, 0.1], o: "out" }],
      [0.5, "wide", high ? { f: "tuck" } : {}],
      [
        1,
        "wide",
        { f: "wide", h: [0, high ? 0.24 : 0.14, 0], s: [0.18, 0.2], o: "out" },
      ],
      [1.4, last, { f: "wide", h: [0, 0.2, 0], s: [0.22, -0.2] }],
      [2, guard, START],
    ],
    {
      lift: [
        [0, 0],
        [0.18, 0],
        [0.5, high],
        [0.86, high * 0.8],
        [1, 0],
        [2, 0],
      ],
      yaw: [
        [0, 0],
        [0.1, -0.08],
        [1, 1],
        [2, 1],
      ],
    },
  );
// Nhảy lên cao rồi cắm hoặc bổ xuống
const drop = (guard, up, high, end, over = "above") =>
  plan(
    [
      [0, guard, START],
      [
        0.14,
        "drag",
        { f: "guard", h: [0, 0.26, -0.04], s: [0.35, -0.35], o: "back" },
      ],
      [0.42, up, { f: "tuck", h: [0, 0, 0], s: [-0.3, -0.1], o: "up" }],
      [0.74, up, { f: "tuck", s: [-0.38, -0.1], o: "up" }],
      [0.9, over],
      [1, end, { f: "right", h: [0, 0.3, 0.08], s: [0.45, 0.05], o: "back" }],
      [1.45, end, { f: "right", h: [0, 0.28, 0.08], s: [0.4, 0.05] }],
      [2, guard, START],
    ],
    {
      lift: [
        [0, 0],
        [0.14, 0],
        [0.55, high],
        [0.78, high * 0.9],
        [1, 0],
        [2, 0],
      ],
    },
  );
const build = (guard) => {
  const table = {
    cleave: plan(
      [
        [0, guard, START],
        [
          0.45,
          "over",
          { f: "left", h: [0, 0.08, -0.12], s: [-0.32, -0.3], o: "up" },
        ],
        [0.68, "over", { f: "stride", h: [0, 0.02, 0], s: [-0.36, -0.3] }],
        [0.86, "above", { s: [-0.1, -0.1] }],
        [
          1,
          "hit",
          { f: "right", h: [0, 0.22, 0.16], s: [0.3, 0.05], o: "back" },
        ],
        [1.14, "low", { s: [0.48, 0.1] }],
        [1.5, "low", { f: "right", h: [0, 0.22, 0.14], s: [0.44, 0.1] }],
        [2, guard, START],
      ],
      {
        lift: [
          [0, 0],
          [0.45, 0],
          [0.72, 0.22],
          [1, 0],
          [2, 0],
        ],
      },
    ),
    upper: plan(
      [
        [0, guard, START],
        [
          0.42,
          "drag",
          { f: "left", h: [0, 0.3, -0.04], s: [0.42, -0.6], o: "front" },
        ],
        [0.62, "drag", { f: "left", h: [0, 0.3, 0], s: [0.42, -0.6] }],
        [0.84, "scoop", { s: [0.15, -0.1] }],
        [
          1,
          "rise",
          { f: "stride", h: [0, 0, 0.06], s: [-0.3, 0.4], o: "back" },
        ],
        [1.3, "rise", { f: "stride", s: [-0.32, 0.4] }],
        [1.6, "rise", { f: "right", h: [0, 0.14, 0.05], s: [-0.1, 0.3] }],
        [2, guard, START],
      ],
      {
        lift: [
          [0, 0],
          [0.72, 0],
          [1.12, 0.5],
          [1.5, 0],
          [2, 0],
        ],
      },
    ),
    thrust: plan([
      [0, guard, START],
      [
        0.5,
        "chamber",
        { f: "guard", h: [0, 0.14, -0.14], s: [0.1, -0.7], o: "front" },
      ],
      [0.76, "chamber", { h: [0, 0.16, -0.14], s: [0.1, -0.75], o: "front" }],
      [
        1,
        "stab",
        { f: "right", h: [0, 0.24, 0.24], s: [0.24, 0.45], o: "back" },
      ],
      [1.45, "stab", { f: "right", h: [0, 0.23, 0.22], s: [0.22, 0.42] }],
      [2, guard, START],
    ]),
    glide: plan(
      [
        [0, guard, START],
        [
          0.3,
          "drag",
          { f: "left", h: [0, 0.24, 0.1], s: [0.45, -0.6], o: "back" },
        ],
        [0.66, "wide", { f: "stride", h: [0, 0.12, 0.1], s: [0.35, -0.4] }],
        [1, "hit", { f: "right", h: [0, 0.2, 0.12], s: [0.2, 0.2], o: "back" }],
        [1.2, "left", { s: [0.25, 0.55] }],
        [1.5, "left", { f: "right", h: [0, 0.2, 0.1], s: [0.25, 0.5] }],
        [2, guard, START],
      ],
      {
        yaw: [
          [0, 0],
          [0.4, -0.1],
          [1, 1],
          [2, 1],
        ],
      },
    ),
    // Giơ thẳng lên trời cầu lực rồi vung xuống
    pray: plan([
      [0, guard, START],
      [0.42, "sky", { f: "wide", h: [0, 0.02, 0], s: [-0.24, 0], o: "up" }],
      [0.76, "sky", { f: "wide", h: [0, 0, 0], s: [-0.28, 0], o: "up" }],
      [0.9, "above"],
      [1, "hit", { f: "right", h: [0, 0.18, 0.1], s: [0.22, 0.1], o: "front" }],
      [1.45, "hit", { f: "right", h: [0, 0.17, 0.1], s: [0.2, 0.1] }],
      [2, guard, START],
    ]),
    // Phép tăng cường: dựng vũ khí trước ngực, giơ lên rồi hạ
    bless: plan([
      [0, guard, START],
      [
        0.4,
        [-0.1, 1.2, 0.34, 0, 1, 0.08],
        { f: "guard", h: [0, 0.04, 0], s: [0.12, 0], o: "front" },
      ],
      [0.85, "sky", { f: "wide", h: [0, 0, 0], s: [-0.24, 0], o: "up" }],
      [1.3, "sky", { f: "wide", s: [-0.26, 0], o: "up" }],
      [2, guard, START],
    ]),
    roar: plan([
      [0, guard, START],
      [
        0.5,
        [-0.2, 1.1, 0.3, -0.3, 0.6, 0.7],
        { f: "guard", h: [0, 0.24, 0], s: [0.55, 0], o: "front" },
      ],
      [1, "flare", { f: "wide", h: [0, 0.12, 0], s: [-0.36, 0], o: "out" }],
      [1.55, "flare", { f: "wide", h: [0, 0.12, 0], s: [-0.32, 0], o: "out" }],
      [2, guard, START],
    ]),
    // Cắm vũ khí xuống đất
    plant: plan([
      [0, guard, START],
      [0.5, "sky", { f: "wide", h: [0, 0, 0], s: [-0.25, 0], o: "up" }],
      [0.74, "plunge", { s: [-0.12, 0] }],
      [1, "ground", { f: "wide", h: [0, 0.3, 0.04], s: [0.42, 0], o: "front" }],
      [1.55, "ground", { f: "wide", h: [0, 0.28, 0.04], s: [0.38, 0] }],
      [2, guard, START],
    ]),
    crash: drop(guard, "over", 1.35, "low"),
    reaper: spin(guard, 0.6, "low"),
    whirl: spin(guard, 0),
    cyclone: spin(guard, 0.12),
    shadow: spin(guard, 0),
    // Lướt sát đất vừa xoay
    slide: spin(guard, 0.05),
    // Phi thân đâm xoáy
    drill: {
      ...drop(guard, "chamber", 0.7, "stab", "chamber"),
      yaw: [
        [0.2, 0],
        [0.95, 1],
        [2, 1],
      ],
    },
    charge: plan([
      [0, guard, START],
      [
        0.4,
        "chamber",
        { f: "left", h: [0, 0.22, -0.16], s: [0.16, -0.8], o: "front" },
      ],
      [0.84, "chamber", { f: "left", h: [0, 0.26, -0.18], s: [0.18, -0.9] }],
      [
        1,
        "stab",
        { f: "right", h: [0, 0.24, 0.24], s: [0.26, 0.45], o: "back" },
      ],
      [1.5, "stab", { f: "right", h: [0, 0.23, 0.22], s: [0.24, 0.42] }],
      [2, guard, START],
    ]),
    rush: plan([
      [0, guard, START],
      [
        0.4,
        "drag",
        { f: "left", h: [0, 0.2, 0.1], s: [0.5, -0.5], o: "front" },
      ],
      [0.7, "drag", { f: "stride", h: [0, 0.16, 0.14], s: [0.5, -0.5] }],
      [0.88, "scoop", { s: [0.3, -0.1] }],
      [
        1,
        "rise",
        { f: "right", h: [0, 0.16, 0.16], s: [0.05, 0.4], o: "back" },
      ],
      [1.45, "rise", { f: "right", h: [0, 0.16, 0.12], s: [0, 0.4] }],
      [2, guard, START],
    ]),
    // Pháp sư: vung trượng chỉ tới mục tiêu
    bolt: plan([
      [0, "staff", START],
      [
        0.45,
        "cocked",
        { f: "guard", h: [0, 0.04, -0.06], s: [-0.1, -0.55], o: "front" },
      ],
      [0.78, [-0.28, 1.46, 0.24, -0.1, 0.95, 0.3]],
      [
        1,
        "point",
        { f: "right", h: [0, 0.12, 0.12], s: [0.16, 0.3], o: "back" },
      ],
      [1.45, "point", { f: "right", h: [0, 0.11, 0.11], s: [0.14, 0.3] }],
      [2, "staff", START],
    ]),
    // Phép lớn: nâng trượng tụ lực rồi giáng xuống
    invoke: plan([
      [0, "staff", START],
      [
        0.35,
        [-0.36, 1.5, 0.12, -0.2, 0.97, 0.1],
        { f: "wide", h: [0, 0.04, 0], s: [-0.2, -0.15], o: "up" },
      ],
      [0.76, "sky", { f: "wide", h: [0, 0, 0], s: [-0.28, 0], o: "up" }],
      [
        1,
        "point",
        { f: "right", h: [0, 0.16, 0.12], s: [0.24, 0.1], o: "front" },
      ],
      [
        1.5,
        "point",
        { f: "right", h: [0, 0.15, 0.1], s: [0.2, 0.1], o: "front" },
      ],
      [2, "staff", START],
    ]),
  };
  table.swell = { ...table.cleave };
  table.flip = {
    ...drop(guard, "wide", 0, "low"),
    // Phần bay và lộn vẫn theo leap trong classic.js
    lift: undefined,
  };
  return table;
};
const tables = { sword: build(guards.sword), pole: build(guards.pole) };
const caster = plan([
  [0, "staff", START],
  [0.45, "sky", { f: "wide", h: [0, 0.02, 0], s: [-0.22, 0], o: "up" }],
  [1.35, "sky", { f: "wide", s: [-0.24, 0], o: "up" }],
  [2, "staff", START],
]);
const magic = /phap-su|thanh-nu/;
// Nghề ra đòn bằng quỹ đạo vũ khí; cung, nỏ, lao giữ động tác kéo dây và ném của mẫu
export const wielders = /hiep-sy|chien-binh|ky-sy|ky-su|phap-su|thanh-nu/;
// vault: { act, turn: đòn thường thứ mấy, times: lúc trúng từng nhát (0 đến 1) }
export function moveOf(name, vault, hands) {
  const { act } = vault,
    kind = hands === 2 && /chien-binh|ky-sy/.test(name) ? "pole" : "sword";
  vault.move ||= magic.test(name)
    ? act === "bolt"
      ? tables.sword.bolt
      : act === "invoke"
        ? tables.sword.invoke
        : caster
    : /hit|combo|cross/.test(act)
      ? flurry(guards[kind], vault.times || [1], vault.turn || 0)
      : tables[kind][act];
  return vault.move;
}
