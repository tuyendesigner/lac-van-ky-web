// Giáp rời dựng bằng Blender: assets/<nhân vật>/giap/bac-01.glb tới bac-10.glb và than-lot.glb.
// Mỗi ô trang bị thay đúng phần trang phục gốc của nó; ô trống hoặc chưa tải xong thì giữ đồ gốc.
import * as T from "three";
import { arrived, forge, temper } from "./arms.js";
import { dye, rankOf } from "./gear.js";
const owners = new Set(["hiep-sy"]);
// [vị trí trong look, ô trên mẫu gốc, tên lưới trong tệp giáp]
const parts = [
  [1, "armor", "Than"],
  [2, "helm", "Dau"],
  [3, "gloves", "Tay"],
  [4, "boots", "Chan"],
  [7, "", "VongTay"],
];
const kits = new Map();
function fetchKit(name, file) {
  const url = `./assets/${name}/giap/${file}.glb`;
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
        o.userData.fabric = swaps.get(o.material);
        meshes[o.name] = o;
      });
      kit.meshes = meshes;
      arrived();
    })
    .catch((error) => console.warn("Thiếu mẫu giáp " + url, error));
  return kit;
}
export function plating(body, name) {
  if (!owners.has(name)) return null;
  const own = [],
    bones = {},
    worn = {},
    // Mỗi tệp một bộ xương cho mỗi người, các mảnh cùng tệp dùng chung
    rigs = new Map();
  body.traverse((o) => {
    if (o.isBone) bones[o.name] = o;
    if (o.isSkinnedMesh) own.push(o);
  });
  const put = (file, source, rare) => {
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
      dye(source.userData.fabric, 0, null, rare),
    );
    mesh.bind(rigs.get(file), new T.Matrix4());
    mesh.name = source.name + "_" + file;
    mesh.frustumCulled = false;
    mesh.userData.file = file;
    mesh.userData.shared = mesh.userData.plate = true;
    body.add(mesh);
    return mesh;
  };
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
    const swap = (part, key, file, source, rare) => {
      if (worn[part]?.key === key) return;
      worn[part]?.mesh.removeFromParent();
      worn[part] = key ? { key, mesh: put(file, source, rare) } : null;
    };
    let under = null;
    for (const [i, slot, part] of parts) {
      const code = look?.[i] || 0,
        { tier, rare } = rankOf(code || 1),
        file = "bac-" + String(tier + 1).padStart(2, "0");
      // Giáp thân và giáp chân cần lớp lót kín bên trong vì mẫu gốc không có da ở đó
      const lining =
          (slot === "armor" || slot === "boots") && code
            ? ready("than-lot")
            : null,
        meshes = code ? ready(file) : null,
        on = !!meshes?.[part] && (!!lining || !/armor|boots/.test(slot));
      under ||= on && lining?.ThanLot;
      swap(part, on ? code : 0, file, meshes?.[part], rare);
      for (const o of own)
        if (
          slot &&
          (o.userData.slot === slot || (slot === "helm" && o.name === "Toc"))
        )
          o.visible = !on;
    }
    swap("ThanLot", under ? 1 : 0, "than-lot", under, 0);
    for (const [file, rig] of rigs)
      if (!Object.values(worn).some((w) => w?.mesh.userData.file === file)) {
        rig.dispose();
        rigs.delete(file);
      }
  };
}
