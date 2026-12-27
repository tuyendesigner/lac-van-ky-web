import * as T from "three";
import { GLTFLoader } from "./loaders/GLTFLoader.js";
import { clone as cloneRig } from "./utils/SkeletonUtils.js";
import { tailor, wardrobe } from "./gear.js";
import { armory } from "./arms.js";
import { plating } from "./armor.js";
import { knightClips, whirl } from "./poses.js";
// Mẫu giao từ phiên Blender: xem assets/*/GHI-CHU.md. Cast cắt theo khung hình, 30 khung mỗi giây.
// tip: xương và điểm sinh đạn; edge: lưỡi vũ khí để vẽ vệt chém;
// loose: [xương, phần Attack, phần Skill] đạn trong mẫu ẩn đi từ lúc game vẽ đạn bay
const guests = {
  "cung-thu": {
    cast: [38, 62],
    length: 0.6,
    glow: 0.22,
    tip: ["Cung", [0, 0, 0]],
    loose: ["TenCung", 0.5, 0.58],
  },
  "thanh-nu": {
    cast: [38, 68],
    length: 0.7,
    glow: 0.12,
    tip: ["Gay", [0, 0.763, 0]],
  },
  "hiep-sy": {
    cast: [40, 64],
    length: 0.65,
    glow: 0.14,
    tip: ["VuKhi", [0, 1.4, 0]],
    edge: [
      ["VuKhi", [0, 0.45, 0]],
      ["VuKhi", [0, 1.4, 0]],
    ],
  },
  "phap-su": {
    cast: [36, 66],
    length: 0.75,
    glow: 0.14,
    tip: ["VuKhi", [0.055, 1.15, 0.065]],
    loose: ["CauLua", 0, 0.54],
  },
  "chien-binh": {
    cast: [40, 66],
    length: 0.7,
    glow: 0.16,
    tip: ["VuKhi", [0.035, 0.846, 0.042]],
    edge: [
      ["VuKhi", [0, 0.35, 0]],
      ["VuKhi", [0, 1.05, 0]],
    ],
  },
  // Lưỡi hái: vệt chém nằm giữa gốc lưỡi và mũi lưỡi
  "ky-sy": {
    cast: [40, 66],
    length: 0.65,
    glow: 0.14,
    tip: ["VuKhi", [0.45, 0.72, -0.08]],
    edge: [
      ["VuKhi", [0.044, 0.858, -0.008]],
      ["VuKhi", [0.704, 0.455, -0.129]],
    ],
  },
  // Ba vuốt ở tay trái: vệt chém quét từ mũi vuốt 1 tới mũi vuốt 3
  "ky-su": {
    cast: [40, 66],
    length: 0.65,
    glow: 0.16,
    tip: ["Vuot2_3", [-0.148, 0.274, -0.136]],
    edge: [
      ["Vuot1_3", [-0.13, 0.237, -0.116]],
      ["Vuot3_3", [-0.157, 0.248, -0.092]],
    ],
  },
  javeliner: {
    cast: [38, 64],
    length: 0.65,
    glow: 0.14,
    tip: ["Bay", [0, 0.4, 0]],
    loose: ["Bay", 0.41, 0.54],
  },
};
const SCALE = 1.08;
// Nội suy mềm theo các mốc [thời điểm, giá trị]
function curve(keys, t) {
  for (let i = 1; i < keys.length; i++) {
    const [b, w] = keys[i];
    if (t > b) continue;
    const [a, v] = keys[i - 1],
      k = Math.max(0, (t - a) / (b - a));
    return v + (w - v) * k * k * (3 - 2 * k);
  }
  return keys.at(-1)[1];
}
// Nhảy lộn: t từ 0 (nhún) tới 1 (bổ xuống), tới 2 là đứng dậy xong. Góc tính quanh trục ngang
// của thân, âm là đưa ra trước hoặc lên cao
const LAND = 420;
const leap = {
  lift: [
    [0, 0],
    [0.1, -0.2],
    [0.45, 1.75],
    [0.8, 1.65],
    [1, -0.26],
    [1.35, -0.24],
    [2, 0],
  ],
  // Nghiêng mặt phẳng lộn để từ góc nhìn nào cũng thấy vòng sáng
  roll: [
    [0.1, 0],
    [0.35, 0.55],
    [0.75, 0.45],
    [1, 0],
  ],
  arms: [
    [0, 0],
    [0.12, 0.35],
    [0.34, -1.35],
    [0.86, -1.5],
    [1, 0.85],
    [1.4, 0.8],
    [2, 0],
  ],
  back: [
    [0, 0],
    [0.12, 0.4],
    [0.34, -0.25],
    [0.86, -0.4],
    [1, 0.6],
    [1.4, 0.55],
    [2, 0],
  ],
  thighs: [
    [
      [0, 0],
      [0.1, -0.7],
      [0.4, -1.5],
      [0.7, -1.3],
      [1, -1],
      [1.35, -0.95],
      [2, 0],
    ],
    [
      [0, 0],
      [0.1, -0.5],
      [0.4, -0.7],
      [0.7, -0.5],
      [1, 0.4],
      [1.35, 0.4],
      [2, 0],
    ],
  ],
  shins: [
    [
      [0, 0],
      [0.1, 1.1],
      [0.4, 2],
      [0.7, 1.7],
      [1, 1.05],
      [1.35, 1],
      [2, 0],
    ],
    [
      [0, 0],
      [0.1, 1],
      [0.4, 1.7],
      [0.7, 1.4],
      [1, 0.75],
      [1.35, 0.7],
      [2, 0],
    ],
  ],
};
// Các động tác khác của chiêu, cùng cách viết với leap. yaw: số vòng xoay người (nhân với turns),
// lean: gập cả thân tới trước, side: trượt ngang (mét), swell: vũ khí phóng to (phần của swell trong chiêu)
const still = [[0, 0]],
  legs = (front, back, knee = 1.1) => ({
    thighs: [
      [
        [0, 0],
        [0.35, front],
        [1, front],
        [2, 0],
      ],
      [
        [0, 0],
        [0.35, back],
        [1, back],
        [2, 0],
      ],
    ],
    shins: [
      [
        [0, 0],
        [0.35, knee],
        [1, knee],
        [2, 0],
      ],
      [
        [0, 0],
        [0.35, knee * 0.7],
        [1, knee * 0.7],
        [2, 0],
      ],
    ],
  });
const acts = {
  flip: leap,
  // Bước dài đâm thẳng mũi vũ khí
  thrust: {
    lift: [
      [0, 0],
      [0.45, -0.18],
      [1, -0.12],
      [1.4, -0.1],
      [2, 0],
    ],
    lean: [
      [0, 0],
      [0.45, -0.22],
      [1, 0.42],
      [1.4, 0.35],
      [2, 0],
    ],
    back: [
      [0, 0],
      [0.45, -0.25],
      [1, 0.2],
      [2, 0],
    ],
    arms: [
      [0, 0],
      [0.45, 0.8],
      [0.75, 0.75],
      [1, -1.45],
      [1.4, -1.35],
      [2, 0],
    ],
    ...legs(-1.15, 0.7, 0.9),
  },
  // Lướt tới xoay người quét một vòng rộng
  glide: {
    lift: [
      [0, 0],
      [0.25, -0.2],
      [0.6, 0.25],
      [1, -0.05],
      [2, 0],
    ],
    lean: [
      [0, 0],
      [0.25, 0.4],
      [0.8, 0.5],
      [1.3, 0.15],
      [2, 0],
    ],
    back: [
      [0, 0],
      [0.3, 0.3],
      [1, 0.15],
      [2, 0],
    ],
    arms: [
      [0, 0],
      [0.3, 0.7],
      [0.7, 0.5],
      [1, -0.7],
      [1.5, -0.55],
      [2, 0],
    ],
    yaw: [
      [0, 0],
      [0.45, -0.15],
      [1.2, 1],
      [2, 1],
    ],
    ...legs(-0.9, 0.7, 1.1),
  },
  // Giơ vũ khí lên trời cầu lực
  pray: {
    lift: [
      [0, 0],
      [0.6, 0.22],
      [1, 0.05],
      [2, 0],
    ],
    lean: [
      [0, 0],
      [0.6, -0.12],
      [1, 0.12],
      [2, 0],
    ],
    back: [
      [0, 0],
      [0.6, -0.4],
      [1, 0.15],
      [2, 0],
    ],
    arms: [
      [0, 0],
      [0.5, -2.3],
      [0.85, -2.45],
      [1.05, -1.3],
      [1.5, -1.1],
      [2, 0],
    ],
    ...legs(-0.3, 0.2, 0.35),
  },
  // Chém trái phải liên tiếp, thân vặn theo từng nhát
  combo: {
    lift: [
      [0, 0],
      [0.12, -0.08],
      [0.5, 0.06],
      [1, -0.05],
      [2, 0],
    ],
    lean: [
      [0, 0],
      [0.12, 0.2],
      [1, 0.22],
      [2, 0],
    ],
    back: [
      [0, 0],
      [0.15, 0.25],
      [0.5, 0.1],
      [1, 0.3],
      [2, 0],
    ],
    arms: [
      [0, 0],
      [0.12, -1.1],
      [0.5, -0.75],
      [1, -0.85],
      [2, 0],
    ],
    yaw: [
      [0, 0],
      [0.14, -0.12],
      [0.36, 0.12],
      [0.58, -0.12],
      [0.8, 0.12],
      [1, -0.04],
      [2, 0],
    ],
    jab: 0.95,
    ...legs(-0.7, 0.45, 0.85),
  },
  // Kéo vũ khí ra sau vai rồi bổ thẳng xuống
  cleave: {
    lift: [
      [0, 0],
      [0.3, -0.12],
      [0.7, 0.38],
      [1, -0.26],
      [1.45, -0.24],
      [2, 0],
    ],
    lean: [
      [0, 0],
      [0.6, -0.28],
      [0.8, -0.2],
      [1, 0.36],
      [1.45, 0.32],
      [2, 0],
    ],
    back: [
      [0, 0],
      [0.6, -0.55],
      [0.78, -0.5],
      [1, 0.65],
      [1.45, 0.6],
      [2, 0],
    ],
    arms: [
      [0, 0],
      [0.55, -2.35],
      [0.78, -2.5],
      [1, 0.6],
      [1.45, 0.55],
      [2, 0],
    ],
    yaw: [
      [0, 0],
      [0.6, -0.09],
      [1, 0.03],
      [2, 0],
    ],
    ...legs(-0.9, 0.55, 1),
  },
  // Quét từ dưới đất hất lên, người bật theo
  upper: {
    lift: [
      [0, 0],
      [0.45, -0.32],
      [1, 0.75],
      [1.35, 0.55],
      [1.7, -0.12],
      [2, 0],
    ],
    lean: [
      [0, 0],
      [0.45, 0.35],
      [1, -0.28],
      [1.5, -0.1],
      [2, 0],
    ],
    back: [
      [0, 0],
      [0.45, 0.55],
      [1, -0.45],
      [1.5, -0.2],
      [2, 0],
    ],
    arms: [
      [0, 0],
      [0.45, 0.85],
      [1, -2.1],
      [1.4, -2.2],
      [2, 0],
    ],
    yaw: [
      [0, 0],
      [0.45, -0.18],
      [1.1, 1],
      [2, 1],
    ],
    ...legs(-0.8, 0.4, 1),
  },
  // Gập người lấy hơi rồi ưỡn ngực gầm
  roar: {
    lift: [
      [0, 0],
      [0.5, -0.25],
      [1, 0.16],
      [1.4, 0.06],
      [2, 0],
    ],
    lean: [
      [0, 0],
      [0.5, 0.3],
      [1, -0.24],
      [1.5, -0.2],
      [2, 0],
    ],
    back: [
      [0, 0],
      [0.5, 0.6],
      [1, -0.6],
      [1.5, -0.55],
      [2, 0],
    ],
    arms: [
      [0, 0],
      [0.5, 0.6],
      [1, -1.25],
      [1.5, -1.15],
      [2, 0],
    ],
    ...legs(-0.55, 0.35, 0.7),
  },
  // Hai nhát bắt chéo: xoay nửa vòng về hai phía
  cross: {
    lift: [
      [0, 0],
      [0.25, 0.2],
      [0.5, -0.12],
      [0.75, 0.22],
      [1, -0.14],
      [2, 0],
    ],
    lean: [
      [0, 0],
      [0.25, -0.12],
      [0.5, 0.25],
      [0.75, -0.05],
      [1, 0.3],
      [2, 0],
    ],
    back: [
      [0, 0],
      [0.25, -0.35],
      [0.5, 0.4],
      [0.75, -0.3],
      [1, 0.45],
      [2, 0],
    ],
    arms: [
      [0, 0],
      [0.25, -1.9],
      [0.5, 0.35],
      [0.75, -1.9],
      [1, 0.5],
      [2, 0],
    ],
    yaw: [
      [0, 0],
      [0.25, -0.12],
      [0.5, 0.14],
      [0.75, 0.16],
      [1, -0.1],
      [2, 0],
    ],
    jab: 0.6,
    ...legs(-0.75, 0.5, 0.9),
  },
  // Xoay lốc hơi rời mặt đất, thân nghiêng chao theo vũ khí
  cyclone: {
    lift: [
      [0, 0],
      [0.12, 0.3],
      [0.5, 0.42],
      [0.9, 0.3],
      [1, 0],
    ],
    lean: [
      [0, 0],
      [0.15, 0.16],
      [0.9, 0.16],
      [1.4, 0],
    ],
    roll: [
      [0, 0],
      [0.2, 0.24],
      [0.4, -0.18],
      [0.6, 0.24],
      [0.8, -0.18],
      [1, 0],
      [2, 0],
    ],
    back: [
      [0, 0],
      [0.2, 0.2],
      [1, 0.2],
      [1.6, 0],
    ],
    arms: [
      [0, 0],
      [0.15, -0.55],
      [0.9, -0.45],
      [1.6, 0],
    ],
    yaw: [
      [0, 0],
      [1, 1],
      [2, 1],
    ],
    ...legs(-0.35, 0.5, 0.75),
  },
  // Chúi người húc vai về phía trước
  rush: {
    lift: [
      [0, 0],
      [0.2, -0.22],
      [0.6, 0.12],
      [1, -0.12],
      [2, 0],
    ],
    lean: [
      [0, 0],
      [0.2, 0.5],
      [1, 0.72],
      [1.4, 0.2],
      [2, 0],
    ],
    back: [
      [0, 0],
      [0.2, 0.35],
      [1, 0.2],
      [1.5, 0.1],
      [2, 0],
    ],
    arms: [
      [0, 0],
      [0.25, 0.75],
      [0.85, 0.7],
      [1, -1.15],
      [1.5, -1],
      [2, 0],
    ],
    ...legs(-1.25, 0.75, 1.3),
  },
  // Dồn lực, bay lên xoáy nhiều vòng rồi giáng nhát cuối
  reaper: {
    lift: [
      [0, 0],
      [0.18, -0.32],
      [0.32, 1.1],
      [0.78, 1.35],
      [1, -0.28],
      [1.5, -0.26],
      [2, 0],
    ],
    lean: [
      [0, 0],
      [0.18, 0.2],
      [0.35, 0.4],
      [0.8, 0.2],
      [1, 0.36],
      [1.5, 0.3],
      [2, 0],
    ],
    roll: [
      [0, 0],
      [0.3, 0.3],
      [0.55, -0.3],
      [0.8, 0.25],
      [1, 0],
      [2, 0],
    ],
    back: [
      [0, 0],
      [0.18, 0.4],
      [0.35, -0.2],
      [0.8, -0.4],
      [1, 0.6],
      [1.5, 0.55],
      [2, 0],
    ],
    arms: [
      [0, 0],
      [0.18, 0.6],
      [0.35, -0.7],
      [0.78, -2.2],
      [1, 0.7],
      [1.5, 0.6],
      [2, 0],
    ],
    yaw: [
      [0, 0],
      [0.16, -0.03],
      [1, 1],
      [2, 1],
    ],
    ...legs(-0.8, 0.5, 1.1),
  },
  // Xoay lưỡi hái quanh người
  whirl: {
    lift: [
      [0, 0],
      [0.2, 0.12],
      [0.85, 0.12],
      [1, 0],
    ],
    lean: [
      [0, 0],
      [0.2, 0.22],
      [0.85, 0.22],
      [1.4, 0],
    ],
    arms: [
      [0, 0],
      [0.2, 0.55],
      [0.9, 0.55],
      [1.6, 0],
    ],
    back: [
      [0, 0],
      [0.2, 0.15],
      [1, 0.15],
      [1.6, 0],
    ],
    yaw: [
      [0, 0],
      [1, 1],
      [2, 1],
    ],
    ...legs(-0.55, 0.35, 0.8),
  },
  // Bật cao rồi bổ xuống
  crash: {
    ...leap,
    roll: still,
    lift: [
      [0, 0],
      [0.12, -0.22],
      [0.55, 2.3],
      [0.78, 2.1],
      [1, -0.24],
      [1.4, -0.22],
      [2, 0],
    ],
    lean: [
      [0, 0],
      [0.4, -0.35],
      [0.75, -0.3],
      [1, 0.3],
      [1.4, 0.25],
      [2, 0],
    ],
    arms: [
      [0, 0],
      [0.15, 0.4],
      [0.5, -2.3],
      [0.78, -2.5],
      [1, 0.7],
      [1.4, 0.65],
      [2, 0],
    ],
  },
  // Bay lên xoáy như mũi khoan
  drill: {
    ...leap,
    roll: still,
    lift: [
      [0, 0],
      [0.1, -0.22],
      [0.4, 2.1],
      [0.8, 2.3],
      [1, -0.26],
      [1.4, -0.24],
      [2, 0],
    ],
    lean: [
      [0, 0],
      [0.15, 0],
      [0.45, 0.85],
      [0.82, 1.05],
      [1, 0.35],
      [1.4, 0.3],
      [2, 0],
    ],
    yaw: [
      [0.1, 0],
      [0.9, 1],
      [2, 1],
    ],
    arms: [
      [0, 0],
      [0.12, 0.4],
      [0.4, -1.7],
      [0.82, -2.1],
      [1, 0.8],
      [1.4, 0.75],
      [2, 0],
    ],
  },
  // Giơ cao rồi cắm xuống đất
  plant: {
    lift: [
      [0, 0],
      [0.45, 0.35],
      [0.75, 0.3],
      [1, -0.3],
      [1.5, -0.28],
      [2, 0],
    ],
    lean: [
      [0, 0],
      [0.5, -0.2],
      [1, 0.25],
      [1.5, 0.22],
      [2, 0],
    ],
    back: [
      [0, 0],
      [0.55, -0.4],
      [1, 0.6],
      [1.5, 0.55],
      [2, 0],
    ],
    arms: [
      [0, 0],
      [0.55, -2.2],
      [0.72, -2.3],
      [1, 0.45],
      [1.5, 0.4],
      [2, 0],
    ],
    ...legs(-0.95, 0.35, 1.15),
  },
  // Vũ khí phóng to rồi quét một vòng
  swell: {
    lift: [
      [0, 0],
      [0.4, -0.12],
      [1, 0.05],
      [2, 0],
    ],
    lean: [
      [0, 0],
      [0.5, -0.12],
      [1, 0.2],
      [2, 0],
    ],
    back: [
      [0, 0],
      [0.5, -0.3],
      [1, 0.3],
      [2, 0],
    ],
    arms: [
      [0, 0],
      [0.5, -1.1],
      [0.85, 0.45],
      [1.5, 0.45],
      [2, 0],
    ],
    yaw: [
      [0, 0],
      [0.5, -0.22],
      [1.25, 1],
      [2, 1],
    ],
    swell: [
      [0, 0],
      [0.5, 1],
      [1.3, 1],
      [1.8, 0],
    ],
    ...legs(-0.6, 0.45, 0.8),
  },
  // Thu người tụ lực, rồi đâm liên tiếp ở phần sau
  charge: {
    lift: [
      [0, 0],
      [0.4, -0.3],
      [0.88, -0.34],
      [1, -0.1],
      [2, 0],
    ],
    lean: [
      [0, 0],
      [0.4, -0.18],
      [0.88, -0.24],
      [1, 0.35],
      [1.7, 0.3],
      [2, 0],
    ],
    back: [
      [0, 0],
      [0.4, 0.35],
      [0.88, 0.4],
      [1, 0.2],
      [2, 0],
    ],
    arms: [
      [0, 0],
      [0.4, 0.75],
      [0.88, 0.9],
      [1, -0.95],
      [1.75, -0.9],
      [2, 0],
    ],
    jab: 0.8,
    ...legs(-1.05, 0.3, 1.35),
  },
  // Trượt xoáy sang bên rồi lùi về chỗ cũ
  slide: {
    lift: [
      [0, 0],
      [0.3, -0.12],
      [0.8, -0.12],
      [1, 0],
    ],
    lean: [
      [0, 0],
      [0.25, 0.35],
      [0.8, 0.35],
      [1.3, 0],
    ],
    back: [
      [0, 0],
      [0.3, 0.25],
      [0.9, 0.2],
      [1.6, 0],
    ],
    arms: [
      [0, 0],
      [0.2, 0.5],
      [0.85, 0.5],
      [1.6, 0],
    ],
    yaw: [
      [0, 0],
      [1, 1],
      [2, 1],
    ],
    side: [
      [0, 0],
      [0.45, 2],
      [0.6, 1.9],
      [1, 0],
      [2, 0],
    ],
    ...legs(-0.8, 0.5, 0.95),
  },
  // Chém chéo liên tiếp cùng các bóng đen
  shadow: {
    lift: [
      [0, 0],
      [0.15, 0.15],
      [1, 0.05],
      [2, 0],
    ],
    lean: [
      [0, 0],
      [0.15, 0.15],
      [1, 0.15],
      [2, 0],
    ],
    back: [
      [0, 0],
      [0.2, 0.25],
      [1, 0.25],
      [2, 0],
    ],
    arms: [
      [0, 0],
      [0.15, -1],
      [1, -0.9],
      [2, 0],
    ],
    yaw: [
      [0, 0],
      [1, 1],
      [2, 1],
    ],
    jab: 1,
    ...legs(-0.7, 0.4, 0.9),
  },
};
// Vòng lộn trải từ lúc rời đất tới lúc bổ xuống, giữa chừng nhanh hơn hai đầu
function tumble(t, turns) {
  const e = Math.min(1, Math.max(0, (t - 0.12) / 0.87));
  return t < 1
    ? turns * Math.PI * 2 * (0.5 * e * e * (3 - 2 * e) + 0.5 * e)
    : 0;
}
// Bẻ từng khớp quanh trục ngang của thân, cộng thêm vào động tác đang chạy
function limber(body) {
  const find = (n) => body.getObjectByName(n),
    spine = ["spine_01", "spine_02", "spine_03"].map(find),
    arms = ["upperarm_l", "upperarm_r"].map(find),
    thighs = ["thigh_l", "thigh_r"].map(find),
    shins = ["calf_l", "calf_r"].map(find),
    all = [...spine, ...arms, ...thighs, ...shins];
  if (all.some((b) => !b)) return null;
  const kept = all.map(() => new T.Quaternion()),
    axis = new T.Vector3(),
    parent = new T.Quaternion(),
    turn = new T.Quaternion();
  let bent = false;
  const bend = (bone, angle) => {
    bone.parent.getWorldQuaternion(parent);
    // Trục ngang của thân đổi về khung của khớp cha
    turn.setFromAxisAngle(
      axis
        .set(1, 0, 0)
        .applyQuaternion(body.getWorldQuaternion(turn))
        .applyQuaternion(parent.invert()),
      angle,
    );
    bone.quaternion.premultiply(turn);
  };
  return {
    undo() {
      if (bent) all.forEach((b, i) => b.quaternion.copy(kept[i]));
      bent = false;
    },
    // jab: góc tay nhấp thêm cho từng nhát đâm
    pose(t, leap, jab = 0) {
      all.forEach((b, i) => kept[i].copy(b.quaternion));
      bent = true;
      for (const b of spine) bend(b, curve(leap.back, t) / 3);
      for (const b of arms) bend(b, curve(leap.arms, t) + jab);
      thighs.forEach((b, i) => bend(b, curve(leap.thighs[i], t)));
      shins.forEach((b, i) => bend(b, curve(leap.shins[i], t)));
    },
  };
}
// Thiếu mẫu nào thì dùng mẫu cũ cùng nghề
const spares = {
  "hiep-sy": "knight",
  knight: "thien-kiem",
  "cung-thu": "tho-san",
  "phap-su": "dan-tinh",
};
// Chuyển động chân của mẫu khớp 2,9 m/s, nhân vật trong game chạy 5 m/s
const STRIDE = 5 / 2.9;
function welcome(gltf, name) {
  const { cast, glow, edge } = guests[name],
    swaps = new Map();
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    if (!swaps.has(o.material)) {
      // Vật liệu thường nhẹ hơn loại Physical trên điện thoại
      const m = new T.MeshStandardMaterial().copy(o.material);
      m.metalness *= 0.46;
      // Ngọc đã có ảnh phát sáng riêng, phần còn lại tự sáng nhẹ
      if (m.map && !m.emissiveMap) {
        m.emissiveMap = m.map;
        m.emissive.setScalar(glow);
      }
      swaps.set(o.material, m);
    }
    o.material = swaps.get(o.material);
  });
  const clip = gltf.animations.find((c) => c.name === "Cast");
  if (clip)
    gltf.animations = [
      ...gltf.animations.filter((c) => c !== clip),
      T.AnimationUtils.subclip(clip, "Skill", ...cast, 30),
    ];
  if (edge) gltf.paths = sweep(gltf, edge);
}
// Vệt chém của mẫu cận chiến: dò vị trí lưỡi vũ khí suốt động tác, dạng giống paths của knightClips
function sweep(gltf, edge) {
  const rig = cloneRig(gltf.scene),
    ends = edge.map(([bone, at]) => [rig.getObjectByName(bone), at]),
    mixer = new T.AnimationMixer(rig),
    at = new T.Vector3(),
    paths = {};
  if (ends.some(([bone]) => !bone)) return paths;
  for (const clip of gltf.animations) {
    if (clip.name !== "Attack" && clip.name !== "Skill") continue;
    const action = mixer.clipAction(clip).play(),
      path = (paths[clip.name] = []);
    for (let s = 0; s <= 40; s++) {
      mixer.setTime((clip.duration * s) / 40.01);
      rig.updateMatrixWorld(true);
      for (const [bone, p] of ends)
        path.push(...bone.localToWorld(at.set(...p)).toArray());
    }
    action.stop();
  }
  mixer.uncacheRoot(rig);
  return paths;
}
const assets = new Map(),
  loader = new GLTFLoader();
const required = ["Idle", "Run", "Attack", "Death"];
async function load(name) {
  try {
    const res = await fetch("./assets/" + name + ".glb", {
      signal: AbortSignal.timeout(90000),
    });
    if (!res.ok) throw Error("HTTP " + res.status);
    const gltf = await loader.parseAsync(await res.arrayBuffer(), "./assets/");
    if (
      !required.every((n) =>
        gltf.animations.some((c) => c.name === n && c.duration > 0),
      )
    )
      throw Error("Thiếu hoạt ảnh");
    // Không có bản đồ phản xạ trong cảnh di động. Giữ phần sáng khuếch tán trên thép.
    if (name === "knight") {
      const materials = new Set();
      gltf.scene.traverse((o) => {
        if (o.isSkinnedMesh) materials.add(o.material);
      });
      if (!materials.size) throw Error("Thiếu bộ xương Hiệp Sĩ");
      for (const mat of materials) mat.metalness *= 0.46;
      const { clips, paths } = knightClips(gltf.scene);
      gltf.animations = [
        ...gltf.animations.filter((c) => !clips.some((m) => m.name === c.name)),
        ...clips,
      ];
      gltf.paths = paths;
    }
    // Tự sáng nhẹ để áo tối vẫn nổi trên nền khi nhìn từ xa
    if (guests[name]) welcome(gltf, name);
    else if (name !== "lang-tro")
      gltf.scene.traverse((o) => {
        if (!o.isMesh || !o.material.map) return;
        o.material.emissiveMap = o.material.map;
        o.material.emissive.setScalar(name === "dan-tinh" ? 0.6 : 0.3);
      });
    if (name !== "lang-tro" && name !== "thien-kiem") tailor(gltf.scene, name);
    assets.set(name, gltf);
    return;
  } catch (error) {
    console.warn("Dùng mẫu dự phòng " + name, error);
    if (spares[name]) return summon(spares[name]);
  }
}
// Mỗi mẫu chỉ tải khi cần tới, và chỉ tải một lần
const calls = new Map();
export function summon(name) {
  if (!calls.has(name)) calls.set(name, load(name));
  return calls.get(name);
}
export const loadClassic = () => summon("lang-tro");
// Mẫu của nghề, hoặc mẫu dự phòng gần nhất đã tải được
export function standIn(name) {
  for (; name; name = spares[name]) {
    const g = classic(name);
    if (g) return g;
  }
  return null;
}
function paint(size, fn) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const c = canvas.getContext("2d");
  c.scale(size / 256, size / 256);
  fn(c);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
export const shadowMap = paint(128, (c) => {
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "#120f10dd");
  g.addColorStop(0.52, "#120f1088");
  g.addColorStop(1, "#120f1000");
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 256);
});
const slashMap = paint(256, (c) => {
  // Trái là đuôi vệt, phải là lưỡi kiếm; trên là mũi kiếm
  for (let y = 0; y < 256; y += 2) {
    const edge = y / 256,
      power = Math.pow(1 - edge, 0.8) * 0.95 + (y < 18 ? 0.3 : 0);
    const grad = c.createLinearGradient(0, 0, 256, 0),
      tone = (a) =>
        `rgba(255,${Math.round(190 + 60 * (1 - edge))},${Math.round(110 + 110 * (1 - edge))},${a})`;
    grad.addColorStop(0, tone(0));
    grad.addColorStop(0.55, tone(power * 0.35));
    grad.addColorStop(1, tone(Math.min(1, power)));
    c.fillStyle = grad;
    c.fillRect(0, y, 256, 2);
  }
});
const TRAIL = 24,
  AXIS_X = new T.Vector3(1, 0, 0);
// Tư thế ngồi khoanh chân, xoay từng khớp theo hướng trong khung của thân nên dùng chung cho ba bộ xương
const seats = {
  knight: ["Pelvis", "Thigh.", "Shin.", "Foot.", "Upper.", "Fore.", "Hand."],
  guest: [
    "pelvis",
    "thigh_",
    "calf_",
    "foot_",
    "upperarm_",
    "lowerarm_",
    "hand_",
  ],
  other: ["Hips", "Hip", "Knee", "Foot", "Arm", "Fore", "Hand"],
};
function seat(body, name) {
  // GLTFLoader bỏ dấu chấm trong tên khớp
  const guest = guests[name],
    find = (key) =>
      body.getObjectByName(key.replace(".", "")) || body.getObjectByName(key),
    [hips, thigh, shin, foot, upper, fore, hand] =
      seats[guest ? "guest" : name] || seats.other,
    base = find(hips),
    links = [];
  for (const [side, s] of [
    [guest ? "l" : "L", 1],
    [guest ? "r" : "R", -1],
  ]) {
    links.push(
      [find(thigh + side), find(shin + side), [0.74 * s, -0.06, 0.67]],
      [find(shin + side), find(foot + side), [-0.93 * s, -0.12, 0.3]],
      [find(upper + side), find(fore + side), [0.42 * s, -0.86, 0.28]],
      [find(fore + side), find(hand + side), [0.1 * s, -0.3, 0.95]],
    );
    for (const [part, z] of [
      ["SkirtF", 0.72],
      ["SkirtB", -0.6],
    ]) {
      const a = find(part + side);
      if (a) links.push([a, find(part + side + "2"), [0.68 * s, -0.1, z]]);
    }
  }
  // Tà váy xòe quanh người, không rủ xuyên nền
  if (guest && base) {
    body.updateWorldMatrix(true, true);
    const hub = body.worldToLocal(base.getWorldPosition(new T.Vector3()));
    for (const row of ["L1", "L2", "L3", "R1", "R2", "R3", "S", "T"]) {
      const chain = [1, 2, 3, 4].map((k) => find(`Vay${row}_${k}`));
      if (chain.some((o) => !o)) continue;
      const out = body
        .worldToLocal(chain[3].getWorldPosition(new T.Vector3()))
        .sub(hub)
        .setY(0)
        .normalize();
      for (let k = 0; k < 3; k++)
        links.push([
          chain[k],
          chain[k + 1],
          [out.x, [0.05, -0.2, -0.12][k], out.z],
        ]);
    }
  }
  if (!base || links.some(([a, b]) => !a || !b)) return null;
  const bones = [base, ...links.map((l) => l[0])],
    kept = bones.map((b) => ({
      q: b.quaternion.clone(),
      p: b.position.clone(),
    })),
    a = new T.Vector3(),
    b = new T.Vector3(),
    want = new T.Vector3(),
    frame = new T.Quaternion(),
    parent = new T.Quaternion(),
    turn = new T.Quaternion(),
    goal = new T.Quaternion();
  let k = 0,
    posed = false;
  return {
    // Trả khớp về đúng chỗ trước khi bộ trộn động tác chạy tiếp
    undo() {
      if (!posed) return;
      bones.forEach((bone, i) => {
        bone.quaternion.copy(kept[i].q);
        bone.position.copy(kept[i].p);
      });
      posed = false;
    },
    pose(dt, on) {
      k = Math.max(0, Math.min(1, k + (on ? dt : -dt) * 3.2));
      if (!k) return;
      const e = k * k * (3 - 2 * k);
      bones.forEach((bone, i) => {
        kept[i].q.copy(bone.quaternion);
        kept[i].p.copy(bone.position);
      });
      posed = true;
      body.updateWorldMatrix(true, true);
      body.getWorldQuaternion(frame);
      if (guest) {
        // Khớp gốc của mẫu này nằm nghiêng nên hạ người theo trục đứng của thân
        base.getWorldPosition(a);
        body.worldToLocal(a);
        a.y += (0.17 - a.y) * e;
        base.position.copy(base.parent.worldToLocal(body.localToWorld(a)));
        base.updateWorldMatrix(false, true);
      } else {
        base.position.y += (0.17 - base.position.y) * e;
        body.updateWorldMatrix(true, true);
      }
      for (const [bone, tip, dir] of links) {
        bone.getWorldPosition(a);
        tip.getWorldPosition(b);
        want
          .set(...dir)
          .normalize()
          .applyQuaternion(frame);
        turn.setFromUnitVectors(b.sub(a).normalize(), want);
        bone.parent.getWorldQuaternion(parent);
        // Xoay trong khung thế giới, đổi về khung của khớp cha
        goal
          .copy(parent)
          .invert()
          .multiply(turn)
          .multiply(parent)
          .multiply(bone.quaternion);
        bone.quaternion.slerp(goal, e);
        bone.updateWorldMatrix(false, true);
      }
    },
  };
}
export function classic(name) {
  const source = assets.get(name);
  if (!source) return null;
  const wolf = name === "lang-tro",
    g = new T.Group();
  const knight = name === "knight",
    guest = guests[name],
    rigged = knight || guest || name === "tho-san" || name === "dan-tinh";
  const body = rigged ? cloneRig(source.scene) : source.scene.clone(true);
  body.position.y = 0.075;
  body.scale.setScalar(
    (guest && SCALE) || (wolf ? 0.92 : knight ? 1.15 : 1.05),
  );
  body.traverse((o) => {
    // Khung bao theo thế nghỉ, kiếm vung ra ngoài vẫn phải vẽ
    if (o.isSkinnedMesh) o.frustumCulled = false;
    if (o.isMesh) o.userData.shared = true;
  });
  g.add(body);
  // Vũ khí theo bậc; đường lưỡi chém tính một lần cho mỗi món rồi dùng chung
  const arms =
    guest &&
    armory(body, name, (key, edge) => {
      source.trails ||= new Map();
      if (!source.trails.has(key)) source.trails.set(key, sweep(source, edge));
      return source.trails.get(key);
    });
  if (rigged) {
    const plates = plating(body, name),
      dress = wardrobe(body, name);
    g.wear = (look) => {
      arms?.wear(look);
      plates?.(look);
      dress(look);
    };
  }
  const mixer = new T.AnimationMixer(body);
  const actions = Object.fromEntries(
    source.animations.map((clip) => [clip.name, mixer.clipAction(clip)]),
  );
  for (const key of ["Death", "Attack", "Attack2", "Skill"])
    if (actions[key]) {
      actions[key].setLoop(T.LoopOnce, 1);
      actions[key].clampWhenFinished = true;
    }
  // Nhịp ra đòn của máy chủ là nửa giây
  if (!wolf) actions.Attack.setDuration(0.5);
  const radius = wolf ? 0.87 : 0.72;
  const shadow = new T.Mesh(
    new T.PlaneGeometry(radius * 2, radius * 2),
    new T.MeshBasicMaterial({
      transparent: true,
      map: shadowMap,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.067;
  g.add(shadow);
  let slash;
  if (wolf) {
    g.demon = body;
    g.health = new T.Group();
    g.add(g.health);
    g.health.position.y = 1.86;
    const bar = (color, w, h, z) => {
      const rectangle = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({ color }),
      );
      rectangle.position.z = z;
      g.health.add(rectangle);
      return rectangle;
    };
    bar(0x251b19, 1.18, 0.115, 0);
    g.bar = bar(0xd34c2c, 1.13, 0.079, 0.008);
    g.health.rotation.x = -0.63;
  } else {
    // Dải sáng nối các vị trí thật của lưỡi kiếm
    const geo = new T.BufferGeometry(),
      uv = [],
      indices = [];
    for (let i = 0; i <= TRAIL; i++) {
      uv.push(i / TRAIL, 0, i / TRAIL, 1);
      const j = i * 2;
      if (i) indices.push(j - 2, j - 1, j, j, j - 1, j + 1);
    }
    geo.setAttribute(
      "position",
      new T.Float32BufferAttribute(new Float32Array((TRAIL + 1) * 6), 3),
    );
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(indices);
    slash = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({
        map: slashMap,
        transparent: true,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
        depthWrite: false,
        fog: false,
      }),
    );
    slash.frustumCulled = false;
    slash.position.copy(body.position);
    slash.scale.copy(body.scale);
    slash.visible = false;
    g.add(slash);
  }
  let current = "",
    lastTime = null,
    lastCd = 0,
    second = false,
    clip = "Attack";
  // Khớp ngực ngửa ra khi bắn lên trời, dùng cho kỹ năng của Thợ Săn
  const chest = body.getObjectByName("Chest"),
    tilt = new T.Quaternion(),
    [arrow, shot, thrown] = guest?.loose || [],
    nocked = arrow && body.getObjectByName(arrow),
    held = nocked?.scale.clone();
  if (guest) {
    const bone = body.getObjectByName(guest.tip[0]),
      at = new T.Vector3(...guest.tip[1]);
    if (bone) g.tip = () => arms?.tip?.() || bone.localToWorld(at.clone());
  }
  // Tâm lộn ngang hông, tính từ gốc thân
  const HIP = 1.05,
    REST = body.position.y,
    far = guest?.edge && [
      body.getObjectByName(guest.edge[1][0]),
      new T.Vector3(...guest.edge[1][1]),
    ];
  // Mũi lưỡi vũ khí và một điểm phía trong, cho dải sáng lúc nhảy lộn
  if (far?.[0])
    g.blade = () => {
      const tip = arms?.far?.() || far[0].localToWorld(far[1].clone()),
        hub = body.localToWorld(new T.Vector3(0, HIP / body.scale.y, 0));
      return [tip.sub(hub).multiplyScalar(1.32).add(hub), hub.lerp(tip, 0.36)];
    };
  // Bóng của chính nhân vật, dùng chung bộ xương nên luôn cùng tư thế.
  // g.shades: { until, count, pivot } là phân thân vây quanh pivot; g.veiled là đang ẩn thân
  let haunt = null;
  function ghosts(time) {
    if (g.shades && time > g.shades.until) g.shades = null;
    const count = g.shades?.count || 0,
      kind = g.veiled ? "veil" : count ? "shade" + g.shades.until : "";
    if ((haunt?.kind || "") !== kind) {
      haunt?.root.removeFromParent();
      haunt?.mat.dispose();
      haunt = null;
      body.visible = true;
      if (!kind || !g.parent) return;
      const root = new T.Group(),
        mat = new T.MeshBasicMaterial({
          color: g.veiled ? 0x8ff0d0 : 0x0d4a34,
          transparent: true,
          opacity: g.veiled ? 0.2 : 0.72,
        }),
        pairs = [];
      body.traverseVisible((o) => {
        if (!o.isMesh || o === slash || o.material.blending === 2) return;
        for (let i = 0; i < (count || 1); i++) {
          const m = o.isSkinnedMesh
            ? new T.SkinnedMesh(o.geometry, mat)
            : new T.Mesh(o.geometry, mat);
          if (o.isSkinnedMesh) {
            m.bindMode = "detached";
            m.bind(o.skeleton, o.bindMatrix);
          }
          m.userData.shared = true;
          m.matrixAutoUpdate = m.frustumCulled = false;
          root.add(m);
          pairs.push([o, m, i]);
        }
      });
      body.visible = !g.veiled;
      g.parent.add(root);
      haunt = { kind, root, mat, pairs };
    }
    if (!haunt) return;
    haunt.root.visible = g.visible;
    if (count)
      haunt.mat.opacity = 0.72 * Math.min(1, (g.shades.until - time) / 220);
    const turns = Array.from({ length: count || 1 }, (_, i) => {
      const m = new T.Matrix4();
      if (!count) return m;
      const { x, z } = g.shades.pivot;
      return m
        .makeTranslation(x, 0, z)
        .multiply(
          new T.Matrix4().makeRotationY(((i + 1) * Math.PI * 2) / (count + 1)),
        )
        .multiply(new T.Matrix4().makeTranslation(-x, 0, -z));
    });
    for (const [o, m, i] of haunt.pairs)
      m.matrix.multiplyMatrices(
        turns[i],
        o.isSkinnedMesh ? o.bindMatrix : o.matrixWorld,
      );
  }
  const relax = rigged ? seat(body, name) : null,
    joints = guest ? limber(body) : null;
  // Nghiêng trước rồi mới lộn
  body.rotation.order = "ZXY";
  g.animate = (time, moving, cd, dead = false, sit = false) => {
    const dt = lastTime === null ? 0 : Math.min(0.1, (time - lastTime) * 0.001);
    lastTime = time;
    // g.vault: { from, air, rest, turns, act, big } do game.js đặt khi ra chiêu có động tác riêng
    const rest = g.vault?.rest || LAND;
    if (g.vault && (dead || time > g.vault.from + g.vault.air + rest))
      g.vault = null;
    // 0 tới 1 là trên không, 1 tới 2 là đứng dậy
    const past = g.vault && Math.max(0, time - g.vault.from),
      vault =
        g.vault &&
        (past < g.vault.air
          ? past / g.vault.air
          : 1 + (past - g.vault.air) / rest);
    const strike = cd > lastCd && !(g.vault && current === "Attack");
    if (strike) {
      second = !second;
      clip = g.power && actions.Skill ? "Skill" : "Attack";
      if (clip === "Attack" && second && actions.Attack2) clip = "Attack2";
    }
    const key = dead
      ? "Death"
      : g.vault
        ? "Attack"
        : cd > (wolf ? 14 : 0)
          ? clip
          : moving
            ? "Run"
            : "Idle";
    const fight = key === clip;
    if (key !== current || (fight && strike)) {
      const prior = actions[current],
        next = actions[key];
      if (prior && prior !== next) prior.fadeOut(0.075);
      next.reset();
      if (fight && !wolf && key !== "Skill")
        next.setDuration(g.power ? 0.85 : 0.5);
      if (guest && key === "Skill") next.setDuration(guest.length);
      if (prior && prior !== next) next.fadeIn(0.075);
      next.play();
      current = key;
    }
    lastCd = cd;
    // Hết thể lực thì bước chậm lại
    if (actions.Run && !wolf)
      actions.Run.timeScale =
        (g.tired ? 0.55 : 1) * (guest ? STRIDE / SCALE : 1);
    joints?.undo();
    relax?.undo();
    arms?.undo();
    // Giữ thế cầm vũ khí đầu đòn chém, phần còn lại do joints bẻ khớp
    if (g.vault) actions.Attack.time = 0;
    mixer.update(dt);
    arms?.pose(dt, time, { fight, dead, sit });
    relax?.pose(dt, sit && !dead);
    const phase = fight
      ? actions[key].time / actions[key].getClip().duration
      : 0;
    if (!wolf) body.rotation.y = key === "Skill" && !guest ? whirl(phase) : 0;
    if (g.vault || g.aloft) {
      g.aloft = !!g.vault;
      // Nghiêng về phía mặt vòng lộn quay ra máy quay (đặt ở phía +z, trên cao)
      if (g.vault && (vault < 0.1 || !g.vault.side))
        g.vault.side = Math.sin(g.rotation.y) > 0 ? -1 : 1;
      const act = acts[g.vault?.act] || leap,
        at = (key) => (g.vault && act[key] ? curve(act[key], vault) : 0),
        a = !g.vault
          ? 0
          : act === leap
            ? tumble(vault, g.vault.turns)
            : at("lean"),
        lift = at("lift"),
        roll = at("roll") * (g.vault?.side || 0);
      body.rotation.set(
        a,
        at("yaw") * (g.vault?.turns || 1) * Math.PI * 2,
        roll,
      );
      body.position.set(
        at("side") + HIP * Math.sin(roll) * Math.cos(a),
        REST + lift + HIP * (1 - Math.cos(roll) * Math.cos(a)),
        -HIP * Math.sin(a),
      );
      shadow.scale.setScalar(1 - 0.22 * Math.max(0, lift));
      arms?.swell(1 + at("swell") * ((g.vault?.big || 1) - 1));
      shadow.position.x = body.position.x;
      if (g.vault)
        joints?.pose(
          vault,
          act,
          act.jab && vault > (act === acts.charge ? 1 : 0.15) && vault < 1.8
            ? act.jab * Math.sin(past * 0.03)
            : 0,
        );
    }

    // Tên đã rời dây thì game vẽ mũi tên bay, tên trong mẫu ẩn đi
    if (nocked && shot && !fight) nocked.scale.copy(held);
    if (nocked && fight && phase > (key === "Skill" ? thrown : shot))
      nocked.scale.setScalar(0);
    if (fight && g.power && name === "tho-san" && chest)
      chest.quaternion.premultiply(
        tilt.setFromAxisAngle(
          AXIS_X,
          -0.75 * Math.sin(Math.PI * Math.min(1, phase * 1.25)),
        ),
      );
    if (slash) {
      const path = (arms?.paths || source.paths)?.[key];
      const head = Math.min(phase, key === "Skill" ? 0.84 : 0.74),
        span = key === "Skill" ? 0.2 : 0.3,
        from = key === "Skill" ? 0.24 : 0.3;
      slash.visible =
        !!path && fight && !g.vault && phase > from && phase < 0.95;
      if (slash.visible) {
        const steps = path.length / 6 - 1,
          pos = slash.geometry.attributes.position;
        for (let i = 0; i <= TRAIL; i++) {
          const at = Math.max(from, head - span + (span * i) / TRAIL) * steps,
            a = Math.floor(at),
            k = at - a,
            b = Math.min(steps, a + 1);
          for (let e = 0; e < 6; e++)
            pos.array[i * 6 + e] =
              path[a * 6 + e] * (1 - k) + path[b * 6 + e] * k;
        }
        pos.needsUpdate = true;
        slash.material.opacity =
          Math.min(1, (0.95 - phase) / 0.22) * (g.power ? 1 : 0.85);
      }
    }
    ghosts(time);
    // Bóng đổ nằm dưới thân khi đã ngã
    const fall = dead && !guest ? Math.min(1, actions.Death.time / 0.8) : 0;
    shadow.position.z = -0.85 * fall;
    shadow.scale.y = 1 + 0.7 * fall;
    if (g.health) g.health.visible = !dead;
    g.userData.clip = current === "Attack2" ? "Attack" : current;
  };
  Object.assign(g.userData, { mixer, actions });
  g.userData.asset = name;
  g.userData.dispose = () => {
    haunt?.root.removeFromParent();
    mixer.stopAllAction();
    mixer.uncacheRoot(body);
    if (rigged)
      body.traverse((o) => {
        if (o.isSkinnedMesh) o.skeleton.dispose();
      });
  };
  return g;
}
// Authored brush contours in a 256-unit tile. Alternating dark cuts and thin highlights.
function stroke(c, color, width, path) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.stroke(new Path2D(path));
}
function fill(c, color, path) {
  c.fillStyle = color;
  c.fill(new Path2D(path));
}
export function groundArt(c, random) {
  c.save();
  for (let i = 0; i < 470; i++) {
    const x = random() * 26 - 13,
      z = random() * 26 - 13;
    if (Math.abs(z - 3) < 1.1 || Math.abs(x - 0.85 * Math.sin(z * 0.56)) < 1.2)
      continue;
    c.save();
    c.translate(x, z);
    c.rotate(random() * 6.28);
    const k = 0.002 + random() * 0.004;
    c.scale(k, k);
    fill(
      c,
      "#1c322899",
      "M-105 1Q-68 -45 -21 -36L-30 -50Q41 -73 94 -25L58 -31L84 0L12 16L32 26L-62 27Z",
    );
    fill(
      c,
      "#ad9a545e",
      "M-78 -23Q-30 -51 1 -39L-10 -54L64 -21L17 -27L-9 -10Z",
    );
    stroke(
      c,
      "#c7b87177",
      4,
      "M-55 -25L-26 -34L-14 -29M15 -40L39 -31M-11 0L14 -5",
    );
    fill(c, "#b0ab6988", "M-1 0L-39 -41L-8 -17L-13 -65L4 -19L25 -35L9 -5Z");
    c.restore();
  }
  c.restore();
}
export function cracks(c, w, h) {
  c.save();
  c.scale(w / 256, h / 256);
  fill(c, "#dcc6994a", "M-116 -113L106 -114L32 -92L-61 -87L-101 -61Z");
  fill(
    c,
    "#1b1e264f",
    "M-121 67L-79 89L-18 83L-28 99L83 77L120 55L120 124L-122 124Z",
  );
  stroke(
    c,
    "#352d2a99",
    6,
    "M-118 -73L-61 -52L-68 -30L-31 -2M91 120L61 69L77 51L57 30",
  );
  stroke(c, "#f6e8c080", 3, "M-114 -79L-55 -56L-61 -35M89 112L67 70L81 56");
  c.restore();
}
const masonry = paint(512, (c) => {
  c.fillStyle = "#716451";
  c.fillRect(0, 0, 256, 256);
  for (let j = 0; j < 4; j++)
    for (let i = -1; i < 3; i++) {
      c.save();
      c.translate(i * 128 + (j % 2) * 60, j * 64);
      fill(c, "#343232", "M2 0L119 0L128 8L128 57L121 64H8L0 58Z");
      fill(
        c,
        ["#847567", "#8e826c", "#6c645c"][(i + j + 3) % 3],
        "M6 4H117L125 10V53L119 58H10L3 51Z",
      );
      fill(c, "#ac9b7d", "M4 5H119L94 11L28 8L6 20Z");
      fill(c, "#554b42", "M4 45L35 51L49 46L90 53L123 40V55H9Z");
      stroke(c, "#463c36", 1.8, "M34 5L49 18L42 25L59 41M97 55L90 41L103 34");
      stroke(c, "#c9b293", 1, "M37 5L52 18L45 26M19 15L36 13M76 20L103 17");
      c.restore();
    }
});
masonry.wrapS = masonry.wrapT = T.RepeatWrapping;
masonry.repeat.set(2, 2);
const bronze = paint(512, (c) => {
  const g = c.createLinearGradient(0, 0, 0, 256);
  for (const [p, color] of [
    [0, "#322d28"],
    [0.24, "#ab7140"],
    [0.48, "#735531"],
    [0.8, "#4a4431"],
    [1, "#c78c4b"],
  ])
    g.addColorStop(p, color);
  c.fillStyle = g;
  c.fillRect(0, 0, 256, 256);
  for (const y of [8, 29, 48, 191, 214, 243]) {
    c.fillStyle = "#362c23";
    c.fillRect(0, y, 256, 7);
    c.fillStyle = "#e1ac60";
    c.fillRect(0, y, 256, 3);
  }
  for (let i = 0; i < 4; i++) {
    c.save();
    c.translate(i * 64, 0);
    stroke(
      c,
      "#382e24",
      7,
      "M0 105L32 66L64 105L32 178Z M16 110L32 90L48 110L32 145Z",
    );
    stroke(
      c,
      "#f0c77b",
      3,
      "M0 102L32 63L64 102L32 175Z M16 107L32 87L48 107L32 142Z",
    );
    fill(c, "#52837a", "M24 110L32 97L40 110L32 130Z");
    c.restore();
  }
});
const wood = paint(256, (c) => {
  c.fillStyle = "#6d2c21";
  c.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    c.save();
    c.translate(x, 0);
    stroke(c, "#321d19", 5, "M1 0V256M22 14Q0 96 16 148T13 233");
    stroke(c, "#b56238", 2, "M6 0V256M26 14Q4 96 20 148T17 233");
    c.restore();
  }
});
export function sanctuary(scene) {
  const group = new T.Group();
  scene.add(group);
  const mat = (map, color = 0xffffff) =>
    new T.MeshLambertMaterial({ map, color });
  const stone = mat(masonry),
    metal = mat(bronze),
    timber = mat(wood),
    slate = mat(masonry, 0x586778);
  function place(geo, m, x, y, z) {
    const o = new T.Mesh(geo, m);
    o.position.set(x, y, z);
    group.add(o);
    return o;
  }
  const box = (m, x, y, z, w, h, d) =>
    place(new T.BoxGeometry(w, h, d), m, x, y, z);
  for (const s of [-1, 1]) {
    const x = s * 2.38;
    box(stone, x, 0.51, -10.92, 1.12, 1.02, 1.15);
    box(timber, x, 2.31, -10.92, 0.65, 3.16, 0.66);
    for (const y of [1.04, 3.56]) box(metal, x, y, -10.92, 0.87, 0.33, 0.88);
    box(stone, s * 4.42, 0.57, -11.06, 2.85, 1.14, 0.7);
    box(slate, s * 4.42, 1.14, -11.06, 3.01, 0.18, 0.92);
  }
  box(timber, 0, 3.9, -10.92, 6.86, 0.48, 1.04);
  box(metal, 0, 3.64, -10.92, 5.96, 0.144, 1.12);
  for (const s of [-1, 1]) {
    const y = 4.51;
    box(slate, 0, y, -10.92 + s * 0.76, 7.47, 0.23, 1.91).rotation.x = s * 0.46;
    box(metal, 0, 4.07, -10.92 + s * 1.61, 7.51, 0.147, 0.14);
  }
  box(metal, 0, 4.99, -10.92, 7.59, 0.21, 0.24);
  place(new T.CylinderGeometry(0.43, 0.71, 1.59, 20), metal, 0, 2.84, -10.92);
  place(new T.CylinderGeometry(0.71, 0.95, 0.42, 20), metal, 0, 1.91, -10.92);
  place(new T.SphereGeometry(0.157, 8, 6), metal, 0, 1.57, -10.92);
  return group;
}
