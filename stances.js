// Thế cầm vũ khí lúc đứng, lúc chạy và ở màn hình đăng nhập. Tay được bẻ khớp bằng mã sau bước
// trộn động tác, nên vũ khí nào cũng nằm đúng lòng bàn tay và hai tay luôn nắm cùng một cán.
import * as T from "three";
import { read } from "./moves.js";
const V = (...a) => new T.Vector3(...a),
  Q = () => new T.Quaternion();
// Tọa độ theo thân nhân vật, tính bằng mét: +x bên trái, +y lên, +z phía trước, gốc ở mặt đất.
// grip: chỗ tay phải nắm (y bỏ trống là chống đuôi vũ khí xuống đất), aim: hướng đầu vũ khí,
// edge: hướng lưỡi, left: tay trái nắm cách tay phải bao xa dọc cán, hoặc một điểm, hoặc "hip"
const hip = { left: [0.27, 1.02, 0.02], poleL: [0.9, -0.1, -0.45] };
const upright = { grip: [-0.36, null, 0.17], aim: [-0.04, 1, 0.02] };
const lunge = {
  legs: [
    [0.34, -0.9, 0.32],
    [0.2, -0.95, -0.12],
    [-0.3, -0.92, 0.02],
    [-0.36, -0.9, -0.22],
  ],
};
const stances = {
  "hiep-sy": {
    1: { idle: { grip: [-0.3, 0.95, 0.24], aim: [0.12, 0.42, 0.9] } },
    2: {
      idle: {
        grip: [-0.1, 1, 0.3],
        aim: [-0.32, 0.62, 0.72],
        left: -0.13,
      },
      hall: { grip: [-0.3, 1.22, 0.24], aim: [-0.2, 0.7, -0.68], ...hip },
    },
  },
  "chien-binh": {
    1: { idle: { grip: [-0.3, 0.95, 0.24], aim: [0.05, 0.6, 0.8] } },
    2: {
      idle: {
        grip: [-0.24, 0.98, 0.24],
        aim: [0.8, 0.55, 0.26],
        edge: [0.4, -0.7, 0.5],
        left: 0.36,
      },
      hall: {
        grip: [-0.3, 1.2, 0.26],
        aim: [-0.2, 0.72, -0.66],
        edge: [-0.6, 0.4, -0.5],
        ...hip,
      },
    },
  },
  "ky-sy": {
    2: {
      idle: {
        grip: [-0.24, 0.98, 0.2],
        aim: [0.84, 0.44, 0.32],
        edge: [-0.35, 0.9, 0.1],
        left: 0.5,
      },
      hall: {
        grip: [-0.3, 0.95, 0.16],
        aim: [0.84, 0.5, 0.22],
        edge: [-0.45, 0.88, 0.05],
        left: 0.62,
        ...lunge,
      },
    },
  },
  javeliner: {
    1: { idle: upright, hall: { ...upright, ...hip } },
  },
  "phap-su": {
    1: { idle: { grip: [-0.3, 1.02, 0.3], aim: [-0.12, 0.92, 0.32] } },
    2: { idle: upright, hall: upright },
  },
  "thanh-nu": {
    1: { idle: { grip: [-0.3, 1.02, 0.3], aim: [-0.12, 0.92, 0.32] } },
    2: { idle: upright, hall: upright },
  },
  "cung-thu": {
    2: {
      idle: { grip: [-0.32, 0.93, 0.16], aim: [-0.1, 0.86, 0.5] },
      run: { grip: [-0.32, 0.98, 0.18], aim: [-0.12, 0.7, 0.7] },
      hall: { grip: [-0.42, 1.16, 0.24], aim: [-0.16, 0.98, 0.1], ...hip },
    },
  },
};
// Kỹ Sư đeo vuốt tay trái: đứng, chạy theo mẫu, chỉ ra chiêu mới theo quỹ đạo, soi gương sang trái
stances["ky-su"] = {};
const POLE_R = [-0.55, -0.55, -0.6],
  POLE_L = [0.55, -0.55, -0.6];
// Hai đầu vũ khí gốc của mẫu, đo trong khung của xương cầm vũ khí
function extent(body, bone) {
  let low = 0;
  const v = V(),
    m = new T.Matrix4();
  body.traverse((o) => {
    if (!o.isSkinnedMesh || o.userData.slot !== "weapon") return;
    const i = o.skeleton.bones.indexOf(bone);
    if (i < 0) return;
    m.copy(o.skeleton.boneInverses[i]).multiply(o.bindMatrix);
    const { position } = o.geometry.attributes;
    for (let k = 0; k < position.count; k += 3)
      low = Math.min(low, v.fromBufferAttribute(position, k).applyMatrix4(m).y);
  });
  return low;
}
// bone: xương vũ khí, angle: góc quay của món quanh cán, held(): { hands, low } của món đang cầm
export function holding(body, name, bone, angle, held) {
  const table = stances[name],
    find = (n) => body.getObjectByName(n),
    arm = (s) => ["upperarm_", "lowerarm_", "hand_"].map((n) => find(n + s)),
    R = arm("r"),
    L = arm("l"),
    legs = ["l", "r"].map((s) =>
      ["thigh_", "calf_", "foot_"].map((n) => find(n + s)),
    ),
    pelvis = find("pelvis"),
    spine = ["spine_01", "spine_02", "spine_03"].map(find),
    head = find("neck_01") || find("Head");
  if (!table || !bone || [...R, ...L].some((o) => !o)) return null;
  const bones = [...R, ...L, ...legs.flat(), ...spine, head, pelvis].filter(
      Boolean,
    ),
    kept = bones.map(Q),
    aimed = Q(),
    seat = V(),
    spin = Q().setFromAxisAngle(V(0, 1, 0), angle),
    frame = Q(),
    size = V(),
    up = V(0, 1, 0);
  let natural = null,
    weight = 0,
    last = null,
    posed = false,
    lowered = false,
    // Chuyển giữa thế thủ và ra đòn: nối từ dáng của khung hình trước
    acting = false,
    fade = 0,
    flat = null;
  const shown = bones.map(Q),
    shownAt = V(),
    fromPose = bones.map(Q),
    fromAt = V();
  // Bàn chân đứng phẳng đo ở thế gốc của mẫu
  body.updateWorldMatrix(true, true);
  const sole = legs.map(([, , foot]) => ({
    turn: body
      .getWorldQuaternion(Q())
      .invert()
      .multiply(foot.getWorldQuaternion(Q())),
    y: body.worldToLocal(foot.getWorldPosition(V())).y,
  }));
  const place = (o) => o.getWorldPosition(V()),
    face = (o) => o.getWorldQuaternion(Q()),
    dir = (a) =>
      V(...a)
        .normalize()
        .applyQuaternion(frame),
    point = (a) => body.localToWorld(V(...a));
  // Đặt hướng thế giới cho một xương
  const orient = (o, q) => {
    o.quaternion.copy(face(o.parent).invert().multiply(q));
    o.updateWorldMatrix(false, true);
  };
  const swing = (o, tip, want) => {
    const from = place(tip).sub(place(o)).normalize();
    orient(o, Q().setFromUnitVectors(from, want).multiply(face(o)));
  };
  // Vươn tay tới điểm to, khuỷu ngả về phía pole
  function stretch([a, b, c], to, pole) {
    const from = place(a),
      one = from.distanceTo(place(b)),
      two = place(b).distanceTo(place(c)),
      way = to.clone().sub(from),
      gap = Math.min(way.length(), (one + two) * 0.985);
    way.normalize();
    const cos = (one * one + gap * gap - two * two) / (2 * one * gap),
      bend = Math.acos(Math.max(-1, Math.min(1, cos))),
      side = pole.clone().addScaledVector(way, -pole.dot(way)).normalize(),
      elbow = way
        .clone()
        .multiplyScalar(Math.cos(bend))
        .addScaledVector(side, Math.sin(bend));
    swing(a, b, elbow);
    swing(b, c, from.addScaledVector(way, gap).sub(place(b)).normalize());
  }
  const handoff = (now) => {
    if (acting === now) return;
    acting = now;
    fade = 1;
    shown.forEach((q, i) => fromPose[i].copy(q));
    fromAt.copy(shownAt);
  };
  // Pha dáng cũ rồi nhớ lại dáng đang hiện
  const settle = (dt) => {
    fade = Math.max(0, fade - dt * 8);
    if (fade) {
      const k = fade * fade * (3 - 2 * fade);
      bones.forEach((o, i) => o.quaternion.slerp(fromPose[i], k));
      pelvis.position.lerp(fromAt, k);
      body.updateWorldMatrix(false, true);
    }
    bones.forEach((o, i) => shown[i].copy(o.quaternion));
    shownAt.copy(pelvis.position);
  };
  // Xoay một xương quanh trục của thân
  const turn = (o, axis, angle) =>
    orient(o, Q().setFromAxisAngle(dir(axis), angle).multiply(face(o)));
  // Đặt tay phải nắm ở want, vũ khí hướng aim, lưỡi về phía edge
  function wieldTo(want, aim, edge, pole) {
    for (let round = 0; round < 3; round++) {
      const off = round ? place(bone).sub(place(R[2])) : V();
      stretch(R, want.clone().sub(off), pole);
      R[2].quaternion.copy(natural);
      R[2].updateWorldMatrix(false, true);
      if (edge) {
        const goal = Q().setFromRotationMatrix(
          new T.Matrix4().makeBasis(edge, aim, edge.clone().cross(aim)),
        );
        aimed.copy(face(R[2])).invert().multiply(face(bone)).multiply(spin);
        orient(R[2], goal.multiply(aimed.invert()));
      } else {
        const shaft = up.clone().applyQuaternion(face(bone));
        orient(R[2], Q().setFromUnitVectors(shaft, aim).multiply(face(R[2])));
      }
    }
  }
  // Tay trái soi gương chỗ nắm của tay phải, cách far dọc cán
  function grasp(aim, far, pole) {
    const chain = bone.parent === R[2] ? bone : bone.parent,
      at = V(-chain.position.x, chain.position.y, chain.position.z),
      axis = up.clone().applyQuaternion(chain.quaternion),
      spot = place(bone).addScaledVector(aim, far * size.y);
    axis.x *= -1;
    for (let round = 0; round < 3; round++) {
      const off = round ? L[2].localToWorld(at.clone()).sub(place(L[2])) : V();
      stretch(L, spot.clone().sub(off), pole);
      L[2].quaternion.copy(kept[5]);
      L[2].updateWorldMatrix(false, true);
      const shaft = axis.clone().applyQuaternion(face(L[2]));
      orient(L[2], Q().setFromUnitVectors(shaft, aim).multiply(face(L[2])));
    }
  }
  const keep = () => {
    bones.forEach((o, i) => kept[i].copy(o.quaternion));
    seat.copy(pelvis.position);
    posed = true;
    body.updateWorldMatrix(true, true);
    body.getWorldQuaternion(frame);
    body.getWorldScale(size);
  };
  return {
    settle,
    // Ra đòn theo quỹ đạo trong moves.js; t là thời gian của động tác, busy khi tay trái cầm khiên, Orb
    act(dt, t, move, busy, spinning) {
      handoff(true);
      weight = 1;
      const now = held();
      keep();
      natural ||= kept[2].clone();
      lowered = true;
      const claw = name === "ky-su",
        s = claw ? -1 : 1,
        [hx, sink, hz] = read(move.hips, t),
        [pitch, turned] = read(move.torso, t),
        twist = turned * s,
        [a1, a2, a3, b1, b2, b3] = read(move.feet, t),
        steps = claw ? [-b1, b2, b3, -a1, a2, a3] : [a1, a2, a3, b1, b2, b3];
      const at = place(pelvis).add(
        V(hx, -sink, hz).multiply(size).applyQuaternion(frame),
      );
      pelvis.position.copy(pelvis.parent.worldToLocal(at));
      pelvis.updateWorldMatrix(false, true);
      for (const o of spine)
        if (o) {
          turn(o, [0, 1, 0], twist / 3);
          turn(o, [1, 0, 0], pitch / 3);
        }
      // Mắt vẫn nhìn mục tiêu dù vai vặn
      if (head) {
        turn(head, [0, 1, 0], -twist * 0.85);
        turn(head, [1, 0, 0], -pitch * 0.6);
      }
      legs.forEach((leg, i) => {
        const [x, y, z] = steps.slice(i * 3, i * 3 + 3),
          // Chân sau nhấc gót
          heel = Math.max(0, Math.min(1, (-z - 0.2) * 4)) + y * 1.4;
        stretch(
          leg,
          point([x, sole[i].y + y + Math.min(1, heel) * 0.07, z]),
          dir([x * 1.2, 0.05, 1]),
        );
        orient(leg[2], frame.clone().multiply(sole[i].turn));
        turn(leg[2], [1, 0, 0], heel * 0.55);
      });
      const pose = read(move.blade, t);
      if (claw) {
        const [x, y, z, ax, ay, az] = pose,
          [px, py, pz] = read(move.palm, t),
          tip = find("middle_01_l");
        stretch(L, point([-x, y, z]), dir(POLE_L));
        if (tip) swing(L[2], tip, dir([-ax, ay, az]));
        if (!busy) stretch(R, point([-px, py, pz]), dir(POLE_R));
        return;
      }
      const aim = dir(pose.slice(3)),
        // Lưỡi đi trước: hướng lưỡi là hướng mũi vũ khí đang quét tới
        a = read(move.blade, t - 0.03),
        b = read(move.blade, t + 0.03),
        reach = 0.8,
        sweep = V(
          b[0] - a[0] + (b[3] - a[3]) * reach,
          b[1] - a[1] + (b[4] - a[4]) * reach,
          b[2] - a[2] + (b[5] - a[5]) * reach + (spinning ? 0.4 : 0),
        ).applyQuaternion(frame);
      sweep.addScaledVector(aim, -sweep.dot(aim));
      flat ||= dir([0, -0.3, 1]);
      if (sweep.length() > 0.12)
        flat.lerp(sweep.normalize(), Math.min(1, dt * 26));
      flat.addScaledVector(aim, -flat.dot(aim));
      if (flat.lengthSq() < 0.01) flat.copy(dir([-1, 0, 0.1]));
      flat.addScaledVector(aim, -flat.dot(aim)).normalize();
      wieldTo(
        point(pose.slice(0, 3)),
        aim,
        flat,
        dir(pose[1] > 1.4 ? [-1, 0.1, -0.2] : POLE_R),
      );
      if (busy) return;
      const two = now.hands === 2 && !/phap-su|thanh-nu/.test(name);
      if (two)
        grasp(
          aim,
          Math.max(name === "hiep-sy" ? -0.13 : -0.3, now.low + 0.05),
          dir(POLE_L),
        );
      else stretch(L, point(read(move.palm, t)), dir([0.8, -0.5, -0.4]));
    },
    undo() {
      if (!posed) return;
      bones.forEach((o, i) => o.quaternion.copy(kept[i]));
      if (lowered) pelvis.position.copy(seat);
      posed = lowered = false;
    },
    // mode: "idle", "run", "hall" hoặc null khi đang ra đòn, ngồi, ngã
    pose(dt, time, mode, busy) {
      // Vừa ra đòn xong thì vào thẳng thế thủ, dáng cũ được nối bằng settle
      if (acting && mode) weight = 1;
      handoff(false);
      const now = held(),
        spec =
          mode &&
          (table[now.hands]?.[mode] ||
            (mode === "hall" && table[now.hands]?.idle));
      if (spec) last = spec;
      // Ra đòn thì nhường ngay cho động tác đánh
      weight = Math.max(0, Math.min(1, weight + (spec ? dt * 5 : -dt * 12)));
      if (!weight || !last) return;
      const plan = last,
        k = weight * weight * (3 - 2 * weight),
        breath = Math.sin(time * 0.0021) * 0.006;
      keep();
      if (plan.legs) {
        // Dang chân rồi hạ người cho hai bàn chân vẫn đứng trên đất
        const feet = legs.map((leg) => face(leg[2])),
          floor = Math.min(...legs.map((leg) => place(leg[2]).y));
        lowered = true;
        legs.forEach((leg, i) => {
          swing(leg[0], leg[1], dir(plan.legs[i * 2]));
          swing(leg[1], leg[2], dir(plan.legs[i * 2 + 1]));
          orient(leg[2], feet[i]);
        });
        const at = place(pelvis);
        at.y += (floor - Math.min(...legs.map((leg) => place(leg[2]).y))) * k;
        pelvis.position.copy(pelvis.parent.worldToLocal(at));
        pelvis.updateWorldMatrix(false, true);
      }
      const aim = dir(plan.aim),
        [x, y, z] = plan.grip,
        want = point([
          x,
          (y ?? Math.max(0.85, Math.min(1.32, 0.02 - now.low))) +
            (y === null ? 0 : breath),
          z,
        ]);
      // Chỗ nắm nằm trong lòng bàn tay, lệch khỏi cổ tay một chút
      natural ||= kept[2].clone();
      const side = plan.edge && dir(plan.edge);
      wieldTo(
        want,
        aim,
        side && side.addScaledVector(aim, -side.dot(aim)).normalize(),
        dir(plan.poleR || POLE_R),
      );
      if (typeof plan.left === "number" && !busy) {
        const far =
          plan.left < 0 ? Math.max(plan.left, now.low + 0.05) : plan.left;
        grasp(aim, far, dir(plan.poleL || POLE_L));
      } else if (Array.isArray(plan.left) && !busy)
        stretch(L, point(plan.left), dir(plan.poleL || POLE_L));
      if (k < 1)
        bones.forEach((o, i) => {
          if (o !== pelvis)
            o.quaternion.copy(kept[i].clone().slerp(o.quaternion, k));
        });
      body.updateWorldMatrix(false, true);
    },
  };
}
export { extent };
