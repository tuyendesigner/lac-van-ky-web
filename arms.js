// Vũ khí, khiên và Orb dựng bằng Blender: assets/vu-khi/*.glb, mỗi tệp mười lưới Bac_01 tới Bac_10.
// Tải khi có người cầm loại đó; chưa tải xong thì vẫn hiện vũ khí gốc của mẫu nhân vật.
import * as T from "three";
import { GLTFLoader } from "./loaders/GLTFLoader.js";
import { dye, rankOf as read, stars } from "./gear.js";
// Chỗ gắn theo assets/vu-khi/GHI-CHU.md: [xương, góc quay Y (độ)], rồi tệp theo số tay cầm
const grips = {
  "hiep-sy": [["VuKhi", -49.6], "hiep-sy-1-tay", "hiep-sy-2-tay"],
  "cung-thu": [["Cung", 138.2], "cung-thu-no", "cung-thu-cung"],
  "phap-su": [["VuKhi", 37.8], "phap-su-1-tay", "phap-su-2-tay"],
  "thanh-nu": [["Gay", 0], "thanh-nu-1-tay", "thanh-nu-2-tay"],
  "chien-binh": [["VuKhi", -49.7], "chien-binh-1-tay", "chien-binh-2-tay"],
  "ky-sy": [["VuKhi", 0], null, "ky-sy-luoi-hai"],
  // Xương Bay ẩn đi lúc lao đã phóng nên gắn vào đó thay vì VuKhi
  javeliner: [["Bay", 42.5], "phi-lao-1-tay", null],
  "ky-su": [["hand_l", -142.3], "ky-su-1-tay", null],
};
const CROSSBOW = {
  at: [-0.022, 0.068, 0.011],
  turn: [-0.03, 0.914, -0.051, 0.401],
};
// Khiên trong xương bàn tay trái; tay phải thì soi gương
const STRAP = { at: [0.021, 0.08, 0.012], turn: [0.639, -0.69, -0.205, 0.27] };
const magic = new Set(["phap-su", "thanh-nu"]);
const V = (...a) => new T.Vector3(...a),
  Q = (...a) => new T.Quaternion(...a);

const kits = new Map(),
  loader = new GLTFLoader();
export { loader as forge };
export const arrived = () => heard();
// Cùng cách chỉnh vật liệu với mẫu nhân vật trong classic.js
export function temper(source) {
  const m = new T.MeshStandardMaterial().copy(source);
  m.metalness *= 0.46;
  if (m.map && !m.emissiveMap) {
    m.emissiveMap = m.map;
    m.emissive.setScalar(0.16);
  }
  return m;
}
let heard = () => {};
// Báo khi có mẫu mới tải xong, để vẽ lại hình trong túi đồ
export const whenArmed = (fn) => (heard = fn);
function fetchKit(file) {
  if (kits.has(file)) return kits.get(file);
  const kit = { tiers: null };
  kits.set(file, kit);
  loader
    .loadAsync("./assets/vu-khi/" + file + ".glb")
    .then((gltf) => {
      const swaps = new Map();
      gltf.scene.updateMatrixWorld(true);
      kit.tiers = Array.from({ length: 10 }, (_, i) => {
        const o = gltf.scene.getObjectByName(
          "Bac_" + String(i + 1).padStart(2, "0"),
        );
        if (!swaps.has(o.material)) swaps.set(o.material, temper(o.material));
        return measure(o, swaps.get(o.material));
      });
      heard();
    })
    .catch((error) => console.warn("Thiếu mẫu vũ khí " + file, error));
  return kit;
}
// Điểm mốc của một món: đỉnh cao nhất, mũi lưỡi, hai mũi vuốt ngoài cùng
function measure(mesh, fabric) {
  const { position } = mesh.geometry.attributes,
    points = [];
  for (let i = 0; i < position.count; i++)
    points.push(
      V().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld),
    );
  const most = (list, f) => list.reduce((a, b) => (f(b) > f(a) ? b : a)),
    top = most(points, (p) => p.y),
    high = points.filter((p) => p.y > top.y * 0.3),
    claws = points.filter((p) => p.y > top.y * 0.8);
  return {
    mesh,
    fabric,
    points,
    top: top.y,
    blade: most(high, (p) => p.x),
    left: most(claws, (p) => -p.x),
    right: most(claws, (p) => p.x),
  };
}
// Đầu vũ khí nơi sinh hiệu ứng, và hai đầu lưỡi để vẽ vệt chém
function reach(name, hands, { top, blade, left, right }) {
  switch (name) {
    case "hiep-sy":
      return [V(0, top, 0), [V(0, top * 0.34, 0), V(0, top, 0)]];
    case "chien-binh":
      return [V(0, top * 0.8, 0), [V(0, top * 0.4, 0), blade]];
    case "ky-sy":
      return [V(0.45, 0.72, -0.08), [V(0.044, 0.858, -0.008), blade]];
    case "ky-su":
      return [V(0, top, 0), [left, right]];
    case "cung-thu":
      return [V(0, hands === 1 ? top : 0, 0)];
    case "javeliner":
      return [V(0, 0.4, 0)];
    default:
      return [V(0, top * (hands === 1 ? 0.68 : 0.76), 0)];
  }
}
function build(kind, code) {
  const { tier, rare } = read(code),
    item = kind.tiers[tier],
    holder = new T.Group(),
    mesh = new T.Mesh(item.mesh.geometry, dye(item.fabric, 0, null, rare));
  item.mesh.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale);
  mesh.name = item.mesh.name;
  mesh.frustumCulled = false;
  mesh.userData.shared = mesh.userData.arms = true;
  holder.add(mesh);
  if (rare === 5)
    holder.add(
      stars("weapon", (a) => {
        const i = (((a + 1) / 2) * (item.points.length - 1)) | 0;
        return item.points[i].toArray();
      }),
    );
  return [holder, item];
}
// Hướng cánh tay cầm khiên, nâng Orb hoặc buông tự nhiên, theo khung của thân; x dương là ra ngoài
const poses = {
  shield: [V(0.7, -0.76, 0.16), V(0.42, -0.1, 0.86)],
  orb: [V(0.38, -0.9, 0.12), V(0.42, 0.12, 0.86)],
  loose: [V(0.3, -0.94, -0.02), V(0.14, -0.88, 0.4)],
};
// paths(edge) dò đường lưỡi vũ khí qua động tác của mẫu, xem sweep trong classic.js
export function armory(body, name, paths) {
  const grip = grips[name];
  if (!grip) return null;
  const find = (n) => body.getObjectByName(n),
    // Kỹ Sư đeo vuốt tay trái nên khiên ở tay phải
    side = name === "ky-su" ? "r" : "l",
    s = side === "l" ? 1 : -1,
    [upper, fore, hand] = ["upperarm_", "lowerarm_", "hand_"].map((n) =>
      find(n + side),
    ),
    own = [];
  body.traverse((o) => {
    if (o.isSkinnedMesh && /weapon|arrow/.test(o.userData.slot)) own.push(o);
  });
  const now = { main: null, off: null };
  let look = null,
    pending = false,
    hands = 0,
    main = null,
    off = null,
    stance = null,
    weight = 0;
  // tip: đầu vũ khí nơi sinh hiệu ứng; far: mũi lưỡi, để vẽ dải sáng bám theo
  const self = { tip: null, far: null, paths: null };
  function apply() {
    pending = false;
    const code = look?.[0] || 0,
      file = code ? grip[(hands = look[6] || 2)] : null,
      kit = file && fetchKit(file);
    if (kit && !kit.tiers) pending = true;
    const key = kit?.tiers ? file + code : "";
    if (now.main !== key) {
      now.main = key;
      main?.removeFromParent();
      main = self.tip = self.far = self.paths = null;
      if (key) {
        const [holder, item] = build(kit, code),
          bow = file === "cung-thu-no",
          bone = find(bow ? "hand_r" : grip[0][0]);
        if (bow) {
          holder.position.set(...CROSSBOW.at);
          holder.quaternion.set(...CROSSBOW.turn);
        } else holder.rotation.y = (grip[0][1] * Math.PI) / 180;
        holder.userData.rest = holder.quaternion.clone();
        bone.add(holder);
        main = holder;
        const [tip, edge] = reach(name, hands, item);
        self.tip = () => holder.localToWorld(tip.clone());
        if (edge) {
          self.far = () => holder.localToWorld(edge[1].clone());
          holder.updateMatrix();
          self.paths = paths(
            file + read(code).tier,
            edge.map((p) => [
              bone.name,
              p.clone().applyMatrix4(holder.matrix).toArray(),
            ]),
          );
        }
      }
      for (const o of own)
        o.visible =
          !key || (o.userData.slot === "arrow" && file === "cung-thu-cung");
      body.userData.armed = !!key;
    }
    const left = look?.[5] || 0,
      kind = magic.has(name) ? "orb" : "khien",
      pack = left ? fetchKit(kind) : null;
    if (pack && !pack.tiers) pending = true;
    const mark = pack?.tiers ? kind + left : "";
    if (now.off !== mark) {
      now.off = mark;
      off?.removeFromParent();
      off = null;
      if (mark) {
        [off] = build(pack, left);
        const [x, y, z] = STRAP.at,
          [a, b, c, d] = STRAP.turn;
        off.position.set(x * s, y, z);
        off.userData.rest = Q(a, b * s, c * s, d);
        off.userData.kind = kind;
        hand.add(off);
      }
    }
    // Mẫu cầm hai tay mà nay cầm một tay thì tay kia không đưa về cán nữa
    stance = off
      ? off.userData.kind === "orb"
        ? "orb"
        : "shield"
      : key && hands === 1 && /hiep-sy|chien-binh|cung-thu/.test(name)
        ? "loose"
        : null;
  }
  self.wear = (next) => {
    const id = next ? next[0] + "," + next[5] + "," + next[6] : "";
    if (id === now.look && !pending) return;
    now.look = id;
    look = next;
    apply();
  };
  // Vũ khí phóng to quanh chỗ nắm
  self.swell = (k) => main?.scale.setScalar(k);
  // ---------- Tư thế tay, gọi quanh bước trộn động tác ----------
  const kept = [Q(), Q()],
    a = V(),
    b = V(),
    want = V(),
    frame = Q(),
    parent = Q(),
    turn = Q(),
    goal = Q(),
    face = Q();
  let posed = false;
  self.undo = () => {
    if (!posed) return;
    upper.quaternion.copy(kept[0]);
    fore.quaternion.copy(kept[1]);
    posed = false;
  };
  // Đặt hướng một món theo khung của thân, không theo cổ tay
  const steady = (holder, k) => {
    holder.parent.getWorldQuaternion(parent);
    goal.copy(parent).invert().multiply(frame).multiply(face);
    holder.quaternion.copy(holder.userData.rest).slerp(goal, k);
  };
  self.pose = (dt, time, { fight, dead, sit }) => {
    if (pending) apply();
    // Pháp sư ra đòn bằng cả tay trái nên lúc đó theo động tác gốc
    const on = stance && !dead && !sit && !(fight && stance === "orb");
    weight = Math.max(0, Math.min(1, weight + (on ? dt : -dt) * 6));
    if (!stance && !off && !(main && name === "cung-thu" && hands === 1))
      return;
    body.updateWorldMatrix(true, false);
    body.getWorldQuaternion(frame);
    if (weight && stance) {
      kept[0].copy(upper.quaternion);
      kept[1].copy(fore.quaternion);
      posed = true;
      upper.updateWorldMatrix(true, false);
      [
        [upper, fore],
        [fore, hand],
      ].forEach(([bone, tip], i) => {
        bone.updateWorldMatrix(false, false);
        tip.updateWorldMatrix(false, false);
        a.setFromMatrixPosition(bone.matrixWorld);
        b.setFromMatrixPosition(tip.matrixWorld);
        want.copy(poses[stance][i]);
        want.x *= s;
        want.normalize().applyQuaternion(frame);
        turn.setFromUnitVectors(b.sub(a).normalize(), want);
        bone.parent.getWorldQuaternion(parent);
        goal
          .copy(parent)
          .invert()
          .multiply(turn)
          .multiply(parent)
          .multiply(bone.quaternion);
        bone.quaternion.slerp(goal, weight);
        bone.updateWorldMatrix(false, false);
      });
    }
    if (off) {
      hand.updateWorldMatrix(true, false);
      if (off.userData.kind === "orb") {
        // Orb lơ lửng thẳng đứng trên lòng bàn tay
        steady(off, dead ? 0 : (face.identity(), 1));
        a.setFromMatrixPosition(hand.matrixWorld);
        b.set(0.03 * s, 0.24 + 0.02 * Math.sin(time * 0.0024), 0.09)
          .applyQuaternion(frame)
          .multiplyScalar(body.scale.x);
        off.position.copy(hand.worldToLocal(a.add(b)));
      } else {
        face.setFromAxisAngle(want.set(0, 1, 0), 0.5 * s);
        steady(off, dead ? 0 : 1);
      }
    }
    if (main && name === "cung-thu" && hands === 1) {
      // Nỏ nằm ngang, mũi hướng về phía trước lúc bắn
      self.aim = Math.max(
        0,
        Math.min(1, (self.aim || 0) + (fight && !dead ? dt : -dt) * 9),
      );
      main.parent.updateWorldMatrix(true, false);
      face.setFromAxisAngle(want.set(1, 0, 0), Math.PI / 2);
      steady(main, self.aim);
    }
  };
  return self;
}
