// Đòn chém, xoay kiếm và ngã gục của Hiệp Sĩ, dựng từ hướng thật của cánh tay và lưỡi kiếm.
// Nắm tay xoay kéo theo kiếm nên chuôi luôn nằm trong lòng bàn tay.
import * as T from "three";
const V = (a) => new T.Vector3(...a).normalize();
// Hướng theo thân: +x là bên trái nhân vật, +y là lên, +z là phía trước.
const guard = {
  up: [-0.42, -0.9, 0.05],
  fore: [-0.12, -0.35, 0.95],
  blade: [-0.3, 0.85, 0.45],
  upL: [0.4, -0.9, 0.12],
  foreL: [0.1, -0.5, 0.85],
  yaw: -0.15,
  pitch: 0.05,
  step: 0,
};
const clips = {
  // Bổ chéo từ vai phải xuống hông trái
  Attack: [
    0.5,
    [
      [0, {}],
      [
        0.28,
        {
          up: [-0.8, 0.4, -0.25],
          fore: [-0.15, 0.85, -0.45],
          blade: [0.1, 0.25, -0.96],
          upL: [0.45, -0.4, 0.8],
          foreL: [0, 0.1, 1],
          yaw: -0.62,
          pitch: -0.12,
          step: 0.3,
        },
      ],
      [
        0.42,
        {
          up: [-0.5, 0.45, 0.72],
          fore: [-0.05, 0.6, 0.8],
          blade: [-0.2, 0.85, 0.45],
          yaw: -0.1,
          pitch: 0.08,
          step: 0.85,
        },
      ],
      [
        0.55,
        {
          up: [0.05, -0.15, 1],
          fore: [0.28, -0.25, 0.92],
          blade: [0.45, -0.15, 0.9],
          upL: [0.75, -0.6, -0.25],
          foreL: [0.7, -0.5, 0.4],
          yaw: 0.42,
          pitch: 0.24,
          step: 1,
        },
      ],
      [
        0.7,
        {
          up: [0.42, -0.6, 0.7],
          fore: [0.75, -0.5, 0.45],
          blade: [0.85, -0.5, -0.05],
          upL: [0.8, -0.55, -0.35],
          foreL: [0.75, -0.55, 0.2],
          yaw: 0.72,
          pitch: 0.26,
          step: 0.9,
        },
      ],
      [1, {}],
    ],
  ],
  // Chém ngang trở lại từ trái sang phải
  Attack2: [
    0.5,
    [
      [0, {}],
      [
        0.28,
        {
          up: [0.5, -0.1, 0.8],
          fore: [0.85, 0.3, 0.25],
          blade: [0.55, 0.45, -0.7],
          upL: [0.7, -0.7, 0],
          foreL: [0.5, -0.4, 0.75],
          yaw: 0.68,
          pitch: 0.08,
          step: 0.3,
        },
      ],
      [
        0.43,
        {
          up: [0.15, 0, 1],
          fore: [0.35, 0.05, 0.95],
          blade: [0.6, 0.08, 0.8],
          yaw: 0.2,
          pitch: 0.14,
          step: 0.9,
        },
      ],
      [
        0.55,
        {
          up: [-0.35, -0.05, 0.95],
          fore: [-0.3, 0, 0.95],
          blade: [-0.35, 0, 0.94],
          upL: [0.6, -0.75, -0.3],
          foreL: [0.5, -0.6, 0.5],
          yaw: -0.25,
          pitch: 0.18,
          step: 1,
        },
      ],
      [
        0.7,
        {
          up: [-0.85, -0.15, 0.45],
          fore: [-0.9, 0.05, 0.3],
          blade: [-0.9, 0.15, -0.4],
          upL: [0.45, -0.85, -0.3],
          yaw: -0.62,
          pitch: 0.1,
          step: 0.85,
        },
      ],
      [1, {}],
    ],
  ],
  // Lấy đà, vung kiếm dang ngang; thân xoay hai vòng ở classic.js
  Skill: [
    0.85,
    [
      [0, {}],
      [
        0.18,
        {
          up: [0.45, -0.3, 0.8],
          fore: [0.85, 0.05, 0.4],
          blade: [0.8, 0.3, -0.5],
          yaw: 0.6,
          pitch: 0.2,
          step: 0.3,
        },
      ],
      [
        0.32,
        {
          up: [-0.92, -0.1, 0.35],
          fore: [-0.95, 0, 0.3],
          blade: [-0.98, 0.02, 0.18],
          upL: [0.92, -0.15, 0.1],
          foreL: [0.9, 0.1, 0.3],
          yaw: -0.2,
          pitch: 0.12,
          step: 0.6,
        },
      ],
      [
        0.8,
        {
          up: [-0.92, -0.1, 0.35],
          fore: [-0.95, 0, 0.3],
          blade: [-0.98, 0.02, 0.18],
          upL: [0.92, -0.15, 0.1],
          foreL: [0.9, 0.1, 0.3],
          yaw: -0.2,
          pitch: 0.12,
          step: 0.6,
        },
      ],
      [1, {}],
    ],
  ],
  // Trúng đòn, khuỵu gối, ngã ngửa, kiếm rời tay nằm bên cạnh
  Death: [
    1.15,
    [
      [0, {}],
      [
        0.18,
        {
          up: [-0.75, -0.5, 0.35],
          fore: [-0.7, -0.1, 0.7],
          blade: [-0.6, 0.2, 0.75],
          upL: [0.7, -0.5, 0.5],
          foreL: [0.2, 0, 1],
          yaw: 0.35,
          pitch: 0.4,
          kneel: 0.35,
        },
      ],
      [
        0.45,
        {
          up: [-0.8, -0.55, 0.1],
          fore: [-0.75, -0.6, 0.25],
          blade: [-0.9, -0.1, 0.4],
          upL: [0.85, -0.45, 0.2],
          foreL: [0.6, -0.5, 0.6],
          yaw: 0.2,
          pitch: -0.1,
          kneel: 1,
          fall: 0.12,
        },
      ],
      [
        0.74,
        {
          up: [-0.92, 0.25, -0.15],
          fore: [-0.8, 0.55, -0.1],
          blade: [-0.9, 0.42, -0.08],
          upL: [0.85, 0.45, -0.1],
          foreL: [0.65, 0.75, 0],
          yaw: 0.12,
          pitch: -0.12,
          kneel: 0.45,
          fall: 1.05,
        },
      ],
      [
        0.86,
        {
          up: [-0.92, -0.2, -0.12],
          fore: [-0.85, 0.2, -0.05],
          blade: [-0.95, 0.3, -0.06],
          upL: [0.8, 0.45, -0.16],
          foreL: [0.55, 0.82, -0.05],
          yaw: 0.08,
          pitch: 0,
          kneel: 0.25,
          fall: 0.95,
        },
      ],
      [
        1,
        {
          up: [-0.9, -0.35, -0.2],
          fore: [-0.85, -0.1, -0.12],
          blade: [-0.98, 0.15, -0.06],
          upL: [0.78, 0.5, -0.2],
          foreL: [0.45, 0.88, -0.1],
          yaw: 0.08,
          pitch: 0,
          kneel: 0.3,
          fall: 1,
        },
      ],
    ],
  ],
};
// Hai vòng xoay của Trảm Nguyệt
export const whirl = (t) => {
  const k = Math.min(1, Math.max(0, (t - 0.22) / 0.6));
  return k * k * (3 - 2 * k) * Math.PI * 4;
};
const smooth = (t) => t * t * (3 - 2 * t);
function sample(keys, t) {
  let i = 1;
  while (keys[i][0] < t && i < keys.length - 1) i++;
  const [a, from] = keys[i - 1],
    [b, to] = keys[i],
    k = smooth(Math.min(1, Math.max(0, (t - a) / (b - a)))),
    p = { ...guard, fall: 0, kneel: 0, ...from },
    q = { ...guard, fall: 0, kneel: 0, ...to },
    out = {};
  for (const n in p)
    out[n] = Array.isArray(p[n])
      ? V(p[n]).lerp(V(q[n]), k).normalize()
      : p[n] + (q[n] - p[n]) * k;
  return out;
}
export function knightClips(scene) {
  scene.updateMatrixWorld(true);
  const bone = (n) => scene.getObjectByName(n);
  const names =
    "Root Pelvis Chest Head UpperR ForeR HandR Sword UpperL ForeL HandL ThighL ShinL FootL ThighR ShinR FootR".split(
      " ",
    );
  const bones = Object.fromEntries(names.map((n) => [n, bone(n)]));
  if (names.some((n) => !bones[n])) throw Error("Thiếu xương Hiệp Sĩ");
  const rest = new Map(
    names.map((n) => [
      n,
      [bones[n].quaternion.clone(), bones[n].position.clone()],
    ]),
  );
  const at = (b) => b.getWorldPosition(new T.Vector3());
  // Trục lưỡi kiếm và trục từng khúc tay ở thế nghỉ, theo hệ của xương
  const axis = (b, tip) =>
    at(tip)
      .sub(at(b))
      .normalize()
      .applyQuaternion(b.getWorldQuaternion(new T.Quaternion()).invert());
  const along = {
    UpperR: axis(bones.UpperR, bones.ForeR),
    ForeR: axis(bones.ForeR, bones.HandR),
    UpperL: axis(bones.UpperL, bones.ForeL),
    ForeL: axis(bones.ForeL, bones.HandL),
  };
  // Xương Blender chạy dọc trục y; lưỡi kiếm là trục y của xương Sword
  const bladeInHand = new T.Vector3(0, 1, 0).applyQuaternion(
    bones.Sword.quaternion,
  );
  const world = new T.Quaternion(),
    parent = new T.Quaternion(),
    turn = new T.Quaternion();
  function aim(b, local, dir) {
    b.updateWorldMatrix(true, false);
    b.getWorldQuaternion(world);
    turn.setFromUnitVectors(local.clone().applyQuaternion(world), dir);
    b.parent.getWorldQuaternion(parent).invert();
    b.quaternion.copy(parent.multiply(turn.multiply(world)));
  }
  function spin(b, x, y, z = 0) {
    b.updateWorldMatrix(true, false);
    b.getWorldQuaternion(world);
    b.parent.getWorldQuaternion(parent).invert();
    b.quaternion.copy(
      parent.multiply(
        turn.setFromEuler(new T.Euler(x, y, z, "YXZ")).multiply(world),
      ),
    );
  }
  const hip = at(bones.Pelvis).y;
  const lift = new T.Vector3();
  const out = [],
    paths = {};
  for (const name in clips) {
    const [length, keys] = clips[name],
      steps = 40,
      path = [],
      times = [],
      quats = Object.fromEntries(names.map((n) => [n, []])),
      roots = [];
    for (let s = 0; s <= steps; s++) {
      const t = s / steps,
        p = sample(keys, t);
      for (const n of names) {
        bones[n].quaternion.copy(rest.get(n)[0]);
        bones[n].position.copy(rest.get(n)[1]);
      }
      scene.updateMatrixWorld(true);
      const step = p.step || 0,
        kneel = p.kneel;
      spin(bones.Pelvis, 0, p.yaw * 0.3);
      spin(bones.ThighL, -0.5 * step - 1.1 * kneel, 0, 0.05 * step);
      spin(bones.ShinL, 0.42 * step + 1.75 * kneel, 0);
      spin(bones.ThighR, 0.34 * step - 0.75 * kneel, 0, -0.12 * kneel);
      spin(bones.ShinR, 0.2 * step + 1.5 * kneel, 0);
      spin(bones.Chest, p.pitch, p.yaw * 0.7);
      spin(bones.Head, -p.pitch * 0.6, -p.yaw * 0.6 + 0.5 * p.fall, 0);
      aim(bones.UpperR, along.UpperR, p.up);
      aim(bones.ForeR, along.ForeR, p.fore);
      aim(bones.HandR, bladeInHand, p.blade);
      aim(bones.UpperL, along.UpperL, p.upL);
      aim(bones.ForeL, along.ForeL, p.foreL);
      spin(bones.Root, -1.5 * p.fall, 0);
      // Khuỵu gối thì hông hạ, nằm thì lưng chạm đất
      lift.set(
        0,
        -hip * 0.42 * kneel * (1 - p.fall) - 0.05 * step + 0.2 * p.fall,
        0.12 * step,
      );
      bones.Root.parent.getWorldQuaternion(parent).invert();
      lift.applyQuaternion(parent);
      const size = bones.Root.parent.getWorldScale(new T.Vector3()).y;
      // Vệt kiếm: vị trí chuôi và mũi theo từng thời điểm, không phụ thuộc tốc độ khung
      bones.Sword.updateWorldMatrix(true, false);
      const turnBy = name === "Skill" ? whirl(t) : 0;
      for (const y of [0.42, 1.3])
        path.push(
          ...new T.Vector3(0, y / size, 0)
            .applyMatrix4(bones.Sword.matrixWorld)
            .applyAxisAngle(new T.Vector3(0, 1, 0), turnBy),
        );
      times.push(t * length);
      roots.push(
        ...rest
          .get("Root")[1]
          .clone()
          .addScaledVector(lift, 1 / size),
      );
      for (const n of names) quats[n].push(...bones[n].quaternion);
    }
    const tracks = names.map(
      (n) => new T.QuaternionKeyframeTrack(n + ".quaternion", times, quats[n]),
    );
    tracks.push(new T.VectorKeyframeTrack("Root.position", times, roots));
    out.push(new T.AnimationClip(name, length, tracks));
    paths[name] = path;
  }
  for (const n of names) {
    bones[n].quaternion.copy(rest.get(n)[0]);
    bones[n].position.copy(rest.get(n)[1]);
  }
  return { clips: out, paths };
}
