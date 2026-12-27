// Hiệu ứng chiến đấu: tia lửa, mũi tên, cầu phép, kỹ năng và số sát thương.
// Mọi thứ dùng lại từ kho có sẵn, không tạo vật thể mới khi đang đánh.
import * as T from "three";
import { bubble, hot, maps } from "./glow.js";
import {
  FORM,
  SPAN,
  gem,
  guess,
  molten,
  natures,
  paint,
  pour,
  scald,
  shared,
  sift,
  tick,
  veil,
  veiled,
  veils,
} from "./nguyen-to.js";
import { createBuffs } from "./buffs.js";
import { spells } from "./spells.js";
const { view } = window;
const MAX = 1600;
const glowMap = (() => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const c = canvas.getContext("2d"),
    g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "#fff");
  g.addColorStop(0.25, "#ffffffb0");
  g.addColorStop(0.6, "#ffffff28");
  g.addColorStop(1, "#ffffff00");
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(canvas);
})();
// Trận pháp: vòng ngoài mang chữ và nút sao, vòng trong là sao sáu cánh; hai lớp quay ngược nhau
const seal = (draw) => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const c = canvas.getContext("2d");
  c.translate(256, 256);
  c.strokeStyle = c.fillStyle = "#fff";
  c.shadowColor = "#fff";
  const circle = (r, w, x = 0, y = 0) => {
    c.lineWidth = w;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.stroke();
  };
  // Vẽ hai lượt: lượt đầu nhòe làm quầng, lượt sau nét
  for (const [blur, see] of [
    [22, 0.7],
    [5, 1],
  ]) {
    c.shadowBlur = blur;
    c.globalAlpha = see;
    draw(c, circle);
  }
  return new T.CanvasTexture(canvas);
};
const runeMap = seal((c, circle) => {
    circle(238, 5);
    circle(226, 1.5);
    circle(188, 2.5);
    for (let i = 0; i < 30; i++) {
      c.save();
      c.rotate((i * Math.PI) / 15);
      c.translate(0, 207);
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(-6, -9);
      c.lineTo((i % 3) * 3 - 2, 9);
      c.lineTo(6, i % 2 ? -9 : 1);
      if (i % 4 === 1) c.lineTo(-6, 5);
      c.stroke();
      c.restore();
    }
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3,
        x = Math.sin(a) * 188,
        y = Math.cos(a) * 188;
      circle(13, 2.5, x, y);
      c.beginPath();
      c.arc(x, y, 5, 0, 7);
      c.fill();
    }
  }),
  coreMap = seal((c, circle) => {
    for (const turn of [0, Math.PI]) {
      c.lineWidth = 3;
      c.beginPath();
      for (let i = 0; i <= 3; i++) {
        const a = turn + (i * 2 * Math.PI) / 3;
        c[i ? "lineTo" : "moveTo"](Math.sin(a) * 236, Math.cos(a) * 236);
      }
      c.stroke();
    }
    circle(118, 4);
    circle(108, 1.5);
    for (let i = 0; i < 12; i++) {
      c.save();
      c.rotate((i * Math.PI) / 6);
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(0, 34);
      c.quadraticCurveTo(26, 70, 0, 104);
      c.quadraticCurveTo(-26, 70, 0, 34);
      c.stroke();
      c.restore();
    }
    circle(30, 3);
  });
const additive = (extra) =>
  new T.MeshBasicMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
    fog: false,
    ...extra,
  });
export function createEffects(scene, layer) {
  // ---------- Hạt ----------
  const pos = new Float32Array(MAX * 3),
    tone = new Float32Array(MAX * 4),
    size = new Float32Array(MAX),
    // Hướng bay và dáng hạt (FORM trong nguyen-to.js); mark là tuổi và số ngẫu nhiên riêng
    way = new Float32Array(MAX * 4),
    mark = new Float32Array(MAX * 2),
    grains = Array.from({ length: MAX }, () => ({ life: 0 }));
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.BufferAttribute(pos, 3));
  geo.setAttribute("tone", new T.BufferAttribute(tone, 4));
  geo.setAttribute("size", new T.BufferAttribute(size, 1));
  geo.setAttribute("way", new T.BufferAttribute(way, 4));
  geo.setAttribute("mark", new T.BufferAttribute(mark, 2));
  const cloud = new T.Points(
    geo,
    new T.ShaderMaterial({
      ...veiled,
      uniforms: { ...shared, scale: { value: 500 } },
      vertexShader: `attribute vec4 tone; attribute float size; attribute vec4 way; attribute vec2 mark;
        varying vec4 vTone; varying vec3 vWay; varying vec2 vMark; uniform float scale;
        void main() { vTone = tone; vMark = mark; vec4 p = modelViewMatrix * vec4(position, 1.0);
        vec2 d = (modelViewMatrix * vec4(way.xyz, 0.0)).xy; float l = length(d);
        vWay = vec3(l > 0.01 ? d / l : vec2(0.0, 1.0), way.w);
        gl_PointSize = min(200.0, size * scale / -p.z);
        gl_Position = projectionMatrix * p; }`,
      fragmentShader: `varying vec4 vTone; varying vec3 vWay; varying vec2 vMark;
        ${paint}
        void main() { float cover;
        vec4 c = paint(vWay.z, vec2(gl_PointCoord.x - 0.5, 0.5 - gl_PointCoord.y), vWay.xy, vMark.x, vMark.y, vTone.rgb, cover);
        c.a *= vTone.a; if (c.a < 0.004) discard;
        ${pour}
        }`,
    }),
  );
  cloud.frustumCulled = false;
  scene.add(cloud);
  let next = 0;
  const color = new T.Color();
  // Nguyên tố của chiêu đang vẽ; run() giữ lại cho những khung hình sau
  let nature = null,
    // Phép ban lên người: lửa chỉ cháy thấp quanh chân, không trùm nhân vật
    gentle = false;
  const burnt = (skin, hue) =>
    skin === "lua" || skin === "hon" ? scald(hue, skin === "hon") : hue;
  const essence = (hue) => (nature === "mau" ? guess(hue) : nature);
  function grain(
    x,
    y,
    z,
    vx,
    vy,
    vz,
    hue,
    big,
    life,
    fall = 0,
    drag = 0,
    form,
  ) {
    if (form === undefined) {
      // Trong một chiêu có nguyên tố thì hạt lấy dáng theo nguyên tố đó
      const mix = nature && sift(nature, hue);
      if (mix) {
        const [shape, , sink, brake, wide, last, own] = mix;
        form = shape;
        fall = sink ?? fall;
        drag = Math.max(drag, brake);
        big *= wide;
        life *= last;
        // Lưỡi lửa bay chậm hơn tia lửa để dính thành đám cháy
        if (shape === FORM.fire) {
          vx *= 0.6;
          vz *= 0.6;
          if (gentle) {
            big *= 0.55;
            vy *= 0.6;
          }
          hue = scald(hue, essence(hue) === "hon");
        }
        hue = own ?? hue;
      } else form = Math.random() < 0.4 ? 1 : 0;
    }
    const g = grains[next];
    next = (next + 1) % MAX;
    color.set(hue);
    Object.assign(g, {
      x,
      y,
      z,
      vx,
      vy,
      vz,
      big,
      life,
      age: 0,
      fall,
      drag,
      form,
      seed: Math.random(),
    });
    g.r = color.r;
    g.g = color.g;
    g.b = color.b;
  }
  const spread = (n) => (Math.random() - 0.5) * 2 * n;
  function burst(
    p,
    hue,
    count,
    speed,
    big = 0.3,
    life = 0.4,
    fall = 9,
    up = 1.5,
  ) {
    count = Math.round(count * might);
    led(hue);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * 6.28,
        e = Math.random(),
        v = speed * (0.4 + 0.6 * Math.random());
      grain(
        p.x,
        p.y,
        p.z,
        Math.cos(a) * v * (1 - e * 0.5),
        up + e * v * 0.7,
        Math.sin(a) * v * (1 - e * 0.5),
        hue,
        big * (0.6 + Math.random() * 0.7),
        life * (0.6 + Math.random() * 0.6),
        fall,
        2.5,
        nature ? undefined : i % 3 ? 2 : 1,
      );
    }
  }
  // ---------- Vật thể tạm có thời hạn ----------
  const live = [],
    stores = {};
  function take(kind, make) {
    const store = (stores[kind] ||= []);
    const o = store.pop() || make();
    o.userData.store = store;
    o.visible = true;
    scene.add(o);
    return o;
  }
  // step(k từ 0 đến 1, vật thể, dt); end chạy khi hết hạn
  function run(o, life, step, end, wait = 0) {
    if (o && wait) o.visible = false;
    live.push({ o, life, step, end, age: -wait, nature, gentle });
  }
  // rich: hiệu ứng của nghề chia hạng che bớt nền thay vì chỉ cộng sáng, để màu không bạc trên nền đá sáng
  let rich = false,
    // Chiêu hạng cao thì to và dày hơn: might phóng cỡ, lead là màu đậm nhất chiêu đã dùng
    might = 1,
    lead = null;
  const shade = new T.Color(),
    sketch = { s: 0 };
  const led = (hue) => {
    if (!lead) return;
    const { s, l } = shade.set(hue).getHSL(sketch);
    const worth = s * (1 - Math.abs(l - 0.55));
    if (worth > lead.worth) Object.assign(lead, { worth, hue });
  };
  const later = (wait, fn) => {
    const was = rich,
      size = might,
      led = lead;
    run(
      null,
      Math.max(0.001, wait),
      () => {},
      () => {
        const old = [rich, might, lead];
        [rich, might, lead] = [was, size, led];
        fn();
        [rich, might, lead] = old;
      },
    );
  };
  const tinted = (extra) =>
    additive(
      rich
        ? {
            ...extra,
            blending: T.CustomBlending,
            blendSrc: T.OneFactor,
            blendDst: T.OneMinusSrcAlphaFactor,
            premultipliedAlpha: true,
          }
        : extra,
    );
  // Hình tô độ sáng bằng màu đỉnh: đổi độ sáng thành độ trong để nền không bị tối viền
  const faded = (geo) => {
    if (!rich) return geo;
    const out = geo.clone(),
      { array, count } = geo.attributes.color,
      list = new Float32Array(count * 4).fill(1);
    for (let i = 0; i < count; i++) list[i * 4 + 3] = array[i * 3];
    return out.setAttribute("color", new T.BufferAttribute(list, 4));
  };
  const kindOf = (name) => (rich ? name + "-dam" : name);
  const flat = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  function flash(p, hue, big, life = 0.16) {
    big *= might;
    led(hue);
    const o = take(
      "flash",
      () =>
        new T.Sprite(
          new T.SpriteMaterial({
            map: maps.flare,
            // Quầng lớn không bị mặt đất cắt ngang
            depthTest: false,
            blending: T.AdditiveBlending,
            depthWrite: false,
            fog: false,
          }),
        ),
    );
    hot(o.material);
    o.position.copy(p);
    o.material.color.set(hue);
    o.material.rotation = Math.random() * 6.28;
    // Lửa, khói, băng có thân riêng nên chớp chỉ làm nền, không tẩy trắng màu
    const dim = veils.includes(essence(hue)) ? 0.5 : 1;
    run(o, life, (k) => {
      o.scale.setScalar(big * (0.7 + 0.7 * (1 - (1 - k) ** 2)));
      o.material.opacity = (1 - k) ** 1.3 * dim;
    });
    // Chớp gần đất hắt sáng xuống sân
    if (p.y > 2 || big < 1.6) return;
    const pool = take(
      "pool",
      () => new T.Mesh(flat, additive({ map: glowMap })),
    );
    pool.position.set(p.x, 0.11, p.z);
    pool.scale.setScalar(big * 0.95);
    pool.material.color.set(hue);
    run(
      pool,
      life * 1.5,
      (k) => (pool.material.opacity = 0.55 * dim * (1 - k)),
    );
  }
  function ring(p, hue, from, to, life = 0.4, wait = 0) {
    to *= might;
    led(hue);
    const skin = veils.includes(essence(hue)) && essence(hue),
      dim = gentle && (skin === "lua" || skin === "hon") ? 0.5 : 1,
      o = skin
        ? take("vong-" + skin, () => new T.Mesh(flat, veil(skin, true)))
        : take(
            kindOf("ring"),
            () => new T.Mesh(flat, hot(tinted({ map: maps.wave }))),
          );
    o.position.set(p.x, 0.16, p.z);
    o.rotation.y = Math.random() * 6.28;
    o.material.color.set(burnt(skin, hue));
    run(
      o,
      life,
      (k) => {
        const e = 1 - (1 - k) ** 2;
        // Ảnh sóng chừa một phần mười ở mép
        o.scale.setScalar((from + (to - from) * e) * 1.1);
        const show = (1 - k) ** 1.2;
        if (skin) o.material.fade(show * dim);
        else o.material.opacity = show;
      },
      null,
      wait,
    );
  }
  function rune(p, hue, radius, life) {
    radius *= might;
    led(hue);
    const o = take(kindOf("rune"), () => {
      const g = new T.Group();
      g.add(
        new T.Mesh(flat, tinted({ map: runeMap })),
        new T.Mesh(flat, tinted({ map: coreMap })),
        new T.Mesh(flat, additive({ map: glowMap })),
      );
      g.children[1].position.y = 0.01;
      return g;
    });
    const [rim, core, pool] = o.children;
    o.position.set(p.x, 0.13, p.z);
    for (const m of o.children) m.material.color.set(hue);
    run(o, life, (k) => {
      const show = Math.min(1, k * 6, (1 - k) * 4),
        grow = 1 - (1 - Math.min(1, k * 4)) ** 3;
      rim.rotation.y = k * 1.6;
      core.rotation.y = -k * 2.6;
      rim.scale.setScalar(radius * (0.4 + 0.6 * grow));
      core.scale.setScalar(radius * 0.74 * (1.35 - 0.35 * grow));
      pool.scale.setScalar(radius);
      rim.material.opacity = show;
      core.material.opacity = show * 0.85;
      pool.material.opacity = show * 0.3;
    });
  }
  function scorch(p, radius) {
    const o = take(
      "scorch",
      () =>
        new T.Mesh(
          flat,
          new T.MeshBasicMaterial({
            map: glowMap,
            color: 0x0c0708,
            transparent: true,
            depthWrite: false,
          }),
        ),
    );
    o.position.set(p.x, 0.1, p.z);
    o.scale.setScalar(radius);
    run(o, 2.2, (k) => (o.material.opacity = 0.75 * (1 - k)));
  }
  // Vết nứt rực trên đất, nguội dần
  function rift(p, hue, radius, life = 1.5) {
    radius *= might;
    const o = take(
      kindOf("rift"),
      () => new T.Mesh(flat, hot(tinted({ map: maps.crack }))),
    );
    o.position.set(p.x, 0.12, p.z);
    o.rotation.y = Math.random() * 6.28;
    o.material.color.set(hue);
    run(o, life, (k) => {
      o.scale.setScalar(
        radius * (0.5 + 0.5 * (1 - (1 - Math.min(1, k * 7)) ** 2)),
      );
      o.material.opacity = (1 - k) ** 1.5;
    });
  }
  // Vết chém sáng trên thân quái
  const cutShape = new T.Shape();
  cutShape.moveTo(-1, 0);
  cutShape.quadraticCurveTo(0, 0.13, 1, 0);
  cutShape.quadraticCurveTo(0, -0.03, -1, 0);
  const cutGeo = new T.ShapeGeometry(cutShape);
  function cut(p, hue, big, camera) {
    const o = take(
      "cut",
      () => new T.Mesh(cutGeo, additive({ depthTest: false })),
    );
    const lean = spread(0.5) + (Math.random() < 0.5 ? 0.6 : -0.6);
    o.position.copy(p);
    o.quaternion.copy(camera.quaternion);
    o.rotateZ(lean);
    o.material.color.set(hue);
    run(o, 0.2, (k) => {
      o.scale.set(big * (0.4 + k * 0.9), big * (1.4 - k), 1);
      o.material.opacity = 1 - k * k;
    });
  }
  // ---------- Dải sáng bám lưỡi vũ khí ----------
  // sample() trả [mũi lưỡi, điểm trong] mỗi khung hình; dải giữ lại KEEP giây gần nhất
  const BAND = 44,
    KEEP = 0.32;
  function ribbon(sample, hue, life) {
    led(hue);
    const o = take("ribbon", () => {
      const g = new T.BufferGeometry(),
        idx = [];
      for (const [name, n] of [
        ["position", 3],
        ["color", 4],
      ])
        g.setAttribute(
          name,
          new T.BufferAttribute(new Float32Array((BAND + 1) * 4 * n), n),
        );
      for (let i = 0; i < BAND; i++)
        for (let j = 0; j < 3; j++) {
          const k = i * 4 + j;
          idx.push(k, k + 1, k + 4, k + 1, k + 5, k + 4);
        }
      g.setIndex(idx);
      // Che bớt nền rồi mới cộng sáng, để màu không bạc trên nền đá sáng
      const m = new T.Mesh(
        g,
        additive({
          vertexColors: true,
          blending: T.CustomBlending,
          blendSrc: T.OneFactor,
          blendDst: T.OneMinusSrcAlphaFactor,
        }),
      );
      m.frustumCulled = false;
      return m;
    });
    o.geometry.setDrawRange(0, 0);
    const tips = new T.CatmullRomCurve3([], false, "centripetal"),
      roots = new T.CatmullRomCurve3([], false, "centripetal"),
      marks = [],
      tint = new T.Color(hue),
      { position, color: shade } = o.geometry.attributes,
      a = new T.Vector3(),
      b = new T.Vector3();
    let clock = 0;
    run(o, life + KEEP, (k, dt) => {
      clock += dt;
      const now = clock < life && sample();
      if (now) marks.push([clock, ...now]);
      while (marks.length && clock - marks[0][0] > KEEP) marks.shift();
      const ok = marks.length > 2;
      o.geometry.setDrawRange(0, ok ? Infinity : 0);
      if (!ok) return;
      tips.points = marks.map((m) => m[1]);
      roots.points = marks.map((m) => m[2]);
      for (let i = 0; i <= BAND; i++) {
        const t = i / BAND,
          // Đuôi mờ dần, đầu dải sáng nhất
          glow = t * t * Math.min(1, (life + KEEP - clock) / KEEP);
        tips.getPoint(t, a);
        roots.getPoint(t, b);
        // Bốn hàng: mép ngoài màu nghề, lõi trắng, rồi tan vào trong
        [0, 0.13, 0.36, 1].forEach((d, j) => {
          const n = i * 4 + j,
            white = [0, 0.7, 0.08, 0][j],
            power = [0.7, 1, 0.75, 0][j] * glow;
          position.setXYZ(
            n,
            a.x + (b.x - a.x) * d,
            a.y + (b.y - a.y) * d,
            a.z + (b.z - a.z) * d,
          );
          shade.setXYZW(
            n,
            (tint.r + (1 - tint.r) * white) * power,
            (tint.g + (1 - tint.g) * white) * power,
            (tint.b + (1 - tint.b) * white) * power,
            Math.min(1, power * 1.1),
          );
        });
      }
      position.needsUpdate = shade.needsUpdate = true;
    });
  }
  // Chùm tia nhọn bung ra từ một điểm, chỉ hướng lên nửa trên
  const raysGeo = (() => {
    const at = [],
      tone = [];
    for (let i = 0; i < 18; i++) {
      const turn = i * 2.4,
        rise = 0.15 + ((i * 7) % 18) / 20,
        out = new T.Vector3(
          Math.cos(turn) * Math.cos(rise),
          Math.sin(rise),
          Math.sin(turn) * Math.cos(rise),
        ),
        side = new T.Vector3(-out.z, 0, out.x).normalize(),
        far = out.clone().multiplyScalar(0.55 + ((i * 5) % 9) / 18);
      for (const s of [side, new T.Vector3().crossVectors(out, side)]) {
        const w = s.clone().multiplyScalar(0.022);
        at.push(...w.toArray(), ...w.clone().negate().toArray());
        at.push(...far.toArray());
        tone.push(1, 1, 1, 1, 1, 1, 0.05, 0.05, 0.05);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(tone, 3));
    return g;
  })();
  function rays(p, hue, big, life = 0.45) {
    big *= might;
    const o = take(
      kindOf("rays"),
      () => new T.Mesh(faded(raysGeo), hot(tinted({ vertexColors: true }))),
    );
    o.position.set(p.x, 0.25, p.z);
    o.rotation.y = Math.random() * 6.28;
    o.material.color.set(hue);
    run(o, life, (k) => {
      o.scale.setScalar(big * (0.35 + 0.65 * (1 - (1 - k) ** 3)));
      o.material.opacity = (1 - k) ** 1.4;
    });
  }
  // ---------- Mũi tên ----------
  const shaft = new T.CylinderGeometry(0.016, 0.016, 0.8, 5).rotateX(
      Math.PI / 2,
    ),
    tip = new T.ConeGeometry(0.045, 0.14, 4)
      .rotateX(Math.PI / 2)
      .translate(0, 0, 0.46),
    vane = new T.PlaneGeometry(0.13, 0.2)
      .rotateX(Math.PI / 2)
      .translate(0, 0, -0.34),
    streak = new T.PlaneGeometry(0.09, 1.7)
      .rotateX(-Math.PI / 2)
      .translate(0, 0, -0.9),
    wood = new T.MeshBasicMaterial({ color: 0x8a6238 }),
    steel = new T.MeshBasicMaterial({ color: 0xdfe8ee }),
    feather = new T.MeshBasicMaterial({ color: 0xe9e2cf, side: T.DoubleSide }),
    trail = additive({ color: 0xcdf3b0, opacity: 0.45 });
  function arrowMesh() {
    const g = new T.Group();
    g.add(
      new T.Mesh(shaft, wood),
      new T.Mesh(tip, steel),
      new T.Mesh(vane, feather),
    );
    const cross = new T.Mesh(vane, feather);
    cross.rotation.z = Math.PI / 2;
    g.add(cross, new T.Mesh(streak, trail));
    return g;
  }
  const goal = new T.Vector3();
  // aim() trả về vị trí đích hiện tại để tên bám theo quái đang chạy
  function arrow(from, aim, life, end, wait = 0, arc = 0.35) {
    const o = take("arrow", arrowMesh),
      start = from.clone(),
      last = start.clone();
    run(
      o,
      life,
      (k) => {
        goal.copy(aim());
        o.position.lerpVectors(start, goal, k);
        o.position.y += Math.sin(Math.PI * k) * arc;
        if (o.position.distanceToSquared(last) > 1e-5) {
          goal.copy(o.position).multiplyScalar(2).sub(last);
          o.lookAt(goal);
        }
        last.copy(o.position);
      },
      end,
      wait,
    );
  }
  // ---------- Cầu phép ----------
  const ball = new T.IcosahedronGeometry(0.17, 1);
  // Cây lao bay: thân dài, mũi pha lê, vệt gió phía sau
  function javelin(
    from,
    aim,
    life,
    end,
    wait = 0,
    arc = 0.25,
    hue = 0x7ff0e6,
    spear = null,
  ) {
    const o = take("javelin", () => {
        const g = new T.Group();
        g.add(
          new T.Mesh(
            new T.CylinderGeometry(0.022, 0.03, 1.7, 6).rotateX(Math.PI / 2),
            new T.MeshStandardMaterial({
              color: 0xe9ecec,
              emissive: 0x3a6a68,
              roughness: 0.5,
            }),
          ),
          new T.Mesh(
            new T.ConeGeometry(0.075, 0.42, 6)
              .rotateX(Math.PI / 2)
              .translate(0, 0, 1),
            new T.MeshStandardMaterial({ color: 0x7ff0e6, emissive: 0x2aa8a0 }),
          ),
          new T.Mesh(
            new T.ConeGeometry(0.17, 2.6, 8, 1, true)
              .rotateX(-Math.PI / 2)
              .translate(0, 0, -1.3),
            additive({ color: 0x7ff0e6, opacity: 0.45 }),
          ),
        );
        return g;
      }),
      start = from.clone(),
      last = start.clone();
    o.children[2].material.color.set(hue);
    // Có cây lao thật vừa rời tay thì nó bay thay cho thân lao vẽ sẵn
    o.children[3]?.removeFromParent();
    o.children[0].visible = o.children[1].visible = !spear;
    if (spear) o.add(spear);
    run(
      o,
      life,
      (k) => {
        goal.copy(aim());
        o.position.lerpVectors(start, goal, k);
        o.position.y += Math.sin(Math.PI * k) * arc;
        if (o.position.distanceToSquared(last) > 1e-5) {
          goal.copy(o.position).multiplyScalar(2).sub(last);
          o.lookAt(goal);
        }
        last.copy(o.position);
      },
      end,
      wait,
    );
  }
  // Cầu lửa của Pháp Sư, big là cỡ
  function orb(from, aim, life, end, wait = 0, big = 1) {
    const o = take("orb", () => {
      const g = new T.Group();
      g.add(new T.Mesh(ball, new T.MeshBasicMaterial({ color: 0xfff2c8 })));
      const halo = new T.Sprite(
        new T.SpriteMaterial({
          map: glowMap,
          color: 0xff7a2a,
          blending: T.AdditiveBlending,
          depthWrite: false,
          fog: false,
        }),
      );
      halo.scale.setScalar(1.5);
      g.add(halo);
      return g;
    });
    const start = from.clone(),
      side = spread(0.7);
    run(
      o,
      life,
      (k, dt) => {
        o.scale.setScalar(big);
        goal.copy(aim());
        o.position.lerpVectors(start, goal, k * k * 0.4 + k * 0.6);
        o.position.y += Math.sin(Math.PI * k) * 0.55;
        o.position.x += Math.sin(Math.PI * k) * side;
        const p = o.position;
        for (let i = 0; i < Math.ceil(dt * 90); i++)
          grain(
            p.x + spread(0.1),
            p.y + spread(0.1),
            p.z + spread(0.1),
            spread(0.4),
            spread(0.4),
            spread(0.4),
            i % 4 ? 0xff6a14 : 0xffd070,
            i % 4 ? 0.34 : 0.2,
            0.4,
            -2,
            1,
            i % 4 ? FORM.fire : FORM.star,
          );
      },
      end,
      wait,
    );
  }
  // ---------- Khối dùng cho kỹ năng ----------
  // Lưỡi trăng: vành khuyết sáng ở mép ngoài, nhọn hai đầu
  const crescent = (() => {
    const g = new T.BufferGeometry(),
      v = [],
      c = [],
      idx = [],
      n = 40;
    for (let i = 0; i <= n; i++) {
      const k = i / n,
        t = (k - 0.5) * 3.9,
        wide = 0.24 * Math.sin(Math.PI * k) ** 0.7,
        head = 0.15 + 0.85 * k;
      // Từ trong ra: tan hẳn, vệt gió đứt quãng, màu đậm, mép nóng, tan nhanh
      const gust = 0.5 + 0.5 * Math.sin(i * 2.3) * Math.sin(i * 0.9);
      for (const [r, shade] of [
        [1 - wide * 1.7, 0],
        [1 - wide * 1.05, 0.34 * gust],
        [1 - wide * 0.55, 0.3 + 0.25 * (1 - gust)],
        [1 - wide * 0.14, 0.72],
        [1, 1],
        [1.035, 0],
      ]) {
        v.push(Math.sin(t) * r, 0, Math.cos(t) * r);
        c.push(shade * head, shade * head, shade * head);
      }
      if (i < n)
        for (let j = 0; j < 5; j++) {
          const a = i * 6 + j;
          idx.push(a, a + 1, a + 6, a + 1, a + 7, a + 6);
        }
    }
    g.setAttribute("position", new T.Float32BufferAttribute(v, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
    g.setIndex(idx);
    return g;
  })();
  function blade(
    p,
    hue,
    radius,
    life,
    {
      y = 0.9,
      tilt = 0,
      turn = 0,
      spin = 5,
      wait = 0,
      follow = null,
      strength = 0.8,
    } = {},
  ) {
    led(hue);
    const o = take(
      kindOf("blade"),
      () => new T.Mesh(faded(crescent), hot(tinted({ vertexColors: true }))),
    );
    o.material.color.set(hue);
    o.rotation.order = "XZY";
    run(
      o,
      life,
      (k) => {
        const q = follow || p;
        o.position.set(q.x, y, q.z);
        o.rotation.set(tilt, turn + k * spin, tilt * 0.6);
        o.scale.setScalar(radius * (0.55 + 0.45 * Math.min(1, k * 3)));
        o.material.opacity = strength * Math.min(1, k * 8, (1 - k) * 3);
      },
      null,
      wait,
    );
  }
  // Cột sáng gồm nhiều tia dọc, mờ dần lên trên
  const tube = new T.CylinderGeometry(1, 1, 1, 32, 1, true).translate(
    0,
    0.5,
    0,
  );
  function pillar(p, hue, radius, tall, life, wait = 0, follow = null) {
    radius *= might;
    tall *= might;
    led(hue);
    // Cột của lửa, hồn, độc, băng là màn lửa hoặc khói cuộn thay cho tia sáng thẳng
    const skin = veils.includes(essence(hue)) && essence(hue),
      low = gentle && (skin === "lua" || skin === "hon");
    if (low) {
      radius = Math.max(radius, 1.25);
      tall = Math.min(tall * 0.2, 0.9);
    }
    const o = take(skin ? "cot-" + skin : kindOf("pillar"), () => {
      const g = new T.Group();
      for (let i = 0; i < 2; i++)
        g.add(
          new T.Mesh(
            tube,
            skin ? veil(skin) : hot(tinted({ map: maps.shaft })),
          ),
        );
      return g;
    });
    for (const m of o.children) m.material.color.set(burnt(skin, hue));
    run(
      o,
      life,
      (k) => {
        const q = follow || p;
        o.position.set(q.x, 0.1, q.z);
        // Hai lớp quay ngược nhau nên tia dọc lung linh
        o.children[0].rotation.y = k * 2.4;
        o.children[1].rotation.y = 2 - k * 3.4;
        o.children[1].scale.set(0.72, 1.25, 0.72);
        const grow = 1 - (1 - k) ** 3;
        o.scale.set(
          radius * (0.7 + 0.3 * grow),
          tall * grow,
          radius * (0.7 + 0.3 * grow),
        );
        const show = (low ? 0.6 : 0.85) * Math.min(1, (1 - k) * 2);
        for (const { material } of o.children)
          if (skin) material.fade(show);
          else material.opacity = show;
      },
      null,
      wait,
    );
  }
  // Tia sét gấp khúc giữa hai điểm, vẽ lại hình dạng vài lần
  const JOINTS = 14;
  function bolt(a, b, hue, life = 0.35, wide = 0.16, wait = 0) {
    const o = take("bolt", () => {
      const g = new T.BufferGeometry(),
        idx = [];
      g.setAttribute(
        "position",
        new T.BufferAttribute(new Float32Array(JOINTS * 12), 3),
      );
      g.setAttribute(
        "uv",
        new T.Float32BufferAttribute(
          Array.from({ length: JOINTS * 8 }, (_, i) =>
            i % 2 ? 0.5 : (i >> 1) % 2,
          ),
          2,
        ),
      );
      for (let i = 0; i < JOINTS - 1; i++)
        for (const j of [0, 2]) {
          const k = i * 4 + j;
          idx.push(k, k + 1, k + 4, k + 1, k + 5, k + 4);
        }
      g.setIndex(idx);
      const m = new T.Mesh(g, hot(additive({ map: maps.wire })));
      m.frustumCulled = false;
      return m;
    });
    o.material.color.set(hue);
    // Phần rộng thêm là quầng mờ quanh lõi
    wide *= 2.6;
    const from = a.clone(),
      to = b.clone(),
      far = from.distanceTo(to),
      arr = o.geometry.attributes.position.array;
    let last = -1;
    run(
      o,
      life,
      (k) => {
        o.material.opacity = (1 - k) * (0.65 + 0.35 * Math.sin(k * 60));
        const beat = Math.floor(k * 6);
        if (beat === last) return;
        last = beat;
        for (let i = 0; i < JOINTS; i++) {
          const t = i / (JOINTS - 1),
            sway = Math.sin(Math.PI * t) * Math.min(0.55, far * 0.12),
            x = from.x + (to.x - from.x) * t + spread(sway),
            y = from.y + (to.y - from.y) * t + spread(sway),
            z = from.z + (to.z - from.z) * t + spread(sway),
            w = wide * (1 - t * 0.45) * (0.75 + Math.random() * 0.5);
          arr.set(
            [x, y - w, z, x, y + w, z, x - w, y, z - w, x + w, y, z + w],
            i * 12,
          );
        }
        o.geometry.attributes.position.needsUpdate = true;
      },
      null,
      wait,
    );
  }
  // Cụm khối mọc từ đất rồi chìm xuống: đá nhọn hoặc băng
  function cluster(kind, p, radius, life, wait, make) {
    const o = take(kind, make);
    o.position.set(p.x, 0, p.z);
    o.rotation.y = Math.random() * 6;
    run(
      o,
      life,
      (k) => {
        o.scale.set(radius, radius, radius);
        o.children.forEach((c) => {
          const { far, tall } = c.userData,
            t = Math.min(1, Math.max(0, (k - far * 0.13) * 11)),
            pop = t < 1 ? t * (1.35 - 0.35 * t) : 1,
            sink = Math.max(0, (k - 0.72) / 0.28);
          c.scale.y = Math.max(0.001, tall * pop * (1 - sink));
          c.visible = t > 0;
        });
      },
      null,
      wait,
    );
  }
  function shards(count, geo, materials) {
    const g = new T.Group();
    for (let i = 0; i < count; i++) {
      const far = Math.sqrt((i + 0.6) / count),
        a = i * 2.4,
        m = new T.Mesh(geo, materials[i % materials.length]),
        big = 0.65 + 0.35 * Math.sin(i * 7.3);
      m.position.set(Math.cos(a) * far, 0, Math.sin(a) * far);
      m.rotation.set(Math.sin(a) * far * 0.55, a, -Math.cos(a) * far * 0.55);
      m.scale.set(big, 1, big);
      Object.assign(m.userData, { far, tall: big });
      g.add(m);
    }
    return g;
  }
  const spike = new T.ConeGeometry(0.095, 0.5, 5).translate(0, 0.2, 0),
    crystal = (() => {
      // Lăng trụ sáu cạnh, đầu nhọn lệch
      const g = new T.CylinderGeometry(0.055, 0.075, 0.4, 6, 1, true)
          .toNonIndexed()
          .translate(0, 0.16, 0),
        top = new T.ConeGeometry(0.055, 0.16, 6, 1, true)
          .toNonIndexed()
          .translate(0, 0.44, 0),
        out = new T.BufferGeometry();
      for (const name of ["position", "normal", "uv"]) {
        const a = g.attributes[name],
          b = top.attributes[name];
        out.setAttribute(
          name,
          new T.Float32BufferAttribute([...a.array, ...b.array], a.itemSize),
        );
      }
      return out;
    })();
  const rockSet = [0x6b5540, 0x87694a, 0x4f4238].map(
      (c) =>
        new T.MeshStandardMaterial({
          color: c,
          flatShading: true,
          roughness: 0.9,
          emissive: c,
          emissiveIntensity: 0.45,
        }),
    ),
    thornSet = [0x5b2aa8, 0x7fd83a, 0x3a1a70].map((c) => gem(c)),
    iceSet = [0x7fccff, 0x3f9cf0, 0xb8e8ff].map((c) => gem(c));
  // Hạt bay vòng quanh một tâm có thể di chuyển
  function swirl(
    follow,
    hues,
    life,
    {
      radius = 3,
      inward = 0,
      rise = 1.5,
      rate = 120,
      speed = 6,
      big = 0.3,
    } = {},
  ) {
    run(null, life, (k, dt) => {
      for (let i = 0; i < Math.ceil(dt * rate); i++) {
        const a = Math.random() * 6.28,
          r = radius * (0.5 + Math.random() * 0.5);
        grain(
          follow.x + Math.cos(a) * r,
          0.15 + Math.random() * 0.9,
          follow.z + Math.sin(a) * r,
          -Math.sin(a) * speed - Math.cos(a) * inward,
          rise * (0.5 + Math.random()),
          Math.cos(a) * speed - Math.sin(a) * inward,
          hues[i % hues.length],
          big,
          0.5,
          0,
          1,
        );
      }
    });
  }
  // Chuông vàng úp xuống người
  const bellGeo = new T.LatheGeometry(
    [
      [0, 2.75],
      [0.32, 2.68],
      [0.62, 2.35],
      [0.78, 1.7],
      [0.88, 0.95],
      [1.05, 0.4],
      [1.28, 0.08],
      [1.3, 0],
    ].map(([x, y]) => new T.Vector2(x, y)),
    36,
  );
  // Chim lửa: thân nhọn và hai cánh vỗ
  const wingGeo = (() => {
    const s = new T.Shape();
    s.moveTo(0, 0.5);
    s.quadraticCurveTo(1.3, 1.15, 2.7, 0.5);
    s.quadraticCurveTo(2.1, 0.3, 2.2, -0.1);
    s.quadraticCurveTo(1.6, 0.05, 1.5, -0.45);
    s.quadraticCurveTo(0.9, -0.15, 0.8, -0.75);
    s.quadraticCurveTo(0.4, -0.4, 0, -0.5);
    return new T.ShapeGeometry(s, 8).rotateX(Math.PI / 2);
  })();
  function phoenix() {
    const g = new T.Group(),
      core = additive({ color: 0xfff0b0 }),
      fire = additive({ color: 0xff7a24, opacity: 0.85 }),
      body = new T.Mesh(
        new T.ConeGeometry(0.26, 1.7, 8).rotateX(Math.PI / 2),
        core,
      ),
      tail = new T.Mesh(
        new T.ConeGeometry(0.4, 2.6, 8)
          .rotateX(-Math.PI / 2)
          .translate(0, 0, -1.7),
        fire,
      );
    g.wings = [-1, 1].map((side) => {
      const w = new T.Group();
      for (const [m, s] of [
        [fire, 1],
        [core, 0.62],
      ]) {
        const o = new T.Mesh(wingGeo, m);
        o.scale.set(side * s, 1, s);
        w.add(o);
      }
      g.add(w);
      return w;
    });
    const halo = new T.Sprite(
      new T.SpriteMaterial({
        map: glowMap,
        color: 0xff8a30,
        blending: T.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    halo.scale.setScalar(4.5);
    g.add(body, tail, halo);
    return g;
  }
  // Mũi xoáy lao thẳng: core là lõi, tail là đuôi, hoop là vòng gió
  function lance({ from, p, life, length }, [core, tail, hoop], big = 1) {
    const dir = new T.Vector3(p.x - from.x, 0, p.z - from.z).normalize(),
      a = new T.Vector3(from.x, 1.05, from.z),
      end = a.clone().addScaledVector(dir, length);
    flash(a, hoop, 2.4, life);
    const o = take("lance", () => {
      const g = new T.Group(),
        tipMesh = new T.Mesh(
          new T.ConeGeometry(0.2, 1.5, 6).rotateX(Math.PI / 2),
          hot(additive({ map: maps.shaft })),
        ),
        tailMesh = new T.Mesh(
          new T.ConeGeometry(0.42, 4.6, 10, 1, true)
            .rotateX(-Math.PI / 2)
            .translate(0, 0, -2.6),
          // Đuôi là chùm tia tan dần về sau
          hot(additive({ map: maps.shaft })),
        );
      for (let i = 0; i < 3; i++) {
        const h = new T.Mesh(
          new T.PlaneGeometry(1.5 + i * 0.6, 1.5 + i * 0.6),
          hot(additive({ map: maps.wave })),
        );
        h.position.z = -0.6 - i * 1.05;
        g.add(h);
      }
      g.add(tipMesh, tailMesh);
      return g;
    });
    o.children.forEach((m, i) =>
      m.material.color.set(i < 3 ? hoop : i === 3 ? core : tail),
    );
    o.scale.setScalar(big);
    const goalAt = end.clone().add(dir);
    run(
      o,
      0.34,
      (k, dt) => {
        o.position.lerpVectors(a, end, k);
        o.lookAt(goalAt);
        o.rotateZ(k * 14);
        for (let i = 0; i < Math.ceil(dt * 220); i++)
          grain(
            o.position.x + spread(0.5),
            0.6 + Math.random(),
            o.position.z + spread(0.5),
            dir.x * 3 + spread(2),
            spread(1),
            dir.z * 3 + spread(2),
            i % 2 ? hoop : tail,
            0.34,
            0.5,
          );
      },
      () => burst(end, hoop, 26, 5, 0.32, 0.4),
      Math.max(0, life - 0.12),
    );
  }
  // Bánh răng đồng phát sáng, nằm ngang; path(k) trả về [x, y, z, cỡ]
  function cog(hue, life, path, wait = 0, spin = 9, glow = 0.85) {
    const o = take("cog", () => {
      const g = new T.Group(),
        m = additive({ opacity: 0.85 });
      g.add(
        new T.Mesh(
          new T.TorusGeometry(0.72, 0.13, 6, 28).rotateX(Math.PI / 2),
          m,
        ),
        new T.Mesh(
          new T.TorusGeometry(0.24, 0.07, 5, 16).rotateX(Math.PI / 2),
          m,
        ),
      );
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2,
          tooth = new T.Mesh(new T.BoxGeometry(0.24, 0.2, 0.2), m);
        tooth.position.set(Math.cos(a) * 0.92, 0, Math.sin(a) * 0.92);
        tooth.rotation.y = -a;
        g.add(tooth);
        if (i % 2) continue;
        const spoke = new T.Mesh(new T.BoxGeometry(0.44, 0.07, 0.09), m);
        spoke.position.set(Math.cos(a) * 0.46, 0, Math.sin(a) * 0.46);
        spoke.rotation.y = -a;
        g.add(spoke);
      }
      return g;
    });
    const m = o.children[0].material;
    m.color.set(hue);
    run(
      o,
      life,
      (k) => {
        const [x, y, z, big] = path(k);
        o.position.set(x, y, z);
        o.scale.setScalar(big);
        o.rotation.y = k * life * spin;
        m.opacity = glow * Math.min(1, k * 8, (1 - k) * 5);
      },
      null,
      wait,
    );
  }
  // Đòn của linh thú: quả cầu nhỏ hoặc tia sét màu hue
  function dart(from, aim, { hue, zap }) {
    if (zap) {
      bolt(from, aim(), 0xffffff, 0.2, 0.05);
      bolt(from, aim(), hue, 0.3, 0.14);
      return flash(aim(), hue, 2.4, 0.2);
    }
    const start = from.clone(),
      at = new T.Vector3();
    run(
      take("dan-linh-thu", () => new T.Group()),
      0.22,
      (k) => {
        at.lerpVectors(start, aim(), k);
        flash(at, hue, 1.1, 0.16);
        grain(at.x, at.y, at.z, 0, 0, 0, hue, 0.4, 0.3);
      },
      () => {
        flash(aim(), hue, 2.6, 0.2);
        burst(aim(), hue, 12, 4, 0.28, 0.35);
      },
    );
  }
  // Thiên thạch rơi xuống p sau wait giây
  function meteor(p, wait) {
    const o = take("meteor", () => {
      const g = new T.Group();
      g.add(
        new T.Mesh(
          // Đá sần sùi: xê dịch từng đỉnh theo vị trí nên các mặt vẫn khít nhau
          (() => {
            const rock = new T.IcosahedronGeometry(0.75, 2),
              at = rock.attributes.position,
              v = new T.Vector3();
            for (let i = 0; i < at.count; i++) {
              v.fromBufferAttribute(at, i);
              v.multiplyScalar(
                1 +
                  0.16 * Math.sin(v.x * 6 + v.y * 4) * Math.sin(v.z * 7) +
                  0.1 * Math.sin(v.y * 11 + v.x * 3),
              );
              at.setXYZ(i, v.x, v.y, v.z);
            }
            return rock;
          })(),
          molten(),
        ),
      );
      for (const [hue, big] of [
        [0xff8a3c, 4.6],
        [0xffe0a0, 2.4],
      ]) {
        const halo = new T.Sprite(
          new T.SpriteMaterial({
            map: glowMap,
            color: hue,
            blending: T.AdditiveBlending,
            depthWrite: false,
            fog: false,
          }),
        );
        halo.scale.setScalar(big);
        g.add(halo);
      }
      return g;
    });
    const fall = 0.42;
    run(
      o,
      fall,
      (k, dt) => {
        o.position.set(
          p.x - 5 * (1 - k),
          0.5 + 11 * (1 - k),
          p.z - 2.5 * (1 - k),
        );
        o.rotation.set(k * 5, k * 4, 0);
        const q = o.position;
        for (let i = 0; i < Math.ceil(dt * 200); i++)
          grain(
            q.x + spread(0.4),
            q.y + spread(0.4),
            q.z + spread(0.4),
            spread(1) - 3,
            3 + spread(1),
            spread(1) - 1,
            i % 6 ? 0xff5a10 : 0x2b201c,
            i % 6 ? 0.75 : 0.9,
            i % 6 ? 0.5 : 1,
            -1,
            1,
            i % 6 ? FORM.fire : FORM.mist,
          );
      },
      () => {
        const at = new T.Vector3(p.x, 0.5, p.z);
        flash(at, 0xffd9a0, 9, 0.24);
        burst(at, 0xff8a3a, 46, 8, 0.5, 0.6, 10, 3);
        burst(at, 0xff5a1c, 30, 6, 0.42, 0.65, 6, 2);
        ring(p, 0xffa050, 0.6, 5, 0.5);
        ring(p, 0xffd890, 0.3, 4, 0.6, 0.06);
        scorch(p, 4);
      },
      Math.max(0, wait - fall),
    );
  }
  const boom = (p, hues, radius) => {
    const at = new T.Vector3(p.x, 0.6, p.z);
    flash(at, hues[0], radius * 1.9, 0.26);
    burst(at, hues[1], 50, radius * 1.7, 0.55, 0.65, 9, 3);
    burst(at, hues[2], 30, radius * 1.2, 0.42, 0.7, 6, 2);
    ring(p, hues[1], 0.6, radius * 1.15, 0.5);
    ring(p, hues[0], 0.3, radius * 0.8, 0.6, 0.07);
    scorch(p, radius * 0.85);
  };
  // ---------- Kỹ năng ----------
  // p: nơi chiêu rơi xuống · from: tay người ra chiêu · body: vị trí người đó, còn di chuyển
  // aim(): vị trí mục tiêu lúc này · life: giây tới khi gây sát thương · long: tổng thời gian
  // hits: giây của từng lần gây sát thương, bậc cao thì nhiều lần hơn
  const skills = [
    null, // Hiệp Sỹ: spells.js
    null, // Cung Thủ: spells.js
    null, // Pháp Sư: spells.js
    null, // Thánh Nữ: spells.js
    null, // Chiến Binh: spells.js
    [
      // Cuồng Phong Liêm
      ({ body, life, radius, blade: edge }) => {
        if (edge) ribbon(edge, 0x12c870, life + 0.15);
        swirl(body, [0x9ff0c0, 0xffffff], life + 0.3, {
          radius,
          inward: -6,
          rise: 2.2,
          rate: 260,
          speed: 9,
        });
        later(Math.max(0, life - 0.06), () => {
          for (let i = 0; i < 3; i++)
            ring(
              body,
              [0xffffff, 0x5fe89a, 0xb8ffd8][i],
              0.8,
              radius * (1 + i * 0.12),
              0.45,
              i * 0.06,
            );
          for (let i = 0; i < 2; i++)
            blade(body, [0x5fe89a, 0xf0fff6][i], radius, 0.4, {
              y: 0.5 + i * 0.5,
              turn: i * 3.14,
              spin: 7,
              strength: 0.6,
              follow: body,
            });
        });
      },
      // Đoạt Mệnh
      ({ aim, life, hits, blade: edge }) => {
        if (edge) ribbon(edge, 0xff5a2a, life + 0.12);
        for (const [i, t] of hits.entries())
          later(Math.max(0, t - 0.03), () => {
            const b = aim(),
              low = new T.Vector3(b.x, 0.9, b.z);
            blade(b, 0xffd890, 1.9, 0.26, {
              tilt: i % 2 ? -0.9 : 0.9,
              turn: i * 2,
              spin: 4,
            });
            flash(low, 0xffffff, 3.4, 0.12);
            flash(low, 0xff7a3a, 4.6, 0.26);
            burst(low, 0xffc060, 22, 8, 0.26, 0.4, 8, 2);
            rays(b, 0xffb060, 2.8, 0.35);
          });
      },
      // Phi Thiên Trảm
      ({ p, body, life, radius, blade: edge }) => {
        ring(body, 0x9ff0c0, 0.4, 2.4, 0.35);
        burst(new T.Vector3(body.x, 0.2, body.z), 0xd8e8d0, 14, 3, 0.3, 0.4);
        if (edge) ribbon(edge, 0x12c870, life + 0.1);
        later(Math.max(0, life - 0.05), () => {
          const low = new T.Vector3(p.x, 0.5, p.z);
          flash(low, 0xffffff, 5, 0.15);
          flash(low, 0x7dffb8, 7.5, 0.3);
          rays(p, 0xd8fff0, radius * 1.6);
          ring(p, 0x5fe89a, 0.4, radius * 1.3, 0.45);
          cluster("rock", p, radius * 0.8, 0.9, 0, () =>
            shards(34, spike, rockSet),
          );
          burst(low, 0xb8ffd8, 26, 7, 0.32, 0.5, 9, 3);
          scorch(p, radius * 0.75);
        });
      },
      // Băng Địa Liêm
      ({ p, body, life, radius, blade: edge }) => {
        if (edge) ribbon(edge, 0x3fb8ff, life + 0.1);
        rune(p, 0x7fd8ff, radius, life + 0.5);
        const steps = 5;
        for (let i = 1; i <= steps; i++) {
          const k = i / steps,
            q = {
              x: body.x + (p.x - body.x) * k * 0.8,
              z: body.z + (p.z - body.z) * k * 0.8,
            };
          cluster("ice", q, 0.9, 1.1, life - 0.14 + k * 0.1, () =>
            shards(30, crystal, iceSet),
          );
        }
        cluster("ice", p, radius, 1.9, life - 0.04, () =>
          shards(30, crystal, iceSet),
        );
        later(life, () => {
          const at = new T.Vector3(p.x, 0.6, p.z);
          flash(at, 0xffffff, 5, 0.16);
          flash(at, 0x58c8ff, radius * 2.2, 0.36);
          ring(p, 0xbfeeff, 0.4, radius * 1.15, 0.5);
          burst(at, 0xd8f6ff, 40, radius * 1.7, 0.32, 0.8, 4, 2.5);
          swirl(p, [0xbfeeff, 0xffffff], 0.8, {
            radius: radius * 0.9,
            rise: 1.6,
            rate: 120,
            speed: 3,
          });
        });
      },
      // Toàn Phong Liêm
      ({ body, long, radius }) => {
        // Phễu lốc: vệt gió hẹp ở chân, rộng dần lên trên, thay lớp mới liên tục
        for (let t = 0; t < long; t += 0.22)
          later(t, () => {
            for (let i = 0; i < 5; i++)
              blade(
                body,
                [0x16c8b8, 0x9ffff0, 0x24b0ff][i % 3],
                radius * (0.45 + i * 0.2),
                0.5,
                {
                  y: 0.25 + i * 0.55,
                  tilt: 0.12 * Math.sin(i * 2 + t * 9),
                  turn: i * 1.9 + t * 8,
                  spin: 9 - i,
                  strength: 1,
                  follow: body,
                },
              );
          });
        ring(body, 0x20d0c0, 0.5, radius * 1.3, 0.6);
        swirl(body, [0x9ff0c0, 0xffffff], long, {
          radius,
          inward: 3,
          rise: 3,
          rate: 190,
          speed: 8,
        });
      },
      // Thiên Trượng Liêm
      ({ p, body, life, radius, blade: edge }) => {
        if (edge) ribbon(edge, 0x20e0a0, life + 0.3);
        pillar(body, 0x7ff0c0, 0.9, 5, life, 0, body);
        swirl(body, [0x9ff0d0, 0xfff0b0], life, {
          radius: 2.4,
          inward: 6,
          rise: 3,
          rate: 170,
          speed: 3,
        });
        later(Math.max(0, life - 0.08), () => {
          for (let i = 0; i < 2; i++)
            blade(body, [0x35d89a, 0xf4fff8][i], radius * 1.35 + 1.2, 0.42, {
              y: 0.8 + i * 0.25,
              turn: Math.atan2(p.x - body.x, p.z - body.z) - 2,
              spin: 4.4,
              tilt: 0.12,
            });
          boom(p, [0xffffff, 0x5fe8b0, 0xffe9a0], radius * 0.75);
        });
      },
      // Độc Liêm Trận
      ({ body, life, radius, rank, blade: edge }) => {
        if (edge) ribbon(edge, 0x8a3cff, life + 0.1);
        rune(body, 0x9a5cff, radius, life + 0.7);
        const n = 3 + Math.round(((rank - 1) * 2) / 9);
        for (let i = 0; i < n * 2; i++) {
          const a = (i * Math.PI) / n,
            far = radius * (i % 2 ? 0.45 : 0.8);
          cluster(
            "thorn",
            { x: body.x + Math.cos(a) * far, z: body.z + Math.sin(a) * far },
            1.5,
            1.7,
            life - 0.05 + (i % 2) * 0.06,
            () => shards(20, crystal, thornSet),
          );
        }
        later(life, () => {
          ring(body, 0xb6ff4a, 0.5, radius * 1.1, 0.6);
          ring(body, 0x9a5cff, 0.4, radius * 0.9, 0.7, 0.08);
          flash(
            new T.Vector3(body.x, 0.6, body.z),
            0x9a5cff,
            radius * 1.8,
            0.3,
          );
          // Sương độc còn lơ lửng
          swirl(body, [0xa6f04a, 0x7a3cd8, 0x4fae3a], 1.8, {
            radius,
            rise: 0.9,
            rate: 110,
            speed: 1.6,
            big: 0.55,
          });
        });
      },
      // Ẩn Ảnh
      ({ body, life }) => {
        const at = new T.Vector3(body.x, 1, body.z);
        swirl(body, [0x1f6a58, 0x3a2a78, 0x7fe8c8], life + 0.5, {
          radius: 1.6,
          inward: 4,
          rise: 2.4,
          rate: 220,
          speed: 6,
          big: 0.5,
        });
        later(life, () => {
          burst(at, 0x4a3aa0, 34, 4, 0.6, 0.8, -1, 1);
          burst(at, 0x8ff0d0, 16, 5, 0.24, 0.6);
          ring(body, 0x7a6cff, 0.3, 3, 0.6);
        });
      },
      // Liên Hoàn Liêm
      // Bật nhảy, lộn vòng cùng lưỡi hái rồi bổ xuống
      ({ body, aim, long, hits, blade: edge }) => {
        ring(body, 0x9ff0c0, 0.4, 2.2, 0.35);
        burst(new T.Vector3(body.x, 0.2, body.z), 0xd8e8d0, 12, 3, 0.3, 0.4);
        if (edge) ribbon(edge, 0x12c870, long + 0.12);
        for (const [i, t] of hits.slice(0, -1).entries())
          later(t, () => {
            const b = aim();
            burst(b, i % 2 ? 0x8ff0b8 : 0xfff0b0, 8, 5, 0.26, 0.3);
          });
        later(long - 0.06, () => {
          const b = aim(),
            low = new T.Vector3(b.x, 0.5, b.z);
          flash(low, 0xffffff, 5.5, 0.16);
          flash(low, 0x7dffb8, 8, 0.32);
          rays(b, 0xe4fff0, 4.6);
          rays(b, 0x4fe89a, 6, 0.6);
          ring(b, 0xffffff, 0.3, 3, 0.35);
          ring(b, 0x5fe89a, 0.5, 4.2, 0.5, 0.05);
          burst(low, 0xb8ffd8, 26, 7, 0.32, 0.5);
          burst(low, 0xffe9a0, 12, 5, 0.26, 0.6);
          scorch(b, 2.1);
        });
      },
      // Sát Nhãn
      ({ body, life }) => {
        rune(body, 0xffc850, 2.4, 1.3);
        const eye = new T.Vector3(body.x, 2.9, body.z);
        later(life, () => {
          // Con mắt sáng mở ra trên đầu
          flash(eye, 0xffffff, 1.6, 0.8);
          flash(eye, 0xffa030, 4, 0.9);
          for (const tilt of [1.2, -1.2])
            blade(eye, 0xffd070, 1.1, 0.9, {
              y: 2.9,
              tilt,
              turn: 0,
              spin: 0.4,
            });
          rays(body, 0xffd070, 3.2, 0.8);
          for (let i = 0; i < 2; i++)
            ring(body, i ? 0xffe9a8 : 0xff9a40, 0.6, 3.6, 0.7, i * 0.16);
          swirl(body, [0xffc860, 0xfff2c0], 1, {
            radius: 1.3,
            rise: 4,
            rate: 110,
            speed: 3,
          });
        });
      },
      // Tụ Long Kích
      ({ body, aim, life, hits, blade: edge }) => {
        rune(body, 0x3fe8a0, 2.6, life);
        swirl(body, [0x7dffb8, 0xffffff, 0xffe9a0], life, {
          radius: 3.6,
          inward: 9,
          rise: 1.4,
          rate: 230,
          speed: 3,
        });
        for (let t = 0.1; t < life - 0.15; t += 0.24)
          later(t, () => {
            const [tip] = edge ? edge() : [new T.Vector3(body.x, 1.2, body.z)];
            flash(tip, 0x9fffd0, 1.6 + t * 2.4, 0.26);
          });
        for (const [i, t] of hits.entries())
          later(Math.max(0, t - 0.05), () => {
            const b = aim(),
              from = { x: body.x, z: body.z },
              last = i === hits.length - 1;
            lance(
              {
                from,
                p: b,
                life: 0.12,
                length: Math.hypot(b.x - from.x, b.z - from.z) + (last ? 3 : 1),
              },
              last
                ? [0xffffff, 0xffc850, 0x7dffb8]
                : [0xf4fff8, 0x35c878, 0xb8ffd8],
              last ? 1.7 : 0.75,
            );
            if (last) {
              rays(b, 0xfff0c0, 4.4);
              boom(b, [0xffffff, 0x5fe89a, 0xffe9a0], 2.6);
            }
          });
      },
      // Long Lân
      ({ body, life }) => {
        rune(body, 0x7ff0b0, 6, 1.6);
        later(life, () => {
          for (let i = 0; i < 4; i++)
            ring(body, i % 2 ? 0xf0fff6 : 0x5fe89a, 0.8, 9.4, 0.9, i * 0.13);
          pillar(body, 0x7ff0b0, 1.6, 6, 1.1, 0, body);
          swirl(body, [0x9ff0c0, 0xffe9a0], 1.3, {
            radius: 1.8,
            rise: 4.5,
            rate: 150,
            speed: 5,
          });
        });
      },
      // Ảnh Phân Thân
      ({ body, aim, life, long, hits, blade: edge }) => {
        if (edge) ribbon(edge, 0x7a4cff, long + 0.1);
        burst(new T.Vector3(body.x, 1, body.z), 0x3a2a78, 24, 4, 0.6, 0.6);
        ring(body, 0x9a7cff, 0.4, 2.6, 0.4);
        for (const [i, t] of hits.entries())
          later(Math.max(0, t - 0.06), () => {
            const b = aim(),
              a = i * 2.094;
            // Mỗi nhát từ một phía, như có ba người cùng chém
            const q = new T.Vector3(
              b.x + Math.cos(a) * 1.9,
              1.1,
              b.z + Math.sin(a) * 1.9,
            );
            blade(b, i % 2 ? 0x8ff0d0 : 0x9a6cff, 2.2, 0.3, {
              y: 0.7 + (i % 3) * 0.35,
              tilt: 0.5 * ((i % 3) - 1),
              turn: a,
              spin: 5,
            });
            burst(q, 0x6a4cd8, 9, 3, 0.45, 0.4);
            flash(new T.Vector3(b.x, 0.9, b.z), 0xb8a0ff, 3, 0.16);
          });
        later(Math.max(life, long), () =>
          ring(aim(), 0x8ff0d0, 0.4, 3.4, 0.45),
        );
      },
      // Tử Vũ Liêm
      ({ p, body, life, radius, blade: edge }) => {
        ring(body, 0x9ff0c0, 0.4, 3, 0.4);
        if (edge) {
          ribbon(edge, 0x12c870, life + 0.1);
          ribbon(
            () => {
              const [tip, hub] = edge();
              // Dải thứ hai đối xứng qua thân, thành mũi khoan hai cánh
              return [hub.clone().multiplyScalar(2).sub(tip).setY(tip.y), hub];
            },
            0xffb030,
            life + 0.1,
          );
        }
        swirl(p, [0x7dffb8, 0xffe9a0], life + 0.2, {
          radius: 2.6,
          inward: 5,
          rise: 7,
          rate: 260,
          speed: 9,
        });
        later(Math.max(0, life - 0.05), () => {
          const low = new T.Vector3(p.x, 0.5, p.z);
          flash(low, 0xffffff, 8, 0.18);
          flash(low, 0x4fe89a, 12, 0.4);
          rays(p, 0xf4fff8, radius * 2, 0.5);
          rays(p, 0xffc850, radius * 2.5, 0.7);
          pillar(p, 0x7dffb8, 1.3, 9, 0.6);
          pillar(p, 0xffffff, 0.5, 11, 0.45);
          for (let i = 0; i < 3; i++)
            ring(
              p,
              [0xffffff, 0x5fe89a, 0xffe9a0][i],
              0.5,
              radius * (1.2 + i * 0.35),
              0.55,
              i * 0.07,
            );
          cluster("rock", p, radius, 1.3, 0, () => shards(34, spike, rockSet));
          burst(low, 0xd8ffe8, 50, 10, 0.4, 0.7, 9, 4);
          scorch(p, radius);
        });
      },
      // Bách Long Xuất Hải
      ({ p, long, hits, radius }) => {
        rune(p, 0x5fe89a, radius, long + 0.3);
        for (const [n, t] of hits.entries()) {
          ring(p, 0xb8ffd8, 0.6, radius, 0.45, t);
          for (let i = 0; i < 5; i++) {
            const a = n * 1.1 + i * 1.257,
              far = 1 + ((n + i) % 3) * radius * 0.3,
              q = { x: p.x + Math.cos(a) * far, z: p.z + Math.sin(a) * far };
            pillar(q, i % 2 ? 0xe8fff2 : 0x4fd88a, 0.3, 4.4, 0.4, t + i * 0.03);
            later(t + i * 0.03, () =>
              burst(
                new T.Vector3(q.x, 0.4, q.z),
                0x9ff0c0,
                7,
                4,
                0.26,
                0.4,
                6,
                3,
              ),
            );
          }
        }
        later(long, () =>
          boom(p, [0xffffff, 0x5fe89a, 0xffe9a0], radius * 0.85),
        );
      },
      // Cuồng Long
      ({ body, life }) => {
        rune(body, 0xff5a3a, 3.2, 1.6);
        later(life, () => {
          pillar(body, 0xff6a3a, 1.4, 7, 1.1, 0, body);
          pillar(body, 0xffe0a0, 0.6, 9, 0.9, 0.05, body);
          rays(body, 0xff8a4a, 4.6, 0.8);
          for (let i = 0; i < 3; i++)
            ring(body, i % 2 ? 0xffe0a0 : 0xff5a3a, 0.6, 5, 0.7, i * 0.12);
          swirl(body, [0xff6a3a, 0xffc860, 0x7ff0b0], 1.4, {
            radius: 1.7,
            rise: 6,
            rate: 200,
            speed: 6,
            big: 0.4,
          });
        });
      },
      // Huyết Hồi Liêm
      ({ p, body, long, hits, radius, blade: edge }) => {
        if (edge) ribbon(edge, 0xff2438, long + 0.15);
        swirl(body, [0xff5a5a, 0xffc0b0], long, {
          radius: 2.4,
          inward: 2,
          rise: 1.8,
          rate: 150,
          speed: 8,
        });
        for (const [i, t] of hits.entries())
          later(t, () => {
            blade(p, i % 2 ? 0xffd0c0 : 0xff3a4a, radius * 0.9, 0.3, {
              y: 0.6 + (i % 3) * 0.3,
              turn: i * 1.9,
              spin: 5,
              tilt: 0.2,
            });
            // Giọt máu sáng bay về người
            const from = new T.Vector3(p.x, 0.9, p.z);
            for (let k = 0; k < 4; k++) {
              const side = spread(1.4);
              run(null, 0.4, (q) =>
                grain(
                  from.x + (body.x - from.x) * q + side * Math.sin(q * Math.PI),
                  0.9 + Math.sin(q * Math.PI) * 0.9,
                  from.z + (body.z - from.z) * q,
                  0,
                  0,
                  0,
                  0xff4a52,
                  0.34,
                  0.22,
                ),
              );
            }
          });
        later(long, () => ring(body, 0xff5a5a, 0.4, 3.2, 0.5));
      },
    ],
    null, // Phi Lao: spells.js
    null, // Kỹ Sư Cơ Khí: spells.js
  ];
  // Nghề đã có bộ kỹ năng chia hạng: hiệu ứng màu đậm; ngoài Kỵ Sỹ thì viết trong spells.js
  const deep = new Set([5]);
  for (const [role, list] of Object.entries(
    spells({
      T,
      grain,
      spread,
      burst,
      flash,
      ring,
      rune,
      scorch,
      rift,
      bubble,
      hot,
      maps,
      ribbon,
      rays,
      arrow,
      javelin,
      orb,
      blade,
      pillar,
      bolt,
      cluster,
      shards,
      spike,
      crystal,
      rockSet,
      thornSet,
      iceSet,
      swirl,
      lance,
      cog,
      meteor,
      thunder,
      boom,
      run,
      take,
      later,
      phoenix,
      additive,
      tinted,
      kindOf,
      glowMap,
      FORM,
      essence,
    }),
  )) {
    skills[role] = list;
    deep.add(+role);
  }
  // Một tia sét từ trời xuống đất, kèm vài nhánh
  function thunder(p, wide, forks) {
    const to = new T.Vector3(p.x, 0.15, p.z),
      sky = new T.Vector3(p.x + spread(2), 11, p.z - 1.5);
    bolt(sky, to, 0xffffff, 0.3, wide * 0.5);
    bolt(sky, to, 0x86b4ff, 0.42, wide);
    for (let i = 0; i < forks; i++)
      bolt(
        sky.clone().lerp(to, 0.5),
        new T.Vector3(p.x + spread(4), 0.2, p.z + spread(4)),
        0xffe9a8,
        0.32,
        wide * 0.4,
        0.03 * i,
      );
    const at = to.setY(0.6);
    flash(at, 0xe4f0ff, 4.5, 0.2);
    burst(at, 0xa8ccff, 18, 6, 0.3, 0.4, 7, 2);
  }
  // Sét nhảy lần lượt qua các điểm
  function chain(points) {
    for (let i = 1; i < points.length; i++) {
      const wait = (i - 1) * 0.06,
        a = points[i - 1],
        b = points[i];
      bolt(a, b, 0xffffff, 0.3, 0.09, wait);
      bolt(a, b, 0x7fa8ff, 0.42, 0.22, wait);
      bolt(a, b, 0xb070ff, 0.36, 0.14, wait);
      later(wait, () => {
        flash(b, 0xbfd4ff, 3, 0.2);
        burst(b, 0x9fc0ff, 14, 5, 0.26, 0.35);
        // Tia sét giáng từ trời xuống từng mục tiêu
        bolt(
          new T.Vector3(b.x + spread(0.8), 9, b.z - 1),
          b,
          0xa8c0ff,
          0.3,
          0.2,
        );
      });
    }
  }
  // Dịch chuyển: cột sáng xoắn và ba vòng loang
  function warp(p) {
    rune(p, 0x7fe8ff, 2.6, 1);
    pillar(p, 0x9ff0ff, 1.4, 8, 0.9);
    pillar(p, 0xffe9a8, 0.7, 10, 0.8, 0.08);
    for (let i = 0; i < 3; i++) ring(p, 0x9ff0ff, 0.4, 4.5, 0.7, i * 0.14);
    swirl(p, [0xbff6ff, 0xffe9a8], 0.7, { radius: 1.8, rise: 7, rate: 160 });
  }
  function mend(p) {
    burst(new T.Vector3(p.x, 0.5, p.z), 0x8fffc8, 18, 1.6, 0.3, 0.9, -2, 2);
    ring(p, 0x9fffd8, 0.4, 1.8, 0.6);
  }
  // Khối băng bọc quái đang đông cứng, gắn vào thân quái
  const shell = gem(0x7fccff, true, 0.72);
  function frost() {
    const g = new T.Group();
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9,
        m = new T.Mesh(crystal, shell);
      m.position.set(
        Math.cos(a) * (i ? 0.42 : 0),
        0,
        Math.sin(a) * (i ? 0.42 : 0),
      );
      m.rotation.set(Math.sin(a) * 0.3, a, -Math.cos(a) * 0.3);
      m.scale.set(i ? 3.2 : 6, i ? 2.4 + (i % 3) : 4.4, i ? 3.2 : 6);
      m.userData.shared = true;
      g.add(m);
    }
    return g;
  }
  // Vòng sao quay trên đầu quái đang choáng
  const starGeo = (() => {
    const s = new T.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5,
        r = i % 2 ? 0.055 : 0.14;
      s[i ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r);
    }
    return new T.ShapeGeometry(s);
  })();
  const starLook = new T.MeshBasicMaterial({
    color: 0xffd23c,
    side: T.DoubleSide,
    fog: false,
  });
  function stars() {
    const g = new T.Group();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2,
        m = new T.Mesh(starGeo, starLook);
      m.position.set(Math.cos(a) * 0.45, 0, Math.sin(a) * 0.45);
      m.rotation.y = Math.PI / 2 - a;
      m.userData.shared = true;
      g.add(m);
    }
    return g;
  }
  // Bọt độc hoặc lửa nổi lên từ quái
  const seep = (p, look = 0) => {
    for (let i = 0; i < 3; i++)
      grain(
        p.x + spread(0.4),
        p.y + spread(0.4),
        p.z + spread(0.4),
        spread(0.3),
        1.1,
        spread(0.3),
        [
          [0x9a5cff, 0x9af04a],
          [0xffd060, 0xff7a1c],
          [0xfff0c0, 0xff8ad0],
        ][look][+!!i],
        look ? 0.36 : 0.3,
        0.7,
        -0.4,
        1,
        // Độc là bọt và khói, cháy là lưỡi lửa, thánh hỏa là đốm sáng
        [i ? FORM.mist : FORM.bubble, FORM.fire, FORM.star][look],
      );
  };
  // ---------- Số sát thương ----------
  const labels = [];
  const point = new T.Vector3();
  // drop: dời xuống bao nhiêu điểm ảnh, để xếp nhiều dòng ngay ngắn
  function number(p, text, look, drop) {
    let n = labels.find((l) => !l.life);
    if (!n) {
      if (labels.length >= 28)
        n = labels.reduce((a, b) => (a.age > b.age ? a : b));
      else {
        n = { el: document.createElement("b") };
        layer.append(n.el);
        labels.push(n);
      }
    }
    n.el.textContent = text;
    n.el.className = look;
    Object.assign(n, {
      x: p.x + (drop === undefined ? spread(0.3) : 0),
      y: p.y,
      z: p.z,
      drop: drop || 0,
      age: 0,
      life: drop !== undefined ? 2.4 : look === "level" ? 1.6 : 0.85,
    });
  }
  // Đẩy các dòng xếp hàng đang hiện lên cao thêm
  function lift(by) {
    for (const n of labels) if (n.life && n.drop) n.drop -= by;
  }
  // Màn kết của chiêu hạng cao, nổ cùng lúc đòn trúng: hạng III thêm sóng và cột sáng,
  // hạng IV thêm trận lớn và vành cột sáng, hạng V có trụ trời, sét và rung màn hình
  function finale(
    { p, body, aim, life, radius = 2, blessing, around, own },
    tier,
    tint,
    role,
  ) {
    if (tier < 3) return;
    const wide = blessing ? 1.9 : Math.max(2.2, Math.min(5, radius));
    if (tier >= 4)
      later(Math.max(0, life - 0.35), () => {
        const at = blessing ? body : p;
        rune(at, tint.hue, wide * (tier === 5 ? 1.35 : 1.15), 1.5);
        swirl(at, [tint.hue, 0xffffff], 0.5, {
          radius: wide * 1.3,
          inward: 5,
          rise: 1.5,
          rate: tier * 26,
          speed: 3,
        });
      });
    later(life, () => {
      const at = blessing ? body : around ? p : aim(),
        { hue } = tint,
        low = new T.Vector3(at.x, 0.7, at.z);
      ring(at, hue, 0.4, wide * 1.25, 0.7, 0.06);
      pillar(at, hue, wide * 0.3, 3 + tier, 0.7);
      if (tier < 4) return;
      flash(low, hue, wide * 1.7, 0.4);
      ring(at, 0xffffff, 0.3, wide * 1.6, 0.85, 0.12);
      burst(low, hue, 26, 7 + tier, 0.36, 0.9, 5, 4);
      if (!blessing) rift(at, hue, wide * 1.25, 1.8);
      const posts = tier === 5 ? 8 : 5;
      for (let i = 0; i < posts; i++) {
        const a = (i / posts) * 6.283;
        pillar(
          {
            x: at.x + Math.cos(a) * wide * 1.05,
            z: at.z + Math.sin(a) * wide * 1.05,
          },
          hue,
          0.26,
          2.6 + (i % 2),
          0.7,
          0.08 + i * 0.045,
        );
      }
      if (tier < 5) return;
      // Trụ trời: lõi trắng mảnh trong vỏ màu
      pillar(at, hue, blessing ? 0.5 : 0.85, 15, 0.9);
      pillar(at, 0xffffff, blessing ? 0.14 : 0.26, 18, 0.7);
      rays(at, hue, wide * 1.7, 0.9);
      ring(at, hue, 0.5, wide * 2.1, 1.1, 0.28);
      if (own) shaken = 1;
      // Nghề đánh gần: ba vệt chém lớn đan nhau; bắn xa: mưa tia sáng; phép và máy: sét giáng
      if (blessing) return;
      if ([0, 4, 5].includes(role)) {
        for (let i = 0; i < 3; i++)
          blade(at, i === 1 ? 0xffffff : hue, wide * 1.3, 0.6, {
            y: 1 + i * 0.3,
            tilt: [0.75, 0, -0.75][i],
            turn: i * 2.1,
            spin: 6,
            wait: i * 0.1,
            strength: 1,
          });
        return;
      }
      if ([1, 6].includes(role)) {
        for (let i = 0; i < 14; i++) {
          const a = i * 2.4,
            r = wide * Math.sqrt((i + 0.5) / 14);
          later(0.05 + i * 0.05, () => {
            const q = { x: at.x + Math.cos(a) * r, z: at.z + Math.sin(a) * r };
            pillar(q, hue, 0.12, 7, 0.4);
            ring(q, hue, 0.1, 0.8, 0.4);
          });
        }
        return;
      }
      climax(at, hue, wide);
    });
  }
  // Đòn kết hạng V theo nguyên tố
  function climax(at, hue, wide) {
    const kind = essence(hue),
      spots = (n, fn) => {
        for (let i = 0; i < n; i++) {
          const a = i * 2.4,
            r = wide * Math.sqrt((i + 0.5) / n);
          later(i * 0.05, () =>
            fn({ x: at.x + Math.cos(a) * r, z: at.z + Math.sin(a) * r }, i),
          );
        }
      };
    if (kind === "lua" || kind === "hon")
      return spots(9, (q, i) => {
        pillar(q, hue, 0.6, 3 + (i % 3), 0.8);
        burst(new T.Vector3(q.x, 0.4, q.z), hue, 8, 3, 0.5, 0.8, 0, 3);
      });
    if (kind === "bang")
      return spots(7, (q) => {
        cluster("ice", q, 1.1, 1.4, 0, () => shards(30, crystal, iceSet));
        burst(new T.Vector3(q.x, 0.8, q.z), 0xc8ecff, 7, 3, 0.4, 1, 3, 3);
      });
    if (kind === "doc")
      return spots(9, (q) => {
        pillar(q, hue, 0.7, 2.6, 1.1);
        burst(new T.Vector3(q.x, 0.3, q.z), hue, 9, 1.6, 0.4, 1.1, 0, 1.6);
      });
    if (kind === "set")
      for (let i = 0; i < 3; i++) {
        const a = i * 2.09 + Math.random();
        bolt(
          new T.Vector3(at.x + Math.cos(a) * 1.6, 10, at.z + Math.sin(a) * 1.6),
          new T.Vector3(
            at.x + Math.cos(a) * wide * 0.8,
            0.1,
            at.z + Math.sin(a) * wide * 0.8,
          ),
          i ? hue : 0xffffff,
          0.45,
          0.2,
          i * 0.12,
        );
      }
    else if (kind)
      spots(8, (q) => {
        pillar(q, hue, 0.22, 8, 0.6);
        burst(new T.Vector3(q.x, 0.5, q.z), hue, 6, 2, 0.34, 1, 0, 2);
      });
  }
  // Độ rung còn lại của màn hình, game.js đọc mỗi khung hình
  let shaken = 0;
  let time = 0;
  function update(ms, camera) {
    const dt = Math.min(0.1, ms * 0.001);
    tick((time += dt));
    shaken = Math.max(0, shaken - dt * 2.4);
    cloud.material.uniforms.scale.value = view.h * 1.35;
    for (let i = 0; i < MAX; i++) {
      const g = grains[i];
      if (g.life <= 0) continue;
      g.age += dt;
      const k = g.age / g.life;
      if (k >= 1) {
        g.life = 0;
        size[i] = tone[i * 4 + 3] = 0;
        continue;
      }
      const slow = Math.exp(-g.drag * dt);
      g.vx *= slow;
      g.vz *= slow;
      g.vy = g.vy * slow - g.fall * dt;
      g.x += g.vx * dt;
      g.y = Math.max(0.05, g.y + g.vy * dt);
      g.z += g.vz * dt;
      pos.set([g.x, g.y, g.z], i * 3);
      const glint = g.form === 1 ? 0.7 + 0.3 * Math.sin(g.age * 26 + i) : 1;
      // Các dáng nguyên tố tự tàn theo tuổi, không mờ đều
      tone.set([g.r, g.g, g.b, g.form > 2 ? 1 : (1 - k * k) * glint], i * 4);
      mark.set([k, g.seed], i * 2);
      way.set([g.vx, g.vy, g.vz, g.form], i * 4);
      size[i] =
        g.big *
        SPAN[g.form] *
        // Khói nở ra, còn lại co dần
        (g.form === FORM.mist ? 0.6 + 0.8 * k : 1 - k * 0.5);
    }
    for (const name of ["position", "tone", "size", "way", "mark"])
      geo.attributes[name].needsUpdate = true;
    for (let i = live.length - 1; i >= 0; i--) {
      const e = live[i];
      e.age += dt;
      if (e.age < 0) continue;
      if (e.o) e.o.visible = true;
      const k = Math.min(1, e.age / e.life);
      ({ nature, gentle } = e);
      e.step(k, dt);
      if (k < 1) continue;
      live.splice(i, 1);
      if (e.o) {
        scene.remove(e.o);
        e.o.userData.store.push(e.o);
      }
      e.end?.();
    }
    nature = null;
    gentle = false;
    for (const n of labels) {
      if (!n.life) continue;
      n.age += dt;
      const k = n.age / n.life;
      if (k >= 1) {
        n.life = 0;
        n.el.style.opacity = 0;
        continue;
      }
      point
        .set(n.x, n.y + 0.5 + k * (n.life > 2 ? 0.5 : 1.1), n.z)
        .project(camera);
      // Góc nhìn 3D: chỗ ở sau lưng máy quay thì không hiện số
      if (point.z > 1) {
        n.el.style.opacity = 0;
        continue;
      }
      n.el.style.transform = `translate(-50%,-50%) translate(${((point.x + 1) / 2) * view.w}px,${((1 - point.y) / 2) * view.h + n.drop}px) scale(${k < 0.12 ? 1.5 - k * 4 : 1})`;
      n.el.style.opacity = k > 0.65 ? (1 - k) / 0.35 : 1;
    }
  }

  return {
    get shaken() {
      return shaken;
    },
    update,
    later,
    burst,
    flash,
    ring,
    rune,
    pillar,
    rays,
    cut,
    arrow,
    orb,
    number,
    lift,
    dart,
    javelin,
    cast(role, n, scene) {
      const { tier = 3 } = scene;
      rich = deep.has(role);
      might = [0.66, 0.84, 1, 1.16, 1.34][tier - 1];
      lead = { worth: 0.12, hue: scene.hue ?? 0xffffff };
      nature = natures[role][n];
      gentle = !!scene.blessing;
      skills[role][n](scene);
      if (!scene.plain) finale(scene, tier, lead, role);
      might = 1;
      lead = null;
      rich = false;
      nature = null;
      gentle = false;
    },
    bolt,
    chain,
    mend,
    warp,
    dress: createBuffs({ grain, glowMap, runeMap, flash }),
    frost,
    seep,
    stars,
  };
}
