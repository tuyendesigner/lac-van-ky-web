// Bản đồ thế giới dạng toàn cảnh thu nhỏ: ảnh chụp cả thế giới, mũi tên người chơi, vạch đường đi. Tên và cấp ghi
// ngay trên từng vùng; khung nhỏ hơn bản đồ thì vuốt hoặc kéo chuột để xem.
// Dùng: const map = panorama(host, world, { src, origin: [x, z], open: (o) => true, onPick: (o, x, z) => {} });
//       map.update({ x, z, turn }, trail)   trail: [[x, z, 1 nếu bước qua cổng], ...]
// marks: [{ x, z, text }] là dấu boss, chỉ để nhìn; chạm vào vẫn là chọn vùng.
// world là the-gioi.json; origin là chỗ đặt gốc thế giới này trong tọa độ của game.
// Điểm ảnh màn hình trên một điểm ảnh bản đồ: một vùng rộng khoảng 115 điểm, dễ chạm bằng ngón tay
const SCALE = 0.75;
export function panorama(
  host,
  world,
  { src, origin = [0, 0], marks = [], open = () => true, onPick, onShut } = {},
) {
  const {
      co: [W, H],
      mpp,
      nghieng,
      tam,
    } = world.anh,
    tilt = Math.cos((nghieng * Math.PI) / 180),
    NS = "http://www.w3.org/2000/svg";
  const toImage = (x, z) => [
    W / 2 + (x - origin[0] - tam[0]) / mpp,
    H / 2 + ((z - origin[1] - tam[1]) * tilt) / mpp,
  ];
  const toWorld = (u, v) => [
    (u - W / 2) * mpp + tam[0] + origin[0],
    ((v - H / 2) * mpp) / tilt + tam[1] + origin[1],
  ];
  const placeAt = (x, z) =>
    world.o.find(
      (o) =>
        Math.abs(x - origin[0] - o.x) <= o.kho[0] &&
        Math.abs(z - origin[1] - o.z) <= o.kho[1],
    );
  const node = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    parent?.append(n);
    return n;
  };
  // Cắt bớt phần nước trống quanh thế giới để cảnh hiện to hơn
  const X = world.o.flatMap((o) => [o.x - o.kho[0], o.x + o.kho[0]]),
    Z = world.o.flatMap((o) => [o.z - o.kho[1], o.z + o.kho[1]]);
  const [l, t] = toImage(
      Math.min(...X) + origin[0],
      Math.min(...Z) + origin[1],
    ),
    [rt, bt] = toImage(Math.max(...X) + origin[0], Math.max(...Z) + origin[1]),
    pad = 24;
  const svg = node("svg", {
    viewBox: [l - pad, t - pad, rt - l + pad * 2, bt - t + pad * 2]
      .map(Math.round)
      .join(" "),
    preserveAspectRatio: "xMidYMid meet",
    role: "img",
    "aria-label": "Toàn cảnh thế giới, chạm để đi tới",
  });
  svg.style.cssText =
    "display:block;touch-action:pan-x pan-y;cursor:pointer;" +
    `width:${Math.round((rt - l + pad * 2) * SCALE)}px;height:${Math.round((bt - t + pad * 2) * SCALE)}px`;
  node("image", { href: src, width: W, height: H }, svg);
  const shades = world.o.map((o) => {
    const [a, b] = toImage(
        o.x - o.kho[0] + origin[0],
        o.z - o.kho[1] + origin[1],
      ),
      [c, d] = toImage(o.x + o.kho[0] + origin[0], o.z + o.kho[1] + origin[1]);
    return node(
      "rect",
      {
        x: a,
        y: b,
        width: c - a,
        height: d - b,
        fill: "#0b1620",
        "fill-opacity": 0,
        stroke: "#ffe9a8",
        "stroke-width": 5,
        "stroke-opacity": 0,
        rx: 10,
        "data-ma": o.ma,
        "pointer-events": "none",
      },
      svg,
    );
  });
  const wrap = (text, most) => {
    const lines = [""];
    for (const w of text.split(" ")) {
      if (lines.at(-1) && (lines.at(-1) + " " + w).length > most)
        lines.push("");
      lines[lines.length - 1] = (lines.at(-1) + " " + w).trim();
    }
    return lines;
  };
  // Tên vùng chia dòng cho vừa ô, dưới là dải cấp quái; vùng an toàn ghi dấu sao
  const words = {
    "text-anchor": "middle",
    "font-weight": 700,
    stroke: "#10161f",
    "stroke-width": 5,
    "paint-order": "stroke",
    "pointer-events": "none",
  };
  for (const o of world.o) {
    if (o.duong) continue;
    const [u, v] = toImage(o.x + origin[0], o.z + o.kho[1] + origin[1]),
      lines = wrap(o.ten, 15);
    lines.push(o.cap ? o.cap.join(" – ") : "★ An toàn");
    lines.forEach((text, n) => {
      const last = n === lines.length - 1;
      node(
        "text",
        {
          ...words,
          x: u,
          y: v - 8 - (lines.length - 1 - n) * 20,
          "font-size": last ? 19 : 18,
          fill: last ? (o.cap ? "#ffd76a" : "#8fe9ff") : "#fff6e2",
        },
        svg,
      ).textContent = text;
    });
  }
  // Dấu boss: chấm cam có sừng, tên ở phía trên
  for (const { x, z, text } of marks) {
    const [u, v] = toImage(x, z),
      g = node(
        "g",
        {
          transform: `translate(${u.toFixed(1)} ${v.toFixed(1)})`,
          "pointer-events": "none",
          "data-boss": text,
        },
        svg,
      );
    node(
      "path",
      {
        d: "M-13-4-15-19-5-12H5L15-19 13-4A13 13 0 1 1-13-4z",
        fill: "#ff7a2e",
        stroke: "#3a1206",
        "stroke-width": 4,
        "stroke-linejoin": "round",
        "paint-order": "stroke",
      },
      g,
    );
    node(
      "path",
      { d: "M-7-2-2 1M7-2 2 1", stroke: "#3a1206", "stroke-width": 3 },
      g,
    );
    wrap(text, 13).forEach((line, n, all) => {
      node(
        "text",
        {
          ...words,
          y: -24 - (all.length - 1 - n) * 18,
          "font-size": 17,
          fill: "#ffb27a",
        },
        g,
      ).textContent = line;
    });
  }
  const way = node(
    "path",
    {
      fill: "none",
      stroke: "#ffd75e",
      "stroke-width": 7,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "stroke-dasharray": "2 15",
      "pointer-events": "none",
    },
    svg,
  );
  const me = node("g", { "pointer-events": "none" }, svg);
  node("circle", { r: 34, fill: "#ffd75e", "fill-opacity": 0.28 }, me);
  const arrow = node(
    "path",
    {
      d: "M0-26 19 21 0 10-19 21z",
      fill: "#fff6d6",
      stroke: "#4a2c10",
      "stroke-width": 5,
      "stroke-linejoin": "round",
    },
    me,
  );
  const locate = (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.getScreenCTM().inverse(),
    );
    return toWorld(p.x, p.y);
  };
  let hot = null;
  const paint = () => {
    world.o.forEach((o, i) => {
      shades[i].setAttribute("fill-opacity", open(o) ? 0 : 0.62);
      shades[i].setAttribute("stroke-opacity", o === hot ? 0.95 : 0);
    });
  };
  svg.addEventListener("pointermove", (e) => {
    const o = placeAt(...locate(e));
    if (o !== hot) {
      hot = o;
      paint();
    }
  });
  svg.addEventListener("pointerleave", () => {
    hot = null;
    paint();
  });
  // Chuột kéo để cuộn; kéo xa thì không tính là bấm. Ngón tay thì trình duyệt tự cuộn
  let grab = null;
  svg.addEventListener("pointerdown", (e) => {
    grab = {
      x: e.clientX,
      y: e.clientY,
      far: 0,
      mouse: e.pointerType === "mouse",
    };
  });
  addEventListener("pointermove", (e) => {
    if (!grab?.mouse || !(e.buttons & 1)) return;
    const box = host.getBoundingClientRect(),
      zoom = host.offsetWidth / box.width || 1;
    host.scrollLeft -= (e.clientX - grab.x) * zoom;
    host.scrollTop -= (e.clientY - grab.y) * zoom;
    grab.far += Math.abs(e.clientX - grab.x) + Math.abs(e.clientY - grab.y);
    [grab.x, grab.y] = [e.clientX, e.clientY];
  });
  svg.addEventListener("click", (e) => {
    if (grab?.far > 8) return;
    const [x, z] = locate(e),
      o = placeAt(x, z);
    hot = o;
    paint();
    if (o) (open(o) ? onPick : onShut)?.(o, x, z);
  });
  host.replaceChildren(svg);
  paint();
  return {
    el: svg,
    toImage,
    toWorld,
    placeAt,
    refresh: paint,
    update(who, trail = []) {
      me.setAttribute(
        "visibility",
        placeAt(who.x, who.z) ? "visible" : "hidden",
      );
      me.setAttribute(
        "transform",
        `translate(${toImage(who.x, who.z)
          .map((v) => v.toFixed(1))
          .join(" ")})`,
      );
      // turn: rotation.y của nhân vật, 0 là nhìn về +z (xuống dưới ảnh)
      arrow.setAttribute(
        "transform",
        `rotate(${(180 - ((who.turn || 0) * 180) / Math.PI).toFixed(1)})`,
      );
      way.setAttribute(
        "d",
        trail.length
          ? [[who.x, who.z, 1], ...trail]
              .map(
                ([x, z, warp]) =>
                  (warp ? "M" : "L") +
                  toImage(x, z)
                    .map((v) => v.toFixed(1))
                    .join(" "),
              )
              .join("")
          : "",
      );
    },
  };
}
