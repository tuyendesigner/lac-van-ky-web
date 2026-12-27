// Giáp rời dựng bằng Blender: assets/<nhân vật>/giap/bac-01.glb tới bac-10.glb, than-lot.glb và than-lot-cao.glb.
// Đầu thăng hạng: assets/<nhân vật>/dau/, xem crest ở cuối tệp.
// Mỗi ô trang bị thay đúng phần trang phục gốc của nó; ô trống hoặc chưa tải xong thì giữ đồ gốc.
import * as T from "three";
import { arrived, forge, temper } from "./arms.js";
import { dye, rankOf } from "./gear.js";
// Các bộ này để lộ mặt, không có lưới Dau: tóc luôn hiện, mũ gốc luôn ẩn
const owners = new Set([
  "hiep-sy",
  "ky-sy",
  "chien-binh",
  "cung-thu",
  "javeliner",
  "phap-su",
  "thanh-nu",
  "ky-su",
]);
// [vị trí trong look, ô trên mẫu gốc, tên lưới trong tệp giáp]
const parts = [
  [1, "armor", "Than"],
  [3, "gloves", "Tay"],
  [4, "boots", "Chan"],
  [7, "", "VongTay"],
];
// Giáp thân và giáp chân cùng từ bậc này trở lên thì dùng lớp lót riêng của bộ bậc cao
const HIGH = 7;
const kits = new Map();
function fetchKit(name, file) {
  const url = `./assets/${name}/${file}.glb`;
  if (kits.has(url)) return kits.get(url);
  const kit = { meshes: null };
  kits.set(url, kit);
  forge
    .loadAsync(url)
    .then((gltf) => {
      const meshes = {},
        swaps = new Map();
      gltf.scene.traverse((o) => {
        if (!o.isSkinnedMesh) return;
        if (!swaps.has(o.material)) swaps.set(o.material, temper(o.material));
        const fabric = (o.userData.fabric = swaps.get(o.material));
        // Lớp lót nép sau da và ủng gốc khi mặc lẻ, không lấm tấm xuyên ra ngoài
        if (o.name === "ThanLot")
          Object.assign(fabric, {
            polygonOffset: true,
            polygonOffsetFactor: 6,
            polygonOffsetUnits: 60,
          });
        meshes[o.name] = o;
      });
      kit.meshes = meshes;
      arrived();
    })
    .catch((error) => console.warn("Thiếu mẫu giáp hoặc đầu " + url, error));
  return kit;
}
// Gắn lưới của tệp rời vào xương nhân vật theo tên
function fitting(body) {
  const bones = {},
    // Mỗi tệp một bộ xương cho mỗi người, các mảnh cùng tệp dùng chung
    rigs = new Map();
  body.traverse((o) => {
    if (o.isBone) bones[o.name] = o;
  });
  const put = (file, source, rare = 0, plus = 0) => {
    if (!rigs.has(file))
      rigs.set(
        file,
        new T.Skeleton(
          source.skeleton.bones.map((b) => bones[b.name]),
          source.skeleton.boneInverses,
        ),
      );
    const mesh = new T.SkinnedMesh(
      source.geometry,
      dye(source.userData.fabric, 0, null, rare, plus),
    );
    mesh.bind(rigs.get(file), new T.Matrix4());
    mesh.name = source.name + "_" + file;
    mesh.frustumCulled = false;
    mesh.userData.file = file;
    mesh.userData.shared = true;
    body.add(mesh);
    return mesh;
  };
  // Bỏ bộ xương của những tệp không còn mảnh nào đang mặc
  const tidy = (used) => {
    for (const [file, rig] of rigs)
      if (!used.has(file)) {
        rig.dispose();
        rigs.delete(file);
      }
  };
  return { put, tidy };
}
export function plating(body, name) {
  if (!owners.has(name)) return null;
  const own = [],
    worn = {},
    { put, tidy } = fitting(body);
  body.traverse((o) => o.isSkinnedMesh && own.push(o));
  for (const o of own) if (o.userData.slot === "helm") o.visible = false;
  let last = "",
    pending = false;
  return (look) => {
    const id = look ? parts.map(([i]) => look[i] || 0).join() : "";
    if (id === last && !pending) return;
    last = id;
    pending = false;
    const ready = (file) => {
      const { meshes } = fetchKit(name, file);
      if (!meshes) pending = true;
      return meshes;
    };
    const swap = (part, key, file, source, rare, plus) => {
      if (worn[part]?.key === key) return;
      worn[part]?.mesh.removeFromParent();
      worn[part] = key ? { key, mesh: put(file, source, rare, plus) } : null;
      if (key) worn[part].mesh.userData.plate = true;
    };
    const high = (i) => look?.[i] && rankOf(look[i]).tier + 1 >= HIGH,
      inner = high(1) && high(4) ? "giap/than-lot-cao" : "giap/than-lot";
    let under = null;
    for (const [i, slot, part] of parts) {
      const code = look?.[i] || 0,
        { tier, rare, plus } = rankOf(code || 1),
        file = "giap/bac-" + String(tier + 1).padStart(2, "0");
      // Giáp thân và giáp chân cần lớp lót kín bên trong vì mẫu gốc không có da ở đó
      const lining =
          (slot === "armor" || slot === "boots") && code ? ready(inner) : null,
        meshes = code ? ready(file) : null,
        on = !!meshes?.[part] && (!!lining || !/armor|boots/.test(slot));
      under ||= on && lining?.ThanLot;
      swap(part, on ? code : 0, file, meshes?.[part], rare, plus);
      for (const o of own)
        if (slot && o.userData.slot === slot) o.visible = !on;
    }
    swap("ThanLot", under ? inner : 0, inner, under, 0);
    tidy(new Set(Object.values(worn).map((w) => w?.mesh.userData.file)));
  };
}
// ---------- Kiểu đầu ----------
// Ba kiểu nằm chung mẫu nhân vật. Hạng I giữ đầu thường, hạng II đội đầu lần 1, từ hạng III đội đầu bậc cao
const heads = ["Toc", "Toc_2", "Toc_3"],
  // Chưa có ảnh gốc cho đầu lần 1 nên hạng II vẫn là đầu thường; khớp headFiles trong items.js
  plain = new Set(["chien-binh", "ky-su"]);
export function crest(body, name) {
  const own = heads.map((n) => body.getObjectByName(n)),
    { put, tidy } = fitting(body);
  let last = "",
    pending = false,
    worn = [];
  return (style = 0, tier = 1) => {
    const id = style + "," + tier;
    if (id === last && !pending) return;
    last = id;
    const n = own[style] ? style : 0,
      rank =
        !owners.has(name) || !(tier > 1)
          ? ""
          : tier > 2
            ? "bac-cao"
            : plain.has(name)
              ? ""
              : "lan-1",
      file = rank && `dau/${rank}-kieu-${n + 1}`,
      meshes = file && fetchKit(name, file).meshes;
    pending = !!file && !meshes;
    // Tệp chưa tải xong thì vẫn hiện tóc thường, không để nhân vật bị trọc
    own.forEach((o, i) => o && (o.visible = !meshes && i === n));
    for (const o of worn) o.removeFromParent();
    worn = Object.values(meshes || {}).map((m) => put(file, m));
    for (const o of worn) o.userData.crest = true;
    tidy(new Set(meshes ? [file] : []));
  };
}
