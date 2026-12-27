// Âm thanh tổng hợp ngay trong trình duyệt bằng Web Audio, không dùng tệp ghi âm.
// Nhạc nền là chuỗi nốt ngũ cung gảy như đàn tranh, đổi giọng theo vùng đất.
const moods = {
  town: { root: 293.66, scale: [0, 2, 4, 7, 9], beat: 0.36, bass: 0.5 },
  wild: { root: 246.94, scale: [0, 3, 5, 7, 10], beat: 0.31, bass: 0.7 },
  dark: { root: 185, scale: [0, 2, 3, 7, 8], beat: 0.44, bass: 1 },
};
export function createSound({ music = 0.5, sfx = 0.7 } = {}) {
  let ctx = null,
    out,
    songBus,
    fxBus,
    room,
    hiss,
    mood = "wild",
    next = 0,
    step = 0,
    place = 5;
  const level = { music, sfx };
  const curve = (v) => v * v;
  // Trình duyệt chỉ cho phát tiếng sau khi người chơi chạm hoặc bấm phím
  function wake() {
    if (ctx) {
      if (ctx.state === "suspended" && !document.hidden) ctx.resume();
      return;
    }
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    ctx = new Audio();
    out = ctx.createDynamicsCompressor();
    out.connect(ctx.destination);
    songBus = ctx.createGain();
    fxBus = ctx.createGain();
    songBus.gain.value = curve(level.music) * 0.8;
    fxBus.gain.value = curve(level.sfx);
    songBus.connect(out);
    fxBus.connect(out);
    // Tiếng vang ngắn cho đỡ khô
    const rate = ctx.sampleRate,
      tail = ctx.createBuffer(2, rate * 1.8, rate);
    for (let c = 0; c < 2; c++) {
      const d = tail.getChannelData(c);
      for (let i = 0; i < d.length; i++)
        d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    }
    room = ctx.createConvolver();
    room.buffer = tail;
    const wet = ctx.createGain();
    wet.gain.value = 0.35;
    room.connect(wet);
    wet.connect(songBus);
    hiss = ctx.createBuffer(1, rate, rate);
    const d = hiss.getChannelData(0);
    for (let i = 0; i < rate; i++) d[i] = Math.random() * 2 - 1;
    next = ctx.currentTime + 0.2;
    setInterval(compose, 150);
  }
  for (const type of ["pointerdown", "keydown", "touchend"])
    addEventListener(type, wake, { passive: true, capture: true });
  document.addEventListener("visibilitychange", () => {
    if (ctx) document.hidden ? ctx.suspend() : ctx.resume();
  });
  function tone(
    freq,
    long,
    {
      type = "sine",
      vol = 0.3,
      to = freq,
      wait = 0,
      rise = 0.005,
      bus = fxBus,
    } = {},
  ) {
    const t = ctx.currentTime + wait,
      o = ctx.createOscillator(),
      g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + long);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + rise);
    g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    o.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + long + 0.05);
    return g;
  }
  function noise(
    long,
    {
      from = 2000,
      to = from,
      q = 1,
      vol = 0.3,
      wait = 0,
      kind = "bandpass",
      rise = 0.005,
    } = {},
  ) {
    const t = ctx.currentTime + wait,
      s = ctx.createBufferSource(),
      f = ctx.createBiquadFilter(),
      g = ctx.createGain();
    s.buffer = hiss;
    s.loop = true;
    f.type = kind;
    f.Q.value = q;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + long);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + rise);
    g.gain.exponentialRampToValueAtTime(0.0001, t + long);
    s.connect(f);
    f.connect(g);
    g.connect(fxBus);
    s.start(t, Math.random() * 0.5);
    s.stop(t + long + 0.05);
  }
  // ---------- Nhạc nền ----------
  function pluck(freq, at, vol) {
    for (const [mul, v, long, type] of [
      [1, vol, 1.5, "triangle"],
      [2.003, vol * 0.35, 0.7, "sine"],
      [3.01, vol * 0.16, 0.35, "sine"],
    ])
      tone(freq * mul, long, {
        type,
        vol: v,
        wait: at,
        // Nhấn nhẹ dây lúc vừa gảy
        to: freq * mul * 0.997,
        bus: songBus,
      }).connect(room);
  }
  function compose() {
    if (ctx.state !== "running" || !level.music) {
      next = ctx.currentTime + 0.1;
      return;
    }
    const m = moods[mood],
      pitch = (n) =>
        m.root * 2 ** (Math.floor(n / 5) + m.scale[((n % 5) + 5) % 5] / 12 - 1);
    while (next < ctx.currentTime + 0.6) {
      const at = Math.max(0, next - ctx.currentTime),
        beat = step % 16;
      if (beat % 8 === 0) {
        const low = pitch(beat ? -2 : -5);
        tone(low, m.beat * 9, {
          vol: 0.1 * m.bass,
          rise: 0.5,
          wait: at,
          bus: songBus,
        });
        tone(low * 1.5, m.beat * 9, {
          vol: 0.045,
          rise: 0.9,
          wait: at,
          bus: songBus,
        });
      }
      // Câu nhạc có chỗ nghỉ, giai điệu đi từng bước quanh quãng giữa
      if (beat % 4 === 0 || (beat < 13 && Math.random() < 0.48)) {
        place += Math.round((Math.random() - 0.5) * 4 + (6 - place) * 0.18);
        place = Math.max(1, Math.min(12, place));
        pluck(pitch(place), at, 0.13);
        if (Math.random() < 0.12)
          pluck(pitch(place + 1), at + m.beat / 2, 0.07);
      }
      next += m.beat;
      step++;
    }
  }
  // ---------- Tiếng động ----------
  const bell = (f, vol = 0.2, wait = 0, long = 1.4) =>
    [1, 2.4, 3.9].forEach((k, i) =>
      tone(f * k, long / (i + 1), { vol: vol / (i + 1), wait }),
    );
  const boom = (wait = 0, vol = 0.6) => {
    tone(120, 0.6, { to: 34, vol, wait });
    noise(0.55, { from: 900, to: 90, vol: vol * 0.7, wait, kind: "lowpass" });
  };
  const zap = (wait = 0) => {
    noise(0.16, { from: 5200, to: 900, q: 0.6, vol: 0.45, wait });
    tone(1900, 0.14, { to: 120, type: "sawtooth", vol: 0.12, wait });
  };
  const chime = (notes, gap, vol = 0.16, wait = 0) =>
    notes.forEach((f, i) =>
      tone(f, 0.5, { type: "triangle", vol, wait: wait + i * gap }),
    );
  const swing = (wait = 0, vol = 0.3) =>
    noise(0.2, { from: 700, to: 2600, q: 1.4, vol, wait, rise: 0.05 });
  // Dây cung bật, tên cắm phập, ưng rít, sói tru
  const twang = (wait = 0, pitch = 1) => {
    const w = Math.max(0, wait);
    tone(420 * pitch, 0.16, { to: 150, type: "triangle", vol: 0.22, wait: w });
    noise(0.14, { from: 3800, to: 1200, q: 1.5, vol: 0.24, wait: w });
  };
  const thud = (wait = 0) => {
    tone(210, 0.1, { to: 70, vol: 0.3, wait });
    noise(0.07, { from: 1500, to: 400, vol: 0.26, wait });
  };
  const screech = (wait = 0, pitch = 1) => {
    tone(2500 * pitch, 0.5, {
      to: 1500 * pitch,
      type: "sawtooth",
      vol: 0.05,
      rise: 0.05,
      wait,
    });
    noise(0.45, { from: 3600, to: 2100, q: 7, vol: 0.24, rise: 0.06, wait });
  };
  const howl = (wait = 0) => {
    tone(260, 0.5, { to: 520, vol: 0.16, rise: 0.2, wait });
    tone(520, 1, { to: 330, vol: 0.16, rise: 0.05, wait: wait + 0.45 });
  };
  // Thép chạm thép, và tiếng tù và
  const steel = (wait = 0, pitch = 1) =>
    [1870, 2790, 4310].forEach((f, i) =>
      tone(f * pitch, 0.22 / (i + 1) + 0.06, {
        type: "triangle",
        vol: 0.1 / (i + 1),
        wait,
      }),
    );
  const horn = (f, long, wait = 0) =>
    [1, 1.5, 2].forEach((k, i) =>
      tone(f * k, long, {
        type: "sawtooth",
        vol: 0.08 / (i + 1),
        rise: long * 0.2,
        wait,
      }),
    );
  // Tiếng lưỡi rìu bập vào giáp, và tiếng gầm trầm
  const crack = (wait = 0, pitch = 1) => {
    noise(0.12, { from: 3600 * pitch, to: 700, q: 0.8, vol: 0.4, wait });
    tone(240 * pitch, 0.16, { to: 90, type: "square", vol: 0.1, wait });
  };
  const growl = (wait = 0, long = 0.8, vol = 0.24) => {
    tone(130, long, { to: 70, type: "sawtooth", vol, rise: long * 0.25, wait });
    noise(long, { from: 420, to: 180, q: 2, vol, rise: long * 0.2, wait });
  };
  // Thứ tự khớp với skills.js: [nghề][kỹ năng](giây tới lúc trúng, tổng thời gian)
  const casts = [
    [
      // Hiệp Sỹ: 18 chiêu
      (t) => (
        swing(t - 0.1, 0.5),
        noise(0.4, { from: 1200, to: 5200, q: 1.4, vol: 0.35, wait: t })
      ),
      () => (bell(330, 0.24, 0, 1.8), chime([660, 880], 0.12, 0.1, 0.15)),
      (t, all, hits) => {
        for (const k of hits) (swing(k - 0.08, 0.45), steel(k));
      },
      () => (
        horn(196, 0.7),
        horn(294, 0.9, 0.25),
        chime([784, 988], 0.12, 0.1, 0.5)
      ),
      (t) => (swing(t - 0.15, 0.6), steel(t - 0.02), steel(t + 0.05, 1.2)),
      (t) => (
        noise(0.3, { from: 900, to: 6000, q: 2, vol: 0.5, wait: t - 0.12 }),
        steel(t, 1.4)
      ),
      () => (
        bell(220, 0.3, 0, 2),
        tone(110, 0.9, { to: 165, vol: 0.2, rise: 0.4 })
      ),
      () => (steel(0, 0.7), bell(262, 0.3, 0.08, 2)),
      (t) => (chime([392, 494, 587, 784], 0.12, 0.12), bell(523, 0.24, t, 1.8)),
      (t) => (
        swing(t - 0.16, 0.5),
        swing(t - 0.04, 0.5),
        steel(t),
        bell(392, 0.3, t, 1.6)
      ),
      (t) => (
        noise(t, { from: 3000, to: 500, vol: 0.24, rise: t * 0.7 }),
        steel(t, 0.6),
        boom(t, 1)
      ),
      () => (bell(196, 0.34, 0, 2.4), steel(0.1, 0.8)),
      () => (chime([523, 659, 784, 1047], 0.1, 0.13), bell(523, 0.2, 0.4, 2)),
      (t, all, hits) => (
        hits.forEach(
          (k, i) => (swing(k - 0.05, 0.4), steel(k, 1 + (i % 3) * 0.25)),
        ),
        bell(440, 0.24, all, 1.4)
      ),
      (t) => (
        tone(700, 1.2, { to: 90, type: "sawtooth", vol: 0.13, wait: t }),
        noise(1, { from: 2600, to: 300, q: 3, vol: 0.32, wait: t }),
        boom(t, 0.8)
      ),
      (t) => (
        noise(t + 0.3, { from: 300, to: 4200, vol: 0.42, rise: t }),
        steel(t, 0.8),
        chime([988, 1319], 0.08, 0.1, t)
      ),
      (t) => (
        chime([392, 523, 659], 0.14, 0.1),
        steel(t, 0.5),
        boom(t, 1.1),
        bell(262, 0.36, t, 2.4)
      ),
      () => (
        bell(262, 0.3, 0, 2.6),
        bell(392, 0.24, 0.25, 2.4),
        chime([784, 1047, 1319], 0.12, 0.1, 0.5)
      ),
    ],
    [
      // Cung Thủ: 17 chiêu
      () => (screech(0.1), chime([587, 784], 0.1, 0.1, 0.3)),
      (t, all, hits) => {
        for (const k of hits)
          (noise(0.26, { from: 5200, to: 900, q: 2, vol: 0.4, wait: k - 0.12 }),
            thud(k));
      },
      (t, all, hits) => (
        tone(880, t * 0.8, { to: 1320, vol: 0.06, rise: t * 0.6 }),
        hits.forEach((k) => (twang(k - 0.12, 1.2), thud(k)))
      ),
      () => (screech(0.05), screech(0.45, 1.15)),
      (t) => (
        twang(t * 0.3),
        twang(t * 0.4, 1.2),
        noise(0.6, { from: 4200, to: 500, vol: 0.4, wait: t - 0.2 }),
        boom(t + 0.05, 0.6)
      ),
      (t, all, hits) => {
        for (const [i, k] of hits.entries())
          (twang(k - 0.14, 1 + (i % 3) * 0.12), thud(k));
      },
      (t, all, hits) => {
        for (const [i, k] of hits.entries())
          (twang(k - 0.14), i % 2 ? zap(k) : boom(k, 0.3));
      },
      () => (
        screech(0.05, 1.2),
        bell(523, 0.26, 0.2, 2),
        chime([784, 1047, 1319], 0.1, 0.1, 0.3)
      ),
      (t) => (twang(t - 0.2, 0.8), boom(t, 1)),
      (t) => (
        twang(t - 0.1, 0.8),
        noise(0.6, { from: 6000, to: 700, q: 2.5, vol: 0.5, wait: t - 0.06 })
      ),
      () => howl(0.1),
      (t) => (
        noise(t, { from: 300, to: 2400, vol: 0.3, rise: t * 0.8 }),
        screech(t * 0.5, 0.9),
        boom(t, 1.1)
      ),
      () => (
        chime([392, 494, 587, 784, 988], 0.12, 0.12),
        noise(1, { from: 700, to: 2600, vol: 0.16, rise: 0.6 })
      ),
      (t) => (
        swing(0, 0.5),
        twang(t - 0.2),
        twang(t - 0.12, 1.2),
        boom(t, 0.8)
      ),
      (t) => (
        tone(120, t, { to: 700, type: "sawtooth", vol: 0.07, rise: t * 0.8 }),
        twang(t - 0.12),
        zap(t),
        zap(t + 0.12),
        boom(t, 0.9)
      ),
      (t) => (
        twang(t - 0.2),
        boom(t, 0.7),
        chime([659, 784, 988, 1319], 0.12, 0.06, t)
      ),
      (t) => (
        chime([330, 262, 196], 0.1, 0.14),
        tone(660, t, { to: 220, vol: 0.12 }),
        boom(t, 1)
      ),
    ],
    [
      // Pháp Sư: 19 chiêu
      (t) => (
        tone(520, 0.5, { to: 160, vol: 0.16 }),
        tone(260, 0.7, { to: 780, vol: 0.14, rise: 0.3, wait: t })
      ),
      (t, all, hits) => (
        noise(t, { from: 700, to: 2600, vol: 0.26, rise: t * 0.5 }),
        hits.forEach((k) => boom(k, 0.35))
      ),
      () => chime([440, 554, 659, 831, 988], 0.08, 0.12),
      (t) => (
        noise(t, { from: 300, to: 2000, vol: 0.34, rise: t * 0.7 }),
        boom(t, 1)
      ),
      (t) => (
        noise(1.3, {
          from: 500,
          to: 1900,
          q: 1.6,
          vol: 0.5,
          rise: 0.4,
          wait: t - 0.35,
        }),
        noise(0.7, { from: 2800, to: 500, vol: 0.4, wait: t })
      ),
      (t) => (
        boom(0.05, 0.3),
        zap(0.25),
        bell(1319, 0.16, 0.42, 1.2),
        chime([523, 784, 1047], 0.1, 0.1, t)
      ),
      (t) => (
        tone(1400, t, { to: 300, vol: 0.09, rise: t * 0.8 }),
        tone(190, 0.6, { to: 420, type: "sawtooth", vol: 0.16, wait: t }),
        noise(0.6, { from: 3400, to: 900, q: 4, vol: 0.4, wait: t })
      ),
      () => (
        tone(170, 1, { to: 340, vol: 0.2, rise: 0.5 }),
        bell(440, 0.26, 0.2, 2)
      ),
      (t) => (growl(0, t, 0.22), boom(t, 1.2), boom(t + 0.14, 0.7), crack(t)),
      () => (
        chime([659, 784, 988, 1175, 1319], 0.09, 0.1),
        tone(330, 1, { to: 494, vol: 0.12, rise: 0.4 })
      ),
      () => (
        steel(0.1, 0.8),
        steel(0.3, 1.2),
        chime([784, 1047], 0.1, 0.1, 0.4)
      ),
      () => (
        growl(0.05, 1, 0.34),
        noise(1, { from: 300, to: 1500, vol: 0.32, rise: 0.4 })
      ),
      (t) => (
        noise(1.1, {
          from: 260,
          to: 2400,
          vol: 0.55,
          rise: 0.4,
          wait: t - 0.25,
        }),
        boom(t, 0.8),
        boom(t + 0.2, 0.6)
      ),
      (t) => (
        tone(700, 1.4, { to: 60, type: "triangle", vol: 0.2 }),
        tone(74, 1.2, { to: 148, vol: 0.28, rise: 0.8 }),
        noise(0.8, { from: 2400, to: 200, q: 5, vol: 0.3, wait: t })
      ),
      (t, all, hits) => {
        for (const k of hits)
          (noise(0.4, { from: 3000, to: 300, vol: 0.32, wait: k - 0.34 }),
            boom(k, 0.8));
      },
      (t) => (
        chime([523, 659, 784, 1047, 1319], 0.08, 0.12),
        boom(t, 1.2),
        bell(262, 0.36, t, 2.8),
        noise(1, { from: 5200, to: 800, vol: 0.3, wait: t })
      ),
      (t) => (
        tone(900, 1, { to: 110, type: "sawtooth", vol: 0.09 }),
        growl(t, 0.8, 0.24),
        tone(60, 0.8, { vol: 0.3, wait: t })
      ),
      (t) => (
        noise(t, { from: 200, to: 3200, vol: 0.44, rise: t * 0.85 }),
        boom(t, 1.4),
        boom(t + 0.1, 0.9),
        growl(t, 0.7, 0.24)
      ),
      () => (
        bell(196, 0.28, 0, 2.6),
        bell(294, 0.24, 0.25, 2.4),
        bell(392, 0.24, 0.5, 2.4),
        noise(1.2, { from: 300, to: 1800, vol: 0.2, rise: 0.8 })
      ),
    ],
    [
      // Thánh Nữ: 19 chiêu
      (t) => chime([659, 784, 988], 0.09, 0.13, t * 0.4),
      (t, all, hits) => (
        tone(500, t, { to: 1300, vol: 0.12, rise: t * 0.7 }),
        hits.forEach((k) => bell(1047, 0.18, k, 0.6))
      ),
      (t, all, hits) =>
        hits.forEach((k, i) =>
          tone(900 + i * 160, 0.3, { to: 1900, vol: 0.14, wait: k - 0.12 }),
        ),
      (t) => (
        tone(330, 1.2, { to: 311, vol: 0.18, rise: 0.4 }),
        tone(392, 1.2, { to: 370, vol: 0.14, rise: 0.4 }),
        bell(294, 0.24, t, 1.8)
      ),
      (t, all, hits) => hits.forEach((k) => (zap(k), boom(k, 0.55))),
      (t) => (steel(t, 1.3), chime([880, 1109, 1319], 0.07, 0.12, t)),
      (t) => (
        chime([523, 659, 784, 1047, 1319], 0.1, 0.14),
        bell(523, 0.24, t, 2.2)
      ),
      (t, all, hits) => (
        tone(140, t, { to: 420, vol: 0.2, rise: t * 0.8 }),
        hits.forEach((k) => boom(k, 0.6))
      ),
      (t) => (
        tone(262, 1.6, { to: 523, vol: 0.16, rise: 0.8 }),
        tone(330, 1.6, { to: 659, vol: 0.12, rise: 0.8 }),
        chime([784, 988, 1175, 1568], 0.12, 0.14, t)
      ),
      (t) => (
        growl(0, t, 0.2),
        tone(1200, 1, { to: 90, vol: 0.14, wait: t }),
        bell(147, 0.4, t, 2.6)
      ),
      (t) => (
        boom(t, 0.35),
        boom(t + 0.22, 0.3),
        chime([440, 554, 659, 880], 0.09, 0.12, t)
      ),
      (t) => (
        noise(0.5, { from: 6000, to: 1800, q: 3, vol: 0.4, wait: t }),
        steel(t, 1.8),
        steel(t + 0.09, 1.4),
        boom(t, 0.8)
      ),
      () => (
        chime([392, 494, 587, 784, 988, 1175], 0.13, 0.12),
        noise(1.4, { from: 900, to: 2200, vol: 0.14, rise: 0.7 })
      ),
      (t) => (zap(t), zap(t + 0.08), zap(t + 0.17), boom(t, 0.4)),
      () => (
        tone(440, 1.3, { to: 880, vol: 0.12, rise: 0.6 }),
        chime([880, 1109, 1319, 1760], 0.11, 0.12, 0.3)
      ),
      (t) => (
        noise(t, { from: 200, to: 2400, vol: 0.4, rise: t * 0.85 }),
        boom(t, 1.3),
        tone(620, 1, { to: 90, type: "sawtooth", vol: 0.1, wait: t })
      ),
      (t, all, hits) => (
        tone(1600, t, { to: 2600, vol: 0.07, rise: t * 0.7 }),
        hits.forEach((k) => (steel(k, 1.9), crack(k), boom(k, 0.7)))
      ),
      (t) => (
        zap(t),
        boom(t, 0.8),
        horn(330, 0.8, t),
        chime([659, 988, 1319], 0.1, 0.12, t + 0.2)
      ),
      () => (
        bell(523, 0.24, 0, 2.4),
        bell(659, 0.2, 0.2, 2.2),
        bell(784, 0.2, 0.4, 2.2),
        bell(1047, 0.16, 0.6, 2)
      ),
    ],
    [
      // Chiến Binh: 17 chiêu
      (t, all, hits) => {
        for (const k of hits) (swing(k - 0.08, 0.5), crack(k));
        growl(0, 0.4);
      },
      (t) => (swing(t - 0.15, 0.6), crack(t), boom(t, 0.6)),
      (t, all, hits) =>
        hits.forEach((k, i) => (swing(k - 0.1, 0.5), crack(k, 1 + i * 0.2))),
      (t) => (
        noise(0.35, { from: 500, to: 5200, q: 1.4, vol: 0.5, wait: t - 0.2 }),
        tone(420, 0.4, { to: 1300, type: "triangle", vol: 0.16, wait: t - 0.1 })
      ),
      (t) => (growl(0, 0.5), growl(t, 1.4, 0.34), boom(t, 0.7)),
      (t) => (
        noise(t, { from: 200, to: 1800, vol: 0.32, rise: t * 0.7 }),
        boom(t, 1),
        noise(1, { from: 1400, to: 220, vol: 0.35, wait: t })
      ),
      () => chime([523, 659, 784], 0.12, 0.13),
      (t) => (
        swing(t - 0.2, 0.5),
        crack(t - 0.05),
        swing(t, 0.5),
        crack(t + 0.08)
      ),
      () => {
        for (let k = 0; k < 5; k++) swing(k * 0.09, 0.24);
        chime([784, 1047, 1319], 0.07, 0.1, 0.2);
      },
      (t, all, hits) => {
        for (const k of hits) (crack(k, 0.7), boom(k, 0.4));
      },
      (t) => (
        noise(t, { from: 300, to: 2600, vol: 0.28, rise: t * 0.7 }),
        crack(t),
        boom(t, 1.1)
      ),
      (t) => (growl(0, 0.9, 0.3), chime([330, 415, 494], 0.1, 0.12, t)),
      (t, all) => {
        for (let k = 0; k < all; k += 0.2) swing(k, 0.4);
        noise(all, { from: 260, to: 1300, vol: 0.3, rise: all * 0.6 });
      },
      (t) => (
        tone(900, t, { to: 160, type: "triangle", vol: 0.14, rise: t * 0.6 }),
        crack(t, 0.6),
        boom(t, 1.2),
        boom(t + 0.16, 0.6)
      ),
      (t) => (
        noise(t + 0.1, { from: 260, to: 3200, vol: 0.42, rise: t * 0.7 }),
        boom(t, 1),
        growl(t, 0.4)
      ),
      (t, all, hits) => {
        growl(0, t, 0.26);
        for (const k of hits) (swing(k - 0.05, 0.45), crack(k, 0.8));
        boom(all, 1.2);
      },
      (t) => (
        growl(0, 1.3, 0.36),
        [0, 0.28, 0.56].forEach((k) =>
          tone(62, 0.24, { to: 40, vol: 0.5, wait: k }),
        )
      ),
    ],
    [
      // Kỵ Sỹ: 17 chiêu, cùng thứ tự với skills.js
      (t) => (
        swing(t - 0.2, 0.5),
        noise(0.6, { from: 400, to: 3000, q: 1.2, vol: 0.45, wait: t - 0.08 })
      ),
      (t) => (
        swing(t - 0.12, 0.6),
        tone(1500, 0.3, { to: 500, type: "triangle", vol: 0.2, wait: t })
      ),
      (t) => (
        noise(t, { from: 400, to: 2600, vol: 0.25, rise: t * 0.6 }),
        swing(t - 0.1, 0.5),
        boom(t, 0.9)
      ),
      (t) => (
        swing(t - 0.15, 0.4),
        chime([2093, 2637, 3136, 3951], 0.045, 0.1, t),
        noise(0.5, { from: 6000, to: 2000, vol: 0.25, wait: t }),
        boom(t, 0.5)
      ),
      (t, all) => {
        for (let k = 0; k < all; k += 0.22) swing(k, 0.36);
        noise(all, { from: 300, to: 1600, vol: 0.25, rise: all * 0.6 });
      },
      (t) => (
        tone(160, t, { to: 420, type: "sawtooth", vol: 0.1, rise: t * 0.7 }),
        swing(t - 0.12, 0.7),
        noise(0.5, { from: 300, to: 1800, vol: 0.45, wait: t - 0.05 }),
        boom(t, 1)
      ),
      (t) => (
        boom(t, 0.6),
        noise(1.4, { from: 700, to: 250, q: 3, vol: 0.3, wait: t, rise: 0.3 }),
        tone(210, 1, { to: 90, type: "sawtooth", vol: 0.08, wait: t })
      ),
      () => (
        noise(0.9, { from: 3000, to: 200, vol: 0.3, rise: 0.2 }),
        tone(420, 0.9, { to: 110, vol: 0.14 })
      ),
      (t, all, hits) => {
        noise(all, { from: 400, to: 2400, vol: 0.22, rise: all * 0.7 });
        for (const k of hits) swing(k, 0.4);
        boom(all, 0.9);
      },
      () => chime([659, 988, 1319, 1976], 0.08, 0.13),
      (t, all, hits) => {
        tone(120, t, { to: 640, type: "sawtooth", vol: 0.12, rise: t * 0.8 });
        noise(t, { from: 200, to: 3000, vol: 0.25, rise: t * 0.85 });
        for (const k of hits) swing(k, 0.45);
        boom(all, 1);
      },
      () => (bell(262, 0.3, 0, 2), chime([523, 784, 1047], 0.1, 0.1, 0.1)),
      (t, all, hits) => {
        noise(0.4, { from: 2400, to: 300, vol: 0.3 });
        for (const k of hits) swing(k, 0.45);
      },
      (t) => {
        for (let k = 0; k < t; k += 0.14) swing(k, 0.3 + k * 0.3);
        noise(t, { from: 300, to: 4200, vol: 0.3, rise: t * 0.8 });
        boom(t, 1);
        bell(131, 0.35, t, 1.8);
      },
      (t, all, hits) => {
        for (const k of hits) (swing(k, 0.4), boom(k, 0.4));
      },
      () => (
        tone(90, 1, { to: 260, type: "sawtooth", vol: 0.2, rise: 0.4 }),
        noise(0.9, { from: 200, to: 1400, vol: 0.4 }),
        boom(0.3, 0.7)
      ),
      (t, all, hits) => {
        for (const k of hits) swing(k, 0.42);
        tone(330, 0.6, { to: 660, vol: 0.12, wait: all });
      },
    ],
    [
      // Phi Lao: 19 chiêu
      (t, all, hits) => (
        noise(t, { from: 500, to: 1800, q: 4, vol: 0.34, rise: t * 0.5 }),
        hits.forEach((k) => (steel(k, 0.9), thud(k)))
      ),
      (t, all, hits) => hits.forEach((k) => (swing(k - 0.2), thud(k))),
      (t, all, hits) => (
        swing(t - 0.25, 0.45),
        hits.forEach((k) => (boom(k, 0.5), steel(k, 1.1)))
      ),
      () => noise(1.1, { from: 500, to: 2600, q: 1.6, vol: 0.3, rise: 0.5 }),
      (t, all, hits) => (
        noise(t + 0.1, { from: 900, to: 3600, q: 6, vol: 0.36, rise: t * 0.8 }),
        hits.forEach((k) => crack(k, 1.3))
      ),
      (t) => (
        swing(t - 0.2),
        tone(900, 0.8, { to: 200, vol: 0.13, wait: t }),
        noise(0.8, { from: 1800, to: 300, q: 5, vol: 0.26, wait: t })
      ),
      (t, all, hits) => (
        noise(t, { from: 300, to: 1800, vol: 0.3, rise: t * 0.6 }),
        hits.forEach((k) => boom(k, 0.8))
      ),
      (t, all, hits) =>
        hits.forEach(
          (k, i) => (swing(k - 0.16, 0.26), thud(k + (i % 2) * 0.01)),
        ),
      (t) => (horn(294, 0.5, 0), horn(392, 0.5, 0.28), horn(494, 0.9, 0.56)),
      (t, all, hits) => (
        swing(t - 0.2),
        hits.forEach((k) => (zap(k), boom(k, 0.6)))
      ),
      (t) => (
        noise(1.2, {
          from: 400,
          to: 2800,
          q: 1.5,
          vol: 0.55,
          rise: 0.4,
          wait: t - 0.3,
        }),
        crack(t)
      ),
      () => (
        tone(294, 1.2, { to: 440, vol: 0.14, rise: 0.6 }),
        bell(587, 0.2, 0.3, 1.8)
      ),
      (t) => (
        swing(0.05, 0.4),
        swing(t - 0.2, 0.5),
        boom(t, 1),
        crack(t + 0.06)
      ),
      (t) => (
        steel(t, 1.8),
        noise(0.8, { from: 6000, to: 2400, q: 3, vol: 0.26 })
      ),
      (t, all, hits) =>
        hits.forEach((k, i) => (swing(k - 0.14), crack(k, 1 + i * 0.06))),
      () => (
        noise(0.9, { from: 700, to: 3400, q: 2, vol: 0.32, rise: 0.3 }),
        chime([784, 988, 1319], 0.06, 0.1, 0.2)
      ),
      (t, all, hits) => (
        tone(1500, t, { to: 300, vol: 0.12 }),
        hits.forEach((k) => (thud(k), boom(k, 0.6)))
      ),
      () => (growl(0.05, 1.1, 0.4), boom(0.4, 0.5)),
      (t, all, hits) => (
        tone(240, t, { to: 960, vol: 0.12, rise: t * 0.8 }),
        swing(t - 0.2, 0.5),
        hits.forEach((k) => (crack(k, 1.2), boom(k, 1)))
      ),
    ],
    [
      // Kỹ Sư Cơ Khí: 18 chiêu
      (t) => (steel(0.05, 0.8), steel(t, 0.6)),
      (t, all, hits) => (
        swing(0.05),
        tone(1400, t, { to: 500, vol: 0.06 }),
        hits.forEach((k) => boom(k, 0.9))
      ),
      (t) => (
        tone(220, 0.9, { to: 110, vol: 0.2, wait: t * 0.5 }),
        noise(0.8, { from: 1600, to: 300, q: 3, vol: 0.24 })
      ),
      (t, all, hits) =>
        hits.forEach((k) => (swing(k - 0.12), crack(k), thud(k))),
      () => (
        tone(90, 1.1, { to: 260, type: "sawtooth", vol: 0.14, rise: 0.6 }),
        steel(0.5, 0.9)
      ),
      (t) => {
        for (let i = 0; i < 6; i++) steel(i * 0.09, 0.7 + i * 0.08);
        tone(110, 0.9, { to: 330, type: "square", vol: 0.05, rise: 0.5 });
      },
      (t, all, hits) => hits.forEach((k) => (zap(k), zap(k + 0.06))),
      () =>
        [0, 0.14, 0.28].forEach((k, i) => (steel(k, 0.5 + i * 0.1), thud(k))),
      (t, all, hits) =>
        hits.forEach((k, i) => (swing(k - 0.1, 0.24), crack(k, 1 + i * 0.05))),
      (t) => (zap(t), steel(t, 1), tone(120, 1, { vol: 0.14, wait: t })),
      (t) => (
        tone(200, t, { to: 1400, type: "sawtooth", vol: 0.08, rise: t * 0.8 }),
        zap(t),
        zap(t + 0.09),
        zap(t + 0.18)
      ),
      (t) => (
        growl(0, 0.9, 0.4),
        noise(0.9, { from: 2600, to: 200, vol: 0.4, rise: 0.4 }),
        boom(t, 0.8)
      ),
      () => (
        tone(330, 1.2, { to: 495, vol: 0.12, rise: 0.4 }),
        tone(333, 1.2, { to: 501, vol: 0.12, rise: 0.4 }),
        zap(0.4)
      ),
      (t) => (
        thud(0.1),
        thud(0.35),
        boom(t, 0.9),
        horn(98, 0.9, t),
        steel(t + 0.1, 0.5)
      ),
      (t, all, hits) => (
        [0, 0.1, 0.2].forEach((k) => tone(1800, 0.05, { vol: 0.1, wait: k })),
        hits.forEach((k) => boom(k, 0.8))
      ),
      () => (
        tone(200, 0.9, { to: 1800, type: "sawtooth", vol: 0.08, rise: 0.6 }),
        noise(0.8, { from: 600, to: 5200, q: 2, vol: 0.3, rise: 0.5 })
      ),
      (t, all, hits) => (
        noise(all + 0.2, { from: 500, to: 1400, q: 5, vol: 0.3, rise: 0.2 }),
        hits.forEach((k) => (swing(k - 0.08), crack(k, 1.3)))
      ),
      () => (
        tone(80, 1.3, { to: 320, type: "sawtooth", vol: 0.16, rise: 0.8 }),
        chime([392, 587, 784, 1175], 0.1, 0.13, 0.4)
      ),
    ],
  ];
  const sounds = {
    swing: () => swing(0.12),
    arrow: (wait) => {
      tone(190, 0.12, { to: 90, type: "triangle", vol: 0.25, wait });
      noise(0.16, { from: 4200, to: 1500, q: 2, vol: 0.2, wait: wait + 0.02 });
    },
    orb: () => tone(420, 0.32, { to: 980, vol: 0.13, wait: 0.2 }),
    hit: () => {
      noise(0.1, { from: 1500, to: 300, vol: 0.34, kind: "lowpass" });
      tone(170, 0.12, { to: 70, vol: 0.32 });
    },
    crit: () => {
      noise(0.16, { from: 3000, to: 300, vol: 0.45, kind: "lowpass" });
      tone(220, 0.2, { to: 55, vol: 0.45 });
      tone(1500, 0.25, { to: 900, vol: 0.08 });
    },
    hurt: () => tone(240, 0.18, { to: 110, type: "square", vol: 0.08 }),
    zap: () => zap(),
    heal: () => chime([784, 1047], 0.08, 0.1),
    level: () => chime([523, 659, 784, 1047, 1319, 1568], 0.09, 0.2),
    loot: () => chime([1319, 1760], 0.06, 0.09),
    gem: () => chime([1047, 1319, 1568, 2093], 0.07, 0.13),
    click: () => tone(900, 0.05, { to: 620, type: "triangle", vol: 0.1 }),
    learn: () => chime([659, 988, 1319], 0.08, 0.14),
    rest: () => chime([392, 330, 262], 0.12, 0.1),
    drink: () =>
      [0, 0.09, 0.18].forEach((w) =>
        tone(340 + w * 900, 0.08, { to: 620, vol: 0.13, wait: w }),
      ),
    warp: () => {
      tone(180, 1, { to: 1500, vol: 0.16, rise: 0.4 });
      chime([523, 784, 1047, 1568], 0.12, 0.12, 0.3);
    },
    fall: () => chime([392, 311, 262, 196], 0.2, 0.18),
  };
  const last = {};
  function ready(name) {
    if (!ctx || ctx.state !== "running" || !level.sfx) return false;
    // Nhiều đòn trúng cùng lúc chỉ kêu một lần để không chói
    if (ctx.currentTime - (last[name] ?? -1) < 0.045) return false;
    last[name] = ctx.currentTime;
    return true;
  }
  function play(name, times, wait = 0) {
    if (times || ready(name)) sounds[name](wait);
  }
  return {
    play: (name) => play(name),
    cast(role, n, life, long, hits) {
      if (ready("cast" + role + n))
        casts[role][n](Math.max(0.12, life), long, hits);
    },
    mood: (name) => (mood = name),
    set(name, v) {
      level[name] = v;
      const bus = name === "music" ? songBus : fxBus;
      bus?.gain.setTargetAtTime(
        curve(v) * (name === "music" ? 0.8 : 1),
        ctx.currentTime,
        0.05,
      );
    },
    get state() {
      return ctx?.state;
    },
  };
}
