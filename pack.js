// Hành trang: ô trang bị trên người, thuộc tính và túi đồ.
import { auraOf } from "./glow.js";
const $ = (id) => document.getElementById(id);
const NS = "http://www.w3.org/2000/svg";
// Hình vẽ riêng cho từng loại, khung 24 × 24
const shapes = {
  kiem: "M4 20l3-3M6 14l4 4M8.5 15.5L19 5l1-1-.5 2.5L9.8 16.8z",
  cung: "M7 3c10 3 10 15 0 18M7 3v18M4 12h15M16 9.5l3 2.5-3 2.5",
  truong: "M6 21L15 8M18 3l2.5 3.5L17 9l-3-3.5zM12 5c0 4 3 7 7 7",
  mu: "M4 16c0-7 3-11 8-11s8 4 8 11zM4 16h16v3H4zM12 5v11",
  giap: "M8 3l4 2 4-2 5 4-3 4v10H6V11L3 7zM12 5v16M6 14h12",
  giay: "M8 3h6v10l6 3v4H7zM7 16h7",
  nhan: "M12 9a6 6 0 100 12 6 6 0 000-12M9 5l3-2 3 2-3 4z",
  bua: "M5 3c2 6 5 7 7 7s5-1 7-7M12 10l4 4-4 7-4-7z",
  riu: "M11 3l2 0-1 18-2 0zM13 4c5 0 7 3 7 7-3-1-5-1-7 0zM10 5C6 5 5 7 5 9c2 0 3 0 5 1",
  giao: "M6 22L16 5M17 3C11 1 5 4 3 10c4-3 8-4 13-3z",
  lao: "M3 21L17 7M17 7l-1-3 6-2-2 6zM5 16l3 3",
  "art4-0": "M12 2v9M8 11h8v4H8zM3 21l3-4M12 21v-3M21 21l-3-4M2 17h3M19 17h3",
  "art4-1": "M12 4a8 8 0 108 8M12 20a8 8 0 01-8-8M20 5v7h-7M4 19v-7h7",
  "art4-2": "M4 9c3-7 10-7 13 1M17 10l3-3M17 10l-4-1M14 13h6v4h-6zM3 21h18",
  "art4-3":
    "M12 21C7 17 5 14 6 10c1 1 2 2 3 2-1-4 1-7 4-9 0 4 5 6 5 11 0 3-2 5-6 7z",
  "art4-4": "M12 2l-3 6 4 3-5 4 4 3-2 4M4 9l3 2M20 8l-4 3M4 18l3-1M20 17l-5 1",
  "art5-0": "M2 20L16 6M16 6l1-4 5 0-1 5-5 1zM5 11c4 0 8 4 8 8",
  "art5-1": "M12 12c0-4 7-4 7 1 0 6-14 7-14-1C5 4 18 2 21 9M12 12L3 21",
  "art5-2": "M2 6h15l-3-2m3 2l-3 2M5 12h17l-3-2m3 2l-3 2M2 18h15l-3-2m3 2l-3 2",
  "art5-3": "M12 2l8 3v6c0 5-3 9-8 11-5-2-8-6-8-11V5zM8 9l4 3 4-3M8 13l4 3 4-3",
  "art5-4":
    "M6 21V9l-2 2 2-7 2 7-2-2M12 21V6l-2 2 2-7 2 7-2-2M18 21V9l-2 2 2-7 2 7-2-2",
  "art6-0": "M2 18L18 6M18 6l-1-3 5-1-1 5zM2 11c4-1 6-3 8-6M8 21c4-1 7-3 9-6",
  "art6-1": "M4 4l8 8M12 12V7M12 12H7M15 11v10M11 13l8 6M19 13l-8 6",
  "art6-2":
    "M2 9L12 3M12 3H9M12 3l-1 3M5 15L17 8M17 8h-3M17 8l-1 3M8 21l13-8M21 13h-3M21 13l-1 3",
  "art6-3": "M3 9h11a3 3 0 10-3-3M3 14h16a3 3 0 11-3 3M7 19h4M2 5h4",
  "art6-4":
    "M5 2v10M5 12l-2-3M5 12l2-3M12 5v12M12 17l-2-3M12 17l2-3M19 2v10M19 12l-2-3M19 12l2-3M3 21h18",
  vuot: "M4 21c-1-8 1-14 6-18-2 6-2 10-1 15M11 20c0-8 2-13 7-16-3 6-4 10-3 15M17 20c1-5 2-8 5-10-1 4-1 7-1 9M3 21h19",
  "art7-0": "M4 3c0 7 2 13 6 18M10 3c0 7 2 12 6 17M16 3c0 6 1 10 5 15",
  "art7-1":
    "M12 6a6 6 0 100 12 6 6 0 000-12M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2M12 10v4M10 12h4",
  "art7-2":
    "M2 20L14 8M14 8c-1-4 2-6 5-6-2 2-1 4 0 5 1 1 3 2 5 0 0 3-3 6-7 5M5 14l5 5",
  "art7-3":
    "M6 9h12v11H6zM9 9V5h6v4M12 12l-2 3h4l-2 3M4 5c-2-1-1-3 1-3M20 5c2-1 1-3-1-3",
  "art7-4":
    "M12 8a4 4 0 100 8 4 4 0 000-8M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3M12 5a7 7 0 100 14 7 7 0 000-14",
  "art0-0": "M18 4a9 9 0 100 16A11 11 0 0118 4zM4 5l3 3M3 12h3",
  "art0-1": "M2 20h20M5 20l2-7 3 7M10 20l3-14 3 14M16 20l2-6 2 6",
  "art0-2": "M3 21l5-5M8 12l4 4 9-13zM2 13h4M4 8h5",
  "art0-3": "M12 3c-5 0-5 6-6 11l-2 3h16l-2-3c-1-5-1-11-6-11zM10 20h4M12 1v2",
  "art0-4": "M12 12a3 3 0 103 3M12 5a8 8 0 108 8M4 13a8 8 0 014-7M12 12L20 3",
  "art1-0":
    "M6 3v9l-2-2m2 2l2-2M12 6v12l-2-2m2 2l2-2M18 3v9l-2-2m2 2l2-2M4 21h16",
  "art1-1": "M2 12h18M15 7l6 5-6 5M4 7c3 0 3 10 0 10M9 8c2 0 2 8 0 8",
  "art1-2": "M3 6h13l-2-2m2 2l-2 2M5 12h16l-2-2m2 2l-2 2M3 18h13l-2-2m2 2l-2 2",
  "art1-3": "M2 12c5-8 15-8 20 0-5 8-15 8-20 0zM12 9a3 3 0 100 6 3 3 0 000-6",
  "art1-4":
    "M12 21l-2-7C5 14 2 10 2 4c4 1 7 3 10 7 3-4 6-6 10-7 0 6-3 10-8 10zM12 7V3",
  "art3-0": "M14 2L7 12h5l-3 7 9-11h-5l3-6zM3 21h18M6 18l-2 3M18 18l2 3",
  "art3-1":
    "M12 21C6 16 3 13 3 9a4.5 4.5 0 019-1 4.5 4.5 0 019 1c0 4-3 7-9 12zM12 9v6M9 12h6",
  "art3-2": "M2 5l6 3-2 3 7 1-2 4 9 4M13 12l5-7M8 8l-3 9",
  "art3-3": "M12 2l8 3v6c0 5-3 9-8 11-5-2-8-6-8-11V5zM12 7v9M8 11h8",
  "art3-4":
    "M5 10a4 4 0 011-7 6 6 0 0111 0 4 4 0 012 7zM8 12l-2 5h3l-2 5M14 12l-2 5h4l-2 5",
  "art2-0":
    "M9 10a5.500 5.500 0 105 5M9 10c0-3 3-4 2-8 5 2 7 6 6 9 1 0 2-1 2-2 2 4 0 7-5 6",
  "art2-1": "M2 17c4 3 7-3 5-6s2-7 6-4 0 6 3 7 6-2 5-6M17 6l4 2 1-4M11 6l-1-3",
  "art2-2":
    "M12 2v20M3 7l18 10M21 7L3 17M12 6l-3-2M12 6l3-2M12 18l-3 2M12 18l3 2",
  "art2-3":
    "M12 2c1 4 6 6 6 12a6 6 0 01-12 0c0-3 2-4 3-7 1 1 2 2 2 3 1-2 2-4 1-8zM12 14v5",
  "art2-4":
    "M7 15a3 3 0 10-1 5 3 3 0 001-5zM8 14l5-7M11 16l3-4M18 14a2.500 2.500 0 10-1 4M19 13l3-5M13 3l2-2M17 5l2-3",
  auto: "M4 4l11 11M4 4v3l9 9M20 4L9 15M20 4v3l-9 9M6 14l4 4M18 14l-4 4M7 17l-3 3M17 17l3 3",
  rest: "M12 3a2.5 2.5 0 100 5 2.5 2.5 0 000-5M8 18l1-7c1-2 5-2 6 0l1 7M4 19c3-3 13-3 16 0-3 2-13 2-16 0z",
  team: "M8 4a3 3 0 100 6 3 3 0 000-6M17 6a2.4 2.4 0 100 4.8A2.4 2.4 0 0017 6M2 19c0-8 12-8 12 0zM16 19h6c0-6-4-7-7-5",
  shop: "M4 9h16v11H4zM3 9l2-5h14l2 5c0 2-3 3-4.500 1C13 12 11 12 9.500 10 8 12 3 11 3 9zM10 20v-6h4v6",
  satchel: "M5 9h14l1 11H4zM8 9V7a4 4 0 018 0v2M4.5 14h15M10.5 13h3v3h-3z",
  // Hai mũi tên ngược chiều: đổi kỹ năng trong ô
  trade: "M4 9h13M13 4.5l4.5 4.5L13 13.5M20 16H7M11 11.5L6.5 16l4.5 4.5",
  gear: "M12 8.5a3.5 3.5 0 100 7 3.5 3.5 0 000-7M10.5 2.5h3l.5 3 2 .9 2.5-1.7 2 2-1.7 2.6.9 2 3 .5v2.4l-3 .6-.9 2 1.7 2.5-2 2-2.5-1.7-2 .9-.5 3h-3l-.5-3-2-.9-2.5 1.7-2-2 1.7-2.5-.9-2-3-.6v-2.4l3-.5.9-2L3.500 6.700l2-2L8 6.400l2-.9z",
  pa: "M4 20l3-3M6 14l4 4M8.5 15.5L20 4M20 4l-1 4-9 9",
  ma: "M12 2l2.5 7L22 12l-7.5 3L12 22l-2.5-7L2 12l7.5-3z",
  def: "M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5z",
  crit: "M12 4a8 8 0 100 16 8 8 0 000-16M12 1v6M12 17v6M1 12h6M17 12h6",
  life: "M12 21C4 15 2 11 3 7c2-4 7-3 9 1 2-4 7-5 9-1 1 4-1 8-9 14z",
  dodge: "M3 8h11a3 3 0 10-3-3M3 13h16a3 3 0 11-3 3M3 18h7",
  flow: "M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11z",
  hp: "M10 3h4v4l4 6v6a2 2 0 01-2 2H8a2 2 0 01-2-2v-6l4-6zM7 14h10",
};
Object.assign(shapes, {
  don: "M5 19l3-3M7 14l3 3M8.5 15.5L18 6l1-2-2 1-9.5 9.5",
  no: "M3 8c5-4 13-4 18 0M3 8l9 5 9-5M12 5v16M9 17h6",
  gay: "M8 21l5-13M14 3l3 3-3 4-3-4z",
  phu: "M9 21L14 4M13 6c4-2 7 0 7 4-3-1-6 0-8 1",
  khien: "M12 2l8 3v6c0 5-3 9-8 11-5-2-8-6-8-11V5zM12 6v12M7 10h10",
  orb: "M12 4a7 7 0 100 14 7 7 0 000-14M8 21h8M9 9c1-2 3-2 4-2",
  gang: "M7 21v-8L5 8l2-1 2 4V4h2v6V3h2v7l1-6h2l-1 8 2-2 1 2-4 5v4z",
  bao: "M8 21v-7L6 8c2-3 10-3 12 0l-2 6v7zM8 14h8M12 6v5",
  non: "M3 18h18M6 18L13 3l5 15M8 13h9",
  ao: "M9 3h6l4 6-2 2v10H7V11L5 9zM12 3v18M7 15l-2 6M17 15l2 6",
  hai: "M8 4h5v8c3 0 6 2 7 5v2H6v-7zM6 16h6",
  vong: "M6 4c3-2 9-2 12 0l-2 16c-2 1-6 1-8 0zM6 4c3 2 9 2 12 0M12 8l2 3-2 4-2-4z",
  sheltom: "M12 3l5 6-5 12L7 9zM7 9h10M12 3v18M4 6l2 1M20 6l-2 1",
  stone: "M12 2l7 6-3 13H8L5 8zM5 8h14M12 2L9 8l3 13 3-13z",
});
const empty = {
  helm: ["mu", "non"],
  armor: ["giap", "ao"],
  gloves: ["gang", "bao"],
  boots: ["giay", "hai"],
  shield: ["khien", "orb"],
  bracer: "vong",
  ring: "nhan",
  ring2: "nhan",
  sheltom: "sheltom",
  amulet: "bua",
};
export function icon(name, color) {
  const svg = document.createElementNS(NS, "svg"),
    path = document.createElementNS(NS, "path");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  path.setAttribute("d", shapes[name]);
  path.setAttribute("fill", color + "33");
  path.setAttribute("stroke", color);
  path.setAttribute("stroke-width", "1.6");
  path.setAttribute("stroke-linejoin", "round");
  path.setAttribute("stroke-linecap", "round");
  svg.append(path);
  return svg;
}
// Hàng của từng loại trong assets/trang-bi.webp, cột là bậc; in ra khi chạy blender/bieu_tuong.py.
// Đuôi 3 là gậy riêng của Thánh Nữ. Loại chưa có tranh thì dùng nét vẽ
const plates = Object.fromEntries(
    "giay gang vong nhan khien orb bua stone kiem don cung no truong gay truong3 gay3 riu phu giao lao vuot mu giap non ao"
      .split(" ")
      .map((kind, row) => [kind, row]),
  ),
  sheets = Object.keys(plates).length;
plates.hai = plates.giay;
plates.bao = plates.gang;
// Kiếm và rìu gốc có tranh riêng từng món, vẽ bằng blender/vu_khi_goc.cjs: mười cột, tám hàng
function portrait(art) {
  const el = document.createElement("span");
  el.className = "plate own";
  el.style.backgroundPosition = `${((art % 10) / 9) * 100}% ${(Math.floor(art / 10) / 7) * 100}%`;
  return el;
}
// 335 món có mẫu 3D riêng: tranh chụp từ chính mẫu đó bằng blender/mon.cjs, mười cột, ba mươi tư hàng
function figure(mon) {
  const el = document.createElement("span"),
    i = mon - 1;
  el.className = "plate mon";
  el.style.backgroundPosition = `${((i % 10) / 9) * 100}% ${(Math.floor(i / 10) / 33) * 100}%`;
  return el;
}
// 290 món mặc trên người và đá theo bảng gốc, ghép bằng blender/do_goc.py: mười cột, hai mươi chín hàng
const brief = { hp: "HP", mp: "MP", sp: "STM" };
// Bình thuốc: nút bần, thân thủy tinh, nước màu và vệt sáng
function bottle(color) {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  for (const [d, fill, stroke] of [
    ["M10 2h4v3h-4z", "#a9743c", "#5c3c1a"],
    [
      "M10 5h4v3c3 1 5 4 5 7a7 7 0 01-14 0c0-3 2-6 5-7z",
      "#dfeaf033",
      "#cfdde4",
    ],
    ["M6 13h12c1 5-2 8-6 8s-7-3-6-8z", color, "none"],
    ["M8 14c0 3 1 4 2 5", "none", "#ffffffb0"],
  ]) {
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", d);
    path.style.fill = fill;
    path.style.stroke = stroke;
    path.style.strokeWidth = 1;
    svg.append(path);
  }
  return svg;
}
const HEADS = 290;
function clad(i, tint) {
  const el = document.createElement("span");
  // Từ ô HEADS là giáp đầu, nằm ở tranh riêng; khớp FIRST trong mu.js
  const head = i >= HEADS,
    n = head ? i - HEADS : i;
  el.className = "plate " + (head ? "head" : "worn");
  el.style.backgroundPosition = `${((n % 10) / 9) * 100}% ${(Math.floor(n / 10) / (head ? 7 : 28)) * 100}%`;
  // Đồ riêng của boss thế giới dùng chung tranh, xoay sang màu khác
  if (tint) el.style.filter = `hue-rotate(${tint}deg) saturate(1.4)`;
  return el;
}
function picture(kind, tier, color) {
  if (!(kind in plates) || tier > 9) return icon(kind, color);
  const el = document.createElement("span");
  el.className = "plate";
  el.style.backgroundPosition = `${(tier / 9) * 100}% ${(plates[kind] / (sheets - 1)) * 100}%`;
  return el;
}
// Tranh kỹ năng trong assets/ky-nang.webp: mỗi nghề một hàng theo thứ tự trong skills.js,
// vẽ bằng blender/ky_nang.cjs. Nghề chưa có tranh dùng nét vẽ
const PAINTED = new Set([0, 1, 2, 3, 4, 5, 6, 7]),
  SIGILS = 20,
  SHEETS = 8;
export function emblem(role, i, color, name = "art" + role + "-" + i) {
  if (!PAINTED.has(role)) return icon(name, color);
  const el = document.createElement("i");
  el.className = "sigil";
  el.style.backgroundPosition = `${(i / (SIGILS - 1)) * 100}% ${(role / (SHEETS - 1)) * 100}%`;
  return el;
}
const make = (tag, className, text) => {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
};
// Nhãn của chiêu trong bảng kỹ năng và lúc dùng: phép gọi thú, phép tăng cường
export const labelOf = (a) =>
  a.pet || a.charm ? "Summon" : a.kind === "buff" ? "Buff" : "";
// Một dòng chữ vàng: tên chỉ số và số điểm được cộng hoặc bị trừ
export const worded = (k, v) =>
  words[k] +
  (v < 0 ? " −" : " +") +
  Math.abs(v).toLocaleString("vi-VN") +
  (k === "far"
    ? " m"
    : ["pa", "ma", "def", "mdef", "hp", "mp", "sp", "mpr", "raw"].includes(k)
      ? " điểm"
      : "%");
const words = {
  pa: "Sát thương vật lý",
  ma: "Sát thương phép",
  def: "Phòng thủ",
  mdef: "Phòng thủ phép",
  block: "Chống đỡ",
  crit: "Chí mạng",
  hp: "HP",
  mp: "MP",
  sp: "STM",
  dodge: "Né đòn",
  mpr: "Hồi MP",
  spr: "Hồi STM",
  heal: "Lượng hồi máu",
  hide: "Tầm nhìn của quái",
  ambush: "Đòn phá ẩn thân",
  pierce: "Xuyên phòng thủ",
  speed: "Tốc độ ra đòn",
  raw: "Sát thương mỗi đòn",
  life: "HP",
  absorb: "Giảm sát thương nhận",
  ward: "Giảm sát thương từ xác sống",
  holy: "Sát thương lên xác sống",
  hpr: "Hồi HP mỗi giây",
  beast: "Sức linh thú",
  grace: "Đòn của xác sống hóa HP",
  mirror: "Dội sát thương về xác sống",
  thorn: "Dội sát thương về quái đánh mình",
  swift: "Tốc độ chạy",
  run: "Tốc độ chạy",
  force: "Lực chiến",
  far: "Tầm đánh",
  chill: "Cơ hội làm chậm quái",
};
const passiveIcon = {
  hp: "life",
  mp: "flow",
  sp: "life",
  mpr: "flow",
  spr: "flow",
  heal: "art3-1",
};
const hints = {
  str: (kin) =>
    "Sát thương vật lý, chống đỡ" + (kin === 0 ? ", HP, chí mạng" : ""),
  int: (kin) =>
    "Sát thương phép, phòng thủ phép, MP, hồi MP" +
    (kin === 2 ? ", chống đỡ" : ""),
  dex: (kin) =>
    (kin === 1 ? "Sát thương vật lý, né đòn" : "Né đòn") +
    ", phòng thủ, chí mạng",
  vit: () => "HP, phòng thủ, chống đỡ, STM",
};
// Màu biểu tượng kỹ năng theo nghề
export const tints = [
  "#9cc4ff",
  "#b9ee84",
  "#ff9d5c",
  "#ffe08a",
  "#ff8a78",
  "#7fe8a8",
  "#7fe6e0",
  "#ffb36a",
];
const ranks = ["I", "II", "III", "IV", "V"];
const fine = ["hpr", "mpr", "absorb"];
const rated = (k) => percents.includes(k) || fine.includes(k);
const percents = ["crit", "dodge", "block"];
// Lớp sao lấp lánh phủ lên một ô kỹ năng, chuyển động ở .glint trong index.html
export function glint() {
  const el = document.createElement("i");
  el.className = "glint";
  for (let i = 0; i < 6; i++) el.append(document.createElement("u"));
  return el;
}
export function createPack(
  send,
  rules,
  onLearn = () => {},
  onTravel = () => {},
) {
  let sheet = null,
    me = null,
    chosen = null,
    // Điểm đang chỉnh nhưng chưa áp dụng, và các món đang đánh dấu để tách
    draft = {},
    marked = null,
    // Chỉ số máy chủ tính thử cho nháp đang chỉnh
    glimpse = null,
    art = null,
    // Ô chiêu đang sửa, và đang mở danh sách để đổi hay không
    niche = null,
    swapping = false;
  const drafted = () => Object.values(draft).reduce((a, b) => a + b, 0);
  const family = (key) => key.replace(/\d+$/, "");
  // Thánh Nữ cầm gậy và trượng theo bảng mẫu riêng
  const face = (key) => {
    const kind = family(key);
    return me?.role === 3 && kind + 3 in plates ? kind + 3 : kind;
  };
  // Giống swayOf trong items.js: món này hơn hay kém mức giữa, từ -1 tới 1
  const swayOf = (roll, i) => {
    const { steps } = rules.sway;
    return roll
      ? ((Math.floor((roll - 1) / steps ** Math.min(3, i)) % steps) * 2) /
          (steps - 1) -
          1
      : 0;
  };
  // Thấp nhất và cao nhất của từng chỉ số, cùng món, cùng độ quý và cấp cường hóa
  const spanOf = (item) => {
    const turn = (roll) =>
        Object.fromEntries(
          statsOf([...Array.from({ length: 5 }, (_, i) => item[i] || 0), roll]),
        ),
      low = turn(1),
      high = turn(rules.sway.steps ** 4);
    return (k) => (low[k] < high[k] ? low[k] + "–" + high[k] : "");
  };
  // Giống statsOf trong items.js: nhân độ quý rồi cộng các dòng thêm
  const statsOf = ([key, rare, plus = 0, mix = 0, , roll = 0]) => {
    const { stats, extras, lv, firm } = rules.catalog[key],
      { power, extra } = rules.rarity[rare],
      { main, loose } = rules.sway,
      out = {};
    Object.keys(stats).forEach((k, i) => {
      const z = swayOf(roll, i);
      out[k] =
        k === "run"
          ? stats[k]
          : fine.includes(k)
            ? Math.round(
                stats[k] * (1 + rules.grow[plus]) * (1 + loose * z) * 100,
              ) / 100
            : k === "crit" || k === "block"
              ? Math.round(stats[k] * (firm ? 1 : power) * (1 + loose * z))
              : Math.round(
                  stats[k] * power * (1 + rules.grow[plus]) * (1 + main * z),
                ) + plus;
    });
    for (const [k, v] of extras.slice(0, extra))
      out[k] = (out[k] || 0) + Math.round(v * (1 + loose * swayOf(roll, 3)));
    if (mix) {
      const { stats: list, times } = rules.mixes[mix - 1];
      for (const k of list)
        out[k] =
          (out[k] || 0) +
          Math.round((rules.bonus[k][0] + rules.bonus[k][1] * lv) * times);
    }
    return Object.entries(out);
  };
  // Giống wields trong items.js: đúng loại vũ khí, đúng dòng giáp
  const own = ({ slot, role, line, arms }) =>
    (!arms || arms.includes(arm())) &&
    (role === undefined || role === arm()) &&
    (line === undefined || line === magic()) &&
    (slot !== "shield" || single());
  const magic = () => (kin() === 2 ? 1 : 0),
    single = () =>
      Object.values(rules.catalog).some(
        (d) => d.role === arm() && d.hands === 1,
      );
  const kin = () => rules.roles[me.role].kin,
    arm = () => rules.roles[me.role].arm;
  const fits = (item) => {
    const def = rules.catalog[item[0]];
    return own(def) && me.lv >= def.lv && !lacking(def).length;
  };
  // Giống needs trong items.js: [thuộc tính, cần, đang có]
  const demand = ({ ask }, kind = kin()) => {
    const { own: n = 0, ...out } = ask;
    if (n)
      if (kind === 1) {
        out.dex = Math.round(n * 0.7);
        out.str = Math.round(n * 0.3);
      } else out[kind ? "int" : "str"] = n;
    return Object.entries(out).map(([k, v]) => [k, v, sheet.attrs[k]]);
  };
  const lacking = (def) => demand(def).filter(([, need, have]) => have < need);
  // Các dòng Spec. của món cho nghề nó mang, giống specOf trong items.js
  const specOf = ([key, , , , mark]) => {
    if (!mark) return [];
    const { per, ...out } = rules.catalog[key].spec || {};
    if (per) out.pa = Math.max(1, Math.floor((me.lv / per) * rules.might));
    return Object.entries(out);
  };
  const kindred = (item) => item[4] === me.role + 1;
  const total = (item) =>
    item
      ? [...statsOf(item), ...(kindred(item) ? specOf(item) : [])].reduce(
          (s, [, v]) => s + v,
          0,
        )
      : 0;
  // Tên các nghề mặc được món này
  const wearers = ({ slot, role, line, arms }) =>
    rules.roles.filter(
      (r) =>
        (role === undefined || role === r.arm) &&
        (line === undefined || line === (r.kin === 2 ? 1 : 0)) &&
        (!arms || arms.includes(r.arm)) &&
        (slot !== "shield" ||
          Object.values(rules.catalog).some(
            (d) => d.role === r.arm && d.hands === 1,
          )),
    );
  // Giống seatOf trong items.js: ô món này sẽ vào
  const seatOf = (item) => {
    const { gear } = sheet,
      { slot } = rules.catalog[item[0]];
    if (slot !== "ring" || !gear.ring) return slot;
    return !gear.ring2 || total(gear.ring2) < total(gear.ring)
      ? "ring2"
      : "ring";
  };
  // Giống edge trong items.js
  const edge = (item) => {
    const { gear } = sheet,
      { slot, hands } = rules.catalog[item[0]],
      held = gear.weapon && rules.catalog[gear.weapon[0]].hands;
    if (slot === "shield" && held === 2) return -1;
    if (slot === "weapon" && (held ? held !== hands : hands === 2))
      return (
        total(item) -
        (total(gear.weapon) + total(gear.shield)) * (held ? 1.5 : 1)
      );
    return total(item) - total(gear[seatOf(item)]);
  };
  const better = (item) => fits(item) && edge(item) > 0;
  // Mạnh hơn đồ đang mặc và đúng nghề, kể cả khi chưa đủ cấp
  const promising = (item) => own(rules.catalog[item[0]]) && edge(item) > 0;
  const worth = (item) => rules.catalog[item[0]].tier + 1 + item[1] * 2;
  const refined = (item) => !!(item[2] || item[3]);
  const titled = (item) =>
    rules.catalog[item[0]].name +
    (item[2] ? " +" + item[2] : "") +
    (item[4] ? " · Spec. " + rules.roles[item[4] - 1].name : "");
  // Lò rèn: việc đang làm, món đang chọn, công thức pha, số đá mua một lần
  const craft = { mode: "age", ref: null, mix: 1, many: 1, group: 0 };
  // Nhóm đồ ở lò rèn: [tên, các ô trang bị]
  const groups = [
    ["Vũ khí", ["weapon"]],
    ["Mũ", ["helm"]],
    ["Áo", ["armor"]],
    ["Găng", ["gloves"]],
    ["Giày", ["boots"]],
    ["Khiên, Orb", ["shield"]],
    ["Trang sức", ["bracer", "ring", "ring2", "sheltom", "amulet"]],
  ];
  const picked = { bag: new Set(), vault: new Set() };
  // Túi đồ và kho đứng riêng; ảnh nhân vật mở thuộc tính, kỹ năng và nhiệm vụ
  const alone = {
    pageGear: "Túi đồ",
    pageVault: "Kho chung",
    pageForge: "Lò rèn",
    pageShop: "Cửa hàng",
  };
  // Các quầy của cửa hàng, chuyển qua lại không phải tìm người
  const counters = [
    ["Cửa hàng", "pageShop"],
    ["Lò rèn", "pageForge"],
    ["Kho chung", "pageVault"],
    ["Dịch chuyển", null],
  ];
  function show(page) {
    $("bagTitle").textContent = alone[page] || "Nhân vật";
    $("tabs").hidden = page in alone;
    $("counters").hidden = !counters.some(([, other]) => other === page);
    $("counters").replaceChildren(
      ...counters.map(([text, other]) => {
        const b = make("button", "", text);
        b.setAttribute("aria-pressed", String(other === page));
        b.onclick = () => {
          label("bagNote", "");
          if (other) show(other);
          else onTravel();
        };
        return b;
      }),
    );
    for (const other of $("tabs").children) {
      const on = other.dataset.page === page;
      other.hidden = other.dataset.page in alone;
      other.setAttribute("aria-selected", String(on));
      $(other.dataset.page).hidden = !on;
    }
    render();
  }
  for (const tab of $("tabs").children)
    tab.onclick = () => show(tab.dataset.page);
  function cell(item, onclick) {
    const b = make("button", "cell");
    if (item) {
      const { name } = rules.catalog[item[0]],
        rare = rules.rarity[item[1]];
      b.style.setProperty("--rare", rare.color);
      b.classList.add("full");
      const { art, tier, mon, sheet: at, lv, tint } = rules.catalog[item[0]];
      b.append(
        mon
          ? figure(mon)
          : at !== undefined
            ? clad(at, tint)
            : art === undefined
              ? picture(face(item[0]), tier, rare.color)
              : portrait(art),
      );
      b.setAttribute(
        "aria-label",
        name +
          " · " +
          rare.name +
          " · cần cấp " +
          lv +
          (item[4] ? " · Spec. " + rules.roles[item[4] - 1].name : ""),
      );
      b.append(make("i", "", "Lv " + lv));
      if (item[4]) b.append(make("u", kindred(item) ? "sp on" : "sp", "Spec"));
      if (item[2]) b.append(make("em", "plus", "+" + item[2]));
      const aura = auraOf(item[2]);
      if (aura) {
        b.classList.add("aura");
        b.style.setProperty("--aura", aura.css);
        b.style.setProperty("--blaze", aura.power);
      }
      if (item[3]) b.classList.add("mixed");
      if (!fits(item)) b.classList.add("locked");
      else if (better(item)) b.classList.add("better");
    }
    b.onclick = onclick;
    return b;
  }
  // Nút chọn hết đồ cùng màu, trừ món đã nâng cấp; chạm lần nữa để bỏ chọn
  function tones() {
    const row = make("div", "tones");
    rules.rarity.forEach((rare, n) => {
      const all = sheet.bag.flatMap((item, i) =>
          item[1] === n && !refined(item) ? [i] : [],
        ),
        on = all.length > 0 && all.every((i) => marked.has(i)),
        b = make("button", "", rare.tone + " " + all.length);
      b.style.setProperty("--rare", rare.color);
      b.disabled = !all.length;
      b.setAttribute("aria-pressed", String(on));
      b.setAttribute(
        "aria-label",
        "Chọn hết đồ " + rare.tone.toLowerCase() + ", " + all.length + " món",
      );
      b.onclick = () => {
        for (const i of all) on ? marked.delete(i) : marked.add(i);
        render();
      };
      row.append(b);
    });
    return row;
  }
  // Kho chung: chạm để chọn ở túi hoặc kho rồi chuyển một lượt
  function drawVault() {
    if ($("pageVault").hidden) return;
    $("vaultNote").textContent =
      "Kho dùng chung cho mọi nhân vật của bạn. Chạm để chọn, rồi gửi hoặc lấy.";
    for (const [name, list, size, title, verb, button, field] of [
      ["bag", sheet.bag, rules.bag, "Túi", "Gửi vào kho", "store", "store"],
      [
        "vault",
        sheet.vault,
        rules.vault,
        "Kho",
        "Lấy về túi",
        "fetch",
        "fetch",
      ],
    ]) {
      const chosen = picked[name];
      for (const i of chosen) if (!list[i]) chosen.delete(i);
      $(name + "Room").textContent = title + " " + list.length + " / " + size;
      const b = $(button);
      b.textContent = verb + (chosen.size ? " · " + chosen.size : "");
      b.disabled = !chosen.size;
      b.onclick = () => {
        send({ [field]: [...chosen] });
        chosen.clear();
      };
      const all = $(button + "All");
      all.disabled = !list.length;
      all.onclick = () => {
        if (chosen.size === list.length) chosen.clear();
        else list.forEach((_, i) => chosen.add(i));
        render();
      };
      const keep = $(name + "Cells").scrollTop;
      $(name + "Cells").replaceChildren(
        ...list.map((item, i) => {
          const c = cell(item, () => {
            if (!chosen.delete(i)) chosen.add(i);
            render();
          });
          c.classList.toggle("picked", chosen.has(i));
          c.setAttribute("aria-pressed", String(chosen.has(i)));
          return c;
        }),
        ...(list.length ? [] : [make("p", "", "Trống")]),
      );
      $(name + "Cells").scrollTop = keep;
    }
  }
  // Ô vật phẩm xếp chồng: bình thuốc hoặc đá
  function stack(key, { name, color }, art, count, potion) {
    const b = make("button", "cell stack");
    b.style.setProperty("--tint", color + "55");
    b.classList.toggle("none", !count);
    b.classList.toggle("chosen", chosen?.key === key);
    b.append(art, make("span", "many", String(count)));
    if (potion) {
      b.dataset.potion = potion;
      b.append(make("b", "tag", brief[potion]));
    }
    b.setAttribute("aria-label", name + ", có " + count);
    b.onclick = () => {
      if (!marked) chosen = { key };
      render();
    };
    return b;
  }
  // Thông tin một ô vật phẩm
  function supply(box, key) {
    const potion = rules.potions[key],
      { name, color, n } = potion || rules.stones[key],
      title = make("strong", "", name);
    title.style.color = color;
    box.append(title);
    if (!potion) {
      box.append(
        make("small", "", "Có " + sheet.stones[n - 1]),
        make(
          "p",
          "",
          n === rules.sigil
            ? "Dùng ở lò rèn để đổi Spec. hoặc quay lại chỉ số trang bị."
            : "Chạm một trang bị rồi bấm Cường hóa để dùng ngay trong túi. Pha trộn thì mở Cửa hàng, quầy Lò rèn.",
        ),
      );
      return;
    }
    const b = make("button", "", "Dùng");
    b.id = "useFlask";
    b.disabled = !me[potion.field];
    b.onclick = () => send({ use: key });
    box.append(
      make("small", "", "Có " + me[potion.field] + " / " + me.hold + " bình"),
      make("p", "", "Hồi 35% " + brief[key] + ", ít nhất 40 điểm."),
      b,
    );
  }
  // Từng chỉ số của món, so với món đang mặc ở ô đó; ranged là ghi cả mức thấp nhất và cao nhất
  function versus(item, worn, ranged = true) {
    const def = rules.catalog[item[0]],
      old = Object.fromEntries(worn ? statsOf(worn) : []);
    const list = make("ul"),
      span = spanOf(item);
    for (const [k, v] of statsOf(item)) {
      const li = make(
          "li",
          "",
          words[k] + ": " + v.toLocaleString("vi-VN") + (rated(k) ? "%" : ""),
        ),
        change = v - (old[k] || 0);
      if (ranged && span(k)) li.append(make("small", "", " (" + span(k) + ")"));
      if (worn && change)
        li.append(
          make(
            "em",
            change > 0 ? "up" : "down",
            (change > 0 ? " ▲" : " ▼") + +Math.abs(change).toFixed(2),
          ),
        );
      list.append(li);
    }
    // Vòng tay quyết định mang được bao nhiêu bình thuốc mỗi loại
    if (def.slot === "bracer") {
      const room = rules.pouches[def.tier],
        li = make("li", "", "Mang " + room + " bình mỗi loại"),
        change = worn ? room - me.hold : 0;
      if (change)
        li.append(
          make(
            "em",
            change > 0 ? "up" : "down",
            (change > 0 ? " ▲" : " ▼") + Math.abs(change),
          ),
        );
      list.append(li);
    }
    return list;
  }
  // Cấp và chỉ số phải có, kèm số đang có; món nghề khác thì ghi theo nghề đầu tiên dùng được
  function terms(def) {
    const mine = own(def),
      who = wearers(def),
      asked = make("p", "asks"),
      need = make("div", "need");
    asked.append(
      make(
        "span",
        me.lv < def.lv ? "lack" : "",
        "Cấp " + def.lv + " (bạn cấp " + me.lv + ")",
      ),
      ...(mine ? demand(def) : demand(def, who[0]?.kin)).map(
        ([k, need, have]) =>
          make(
            "span",
            mine && have < need ? "lack" : "",
            rules.attributes[k] +
              " " +
              need +
              (mine ? " (bạn có " + have + ")" : ""),
          ),
      ),
    );
    if (!demand(def, who[0]?.kin).length)
      asked.append(make("span", "", "Không cần chỉ số"));
    need.append(
      make("b", "", "Yêu cầu để trang bị"),
      asked,
      make(
        "small",
        mine ? "" : "lack",
        "Dùng cho: " +
          (who.length === rules.roles.length
            ? "mọi nhân vật"
            : who.map((r) => r.name).join(", ")),
      ),
    );
    return need;
  }
  function detail() {
    const box = $("detail");
    box.replaceChildren();
    if (marked) {
      const tro = [...marked].reduce((s, i) => s + worth(sheet.bag[i]), 0),
        ok = make(
          "button",
          "",
          "Tách " + marked.size + " món (+" + tro + " gold, đá)",
        ),
        no = make("button", "", "Hủy");
      ok.id = "scrapOk";
      ok.disabled = !marked.size;
      ok.onclick = () => {
        send({ salvage: [...marked] });
        marked = null;
        render();
      };
      no.onclick = () => {
        marked = null;
        render();
      };
      box.append(
        make(
          "p",
          "",
          "Chọn cả một màu, hoặc chạm từng món. Số trong ngoặc là gold nhận được.",
        ),
        tones(),
      );
      const strong = [...marked].filter((i) => promising(sheet.bag[i])).length;
      if (strong)
        box.append(
          make(
            "p",
            "warn",
            "Có " + strong + " món mạnh hơn đồ đang mặc trong số này.",
          ),
        );
      box.append(ok, no);
      return;
    }
    if (chosen?.key) return supply(box, chosen.key);
    const item =
      chosen && (chosen.slot ? sheet.gear[chosen.slot] : sheet.bag[chosen.i]);
    if (!item) {
      box.append(
        make(
          "p",
          "",
          "Chạm một món để xem. Mũi tên xanh là món tốt hơn đồ đang mặc.",
        ),
      );
      return;
    }
    const def = rules.catalog[item[0]],
      rare = rules.rarity[item[1]],
      title = make("strong", "", titled(item));
    title.style.color = rare.color;
    if (chosen.aging) {
      const back = make("button", "", "Quay lại");
      back.id = "ageBack";
      back.onclick = () => {
        chosen.aging = false;
        render();
      };
      box.append(title);
      temper(box, item, chosen.slot || chosen.i);
      box.append(back);
      return;
    }
    box.append(
      title,
      make(
        "small",
        "",
        rules.slots[def.slot] +
          " · " +
          (def.hands
            ? ["", "Một tay · ", "Hai tay · "][def.hands]
            : def.line !== undefined && def.slot !== "shield"
              ? ["Chiến binh · ", "Pháp sư · "][def.line]
              : "") +
          rare.tone +
          " · " +
          rare.name +
          (item[3]
            ? " · Pha " +
              rules.mixes[item[3] - 1].name +
              " " +
              rules.mixes[item[3] - 1].grade
            : ""),
      ),
    );
    const worn = !chosen.slot && sheet.gear[seatOf(item)];
    box.append(versus(item, worn));
    // Spec.: chỉ đúng nghề nhận thêm, nghề khác thấy mờ
    if (item[4]) {
      const on = kindred(item),
        name = rules.roles[item[4] - 1].name,
        part = make("div", on ? "spec" : "spec off"),
        rows = make("ul");
      for (const [k, v] of specOf(item))
        rows.append(
          make(
            "li",
            "",
            // Ở đây hồi MP là phần trăm, không phải số điểm
            k === "mpr"
              ? "Hồi MP +" + v.toLocaleString("vi-VN") + "%"
              : worded(k, v),
          ),
        );
      part.append(
        make("b", "", "Spec. " + name),
        make(
          "small",
          "",
          on ? " · đang hợp với bạn" : " · chỉ " + name + " nhận",
        ),
        rows,
      );
      box.append(part);
    }
    box.append(terms(def));
    if (def.specs) {
      const more = make("details", "origin"),
        rows = make("dl");
      def.specs.forEach((v, i) => {
        if (v) rows.append(make("dt", "", rules.labels[i]), make("dd", "", v));
      });
      more.append(
        make("summary", "", "Thông số Priston Tale gốc"),
        make("small", "", "Để tham khảo, chưa tính vào sức mạnh trong game."),
        rows,
      );
      box.append(more);
    }
    const act = (text, message) => {
      const b = make("button", "", text);
      b.onclick = () => {
        send(message);
        chosen = null;
      };
      box.append(b);
      return b;
    };
    const plus = item[2] || 0,
      top = plus >= rules.ages.length,
      age = make(
        "button",
        "",
        top ? "Đã đạt +" + plus : "Cường hóa +" + (plus + 1),
      );
    age.id = "ageOpen";
    age.disabled = top;
    age.onclick = () => {
      chosen.aging = true;
      render();
      box.scrollTop = 0;
    };
    box.append(age);
    if (chosen.slot) act("Tháo ra", { unequip: chosen.slot });
    else {
      const b = act("Trang bị", { equip: chosen.i });
      if (!fits(item)) {
        b.disabled = true;
        b.textContent = !own(def)
          ? "Khác nghề"
          : me.lv < def.lv
            ? "Cần cấp " + def.lv
            : "Thiếu " +
              lacking(def)
                .map(
                  ([k, need, have]) => need - have + " " + rules.attributes[k],
                )
                .join(", ");
      }
      act("Tách · " + worth(item) + " gold + đá", {
        salvage: [chosen.i],
      });
    }
  }
  // ---------- Cửa hàng ----------
  // Quầy hàng: [tên, các ô trang bị]; thuốc và đá bán theo số lượng
  const stalls = [
      ...groups.slice(0, -1),
      ["Vòng tay", ["bracer"]],
      ["Nhẫn", ["ring"]],
      ["Bùa", ["amulet"]],
      ["Sheltom", ["sheltom"]],
      ["Thuốc", "flask"],
      ["Đá nâng cấp", "gem"],
    ],
    stall = { kind: 0, key: null, many: 10 };
  function drawShop() {
    if ($("pageShop").hidden) return;
    const box = $("shopBox"),
      [name, what] = stalls[stall.kind],
      gear = Array.isArray(what);
    $("shopKinds").replaceChildren(
      ...stalls.map(([text], i) => {
        const b = make("button", "", text);
        b.setAttribute("aria-pressed", String(stall.kind === i));
        b.onclick = () => {
          stall.kind = i;
          stall.key = null;
          label("bagNote", "");
          render();
        };
        return b;
      }),
    );
    $("shopCells").hidden = !gear;
    box.replaceChildren();
    if (!gear) {
      if (what === "gem") box.append(...stoneRows());
      else box.append(...flaskRows());
      return;
    }
    // Chỉ bày món nghề mình dùng được, từ cấp thấp lên cao
    const list = Object.keys(rules.wares)
      .filter((key) => {
        const def = rules.catalog[key];
        return def && what.includes(def.slot) && own(def);
      })
      .sort((a, b) => rules.catalog[a].lv - rules.catalog[b].lv);
    if (!list.length) {
      $("shopCells").replaceChildren();
      box.append(
        make(
          "p",
          "",
          "Nghề của bạn không dùng loại " + name.toLowerCase() + ".",
        ),
      );
      return;
    }
    // Chọn sẵn món cao cấp nhất đang mặc được
    const first = !list.includes(stall.key),
      top = $("shopCells").scrollTop;
    if (first) stall.key = list.findLast((key) => fits([key, 0])) || list[0];
    $("shopCells").replaceChildren(
      ...list.map((key) => {
        const c = cell([key, 0], () => {
          stall.key = key;
          label("bagNote", "");
          render();
        });
        c.classList.toggle("chosen", key === stall.key);
        c.dataset.key = key;
        return c;
      }),
    );
    if (first) {
      const here = $("shopCells").querySelector(".chosen");
      $("shopCells").scrollTop =
        here.offsetTop - $("shopCells").offsetTop - here.offsetHeight;
    } else $("shopCells").scrollTop = top;
    const item = [stall.key, 0],
      def = rules.catalog[stall.key],
      price = rules.wares[stall.key],
      worn = sheet.gear[seatOf(item)],
      full = sheet.bag.length >= rules.bag,
      poor = me.tro < price,
      row = make("div", "buys");
    for (const [text, wear, off] of [
      ["Mua · " + price + " gold", false, false],
      ["Mua và mặc", true, !fits(item)],
    ]) {
      const b = make("button", wear ? "act" : "", text);
      b.disabled = off || full || poor;
      b.onclick = () => send({ shop: [stall.key, 1], wear });
      row.append(b);
    }
    box.append(
      make("strong", "", def.name),
      make(
        "small",
        "",
        [
          rules.slots[def.slot],
          def.hands && ["", "Một tay", "Hai tay"][def.hands],
          worn ? "so với " + titled(worn) : "ô này đang trống",
        ]
          .filter(Boolean)
          .join(" · "),
      ),
      // Hàng bán luôn đúng mức giữa
      versus(item, worn, false),
      terms(def),
      row,
    );
    if (full || poor)
      box.append(
        make(
          "p",
          "warn",
          full ? "Túi đã đầy." : "Còn thiếu " + (price - me.tro) + " gold.",
        ),
      );
  }
  // Số lượng mua một lần
  function amounts(now, pick) {
    const many = make("div", "picks");
    for (const k of [1, 5, 10]) {
      const b = make("button", "", "× " + k);
      b.setAttribute("aria-pressed", String(now === k));
      b.onclick = () => {
        pick(k);
        render();
      };
      many.append(b);
    }
    return many;
  }
  function flaskRows() {
    return [
      make("p", "", "Mỗi loại mang được " + me.hold + " bình."),
      amounts(stall.many, (k) => (stall.many = k)),
      ...Object.entries(rules.potions).map(([key, potion]) => {
        const n = Math.min(stall.many, Math.max(0, me.hold - me[potion.field])),
          row = make("div", "ware"),
          b = make(
            "button",
            "",
            n ? "× " + n + " · " + n * rules.wares[key] + " gold" : "Đã đầy",
          );
        b.disabled = !n || me.tro < n * rules.wares[key];
        b.setAttribute("aria-label", "Mua " + n + " " + potion.name);
        b.onclick = () => send({ shop: [key, n] });
        row.append(
          bottle(potion.color),
          make("b", "", potion.name),
          make("small", "", "Có " + me[potion.field]),
          b,
        );
        return row;
      }),
    ];
  }
  // ---------- Lò rèn ----------
  const gem = (n) => rules.stones["da" + n];
  // Đá Đổi Spec. không có trong bảng gốc nên dùng nét vẽ
  const gemFace = (n) =>
    rules.gems[n - 1] === undefined
      ? icon("stone", gem(n).color)
      : clad(rules.gems[n - 1]);
  // Đá và gold một việc cần, đỏ là thiếu
  function bill({ cost, gold }) {
    const row = make("div", "bill");
    for (const n in cost) {
      const have = sheet.stones[n - 1] || 0,
        slot = make("div", "socket" + (have < cost[n] ? " lack" : ""));
      slot.append(
        gemFace(n),
        make("b", "", have + "/" + cost[n]),
        make("small", "", gem(n).name),
      );
      row.append(slot);
    }
    row.append(
      make("span", me.tro < gold ? "gem lack" : "gem", gold + " gold"),
    );
    return row;
  }
  const payable = ({ cost, gold }) =>
    me.tro >= gold &&
    Object.entries(cost).every(([n, k]) => sheet.stones[n - 1] >= k);
  // So chỉ số trước và sau nâng cấp
  function compare(before, after) {
    const old = Object.fromEntries(statsOf(before)),
      span = spanOf(after),
      list = make("ul");
    for (const [k, v] of statsOf(after)) {
      const li = make("li", "", words[k] + " " + (old[k] || 0)),
        unit = rated(k) ? "%" : "";
      if (v !== (old[k] || 0)) li.append(make("em", "up", " → " + v + unit));
      if (craft.mode === "spec" && span(k))
        li.append(make("small", "", " (" + span(k) + ")"));
      list.append(li);
    }
    return list;
  }
  // Phần cường hóa một món, dùng chung cho túi đồ và lò rèn. ref là ô đang mặc hoặc vị trí trong túi
  function temper(box, item, ref) {
    const plus = item[2] || 0,
      step = rules.ages[plus];
    if (!step) {
      box.append(
        compare(item, item),
        make("p", "", "Món này đã đạt cấp cao nhất."),
      );
      return;
    }
    const go = make("button", "act", "Cường hóa lên +" + (plus + 1));
    go.disabled = !payable(step);
    go.onclick = () => send({ age: ref, seen: JSON.stringify(item) });
    box.append(
      compare(item, [
        item[0],
        item[1],
        plus + 1,
        item[3] || 0,
        item[4],
        item[5],
      ]),
      bill(step),
      make("p", "sure", "Thành công 100%, không bao giờ hỏng đồ."),
      go,
    );
  }
  // Túi xê dịch (nhặt, tách, tự thay đồ) thì món đang xem đi theo chỗ mới của nó
  function follow(old) {
    if (!old || !Number.isInteger(chosen?.i)) return;
    // Bỏ qua cấp cường hóa vì chính nó vừa có thể đổi
    const print = (item) =>
        item && JSON.stringify(item.map((v, n) => (n === 2 ? 0 : v))),
      was = print(old.bag[chosen.i]);
    if (print(sheet.bag[chosen.i]) === was) return;
    const i = sheet.bag.findIndex((item) => print(item) === was);
    chosen = i < 0 ? null : { ...chosen, i };
  }
  // Bảng mua đá, dùng chung cho lò rèn và cửa hàng
  function stoneRows() {
    const low = me.lv < rules.market,
      out = [];
    out.push(
      make(
        "p",
        "",
        low
          ? "Đạt cấp " + rules.market + " mới được mua đá."
          : "Tách trang bị ra đá đúng bậc của món. Đá bậc 1 đến 10 mua được bằng gold. Đá bậc 11 trở lên và Đá Đổi Spec. chỉ có khi tách đồ quý hoặc hạ trùm, thủ lĩnh.",
      ),
    );
    out.push(amounts(craft.many, (k) => (craft.many = k)));
    for (const stone of Object.values(rules.stones)) {
      const row = make("div", "ware"),
        b = make(
          "button",
          "",
          stone.price
            ? stone.price * craft.many + " gold"
            : "Tách đồ, trùm rơi",
        );
      b.disabled = low || !stone.price || me.tro < stone.price * craft.many;
      b.setAttribute("aria-label", "Mua " + craft.many + " " + stone.name);
      b.onclick = () => send({ buy: [stone.n, craft.many] });
      row.append(
        gemFace(stone.n),
        make(
          "b",
          "",
          (stone.n === rules.sigil ? "" : stone.n + " · ") + stone.name,
        ),
        make("small", "", "Có " + (sheet.stones[stone.n - 1] || 0)),
        b,
      );
      out.push(row);
    }
    return out;
  }
  function drawForge() {
    if ($("pageForge").hidden) return;
    // Rèn tay nghề: ba bậc cộng thẳng vào sức đánh, trước nằm ở hộp thoại của thợ rèn
    const cost = rules.forge[me.rank];
    $("temper").textContent = cost
      ? "Rèn sức đánh +" + (me.rank + 1) + " · " + cost + " gold"
      : "Sức đánh đã rèn tối đa +" + me.rank;
    $("temper").disabled = !cost || me.tro < cost;
    $("temper").onclick = () => send({ action: "smith" });
    const tabs = [
      ["age", "Cường hóa"],
      ["mix", "Pha trộn"],
      ["spec", "Đổi Spec."],
      ["buy", "Mua đá"],
    ];
    $("forgeTabs").replaceChildren(
      ...tabs.map(([mode, text]) => {
        const b = make("button", "", text);
        b.setAttribute("aria-pressed", String(craft.mode === mode));
        b.onclick = () => {
          craft.mode = mode;
          label("bagNote", "");
          render();
        };
        return b;
      }),
    );
    const buying = craft.mode === "buy",
      box = $("forgeBox"),
      at = (ref) =>
        typeof ref === "string" ? sheet.gear[ref] : sheet.bag[ref],
      // Đồ đang mặc đứng trước, rồi tới đồ trong túi
      refs = [
        ...Object.keys(rules.slots).filter((slot) => sheet.gear[slot]),
        ...sheet.bag.keys(),
      ],
      among = (i) =>
        refs.filter((ref) =>
          groups[i][1].includes(rules.catalog[at(ref)[0]].slot),
        ),
      listed = among(craft.group);
    // Luôn có sẵn một món đang chọn để thấy ngay thuộc tính
    if (!listed.includes(craft.ref)) craft.ref = listed[0] ?? null;
    const item = at(craft.ref);
    box.replaceChildren();
    $("forgeCells").hidden = $("forgeGroups").hidden = buying;
    $("forgeGroups").replaceChildren(
      ...groups.map(([text], i) => {
        const b = make("button", "", text),
          count = among(i).length;
        b.append(make("small", "", String(count)));
        b.disabled = !count;
        b.setAttribute("aria-pressed", String(craft.group === i));
        b.onclick = () => {
          craft.group = i;
          craft.ref = null;
          label("bagNote", "");
          render();
        };
        return b;
      }),
    );
    const go = (text, off, message) => {
      const b = make("button", "act", text);
      b.disabled = off;
      b.onclick = () => send(message);
      box.append(b);
    };
    if (buying) {
      box.append(...stoneRows());
      return;
    }
    const top = $("forgeCells").scrollTop;
    $("forgeCells").replaceChildren(
      ...listed.map((ref) => {
        const worn = typeof ref === "string",
          c = cell(at(ref), () => {
            craft.ref = ref;
            label("bagNote", "");
            render();
          });
        c.classList.toggle("chosen", craft.ref === ref);
        if (worn) c.append(make("em", "worn", "Mặc"));
        return c;
      }),
    );
    $("forgeCells").scrollTop = top;
    if (!item) {
      box.append(
        make(
          "p",
          "",
          "Chưa có món nào thuộc nhóm " + groups[craft.group][0] + ".",
        ),
      );
      return;
    }
    const title = make("strong", "", titled(item)),
      plus = item[2] || 0;
    title.style.color = rules.rarity[item[1]].color;
    // Món đang chọn: biểu tượng, tên, loại, đang mặc hay trong túi
    const def = rules.catalog[item[0]],
      head = make("div", "subject"),
      told = make("div");
    told.append(
      title,
      make(
        "small",
        "",
        [
          rules.slots[def.slot],
          rules.rarity[item[1]].tone,
          "Cấp " + def.lv,
          typeof craft.ref === "string" ? "Đang mặc" : "Trong túi",
        ].join(" · "),
      ),
      make(
        "b",
        "",
        craft.mode === "age"
          ? plus < rules.ages.length
            ? "+" + plus + " → +" + (plus + 1)
            : "+" + plus + " · cao nhất"
          : craft.mode === "spec"
            ? item[4]
              ? "Đang là Spec. " + rules.roles[item[4] - 1].name
              : def.spec
                ? "Chưa có Spec."
                : "Loại này không có Spec."
            : item[3]
              ? "Đã pha trộn"
              : "Chưa pha trộn",
      ),
    );
    const badge = cell(item);
    badge.disabled = true;
    head.append(badge, told);
    // Bên phải là hình món sau khi lên cấp, có luôn màu hào quang mới
    if (craft.mode === "age" && plus < rules.ages.length) {
      const after = cell([item[0], item[1], plus + 1, item[3], item[4]]);
      after.disabled = true;
      after.classList.add("after");
      head.append(after);
    }
    box.append(head);
    if (craft.mode === "age") {
      temper(box, item, craft.ref);
      return;
    }
    if (craft.mode === "spec") {
      const { stat, any, pick } = rules.respec,
        able = wearers(def).map((r) => rules.roles.indexOf(r)),
        others = able.filter((role) => role + 1 !== item[4]);
      box.append(
        make("h3", "", "Quay lại chỉ số"),
        compare(item, item),
        make(
          "p",
          "",
          "Trong ngoặc là mức thấp nhất và cao nhất của món này. Quay xong có thể cao hơn hoặc thấp hơn bây giờ; cấp cường hóa giữ nguyên.",
        ),
        bill(stat),
      );
      go("Quay lại chỉ số", !payable(stat), { respec: [craft.ref, "stat"] });
      if (!def.spec) return;
      box.append(make("h3", "", "Đổi Spec. ngẫu nhiên"), bill(any));
      go("Đổi Spec. ngẫu nhiên", !payable(any) || !others.length, {
        respec: [craft.ref, "any"],
      });
      const to = others.includes(craft.role)
          ? craft.role
          : others.includes(me.role)
            ? me.role
            : others[0],
        picks = make("div", "picks");
      picks.id = "specs";
      for (const role of others) {
        const b = make("button", "", rules.roles[role].name);
        b.setAttribute("aria-pressed", String(role === to));
        b.onclick = () => {
          craft.role = role;
          render();
        };
        picks.append(b);
      }
      if (!others.length) return;
      box.append(make("h3", "", "Chọn đúng Spec. muốn đổi"), picks, bill(pick));
      go("Đổi sang Spec. " + rules.roles[to].name, !payable(pick), {
        respec: [craft.ref, to],
      });
      return;
    }
    if (item[3]) {
      box.append(
        compare(item, item),
        make("p", "", "Món này đã pha trộn. Mỗi món chỉ pha được một lần."),
      );
      return;
    }
    const kinds = make("div", "picks");
    kinds.id = "mixes";
    rules.mixes.forEach((m, i) => {
      const b = make("button", "", m.name + " " + m.grade);
      b.setAttribute("aria-pressed", String(craft.mix === i + 1));
      b.classList.toggle("poor", !payable(m));
      b.onclick = () => {
        craft.mix = i + 1;
        render();
      };
      kinds.append(b);
    });
    const recipe = rules.mixes[craft.mix - 1];
    box.append(
      kinds,
      compare(item, [item[0], item[1], plus, craft.mix, item[4], item[5]]),
      bill(recipe),
    );
    go("Pha " + recipe.name + " " + recipe.grade, !payable(recipe), {
      mix: [craft.ref, craft.mix],
    });
  }
  const label = (id, text) => ($(id).textContent = text);
  $("tryOn").onclick = () => {
    const hide = !$("model").hidden;
    $("model").hidden = hide;
    label("tryOn", hide ? "Xem trước nhân vật" : "Ẩn xem trước");
    $("tryOn").setAttribute("aria-expanded", String(!hide));
    if (!hide) $("model").scrollIntoView({ block: "nearest" });
  };
  // ---------- Kéo thả trang bị ----------
  // Kéo món trong túi vào ô trên người để mặc, kéo món đang mặc xuống túi để tháo.
  // Chuột kéo được ngay; ngón tay thì kéo món đã chọn, hoặc giữ một chút rồi kéo.
  let drag = null;
  const GRIP = 220,
    homeOf = (slot) => (slot === "ring2" ? "ring" : slot);
  // Sáng ô nhận được món này, các ô khác mờ đi
  function aim(item) {
    const home = item && rules.catalog[item[0]].slot,
      twoHands =
        home === "shield" &&
        sheet.gear.weapon &&
        rules.catalog[sheet.gear.weapon[0]].hands === 2;
    for (const slot in rules.slots) {
      const { classList } = $("slot-" + slot),
        mine = !!item && homeOf(slot) === home;
      classList.toggle("aim", mine);
      classList.toggle("bad", mine && (!fits(item) || !!twoHands));
      classList.toggle("off", !!item && !mine);
    }
  }
  // Ô dưới ngón tay: tên ô trên người, "bag" là túi, hoặc trống
  function under(e) {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    if (drag.slot) return el?.closest("#cells") ? "bag" : null;
    const slot = el?.closest("#worn .aim")?.id.slice(5);
    return slot || null;
  }
  function lift(e) {
    clearTimeout(drag.wait);
    drag.live = true;
    const ghost = (drag.ghost = drag.el.cloneNode(true)),
      { offsetWidth: w } = drag.el;
    ghost.id = "ghost";
    ghost.disabled = false;
    ghost.setAttribute("aria-hidden", "true");
    ghost.style.width = ghost.style.height = Math.max(54, w) + "px";
    $("bag").append(ghost);
    if (ghost.showPopover) {
      ghost.popover = "manual";
      ghost.showPopover();
    }
    drag.el.classList.add("lifted");
    if (drag.slot) $("cells").classList.add("aim");
    else {
      aim(drag.item);
      // Màn hình dọc: túi nằm dưới, đưa ô cần thả vào tầm nhìn
      $("worn").querySelector(".aim")?.scrollIntoView({ block: "nearest" });
    }
    trail(e);
  }
  function trail(e) {
    drag.ghost.style.left = e.clientX + "px";
    drag.ghost.style.top = e.clientY + "px";
    const over = under(e);
    for (const slot in rules.slots)
      $("slot-" + slot).classList.toggle("over", slot === over);
    $("cells").classList.toggle("over", over === "bag");
  }
  function drop(e) {
    const { live, item, slot, i, ghost, wait, el } = drag,
      to = live && e ? under(e) : null;
    clearTimeout(wait);
    drag = null;
    if (!live) return;
    ghost.remove();
    el.classList.remove("lifted");
    $("cells").classList.remove("aim", "over");
    for (const k in rules.slots) $("slot-" + k).classList.remove("over");
    // Cú nhấc tay sau khi kéo không tính là một lần chạm
    const mute = (event) => {
      event.stopPropagation();
      event.preventDefault();
    };
    addEventListener("click", mute, { capture: true, once: true });
    setTimeout(() => removeEventListener("click", mute, true), 50);
    if (to === "bag") send({ unequip: slot });
    else if (to) {
      // Túi có thể đã xê dịch trong lúc kéo
      const key = JSON.stringify(item),
        same = (other) => JSON.stringify(other) === key,
        at = same(sheet.bag[i]) ? i : sheet.bag.findIndex(same);
      if (at >= 0) send({ equip: at, slot: to });
      chosen = null;
    }
    render();
  }
  $("pageGear").addEventListener("pointerdown", (e) => {
    const el = e.target.closest(".cell.full");
    if (drag || marked || !el || !e.isPrimary || e.button) return;
    const slot = el.closest("#worn")?.contains(el)
        ? el.parentElement.id.slice(5)
        : null,
      i = +el.dataset.i,
      item = slot ? sheet.gear[slot] : sheet.bag[i];
    if (!item) return;
    drag = { el, slot, i, item, id: e.pointerId, x: e.clientX, y: e.clientY };
    drag.ready = e.pointerType === "mouse" || el.classList.contains("chosen");
    if (!drag.ready) drag.wait = setTimeout(() => lift(e), GRIP);
  });
  addEventListener("pointermove", (e) => {
    if (e.pointerId !== drag?.id) return;
    if (drag.live) return trail(e);
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return;
    if (drag.ready) lift(e);
    else drop();
  });
  addEventListener("pointerup", (e) => e.pointerId === drag?.id && drop(e));
  addEventListener("pointercancel", (e) => e.pointerId === drag?.id && drop());
  $("bag").addEventListener("close", () => drag && drop());
  // Đang kéo thì trang không cuộn theo ngón tay
  $("pageGear").addEventListener(
    "touchmove",
    (e) => drag?.live && e.cancelable && e.preventDefault(),
    { passive: false },
  );
  $("pageGear").addEventListener("contextmenu", (e) => {
    if (e.target.closest(".cell")) e.preventDefault();
  });
  function render() {
    // Dựng lại lúc đang kéo sẽ mất ô dưới ngón tay; thả xong sẽ dựng
    if (!sheet || !me || !$("bag").open || drag) return;
    for (const slot in rules.slots) {
      const holder = $("slot-" + slot),
        item = sheet.gear[slot],
        b = cell(item, () => {
          marked = null;
          chosen = item ? { slot } : null;
          label("bagNote", "");
          render();
        });
      if (!item) {
        const own =
          slot === "weapon"
            ? ["kiem", "cung", "truong", "riu", "giao", "lao", "vuot"][arm()]
            : Array.isArray(empty[slot])
              ? empty[slot][magic()]
              : empty[slot];
        b.append(icon(own, "#5f7a86"));
        b.setAttribute("aria-label", rules.slots[slot] + " · trống");
        // Vũ khí hai tay chiếm luôn ô tay trái
        const held =
          sheet.gear.weapon && rules.catalog[sheet.gear.weapon[0]].hands;
        if (slot === "shield" && (held === 2 || !single())) {
          b.classList.add("taken");
          b.disabled = true;
          b.setAttribute("aria-label", "Tay trái · đang cầm vũ khí hai tay");
        }
      }
      if (chosen?.slot === slot) b.classList.add("chosen");
      holder.replaceChildren(b, make("span", "", rules.slots[slot]));
    }
    drawVault();
    drawForge();
    drawShop();
    // Bình thuốc và đá là vật phẩm nằm đầu túi, mỗi loại một ô kèm số lượng
    const supplies = [
      ...Object.entries(rules.potions).map(([k, potion]) =>
        stack(k, potion, bottle(potion.color), me[potion.field], k),
      ),
      ...sheet.stones
        .map((k, i) => [k, i + 1])
        .filter(([k]) => k)
        .reverse()
        .map(([k, n]) => stack("da" + n, gem(n), gemFace(n), k)),
    ];
    const top = $("cells").scrollTop;
    $("cells").replaceChildren(
      ...supplies,
      ...Array.from({ length: rules.bag }, (_, i) => {
        const item = sheet.bag[i],
          b = cell(item, () => {
            if (marked) {
              if (!marked.delete(i)) marked.add(i);
            } else chosen = item ? { i } : null;
            label("bagNote", "");
            render();
          });
        if (marked && item) {
          b.classList.toggle("marked", marked.has(i));
          b.setAttribute("aria-pressed", String(marked.has(i)));
        }
        b.dataset.i = i;
        if (chosen?.i === i && item) b.classList.add("chosen");
        if (!item) {
          b.disabled = true;
          b.setAttribute("aria-label", "Ô trống");
        }
        return b;
      }),
    );
    $("cells").scrollTop = top;
    aim(marked ? null : sheet.bag[chosen?.i]);
    $("room").textContent = "Túi " + sheet.bag.length + " / " + rules.bag;
    const ups = new Set(
      sheet.bag.filter(better).map((item) => rules.catalog[item[0]].slot),
    ).size;
    $("best").disabled = !ups;
    $("best").textContent = "Trang bị nhanh" + (ups ? " · " + ups : "");
    $("scrap").disabled = !sheet.bag.length || !!marked;
    $("clear").disabled = !sheet.bag.length;
    // Tách những màu đã chọn trong cài đặt tự đánh, chưa chọn thì chỉ đồ trắng
    const mask = sheet.tactics.scrap || 1;
    $("clear").title =
      "Tách đồ " +
      rules.rarity
        .filter((_, i) => (mask >> i) & 1)
        .map((r) => r.tone.toLowerCase())
        .join(", ");
    detail();
    drawArts();
    // Thuộc tính: chỉnh nháp trước, bấm Áp dụng mới gửi lên máy chủ
    if (drafted() > sheet.points) draft = {};
    if (glimpse && glimpse.key !== JSON.stringify(draft)) glimpse = null;
    const left = sheet.points - drafted();
    $("points").textContent = sheet.points
      ? "Còn " + left + " / " + sheet.points + " điểm để cộng"
      : "Mỗi lần lên cấp nhận " + rules.points + " điểm";
    $("apply").disabled = $("reset").disabled = !drafted();
    $("attributes").replaceChildren(
      ...Object.keys(rules.attributes).map((k) => {
        const row = make("div", "attribute"),
          text = make("span"),
          plus = draft[k] || 0,
          value = make(
            "output",
            plus ? "up" : "",
            String(sheet.attrs[k] + plus),
          ),
          step = (sign, label, n, off) => {
            const b = make("button", "", sign);
            b.setAttribute("aria-label", label + " " + rules.attributes[k]);
            b.disabled = off;
            b.onclick = () => {
              draft[k] = plus + n;
              ask();
              render();
            };
            return b;
          };
        if (plus) value.append(make("small", "", "+" + plus));
        text.append(
          make("b", "", rules.attributes[k]),
          make("small", "", hints[k](kin())),
        );
        row.append(
          text,
          step("▼", "Giảm", -1, !plus),
          value,
          step("▲", "Tăng", 1, !left),
          step("+10", "Tăng nhanh 10 điểm", Math.min(10, left), !left),
        );
        return row;
      }),
    );
    const span = (v) => Math.round(v * 0.9) + " – " + Math.round(v * 1.1),
      now = { ...me, ...sheet.stats },
      then = glimpse?.next || now,
      surge = sheet.surge || {},
      // Dòng chỉ có khi đang có phép hoặc bị động
      rare = (...row) => (now[row[1]] ? [row] : []),
      plus = (unit) => (v) => "+" + v.toLocaleString("vi-VN") + unit;
    $("numbersheet").replaceChildren(
      ...[
        ["Lực chiến", "force", (v) => v.toLocaleString("vi-VN"), true],
        ["Sát thương vật lý", "pa", span, kin() < 2],
        ["Sát thương phép", "ma", span, kin() === 2],
        ["Phòng thủ", "def", String],
        ["Phòng thủ phép", "mdef", String],
        ["Chống đỡ", "block", (v) => +v.toFixed(1) + "%"],
        ["Né đòn", "dodge", (v) => +v.toFixed(1) + "%"],
        ["Chí mạng", "crit", (v) => +v.toFixed(1) + "%"],
        ["HP", "max", String],
        ["MP", "maxmp", String],
        ["Hồi MP mỗi giây", "mpr", (v) => String(+v.toFixed(1))],
        ["STM", "maxsp", String],
        ["Tốc độ chạy", "run", (v) => "+" + v],
        ...rare("Tầm đánh", "far", plus(" m")),
        ...rare("Tốc độ ra đòn", "speed", plus("%")),
        ...rare("Sát thương mỗi đòn", "raw", plus("")),
        ...rare("Xuyên phòng thủ", "pierce", plus("%")),
        ...rare("Giảm sát thương nhận", "absorb", (v) => v + "%"),
      ].flatMap(([name, k, say, main]) => {
        const dd = make("dd", main ? "main" : "", say(now[k])),
          more = +(then[k] - now[k]).toFixed(1),
          lent = surge[k];
        // Phần do phép đang có hiệu lực, hết phép là mất
        if (lent)
          dd.append(
            make(
              "small",
              lent > 0 ? "lent" : "lent less",
              " (" +
                (lent > 0 ? "+" : "−") +
                Math.abs(lent).toLocaleString("vi-VN") +
                ")",
            ),
          );
        if (more)
          dd.append(
            make(
              "em",
              "",
              " → " +
                say(then[k]) +
                " (+" +
                more +
                (percents.includes(k) ? "%" : "") +
                ")",
            ),
          );
        return [make("dt", main ? "main" : "", name), dd];
      }),
    );
    $("lentNote").hidden = !Object.keys(surge).length;
    $("advise").disabled = !sheet.points;
    $("foresee").textContent = drafted()
      ? reason + "Xem trước: số xanh là chỉ số sau khi bấm Áp dụng."
      : "Cộng thử điểm để xem trước chỉ số sẽ tăng.";
  }
  // Lời giải thích của gợi ý cộng điểm
  let reason = "";
  const ask = () => {
    if (drafted()) send({ preview: draft });
  };
  // ---------- Bảng kỹ năng ----------
  const at = (v, rank) =>
    +(v.length > 2 ? v[rank - 1] : v[0] + v[1] * (rank - 1)).toFixed(1);
  const nth = (i) => {
    const { active, passive } = rules.skills[me.role];
    return i < active.length ? active[i] : passive[i - active.length];
  };
  // Chiêu đánh trúng nhiều quái cùng lúc
  const wide = (a) =>
    ["around", "area", "line", "chain", "dash"].includes(a.kind);
  const kindOf = (a) =>
    labelOf(a) || (a.kind === "heal" ? "Hồi" : wide(a) ? "AOE" : "Đơn");
  const kindTag = (a) =>
    make("em", "kindTag " + kindOf(a).toLowerCase(), kindOf(a));
  // Bảng nhỏ khi trỏ chuột hoặc giữ ngón tay vào một chiêu
  function tip(n) {
    const a = nth(n);
    if (!a || !sheet) return;
    const rank = sheet.arts[n] || 0,
      list = make("dl"),
      box = document.createDocumentFragment();
    for (const [name, value, unit] of facts(a, Math.max(1, rank)))
      list.append(make("dt", "", name), make("dd", "", value + unit));
    const head = make("b", "", a.name + " ");
    head.append(kindTag(a));
    box.append(
      head,
      make(
        "small",
        "",
        rank ? "Bậc " + rank + " / " + rules.ranks : "Chưa học · số của bậc 1",
      ),
      make("p", "", a.note),
      list,
    );
    return box;
  }
  // Từng dòng số liệu của một bậc: [tên, giá trị, đơn vị]
  function facts(a, rank) {
    const out = [];
    if (a.power)
      out.push([
        "Sát thương",
        Math.round(
          a.power.length > 2
            ? a.power[rank - 1] * 100
            : (a.power[0] + a.power[1] * (rank - 1)) * 100,
        ),
        a.hits ? "% mỗi lần" : "%",
      ]);
    // Chiêu bậc 10 cùng dạng bổ trợ chiêu cấp cao hơn, giống aides() trong skills.js
    if (a.power) {
      const list = rules.skills[me.role].active,
        form = (o) => (o.power ? (o.kind === "volley" ? 1 : 2) : 0),
        kin = list.filter((o) => form(o) === form(a)),
        help = kin.filter(
          (o) => o.lv < a.lv && sheet.arts[list.indexOf(o)] >= rules.ranks,
        ).length;
      if (help)
        out.push([
          "Chiêu bậc 10 bổ trợ, sát thương",
          "+" + help * rules.aid,
          "%",
        ]);
      const later = kin.filter((o) => o.lv > a.lv).length;
      if (rank >= rules.ranks && later)
        out.push([
          "Bổ trợ " + later + " chiêu cấp cao hơn, mỗi chiêu",
          "+" + rules.aid,
          "%",
        ]);
    }
    if (a.hits)
      out.push([
        "Số lần sát thương",
        a.hits.length > 2
          ? a.hits[rank - 1]
          : Math.round(
              a.hits[0] +
                ((a.hits[1] - a.hits[0]) * (rank - 1)) / (rules.ranks - 1),
            ),
        " lần",
      ]);
    if (a.mana) out.push(["MP nhận lại", at(a.mana, rank), "%"]);
    if (a.wither) out.push(["Rút HP của quái", at(a.wither, rank), "%"]);
    if (a.wane) out.push(["Đòn của quái yếu đi", at(a.wane, rank), "%"]);
    if (a.raise) out.push(["HP khi đứng dậy", at(a.raise, rank), "%"]);
    if (a.lure) out.push(["Tầm kéo quái", at(a.lure, rank), " m"]);
    if (a.heals) out.push(["Hồi HP", at(a.heals, rank), "%"]);
    if (a.jumps) out.push(["Số mục tiêu", Math.floor(at(a.jumps, rank)), ""]);
    if (a.pet)
      out.push(
        [
          "Sát thương linh thú",
          Math.round(at(a.pet.power, rank) * 100),
          "% mỗi đòn",
        ],
        ["Linh thú đánh", +(a.pet.every / 20).toFixed(1), " giây một lần"],
        ...(a.pet.size
          ? []
          : [
              [
                "Vóc linh thú",
                +(
                  1 +
                  ((rules.pet.size[1] / rules.pet.size[0] - 1) * (rank - 1)) / 9
                ).toFixed(1),
                " lần bậc 1",
              ],
            ]),
        ...(a.pet.walk
          ? [
              [
                "HP linh thú",
                Math.round(at(rules.pet.hp, rank) * 100),
                "% HP của bạn",
              ],
            ]
          : []),
      );
    if (a.above !== undefined)
      out.push([
        "Thay và gộp sức của",
        rules.skills[me.role].active[a.above].name,
        "",
      ]);
    for (const k in a.gives || {})
      out.push([
        words[k],
        (k === "hide" ? "−" : a.gives[k][0] < 0 ? "" : "+") +
          at(a.gives[k], rank),
        ["crit", "dodge", "block"].includes(k)
          ? " điểm %"
          : k === "far"
            ? " m"
            : ["raw", "life"].includes(k)
              ? ""
              : "%",
      ]);
    if (a.flat)
      out.push([
        "Cộng thêm",
        a.flat.map((v) => at(v, rank)).join(" – "),
        " sát thương",
      ]);
    if (a.lift)
      out.push(["Công vật lý", "+" + Math.round(a.lift[rank - 1] * 100), "%"]);
    if (a.edge) out.push(["Chí mạng", "+" + at(a.edge, rank), " điểm %"]);
    if (a.finale)
      out.push([
        "Nhát cuối mạnh thêm",
        Math.round(
          at(
            a.finale.map((v) => v * 100),
            rank,
          ),
        ),
        "%",
      ]);
    if (a.haste)
      out.push([
        "Tốc độ tụ lực",
        "+" + Math.round(a.haste[rank - 1] * 100),
        "%",
      ]);
    if (a.push) out.push(["Đẩy lùi", at(a.push, rank), " m"]);
    if (a.freeze)
      out.push(["Đóng băng", +(at(a.freeze, rank) / 20).toFixed(1), " giây"]);
    if (a.stun)
      out.push(["Choáng", +(at(a.stun, rank) / 20).toFixed(1), " giây"]);
    if (a.sunder) out.push(["Xuyên phòng thủ", at(a.sunder, rank), "%"]);
    if (a.scorn)
      out.push(["Với hệ " + a.versus.join(", "), "+" + at(a.scorn, rank), "%"]);
    if (a.charm) out.push(["Tỉ lệ thu phục", at(a.charm, rank), "%"]);
    if (a.toll) out.push(["Mất máu", at(a.toll, rank), "% HP"]);
    if (a.venom)
      out.push([
        a.flame ? "Bốc cháy" : "Trúng độc",
        +(at(a.venom, rank) / 20).toFixed(1),
        " giây",
      ]);
    if (a.toxin)
      out.push([
        a.flame ? "Lửa mỗi giây" : "Độc mỗi giây",
        at(a.toxin, rank),
        "% công vật lý",
      ]);
    if (a.drain) out.push(["Hút máu", at(a.drain, rank), "% sát thương"]);
    if (a.swell)
      out.push([
        "Vũ khí phóng to",
        Math.round((a.swell[0] + a.swell[1] * (rank - 1) - 1) * 100),
        "%",
      ]);
    if (a.lasts) out.push(["Kéo dài", at(a.lasts, rank) / 20, " giây"]);
    if (a.slow) out.push(["Làm chậm", a.slow / 20, " giây"]);
    if (a.radius && a.kind !== "line")
      out.push([
        "Bán kính",
        Array.isArray(a.radius) ? at(a.radius, rank) : a.radius,
        " m",
      ]);
    if (a.length) out.push(["Tầm xuyên", a.length, " m"]);
    if (a.cost) out.push(["Tốn MP", at(a.cost, rank), ""]);
    if (a.tire) out.push(["Tốn STM", at(a.tire, rank), ""]);
    if (a.cd)
      out.push(
        rank < (a.rest || 1)
          ? ["Hồi chiêu", "Không, dùng liên tục", ""]
          : [
              "Hồi chiêu",
              +((a.cd * (1 - rules.quick * (rank - 1))) / 20).toFixed(1),
              " giây",
            ],
      );
    return out;
  }
  const tierOf = (a) =>
    rules.roles[me.role].tiered ? 1 + Math.min(4, Math.floor(a.lv / 20)) : 1;
  // Cấp cần có để học bậc kế tiếp, giống needs trong skills.js
  const needs = (a, rank) =>
    a.lv +
    rank *
      Math.min(rules.rankStep, Math.floor((100 - a.lv) / (rules.ranks - 1)));
  const nameOf = (i) => ["Đơn", "AOE"][i] || "Ô " + (i - 1);
  // Giống fits trong skills.js: ô trái chiêu đơn, ô phải chiêu diện rộng, phép bổ trợ có hàng riêng
  const slots = (n, i) => {
    const a = rules.skills[me.role].active[n];
    return a.kind !== "buff" && (i > 1 || (!!a.power && wide(a) === !!i));
  };
  // Sáu ô chiêu trên màn hình: chạm một ô để xem chiêu đang gắn và đổi chiêu khác
  function drawQuick(active, face) {
    const row = make("div", "niches");
    sheet.bar.forEach((n, i) => {
      const b = make("button", "niche");
      b.append(face(n), make("small", "", nameOf(i)));
      if (niche === i) b.append(glint());
      b.setAttribute("aria-pressed", String(niche === i));
      b.setAttribute("aria-label", nameOf(i) + ": " + active[n].name);
      b.onclick = () => {
        niche = niche === i ? null : i;
        swapping = false;
        render();
      };
      row.append(b);
    });
    const parts = [
      make("h3", "", "Ô kỹ năng trên màn hình"),
      row,
      make(
        "p",
        "",
        "Hai ô đầu là chiêu chính: Đơn cho boss hoặc một mục tiêu, AOE khi đông quái. Phép Buff và Summon có hàng riêng phía trên, chạm để bật.",
      ),
    ];
    if (niche !== null) {
      const n = sheet.bar[niche],
        box = make("div"),
        head = make("div", "worn"),
        text = make("p"),
        change = make(
          "button",
          "",
          swapping ? "Giữ kỹ năng này" : "Đổi kỹ năng khác",
        );
      box.id = "nicheEdit";
      box.style.setProperty("--at", niche + 0.5);
      text.append(
        make("strong", "", active[n].name),
        make(
          "small",
          "",
          "Đang ở " +
            nameOf(niche).toLowerCase() +
            " · " +
            (sheet.arts[n] ? "bậc " + sheet.arts[n] : "chưa học"),
        ),
      );
      change.id = "nicheSwap";
      change.onclick = () => {
        swapping = !swapping;
        render();
      };
      head.append(face(n), text, change);
      box.append(head);
      if (swapping) {
        const list = make("div", "arts choices");
        active.forEach((a, i) => {
          if (!sheet.arts[i] || i === n || !slots(i, niche)) return;
          const b = make("button", "art"),
            at = sheet.bar.indexOf(i);
          b.append(
            face(i),
            make("b", "", a.name),
            make(
              "small",
              "",
              at < 0
                ? "Bậc " + sheet.arts[i]
                : "Đang ở " + nameOf(at).toLowerCase(),
            ),
          );
          b.onclick = () => {
            send({ bar: [niche, i] });
            swapping = false;
            render();
          };
          list.append(b);
        });
        box.append(
          list.children.length
            ? list
            : make(
                "p",
                "",
                "Chưa học kỹ năng " +
                  (["đánh đơn", "diện rộng"][niche] || "đánh") +
                  " nào khác.",
              ),
        );
      }
      parts.push(box);
    }
    $("quick").replaceChildren(...parts);
  }
  function drawArts() {
    if ($("pageArts").hidden) return;
    const { active, passive } = rules.skills[me.role],
      all = [...active, ...passive],
      tiered = rules.roles[me.role].tiered,
      hold = me.trial?.[0] || 1,
      shut = (a) => tierOf(a) > hold;
    $("artPoints").textContent =
      "Còn " + sheet.spare + " điểm kỹ năng · mỗi cấp nhận 1 điểm";
    const color = tints[me.role];
    const face = (n) => {
      const el = emblem(me.role, n, color);
      if (!sheet.arts[n]) el.classList.add("dim");
      return el;
    };
    drawQuick(active, face);
    const slot = (a, i) => {
      const rank = sheet.arts[i],
        need = needs(a, rank),
        b = make("button", "art"),
        locked = shut(a),
        ready =
          !locked && sheet.spare > 0 && rank < rules.ranks && me.lv >= need;
      b.dataset.art = i;
      b.classList.toggle("off", !rank || locked);
      b.classList.toggle("locked", locked);
      b.classList.toggle("ready", ready);
      b.classList.toggle("chosen", art === i);
      b.classList.toggle("passive", i >= active.length);
      const gives = a.gives && Object.keys(a.gives)[0];
      b.append(
        emblem(
          me.role,
          i,
          color,
          i < active.length ? undefined : passiveIcon[gives] || gives,
        ),
        make("b", "", a.name),
        make("small", "", rank ? "Bậc " + rank : "Cấp " + a.lv),
      );
      if (i >= active.length) b.append(make("em", "tag", "Bị động"));
      else if (labelOf(a))
        b.append(make("em", "tag " + labelOf(a).toLowerCase(), labelOf(a)));
      else if (wide(a)) b.append(make("em", "tag aoe", "AOE"));
      b.setAttribute("aria-expanded", String(art === i));
      // Chạm lại chiêu đang mở thì thu gọn
      b.onclick = () => {
        art = art === i ? null : i;
        render();
        $("artDetail")?.scrollIntoView({ block: "nearest" });
      };
      const cell = make("div", "perk");
      cell.append(b);
      if (!locked && rank < rules.ranks) {
        const plus = make("button", "plus", "+");
        plus.disabled = !ready;
        plus.setAttribute("aria-label", (rank ? "Nâng cấp " : "Học ") + a.name);
        plus.onclick = () => {
          send({ learn: i });
          onLearn();
        };
        cell.append(plus);
      }
      return cell;
    };
    const cells = all.map(slot),
      // Ô thông tin nằm ngay dưới hàng có chiêu đang chọn
      grid = (list, wide) => {
        const el = make("div", "arts"),
          at = list.indexOf(cells[art]);
        el.append(...list);
        if (at >= 0) {
          const info = detail();
          info.style.setProperty("--at", (at % wide) + 0.5);
          el.insertBefore(
            info,
            list[(Math.floor(at / wide) + 1) * wide] || null,
          );
        }
        return el;
      };
    function detail() {
      const a = nth(art),
        rank = sheet.arts[art],
        full = rank >= rules.ranks,
        need = needs(a, rank),
        locked = shut(a),
        now = facts(a, Math.max(1, rank)),
        // Bậc cao nhất không còn bậc sau để so
        next = full ? now : facts(a, rank + 1),
        list = make("dl"),
        learn = make(
          "button",
          "",
          locked
            ? "Khóa · cần lên hạng " + ranks[tierOf(a) - 1]
            : full
              ? "Đã đạt bậc cao nhất"
              : me.lv < need
                ? "Cần cấp " + need
                : sheet.spare < 1
                  ? "Hết điểm kỹ năng"
                  : rank
                    ? "Nâng lên bậc " + (rank + 1)
                    : "Học kỹ năng",
        );
      learn.id = "learn";
      learn.disabled = locked || full || me.lv < need || sheet.spare < 1;
      learn.onclick = () => {
        send({ learn: art });
        onLearn();
      };
      now.forEach(([name, value, unit], i) => {
        const dd = make("dd", "", value + unit);
        if (rank && !full && next[i][1] !== value)
          dd.append(make("em", "", " → " + next[i][1] + unit));
        list.append(make("dt", "", name), dd);
      });
      // Nghề nhiều chiêu hơn số ô thì chọn ô cho chiêu
      const place = [];
      if (art < active.length && active[art].kind !== "buff" && rank) {
        const row = make("div", "picks slots");
        sheet.bar.forEach((n, i) => {
          if (!slots(art, i)) return;
          const b = make("button", "niche");
          b.append(face(n), make("small", "", nameOf(i)));
          b.setAttribute("aria-pressed", String(n === art));
          b.setAttribute(
            "aria-label",
            nameOf(i) + ", đang là " + active[n].name,
          );
          b.onclick = () => send({ bar: [i, art] });
          row.append(b);
        });
        place.push(make("p", "", "Gắn vào ô chiêu trên màn hình"), row);
      }
      const box = make("div");
      box.id = "artDetail";
      box.append(
        make(
          "strong",
          "",
          a.name +
            (labelOf(a)
              ? " · " + labelOf(a)
              : art < active.length && wide(a)
                ? " · AOE"
                : "") +
            " · " +
            (rank ? "bậc " + rank + " / " + rules.ranks : "chưa học"),
        ),
        make(
          "p",
          "",
          a.note ||
            "Kỹ năng bị động: học xong là luôn có hiệu lực, không gắn vào ô chiêu.",
        ),
        list,
        ...place,
        learn,
      );
      return box;
    }
    $("artList").classList.toggle("tiered", !!tiered);
    if (tiered)
      $("artList").replaceChildren(
        ...[1, 2, 3, 4, 5].flatMap((tier) => {
          const head = make("h3", "", "Hạng " + ranks[tier - 1]);
          head.append(
            make(
              "span",
              tier > hold ? "shut" : "",
              tier > hold
                ? "Khóa · nhiệm vụ thăng hạng cấp " + (tier - 1) * 20
                : "Đã mở",
            ),
          );
          return [
            head,
            grid(
              cells
                .filter((_, i) => tierOf(all[i]) === tier)
                .sort(
                  (x, y) => all[cells.indexOf(x)].lv - all[cells.indexOf(y)].lv,
                ),
              4,
            ),
          ];
        }),
      );
    else
      $("artList").replaceChildren(
        make("h3", "", "Chủ động"),
        grid(cells.slice(0, active.length), 5),
        make("h3", "", "Bị động"),
        grid(cells.slice(active.length), 5),
      );
  }
  $("best").onclick = () => {
    chosen = marked = null;
    send({ best: true });
  };
  $("clear").onclick = () => {
    chosen = marked = null;
    send({ clear: true });
  };
  $("scrap").onclick = () => {
    chosen = null;
    marked = new Set();
    render();
  };
  $("apply").onclick = () => {
    send({ stats: draft });
    draft = {};
    reason = "";
  };
  $("advise").onclick = () => send({ advise: true });
  // Chạm lần đầu để hỏi lại, lần hai trong bốn giây mới tẩy
  for (const [name, what] of [
    ["washStats", "stats"],
    ["washArts", "arts"],
  ]) {
    const b = $(name),
      text = b.textContent;
    let wait = 0;
    const calm = () => {
      clearTimeout(wait);
      wait = 0;
      b.textContent = text;
      b.classList.remove("sure");
    };
    b.onclick = () => {
      if (!wait) {
        b.textContent = "Chạm lần nữa để tẩy";
        b.classList.add("sure");
        wait = setTimeout(calm, 4000);
        return;
      }
      calm();
      draft = {};
      reason = "";
      send({ wash: what });
    };
    $("bag").addEventListener("close", calm);
  }
  $("reset").onclick = () => {
    draft = {};
    reason = "";
    glimpse = null;
    render();
  };
  // Đóng hành trang là bỏ phần chưa áp dụng
  $("bag").addEventListener("close", () => {
    draft = {};
    glimpse = null;
    marked = chosen = craft.ref = niche = null;
    swapping = false;
    picked.bag.clear();
    picked.vault.clear();
  });
  let seen = "";
  // ---------- Cài đặt tự đánh ----------
  // Mỗi lần đổi là gửi ngay; máy chủ lưu theo nhân vật
  // Các mục cài đặt tự đánh, đặt trong bảng cài đặt chung
  function tune() {
    const now = { ...sheet.tactics },
      save = () => send({ tactics: now });
    const pick = (title, options, chosen, act) => {
      const row = make("div", "picks");
      for (const [text, value, face, tag] of options) {
        const b = make("button", "", face ? undefined : text);
        // Có hình thì hình đứng trên, tên nhỏ ở dưới
        if (face) {
          row.classList.add("faces");
          b.append(face, make("small", "", text));
          if (tag) {
            b.append(tag);
            b.dataset.art = value;
          }
        }
        const mark = () =>
          b.setAttribute("aria-pressed", String(chosen(value)));
        b.onclick = () => {
          act(value);
          save();
          for (const other of row.children) other.mark();
        };
        b.mark = mark;
        mark();
        row.append(b);
      }
      return [make("h3", "", title), row];
    };
    const potion = ([k, name]) => {
      const row = make("label", "sip"),
        input = make("input"),
        say = make("output");
      const show = () =>
        (say.textContent = +input.value ? "dưới " + input.value + "%" : "Tắt");
      Object.assign(input, { type: "range", min: 0, max: 95, step: 5 });
      input.value = now[k];
      input.id = "sip-" + k;
      input.oninput = show;
      input.onchange = () => {
        now[k] = +input.value;
        save();
      };
      show();
      row.append(make("b", k, name), input, say);
      return row;
    };
    // Săn boss: bật loại nào thì mới hiện tên các boss loại đó để chọn
    const bosses = rules.bosses(),
      sort = (k) => bosses.filter((o) => o.epic === (k === "world")),
      names = make("div", "bosses");
    const listBosses = () =>
      names.replaceChildren(
        ...["boss", "world"]
          .filter((k) => now[k])
          .flatMap((k) =>
            pick(
              k === "boss" ? "Boss khu vực muốn săn" : "Boss thế giới muốn săn",
              sort(k).map((o) => [
                o.name + " · cấp " + o.lv + " · " + o.place,
                o.code,
              ]),
              (c) => !now.prey || now.prey.includes(c),
              (c) => {
                now.prey ||= bosses.map((o) => o.code);
                now.prey = now.prey.includes(c)
                  ? now.prey.filter((o) => o !== c)
                  : [...now.prey, c];
              },
            ),
          ),
      );
    const hunt = [
      ...pick(
        "Săn boss",
        [
          ["Boss khu vực", "boss"],
          ["Boss thế giới", "world"],
          ["Không săn", ""],
        ],
        (k) => (k ? now[k] : !now.boss && !now.world),
        (k) => {
          if (!k) now.boss = now.world = false;
          else if ((now[k] = !now[k])) {
            // Lần đầu bật thì chọn sẵn những con vừa sức, kẻo cấp thấp bị đưa tới boss cấp trăm
            now.prey ||= [];
            if (!sort(k).some((o) => now.prey.includes(o.code)))
              now.prey = now.prey.concat(
                sort(k)
                  .filter((o) => o.lv <= me.lv + 5)
                  .map((o) => o.code),
              );
          }
          listBosses();
        },
      ),
      make(
        "p",
        "",
        "Bật Tự đánh thì nhân vật tự dịch chuyển tới boss đang xuất hiện, hạ xong thì sang con kế tiếp. Lúc chưa có boss nào thì đánh quái quanh đó. Đi theo đội trưởng thì đánh theo đội trưởng.",
      ),
      names,
    ];
    listBosses();
    const { active } = rules.skills[me.role];
    const bit = (n) => (now.arts >> n) & 1;
    return [
      ...pick(
        "Khu vực, tính từ chỗ bật tự đánh",
        rules.ranges.map((v) => [v ? v + " m" : "Cả vùng", v]),
        (v) => now.range === v,
        (v) => (now.range = v),
      ),
      ...hunt,
      ...pick(
        "Kỹ năng được dùng",
        [
          ["Chỉ đánh thường", -1, icon("auto", tints[me.role])],
          ...active.map((a, n) => [
            a.name + (sheet.arts[n] ? "" : " · chưa học"),
            n,
            emblem(me.role, n, tints[me.role]),
            kindTag(a),
          ]),
        ],
        (n) => (n < 0 ? !now.arts : !!bit(n)),
        // Bỏ các bit của nghề nhiều chiêu hơn, để 0 đúng là chỉ đánh thường
        (n) =>
          (now.arts =
            n < 0 ? 0 : (now.arts ^ (1 << n)) & ((1 << active.length) - 1)),
      ),
      ...pick(
        "Tự thay trang bị tốt hơn",
        [
          ["Hỏi trước khi thay", false],
          ["Tự thay luôn", true],
        ],
        (v) => now.wear === v,
        (v) => (now.wear = v),
      ),
      ...pick(
        "Tự tách trang bị khi nhặt được",
        [
          ["Tắt", -1],
          ...rules.rarity.map((r, i) => ["Đồ " + r.tone.toLowerCase(), i]),
        ],
        (i) => (i < 0 ? !now.scrap : !!((now.scrap >> i) & 1)),
        (i) => (now.scrap = i < 0 ? 0 : now.scrap ^ (1 << i)),
      ),
      make(
        "p",
        "",
        "Tách thành gold và đá ngay lúc nhặt, kể cả khi không tự đánh. Bấm Tự đánh, bấm Tách nhanh hoặc khi túi gần đầy thì tách cả đồ trong túi. Món tốt hơn đồ đang mặc và món đã cường hóa được giữ lại.",
      ),
      make("h3", "", "Tự uống thuốc khi"),
      ...[
        ["hp", "HP"],
        ["mp", "MP"],
        ["sp", "STM"],
      ].map(potion),
    ];
  }
  // ---------- Gợi ý thay đồ khi vừa nhặt được món tốt hơn ----------
  const code = (item) => item.join("-"),
    fresh = new Set();
  let offer = null;
  // Món mới vào túi; đồ vừa tháo ra hay đổi chỗ thì không tính
  function notice(old) {
    if (!old || JSON.stringify(old.gear) !== JSON.stringify(sheet.gear)) return;
    const had = old.bag.map(code);
    for (const item of sheet.bag) {
      const at = had.indexOf(code(item));
      if (at < 0) fresh.add(code(item));
      else had.splice(at, 1);
    }
  }
  function suggest() {
    if (!sheet || !me) return;
    // Món không hơn đồ đang mặc thì bỏ hẳn, để lúc tháo đồ ra không mời lại
    for (const item of sheet.bag)
      if (!promising(item)) fresh.delete(code(item));
    const item = sheet.bag
      .filter((o) => !sheet.tactics.wear && fresh.has(code(o)) && better(o))
      .sort((a, b) => edge(b) - edge(a))[0];
    if (!item) {
      offer = null;
      $("upgrade").hidden = true;
      return;
    }
    // Máy chủ tính chỉ số sau khi mặc; hỏi lại khi có gì ảnh hưởng tới kết quả
    const i = sheet.bag.indexOf(item),
      key = JSON.stringify([
        i,
        item,
        sheet.gear,
        sheet.stats,
        me.max,
        me.maxmp,
      ]);
    if (offer?.key === key) return;
    offer = { key, i, item };
    send({ preview: { equip: i } });
  }
  function propose(next) {
    if (!offer || next.draft.equip !== offer.i) return;
    const { item } = offer,
      def = rules.catalog[item[0]],
      worn = sheet.gear[seatOf(item)],
      name = make("b", "", def.name),
      list = make("dl"),
      row = make("div"),
      yes = make("button", "", "Thay ngay"),
      no = make("button", "", "Để sau"),
      now = {
        ...sheet.stats,
        force: me.force,
        hp: me.max,
        mp: me.maxmp,
        sp: me.maxsp,
      },
      then = {
        ...next.stats,
        force: next.force,
        hp: next.max,
        mp: next.maxmp,
        sp: next.maxsp,
      };
    name.style.color = rules.rarity[item[1]].color;
    for (const k of [
      "force",
      "pa",
      "ma",
      "def",
      "mdef",
      "block",
      "crit",
      "hp",
      "mp",
      "sp",
      "run",
    ]) {
      const a = Math.round(now[k]),
        b = Math.round(then[k]),
        unit = percents.includes(k) ? "%" : "";
      if (a === b) continue;
      list.append(
        make("dt", "", words[k]),
        make(
          "dd",
          b > a ? "up" : "down",
          a + unit + " → " + b + unit + (b > a ? " ▲" : " ▼"),
        ),
      );
    }
    yes.id = "upgradeYes";
    no.id = "upgradeNo";
    yes.onclick = () => {
      // Túi có thể vừa đổi thứ tự nên tìm lại đúng món
      const i = sheet.bag.findIndex((o) => code(o) === code(item));
      if (i >= 0) send({ equip: i });
      fresh.delete(code(item));
      suggest();
    };
    no.onclick = () => {
      fresh.delete(code(item));
      suggest();
    };
    row.append(yes, no);
    $("upgrade").replaceChildren(
      make("p", "", "Có trang bị tốt hơn. Thay không?"),
      name,
      make(
        "small",
        "",
        rules.slots[def.slot] +
          (worn ? " · thay " + rules.catalog[worn[0]].name : " · đang trống"),
      ),
      list,
      row,
    );
    $("upgrade").hidden = false;
  }
  return {
    tune,
    brief: tip,
    habits: () => sheet?.tactics,
    show,
    // Mở cửa hàng ở đúng loại hàng của người bán vừa gặp
    browse(name) {
      stall.kind = stalls.findIndex(([text]) => text === name);
      stall.key = null;
    },
    // Về màn hình đầu: nhân vật sau có túi riêng
    forget() {
      sheet = me = null;
      seen = "";
      fresh.clear();
      offer = null;
      $("upgrade").hidden = true;
    },
    // Gợi ý của máy chủ thành bản nháp, người chơi sửa thêm hoặc bấm Áp dụng
    advise({ stats, why, ratio }) {
      draft = stats;
      const most = Object.entries(stats)
        .sort((a, b) => b[1] - a[1])
        .map(([k, n]) => rules.attributes[k] + " +" + n)
        .join(", ");
      reason =
        "Gợi ý: " +
        most +
        ". " +
        (why.length
          ? "Đủ điều kiện dùng " + why.join(", ") + "; phần còn lại "
          : "Điểm ") +
        "chia theo tỷ lệ của nghề: " +
        ratio +
        ". ";
      ask();
      render();
    },
    foresee({ draft: key, stats, ...rest }) {
      if (key.equip !== undefined)
        return propose({ draft: key, stats, ...rest });
      glimpse = { key: JSON.stringify(key), next: { ...stats, ...rest } };
      render();
    },
    update(next) {
      const old = sheet;
      sheet = next;
      follow(old);
      notice(old);
      suggest();
      render();
    },
    // Gọi mỗi khung mạng; chỉ dựng lại khi có gì đổi
    draw(p) {
      const key = [
        p.role,
        p.lv,
        p.trial,
        p.max,
        p.maxmp,
        p.maxsp,
        p.force,
        p.rank,
        p.potions,
        p.mana,
        p.wind,
        $("bag").open && p.tro,
        $("bag").open,
      ].join();
      me = p;
      if (key === seen) return;
      seen = key;
      suggest();
      render();
    },
  };
}
