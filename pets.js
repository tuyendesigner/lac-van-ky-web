import {
  bolt,
  burning,
  crystal,
  flame,
  hot,
  lumen,
  maps,
  sparks,
  studio,
} from "./glow.js";
import { clone } from "./utils/SkeletonUtils.js";
// Linh thú và vật triệu hồi, mẫu tải từ assets/linh-thu, thiếu thì dựng bằng mã. Mỗi con: animate(giây, đang chạy), strike() khi ra đòn.
// Loài đi bộ có chỗ đứng do máy chủ gửi; loài bay thì game.js cho lượn quanh chủ.
// call(form): Promise trả gltf của mẫu, hoặc null khi tải lỗi
export function createPets(T, call) {
  const paint = (color, extra) =>
      new T.MeshLambertMaterial({ color, flatShading: true, ...extra }),
    lit = (color, opacity = 1) =>
      new T.MeshBasicMaterial({
        color,
        transparent: opacity < 1,
        opacity,
        depthWrite: opacity === 1,
        side: T.DoubleSide,
      }),
    put = (parent, geo, mat, x = 0, y = 0, z = 0) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z);
      parent.add(m);
      return m;
    },
    joint = (parent, x, y, z) => {
      const g = new T.Group();
      g.position.set(x, y, z);
      parent.add(g);
      return g;
    };
  function shade(g, r) {
    const m = put(
      g,
      new T.CircleGeometry(r, 20).rotateX(-Math.PI / 2),
      lit(0x000000, 0.28),
      0,
      0.04,
    );
    return m;
  }
  // Thú bốn chân: sói, gấu
  function beast({ fur, belly, big, stout, snout, ears, tail }) {
    const g = new T.Group(),
      body = joint(g, 0, 0, 0),
      coat = paint(fur),
      pale = paint(belly),
      dark = paint(0x201818),
      eye = lit(0xffd860);
    put(
      body,
      new T.CapsuleGeometry(0.3 * stout, 0.75, 4, 9).rotateX(Math.PI / 2),
      coat,
      0,
      0.78,
    );
    put(body, new T.SphereGeometry(0.36 * stout, 9, 7), coat, 0, 0.86, 0.36);
    put(body, new T.SphereGeometry(0.27 * stout, 8, 6), pale, 0, 0.7, 0.44);
    const head = joint(body, 0, 1.08, 0.72);
    put(head, new T.SphereGeometry(0.25 * stout, 9, 7), coat);
    put(
      head,
      new T.ConeGeometry(0.14 * stout, snout, 7).rotateX(Math.PI / 2),
      pale,
      0,
      -0.05,
      0.2 + snout * 0.4,
    );
    put(
      head,
      new T.SphereGeometry(0.045, 6, 5),
      dark,
      0,
      -0.03,
      0.22 + snout * 0.8,
    );
    for (const s of [-1, 1]) {
      put(
        head,
        new T.SphereGeometry(0.035, 6, 5),
        eye,
        s * 0.12 * stout,
        0.07,
        0.21 * stout,
      );
      const ear = put(
        head,
        ears
          ? new T.ConeGeometry(0.08, 0.26, 5)
          : new T.SphereGeometry(0.095, 7, 5),
        coat,
        s * 0.15 * stout,
        0.24 * stout,
        -0.03,
      );
      ear.rotation.z = -s * 0.15;
    }
    const brush = joint(body, 0, 0.92, -0.62);
    put(
      brush,
      new T.ConeGeometry(0.12, tail, 6).rotateX(Math.PI / 2),
      coat,
      0,
      0,
      -tail * 0.4,
    );
    const legs = [
      [-1, 0.4],
      [1, 0.4],
      [-1, -0.42],
      [1, -0.42],
    ].map(([s, z]) => {
      const leg = joint(body, s * 0.2 * stout, 0.68, z);
      put(leg, new T.CapsuleGeometry(0.085 * stout, 0.42, 3, 6), coat, 0, -0.3);
      put(leg, new T.SphereGeometry(0.1 * stout, 7, 5), dark, 0, -0.6, 0.04);
      return leg;
    });
    shade(g, 0.62 * stout);
    g.scale.setScalar(big);
    let hit = -9;
    g.strike = () => (hit = null);
    g.animate = (t, moving) => {
      hit ??= t;
      const k = Math.max(0, 1 - (t - hit) / 0.38),
        w = t * 13;
      legs.forEach((leg, i) => {
        const swing = moving ? Math.sin(w + (i % 3 ? Math.PI : 0)) * 0.75 : 0;
        leg.rotation.x = swing - (i < 2 ? Math.sin(k * Math.PI) * 1.3 : 0);
      });
      body.position.y = moving
        ? Math.abs(Math.sin(w)) * 0.09
        : Math.sin(t * 2.4) * 0.015;
      body.position.z = Math.sin(k * Math.PI) * 0.6;
      body.rotation.x = -Math.sin(k * Math.PI) * 0.3;
      head.rotation.x = Math.sin(k * Math.PI) * 0.5 + Math.sin(t * 1.7) * 0.05;
      brush.rotation.set(0.5, Math.sin(t * 6) * 0.3, 0);
    };
    return g;
  }
  // Chim ưng sải cánh
  function hawk(feather, tip, glow) {
    const g = new T.Group(),
      coat = paint(
        feather,
        glow && { emissive: glow, emissiveIntensity: 0.55 },
      ),
      dark = paint(tip, glow && { emissive: glow, emissiveIntensity: 0.3 });
    put(g, new T.CapsuleGeometry(0.12, 0.38, 4, 8).rotateX(Math.PI / 2), coat);
    put(g, new T.SphereGeometry(0.12, 8, 6), paint(0xf4ead0), 0, 0.07, 0.32);
    put(
      g,
      new T.ConeGeometry(0.045, 0.14, 5).rotateX(Math.PI / 2 + 0.4),
      paint(0xe8a020),
      0,
      0.04,
      0.45,
    );
    for (const s of [-1, 1])
      put(
        g,
        new T.SphereGeometry(0.022, 5, 4),
        lit(0x201008),
        s * 0.08,
        0.11,
        0.38,
      );
    const fan = new T.Shape();
    fan.moveTo(0, 0);
    fan.lineTo(-0.2, -0.45);
    fan.lineTo(0, -0.52);
    fan.lineTo(0.2, -0.45);
    const rear = put(
      g,
      new T.ShapeGeometry(fan).rotateX(Math.PI / 2),
      dark,
      0,
      0,
      -0.22,
    );
    rear.material = dark.clone();
    rear.material.side = T.DoubleSide;
    const wing = new T.Shape();
    wing.moveTo(0, 0.16);
    wing.quadraticCurveTo(0.45, 0.34, 0.95, 0.1);
    for (let i = 0; i < 6; i++) {
      wing.lineTo(0.98 - i * 0.16, -0.24 + (i % 2) * 0.08 - (5 - i) * 0.02);
    }
    wing.lineTo(0, -0.2);
    const sheet = new T.ShapeGeometry(wing).rotateX(Math.PI / 2),
      cloth = coat.clone();
    cloth.side = T.DoubleSide;
    const wings = [-1, 1].map((s) => {
      const j = joint(g, s * 0.07, 0.05, 0.05);
      put(j, sheet, cloth).scale.set(s, 1, -1);
      return j;
    });
    g.scale.setScalar(1.15);
    g.strike = () => {};
    g.animate = (t) => {
      const flap = Math.sin(t * 11) * 0.55 + 0.12;
      wings[0].rotation.z = -flap;
      wings[1].rotation.z = flap;
    };
    return g;
  }
  // Hình người: người sắt, linh hồn, thiên thần
  function figure({ skin, trim, glow, big, bulk, wings, legs, halo, ghost }) {
    const g = new T.Group(),
      body = joint(g, 0, 0, 0),
      coat = paint(skin, {
        ...(ghost && { transparent: true, opacity: 0.88 }),
        ...(glow && { emissive: glow, emissiveIntensity: ghost ? 0.5 : 0.1 }),
      }),
      plate = paint(trim, ghost && { emissive: glow, emissiveIntensity: 0.4 }),
      eye = lit(glow);
    put(
      body,
      new T.CylinderGeometry(0.3 * bulk, 0.2 * bulk, 0.62, 8),
      coat,
      0,
      1.2,
    );
    put(
      body,
      new T.IcosahedronGeometry(0.15 * bulk, 0),
      eye,
      0,
      1.28,
      0.2 * bulk,
    );
    const head = joint(body, 0, 1.68, 0);
    put(
      head,
      new T.IcosahedronGeometry(0.17 + bulk * 0.03, ghost ? 2 : 1),
      coat,
    );
    for (const s of [-1, 1])
      put(
        head,
        new T.SphereGeometry(0.032, 6, 4),
        eye,
        s * 0.075,
        0.02,
        0.17 + bulk * 0.03,
      );
    const arms = [-1, 1].map((s) => {
      const arm = joint(body, s * 0.34 * bulk, 1.42, 0);
      put(arm, new T.IcosahedronGeometry(0.15 * bulk, 1), plate);
      put(
        arm,
        new T.CylinderGeometry(0.075 * bulk, 0.1 * bulk, 0.6, 7),
        coat,
        0,
        -0.32,
      );
      put(arm, new T.IcosahedronGeometry(0.12 * bulk, 0), plate, 0, -0.66);
      return arm;
    });
    const feet = legs
      ? [-1, 1].map((s) => {
          const leg = joint(body, s * 0.16 * bulk, 0.86, 0);
          put(
            leg,
            new T.CylinderGeometry(0.1 * bulk, 0.13 * bulk, 0.7, 7),
            coat,
            0,
            -0.38,
          );
          put(
            leg,
            new T.BoxGeometry(0.22 * bulk, 0.14, 0.34 * bulk),
            plate,
            0,
            -0.78,
            0.05,
          );
          return leg;
        })
      : [];
    if (!legs)
      put(
        body,
        new T.ConeGeometry(0.36 * bulk, 1.05, 9, 1, true),
        coat,
        0,
        0.55,
      );
    const fans = [];
    if (wings) {
      const s = new T.Shape();
      s.moveTo(0, 0);
      s.quadraticCurveTo(0.4, 0.75, 1.15, 0.8);
      for (let i = 0; i < 5; i++)
        s.lineTo(1.02 - i * 0.2, 0.32 - i * 0.12 - (i % 2) * 0.1);
      const sheet = new T.ShapeGeometry(s);
      for (const k of [-1, 1]) {
        const fan = joint(body, k * 0.1, 1.3, -0.18);
        put(fan, sheet, lit(wings, 0.82)).scale.x = k;
        fans.push([fan, k]);
      }
    }
    const ring =
      halo &&
      put(
        head,
        new T.TorusGeometry(0.2, 0.022, 6, 24).rotateX(Math.PI / 2),
        lit(halo),
        0,
        0.33,
      );
    if (legs) shade(g, 0.5 * bulk);
    g.scale.setScalar(big);
    let hit = -9;
    g.strike = () => (hit = null);
    g.animate = (t, moving) => {
      hit ??= t;
      const k = Math.max(0, 1 - (t - hit) / 0.42),
        punch = Math.sin(k * Math.PI),
        w = t * 9;
      arms.forEach((arm, i) => {
        const s = i ? 1 : -1;
        arm.rotation.x =
          (moving && legs ? Math.sin(w) * s * 0.6 : 0) -
          punch * (i ? 2.1 : 0.8);
        arm.rotation.z = s * (legs ? 0.14 : 0.35 + Math.sin(t * 2) * 0.08);
      });
      feet.forEach(
        (leg, i) =>
          (leg.rotation.x = moving ? Math.sin(w + i * Math.PI) * 0.65 : 0),
      );
      body.position.y = legs
        ? moving
          ? Math.abs(Math.sin(w)) * 0.06
          : 0
        : Math.sin(t * 2.2) * 0.1;
      body.rotation.x = punch * 0.3 + (moving ? 0.1 : 0);
      for (const [fan, s] of fans)
        fan.rotation.y = s * (0.35 + Math.sin(t * 5) * 0.3);
      if (ring) ring.rotation.y = t;
    };
    return g;
  }
  // Kiếm ảo: nửa lửa nửa băng
  function sword() {
    const g = new T.Group(),
      turn = joint(g, 0, 0, 0),
      s = new T.Shape();
    s.moveTo(0, 1.15);
    s.lineTo(0.11, 0.9);
    s.lineTo(0.09, 0);
    s.lineTo(-0.09, 0);
    s.lineTo(-0.11, 0.9);
    const flat = new T.ShapeGeometry(s);
    for (const [r, hue] of [
      [0, 0x9ff0ff],
      [Math.PI / 2, 0xffa050],
    ])
      put(turn, flat, lit(hue, 0.92)).rotation.y = r;
    put(turn, new T.BoxGeometry(0.42, 0.07, 0.09), paint(0xf0c040));
    put(
      turn,
      new T.CylinderGeometry(0.035, 0.035, 0.3, 6),
      paint(0x30604c),
      0,
      -0.18,
    );
    turn.rotation.x = Math.PI / 2;
    let hit = -9;
    g.strike = () => (hit = null);
    g.animate = (t) => {
      hit ??= t;
      const k = Math.max(0, 1 - (t - hit) / 0.42);
      turn.rotation.x = Math.PI / 2 + Math.sin(t * 3) * 0.15 + k * 6.28;
      turn.rotation.y = t * 2.4;
    };
    return g;
  }
  // Tiểu quỷ lửa: ngọn lửa có mặt, cháy bập bùng
  function ember() {
    const g = new T.Group(),
      body = joint(g, 0, 0, 0),
      tongues = [];
    for (const [r, h, hue, o] of [
      [0.46, 1.5, 0xff4a10, 0.8],
      [0.33, 1.15, 0xff9a20, 0.9],
      [0.2, 0.8, 0xffe880, 1],
    ])
      tongues.push(
        put(
          body,
          new T.SphereGeometry(r, 9, 9).applyMatrix4(
            new T.Matrix4().makeScale(1, h / (r * 2), 1),
          ),
          lit(hue, o),
          0,
          0.62,
          (0.46 - r) * 0.9,
        ),
      );
    for (let i = 0; i < 5; i++)
      tongues.push(
        put(
          body,
          new T.ConeGeometry(0.15, 0.75, 6),
          lit(i % 2 ? 0xff7a18 : 0xffb030, 0.85),
          Math.cos(i * 1.257) * 0.26,
          1.22,
          Math.sin(i * 1.257) * 0.2,
        ),
      );
    for (const s of [-1, 1]) {
      put(
        body,
        new T.SphereGeometry(0.065, 7, 5),
        lit(0x3a0800),
        s * 0.13,
        0.86,
        0.46,
      );
      tongues.push(
        put(
          body,
          new T.ConeGeometry(0.13, 0.55, 6),
          lit(0xff7a18, 0.9),
          s * 0.52,
          0.66,
          0.12,
        ),
      );
    }
    shade(g, 0.5);
    let hit = -9;
    g.strike = () => (hit = null);
    g.animate = (t, moving) => {
      hit ??= t;
      const k = Math.sin(Math.max(0, 1 - (t - hit) / 0.4) * Math.PI);
      tongues.forEach((o, i) => {
        o.scale.y = 1 + Math.sin(t * (9 + i) + i * 2) * 0.14;
        o.scale.x = 1 + Math.sin(t * (7 + i) + i) * 0.07;
      });
      body.position.set(
        0,
        Math.abs(Math.sin(t * (moving ? 11 : 3))) * (moving ? 0.22 : 0.06),
        k * 0.8,
      );
      body.rotation.x = (moving ? 0.22 : 0) + k * 0.3;
      body.scale.setScalar(1 + k * 0.3);
    };
    return g;
  }
  // Cầu từ trường: lõi sáng, ba vòng thép xoay
  function sphere() {
    const g = new T.Group();
    put(g, new T.IcosahedronGeometry(0.2, 2), lit(0xc8ffff));
    put(g, new T.IcosahedronGeometry(0.3, 2), lit(0x38d8e8, 0.4));
    const rings = [0x8aa0b0, 0x50ffe0, 0x8aa0b0].map((hue, i) => {
      const o = put(
        g,
        new T.TorusGeometry(0.42 + i * 0.07, 0.028, 6, 28),
        i % 2 ? lit(hue) : paint(hue),
      );
      o.rotation.set(i, i * 2, 0);
      return o;
    });
    g.strike = () => {};
    g.shot = { hue: 0x40e0ff, zap: true };
    g.animate = (t) =>
      rings.forEach((o, i) => o.rotation.set(t * (2 + i), t * (1.4 - i), i));
    return g;
  }
  const spirit = (look, shot) => () => {
    const g = figure({ bulk: 0.8, ghost: true, ...look });
    g.shot = shot;
    g.hand = 1;
    return g;
  };
  const forms = {
    sword,
    ember,
    sphere,
    golem: () =>
      figure({
        skin: 0x6c7480,
        trim: 0xb08038,
        glow: 0x50ffc0,
        big: 1.25,
        bulk: 1.5,
        legs: true,
      }),
    bear: () =>
      beast({
        fur: 0x6a4020,
        belly: 0xb88850,
        big: 1.45,
        stout: 1.45,
        snout: 0.26,
        ears: false,
        tail: 0.2,
      }),
    muspel: spirit(
      {
        skin: 0xa8d8f8,
        trim: 0xf0fcff,
        glow: 0x4aa8ff,
        big: 0.72,
        wings: 0xd0f0ff,
        halo: 0xffffff,
      },
      { hue: 0x6ac0ff },
    ),
    ramiel: spirit(
      {
        skin: 0x58d8a0,
        trim: 0xf0ffe0,
        glow: 0x18b878,
        big: 0.85,
        wings: 0xb0ffd8,
        halo: 0xffe060,
      },
      { hue: 0x9affc0, zap: true },
    ),
    hawk: () => hawk(0x8a5a2c, 0x4a2c14),
    goldhawk: () => hawk(0xf0b028, 0xc07810, 0xffa010),
    wolf: () =>
      beast({
        fur: 0x5c6878,
        belly: 0xc8ccd0,
        big: 1.15,
        stout: 1,
        snout: 0.34,
        ears: true,
        tail: 0.7,
      }),
  };
  const walks = new Set(["wolf", "bear", "golem", "ember"]),
    shots = {
      sphere: { hue: 0x40e0ff, zap: true },
      muspel: { hue: 0x6ac0ff },
      ramiel: { hue: 0x9affc0, zap: true },
    };
  // Mẫu Blender đặt tên vật liệu theo lớp sáng cần phủ; vật liệu dùng chung cho mọi con cùng loài
  const dressed = new Map(),
    once = (key, build) =>
      dressed.get(key) || (dressed.set(key, build()), dressed.get(key));
  function dress(mesh, form) {
    const { material } = mesh,
      kind = material.name.split(".")[0],
      colored = !!mesh.geometry.attributes.color;
    if (kind.startsWith("TinhThe")) {
      const gem = {
          ...gems[form],
          ...(kind === "TinhTheMin" && { facet: 0.2 }),
          // Khuôn mặt đục hơn và giữ nhiều màu gốc cho rõ mắt môi
          ...(kind === "TinhTheMat" && { facet: 0.1, body: 0.9, keep: 0.85 }),
        },
        coat = once(material, () => [
          crystal(material, colored, gem, true),
          crystal(material, colored, gem),
        ]),
        back = mesh.clone();
      // Mặt trong là lưới thứ hai chung hình, chung xương, vẽ trước mặt ngoài
      if (back.isSkinnedMesh) back.bind(mesh.skeleton, mesh.bindMatrix);
      back.material = coat[0];
      back.renderOrder = -1;
      back.userData.shared = true;
      back.frustumCulled = false;
      mesh.material = coat[1];
      return back;
    }
    mesh.material = once(material, () => {
      if (kind === "Lua") return flame(material);
      if (kind === "ThanLua") return burning(material, colored);
      if (kind === "Set") return bolt(gems[form].hue, 0xffffff);
      if (!material.isMeshStandardMaterial || !material.metalnessMap)
        return material;
      // Kim loại cần thứ để phản chiếu
      const m = material.clone();
      m.envMap = studio();
      m.envMapIntensity = 0.8;
      return m;
    });
    // Lửa và sét vẽ sau thân, tinh thể
    if (kind === "Lua" || kind === "Set") mesh.renderOrder = 1;
    return null;
  }
  // core: độ sáng trong lõi, keep: phần màu gốc giữ lại, body: độ đục
  const gems = {
      hawk: { hue: 0x3cb4ff, tip: 0xf0ffff, keep: 0.1, body: 0.46 },
      goldhawk: { hue: 0xffa81c, tip: 0xfffbe0, keep: 0.12, body: 0.48 },
      muspel: { hue: 0x6aa4ff, tip: 0xf4fbff, keep: 0.2, body: 0.46 },
      ramiel: { hue: 0x2ce0a0, tip: 0xf4ffe0, keep: 0.18, body: 0.46 },
      sword: { hue: 0x4cc0ff, tip: 0xf0ffff, keep: 0.1, body: 0.42 },
      sphere: {
        hue: 0x3a90ff,
        tip: 0xe4fbff,
        keep: 0.05,
        body: 0.26,
        core: 0.2,
        solid: false,
      },
    },
    // số hạt, bán kính, thấp, cao, bay lên, cỡ, màu đầu, màu sau
    dust = {
      hawk: [16, 0.9, -0.25, 0.3, 0.1, 0.12, 0x8fe0ff, 0xffffff],
      goldhawk: [20, 1, -0.25, 0.35, 0.1, 0.13, 0xffc050, 0xfff4c0],
      muspel: [26, 0.8, -0.9, 0.9, 0.35, 0.14, 0x8fc0ff, 0xffffff],
      ramiel: [26, 0.9, -0.9, 0.9, 0.35, 0.14, 0x6affc0, 0xf4ffd0],
      sword: [44, 0.34, -0.3, 0.8, 0.45, 0.12, 0x7fd8ff, 0xff8a20],
      sphere: [24, 0.55, -0.45, 0.45, 0.05, 0.11, 0x7fc0ff, 0xffffff],
      ember: [46, 0.42, 0.1, 1.5, 0.9, 0.05, 0xffc040, 0xff3a08],
    };
  // Chim ưng và thiên sứ có quầng sáng và vệt đốm sáng bay theo sau; hình dự phòng thì thân lumen
  const lights = {
      hawk: [0x4fd8ff, 0xf0ffff, 1.5],
      goldhawk: [0xffa818, 0xfffbe0, 1.7],
      muspel: [0x4a9cff, 0xf4fbff, 2.4],
      ramiel: [0x20e09a, 0xfaffd8, 2.8],
      sword: [0x7fc8ff, 0xffffff, 1.5],
      sphere: [0x4a90ff, 0xffffff, 1.9],
    },
    beams = {};
  function radiant(form, g, modelled) {
    const [hue, tip, wide] = lights[form],
      beam = (beams[form] ||= {
        body: lumen(hue, tip),
        halo: hot(
          new T.SpriteMaterial({
            map: maps.flare,
            color: hue,
            transparent: true,
            opacity: 0.5,
            blending: T.AdditiveBlending,
            depthWrite: false,
            fog: false,
          }),
        ),
      });
    g.traverse((m) => {
      if (!m.isMesh) return;
      // Vật liệu dùng chung cho mọi con cùng loài nên không bỏ theo từng con
      if (!modelled) m.material = beam.body;
      m.userData.shared = true;
    });
    const mote = (size) => {
        const o = new T.Sprite(beam.halo);
        o.userData.shared = true;
        o.scale.setScalar(size);
        g.add(o);
        return o;
      },
      angel = form === "muspel" || form === "ramiel",
      halo = mote(wide),
      tail = Array.from({ length: 9 }, () => mote(0.001)),
      path = [],
      move = g.animate;
    halo.position.y = angel ? 0.25 : 0;
    let mark = 0;
    g.animate = (t, moving) => {
      move(t, moving);
      halo.scale.setScalar(wide * (1 + Math.sin(t * 3.4) * 0.1));
      if (t - mark > 0.045) {
        mark = t;
        path.unshift(g.position.clone());
        path.length = Math.min(path.length, tail.length);
      }
      // Lõi quả cầu là quầng sáng nằm trong khối tinh thể
      halo.material.opacity = form === "sphere" ? 0.42 : modelled ? 0.26 : 0.5;
      g.updateMatrixWorld();
      tail.forEach((o, i) => {
        if (!path[i]) return;
        o.position.copy(g.worldToLocal(path[i].clone()));
        o.scale.setScalar(
          (angel ? 0.6 : 0.75) * (1 - i / tail.length) * (0.8 + (i % 3) * 0.2),
        );
      });
    };
    return g;
  }
  // Mẫu Blender với năm hoạt ảnh Idle, Run, Attack, Summon, Death
  function living(form, { scene, animations }) {
    const g = new T.Group(),
      root = clone(scene),
      mixer = new T.AnimationMixer(root),
      acts = Object.fromEntries(
        animations.map((c) => [c.name, mixer.clipAction(c)]),
      );
    for (const n of ["Attack", "Summon"]) {
      acts[n].setLoop(T.LoopOnce, 1);
      acts[n].clampWhenFinished = true;
    }
    g.add(root);
    // Khung bao của lưới có xương tính theo tư thế, nên xương phải đúng chỗ trước khi đo chiều cao
    g.updateMatrixWorld(true);
    const backs = [];
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.frustumCulled = false;
      const back = dress(o, form);
      if (back) backs.push([o.parent, back]);
      o.userData.shared = true;
    });
    for (const [parent, back] of backs) parent.add(back);
    if (dust[form])
      g.add(sparks(dust[form], form === "sword", form === "ember"));
    if (walks.has(form)) shade(g, form === "ember" ? 0.6 : 0.8);
    let current = null,
      last = null;
    const turn = (name, fade = 0.14) => {
      const next = acts[name].reset().play();
      if (current && current !== next) next.crossFadeFrom(current, fade, false);
      current = next;
    };
    turn("Summon");
    g.shot = shots[form];
    g.strike = () => turn("Attack", 0.06);
    g.animate = (t, moving) => {
      const loop = moving ? "Run" : "Idle",
        busy =
          (current === acts.Attack || current === acts.Summon) &&
          current.isRunning();
      if (!busy && current !== acts[loop]) turn(loop);
      mixer.update(last === null ? 0 : Math.min(0.1, Math.max(0, t - last)));
      last = t;
    };
    return g;
  }
  const models = new Map();
  return {
    // Trả null khi mẫu chưa tải xong, gọi lại ở khung hình sau
    make(form) {
      if (!models.has(form)) {
        models.set(form, undefined);
        call(form).then((gltf) => models.set(form, gltf));
      }
      const gltf = models.get(form);
      if (gltf === undefined) return null;
      const g = gltf ? living(form, gltf) : forms[form]();
      return lights[form] ? radiant(form, g, Boolean(gltf)) : g;
    },
    // Loài đi bộ đứng trên đất, còn lại bay quanh chủ
    walks,
  };
}
