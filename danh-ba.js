// Danh sách người và boss trong bản đồ: chọn tên là tự đi tới.
// Dùng: const book = directory(host, world, { nameOf: (boss) => tên, onFolk: (npc) => {}, onBoss: (boss) => {} });
//       book.show("folk" hoặc "boss", số thứ tự nơi đang đứng, số thứ tự thành quê)
import { make } from "./gate.js";
// Các nút lọc: [chữ trên nút, các id trong world.folk]; mục Khác là mọi việc không có ở các nút trên
const jobs = [
  ["Thợ rèn", ["smith"]],
  ["Chủ kho", ["vault"]],
  ["Thuốc", ["healer", "alchemist"]],
  ["Kỹ năng", ["trial"]],
  ["Nhiệm vụ", ["elder", "scribe"]],
  ["Dịch chuyển", ["teleport"]],
  ["Khác", []],
];
const known = jobs.flatMap(([, ids]) => ids);
export function directory(host, world, { nameOf, onFolk, onBoss }) {
  // Vân Môn vùng nào cũng có và đã thấy trên bản đồ, nên chỉ liệt kê người thật
  const folk = world.folk
      .filter((f) => !f.gate)
      .map((f) => ({
        npc: f,
        island: world.islands.findIndex((i) => i.code === f.city),
      })),
    bosses = [...world.lairs].sort((a, b) => a.lv - b.lv);
  let filter = null;
  const row = (title, note, pick) => {
    const b = make("button", "", { type: "button", onclick: pick });
    b.append(make("b", title), make("small", note));
    return b;
  };
  function drawFolk(here, home) {
    const chips = make("div", "", { className: "chips" });
    for (const [text, ids] of [["Tất cả", null], ...jobs]) {
      const b = make("button", text, {
        type: "button",
        onclick() {
          filter = ids;
          drawFolk(here, home);
        },
      });
      b.setAttribute("aria-pressed", String(filter === ids));
      chips.append(b);
    }
    const fits = ({ npc }) =>
      !filter ||
      (filter.length ? filter.includes(npc.id) : !known.includes(npc.id));
    // Nơi đang đứng lên đầu, rồi tới thành quê, rồi theo thứ tự vùng
    const rank = (n) => (n === here ? -2 : n === home ? -1 : n),
      groups = new Map();
    for (const one of folk.filter(fits))
      groups.set(one.island, [...(groups.get(one.island) || []), one]);
    const list = make("div", "", { className: "list" });
    for (const n of [...groups.keys()].sort((a, b) => rank(a) - rank(b))) {
      list.append(
        make("h3", world.islands[n].name + (n === here ? " · đang ở đây" : "")),
      );
      for (const { npc } of groups.get(n))
        list.append(row(npc.name, npc.who, () => onFolk(npc, n)));
    }
    host.replaceChildren(chips, list);
  }
  function drawBosses(here) {
    const list = make("div", "", { className: "list" });
    for (const [title, own] of [
      ["Boss theo vùng", bosses.filter((o) => !o.epic)],
      ["Boss thế giới", bosses.filter((o) => o.epic)],
    ]) {
      list.append(make("h3", title));
      for (const o of own)
        list.append(
          row(
            nameOf(o),
            "Cấp " +
              o.lv +
              " · " +
              world.islands[o.island].name +
              (o.island === here ? " · đang ở đây" : "") +
              (o.b ? " · hiện ra khi hạ đủ 3 quái" : ""),
            () => onBoss(o),
          ),
        );
    }
    host.replaceChildren(list);
  }
  return {
    show(page, here, home) {
      (page === "boss" ? drawBosses : drawFolk)(here, home);
      host.scrollTop = 0;
    },
  };
}
