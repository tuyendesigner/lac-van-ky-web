// Màn hình chọn và tạo nhân vật: quảng trường làm phông, bảng thông tin nghề, màn ra mắt của từng nghề.
import * as T from "three";

// Máy quay đã chụp assets/pho.webp, tính theo chỗ nhân vật đứng. Phải khớp shot trong blender/pho.cjs
const PLAZA = { from: [0, 1.5, 6.6], to: [0, 2.5, -5.6], fov: 60, wide: 2 };
// Theo thứ tự roles trong skills.js. marks: Tấn công, Tốc độ, Phòng thủ, Hỗ trợ (1 đến 5).
// show: chiêu diễn lúc ra mắt; far: chiêu nổ cách nhân vật bao xa
export const tales = [
  {
    title: "Lời thề trên lưỡi kiếm",
    text: "Đứng đầu hàng quân, lấy thánh quang làm giáp. Càng lâm nguy, lưỡi kiếm của Hiệp Sỹ càng vững.",
    tool: "Kiếm",
    marks: [4, 3, 5, 3],
    show: 16,
    far: 3.2,
    icon: "M32 6l5 7v25h7v5H35v11h-6V43h-9v-5h7V13z",
  },
  {
    title: "Mũi tên không lạc gió",
    text: "Nghe được hướng gió trước khi dây cung kịp rung. Cung Thủ hạ mục tiêu từ xa cùng chim ưng và bầy sói.",
    tool: "Cung, nỏ",
    marks: [4, 5, 2, 2],
    show: 11,
    far: 3.6,
    icon: "M18 8c20 6 30 22 30 48l-5-6C41 30 33 19 16 13zM15 14l3-1 24 38-3 2zM12 46l29-25-1-6 12-5-4 13-6-1-28 26z",
  },
  {
    title: "Người giữ lửa cổ xưa",
    text: "Gọi lửa, băng và thiên thạch từ những trang sách cháy dở. Pháp Sư mỏng manh nhưng quét sạch cả bầy quái.",
    tool: "Trượng, gậy",
    marks: [5, 2, 1, 3],
    show: 14,
    far: 3.6,
    icon: "M32 4c9 9 13 14 13 21a13 13 0 01-26 0c0-5 3-8 6-11 0 5 2 7 4 8 1-7 1-11 3-18zM29 40h6v20h-6z",
  },
  {
    title: "Tiếng chuông chữa lành",
    text: "Lời nguyện của Thánh Nữ vực cả đội dậy, và cũng gọi sấm sét xuống đầu kẻ thù.",
    tool: "Trượng, gậy",
    marks: [3, 2, 2, 5],
    show: 4,
    far: 3.2,
    icon: "M29 5h6v10h10v6H35v39h-6V21H19v-6h10zM12 30c6-2 10 0 13 5-6 2-10 0-13-5zM52 30c-6-2-10 0-13 5 6 2 10 0 13-5z",
  },
  {
    title: "Cơn giận của núi",
    text: "Chỉ biết tiến, không biết lùi. Mỗi nhát rìu của Chiến Binh là một lần mặt đất rung chuyển.",
    tool: "Rìu, chùy",
    marks: [5, 3, 4, 1],
    show: 13,
    far: 3,
    icon: "M29 6h6v52h-6zM37 10c9-3 15 0 18 8-4 1-4 9 0 11-4 7-10 10-18 7zM27 10c-9-3-15 0-18 8 4 1 4 9 0 11 4 7 10 10 18 7z",
  },
  {
    title: "Vũ điệu lưỡi hái",
    text: "Nhảy vào giữa vòng vây và xoay như bão. Kỵ Sỹ ra đòn rộng, liên tiếp, không cho ai lại gần.",
    tool: "Lưỡi hái, giáo",
    marks: [5, 4, 3, 1],
    show: 8,
    far: 2.4,
    icon: "M42 14l5 3-24 43-5-3zM47 17C35 5 20 5 8 17c12-4 22-2 33 7z",
  },
  {
    title: "Ngọn lao của thiên hà",
    text: "Lao rời tay rồi lại về tay. Phi Lao vừa đánh xa vừa che chắn, tự ban phép cho mình trước trận.",
    tool: "Lao, khiên",
    marks: [4, 4, 3, 3],
    show: 16,
    far: 3.6,
    icon: "M54 8l-4 15-4-3-31 35-5-5 33-33-4-4zM12 12c6 3 11 3 16 0v12c0 7-4 11-8 14-4-3-8-7-8-14z",
  },
  {
    title: "Trái tim bằng thép",
    text: "Tự chế giáp, tự lắp vuốt điện. Kỹ Sư Cơ Khí càng đánh lâu càng khó gục, và chẳng bao giờ ra trận một mình.",
    tool: "Vuốt",
    marks: [4, 3, 5, 3],
    show: 6,
    far: 2.6,
    icon: "M28 6h8l1 6 5 2 5-4 6 6-4 5 2 5 6 1v8l-6 1-2 5 4 5-6 6-5-4-5 2-1 6h-8l-1-6-5-2-5 4-6-6 4-5-2-5-6-1v-8l6-1 2-5-4-5 6-6 5 4 5-2zm4 17a9 9 0 100 18 9 9 0 000-18z",
  },
];
const MARKS = ["Tấn công", "Tốc độ", "Phòng thủ", "Hỗ trợ"],
  AXES = ["str", "dex", "vit", "int"];
const SVG = "http://www.w3.org/2000/svg";
const shape = (tag, props, parent) => {
  const o = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(props)) o.setAttribute(k, v);
  parent?.append(o);
  return o;
};
const make = (tag, text, parent, className = "") => {
  const o = document.createElement(tag);
  o.textContent = text;
  if (className) o.className = className;
  parent?.append(o);
  return o;
};
export function crest(i) {
  const svg = shape("svg", { viewBox: "0 0 64 64", "aria-hidden": "true" });
  shape("path", { d: tales[i].icon, "fill-rule": "evenodd" }, svg);
  return svg;
}
// Bảng bên phải. who: { name, lv } của nhân vật đã có, bỏ trống khi đang tạo mới
export function brief(box, role, rules, who) {
  const tale = tales[role],
    info = rules.roles[role],
    names = rules.attributes,
    base = rules.base[role];
  box.replaceChildren();
  // Tên người chơi chỉ đi qua textContent
  make("h2", who ? who.name : info.name, box);
  make("em", who ? info.name + " · Cấp " + who.lv : tale.title, box);
  make("p", tale.text, box);
  const facts = make("dl", "", box);
  for (const [k, v] of [
    ["Vũ khí", tale.tool],
    ["Tầm đánh", info.reach < 5 ? "Cận chiến" : "Tầm xa"],
    ["Thuộc tính", names[["str", "dex", "int"][info.kin]]],
  ]) {
    const row = make("div", "", facts);
    make("dt", k, row);
    make("dd", v, row);
  }
  const gauge = make("div", "", box, "gauge"),
    bars = make("ul", "", gauge);
  tale.marks.forEach((n, i) => {
    const row = make("li", "", bars);
    make("span", MARKS[i], row);
    const cells = make("i", "", row);
    cells.setAttribute("role", "img");
    cells.setAttribute("aria-label", n + " trên 5");
    for (let k = 0; k < 5; k++) make("b", "", cells, k < n ? "on" : "");
  });
  // Biểu đồ vẽ từ thuộc tính khởi đầu thật của nghề
  const svg = shape(
      "svg",
      {
        viewBox: "-62 -56 124 112",
        role: "img",
        "aria-label": AXES.map((k) => names[k] + " " + base[k]).join(", "),
      },
      gauge,
    ),
    top = Math.max(...rules.base.flatMap((b) => Object.values(b))),
    spot = (i, r) =>
      [
        Math.sin((i * Math.PI) / 2) * r,
        -Math.cos((i * Math.PI) / 2) * r,
      ].join();
  for (const r of [13, 26, 38])
    shape(
      "polygon",
      { points: AXES.map((_, i) => spot(i, r)).join(" "), class: "web" },
      svg,
    );
  shape(
    "polygon",
    {
      points: AXES.map((k, i) => spot(i, (38 * base[k]) / top)).join(" "),
      class: "reach",
    },
    svg,
  );
  AXES.forEach((k, i) => {
    const [x, y] = spot(i, 47).split(",").map(Number);
    shape("text", { x, y: y + 3.5, "text-anchor": "middle" }, svg).textContent =
      k.toUpperCase();
  });
}
// Phông chiếu lên mặt sân và bức vách phía xa từ đúng chỗ đã chụp, nên máy quay lướt đi vẫn thấy chiều sâu
export function plaza() {
  const eye = new T.PerspectiveCamera(PLAZA.fov, PLAZA.wide, 0.1, 200);
  eye.position.set(...PLAZA.from);
  eye.lookAt(...PLAZA.to);
  eye.updateMatrixWorld();
  const map = new T.TextureLoader().load("./assets/pho.webp", () => {
    paint.uniforms.lit.value = 1;
  });
  map.wrapS = map.wrapT = T.MirroredRepeatWrapping;
  map.generateMipmaps = false;
  map.minFilter = T.LinearFilter;
  const paint = new T.ShaderMaterial({
    uniforms: {
      map: { value: map },
      lit: { value: 0 },
      eye: {
        value: eye.projectionMatrix.clone().multiply(eye.matrixWorldInverse),
      },
    },
    vertexShader:
      "varying vec3 at;void main(){vec4 w=modelMatrix*vec4(position,1.);at=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
    // Sân ở gần quá chỗ đã chụp thì lặp lại khoảng đá từ 2 đến 4 mét
    fragmentShader:
      "uniform sampler2D map;uniform mat4 eye;uniform float lit;varying vec3 at;void main(){vec3 p=at;if(p.z>4.)p.z=2.+2.*abs(1.-mod(p.z-4.,4.)*.5);vec4 s=eye*vec4(p,1.);gl_FragColor=vec4(mix(vec3(.30,.52,.68),texture2D(map,s.xy/s.w*.5+.5).rgb,lit),1.);}",
    depthWrite: false,
  });
  const g = new T.Group(),
    floor = new T.Mesh(
      new T.PlaneGeometry(90, 30).rotateX(-Math.PI / 2),
      paint,
    ),
    wall = new T.Mesh(new T.PlaneGeometry(90, 60), paint);
  floor.position.z = 6.3;
  wall.position.set(0, 30, -8.7);
  for (const o of [wall, floor]) {
    o.renderOrder = -10;
    o.frustumCulled = false;
    g.add(o);
  }
  return g;
}
// Đường lướt của máy quay lúc ra mắt: [giây, chỗ đứng, chỗ nhìn]
const flight = [
  [0, [1.5, 0.35, 2.1], [0, 0.75, 0]],
  [0.85, [-0.9, 1.5, 2.7], [0, 1.55, 0]],
  [1.35, [-1.1, 1.25, 5.6], [1, 1.35, 0]],
  [2.75, [-0.5, 1.3, 5.9], [0.9, 1.35, 0]],
];
const HOME = 3.7,
  STRIKE = 1.1,
  // Hướng nhân vật quay về lúc diễn chiêu
  SIDE = 0.8;
const ease = (k) => k * k * (3 - 2 * k),
  from = new T.Vector3(),
  look = new T.Vector3();
export function createDebut(act) {
  let begin = null,
    role = -1,
    struck = false;
  return {
    get on() {
      return begin !== null;
    },
    start(i) {
      role = i;
      struck = false;
      begin = -1;
    },
    stop() {
      begin = null;
    },
    // rest là máy quay lúc yên. Trả về { turn: phần đã quay về hướng nghỉ, calm: phần đã về chỗ }
    frame(t, camera, rest) {
      if (begin === null) return { turn: 1, calm: 1 };
      if (begin < 0) begin = t;
      const s = (t - begin) / 1000;
      if (s >= HOME) {
        begin = null;
        return { turn: 1, calm: 1 };
      }
      if (s >= STRIKE && !struck) {
        struck = true;
        act(role, tales[role]);
      }
      const last = flight.at(-1);
      let calm = 0;
      if (s >= last[0]) {
        calm = ease((s - last[0]) / (HOME - last[0]));
        from.set(...last[1]).lerp(rest.from, calm);
        look.set(...last[2]).lerp(rest.look, calm);
      } else {
        const n = flight.findIndex(([at]) => at > s),
          [a, p, q] = flight[n - 1],
          [b, u, v] = flight[n],
          k = ease((s - a) / (b - a)),
          mid = new T.Vector3();
        from.set(...p).lerp(mid.set(...u), k);
        look.set(...q).lerp(mid.set(...v), k);
      }
      camera.position.copy(from);
      camera.lookAt(look);
      return { turn: calm, calm, side: SIDE };
    },
  };
}
